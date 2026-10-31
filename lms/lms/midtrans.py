import hashlib
import hmac
import os
from decimal import Decimal, InvalidOperation

import frappe
import requests
from frappe import _
from frappe.utils import cint, get_url

from lms.lms.utils import complete_enrollment

SANDBOX_SNAP_URL = "https://app.sandbox.midtrans.com/snap/v1/transactions"
PRODUCTION_SNAP_URL = "https://app.midtrans.com/snap/v1/transactions"
SANDBOX_API_URL = "https://api.sandbox.midtrans.com/v2"
PRODUCTION_API_URL = "https://api.midtrans.com/v2"


def is_configured():
	return bool(_get_server_key(throw=False))


def create_payment_redirect(payment, payment_details):
	"""Create a Midtrans Snap transaction and return its hosted checkout URL."""
	server_key = _get_server_key()
	if payment_details["currency"] != "IDR":
		frappe.throw(_("Midtrans payments must use IDR."))

	amount = _as_idr_amount(payment_details["amount"])
	order_id = f"TRAMAVERSE-{payment.name}"[:50]
	frappe.db.set_value("LMS Payment", payment.name, "order_id", order_id)
	# The webhook may arrive quickly, so make the payment/order mapping visible first.
	frappe.db.commit()

	customer_name = (payment_details.get("payer_name") or "TRAMAVERSE Student").strip()
	first_name, _, last_name = customer_name.partition(" ")
	payload = {
		"transaction_details": {
			"order_id": order_id,
			"gross_amount": amount,
		},
		"item_details": [
			{
				"id": payment_details["reference_docname"][:50],
				"price": amount,
				"quantity": 1,
				"name": payment_details["title"][:50],
			}
		],
		"customer_details": {
			"first_name": first_name[:20],
			"last_name": last_name[:20],
			"email": payment_details["payer_email"],
		},
		"enabled_payments": [
			"bank_transfer",
			"other_va",
			"gopay",
			"shopeepay",
		],
		"callbacks": {
			"finish": get_url(payment_details["redirect_to"]),
		},
		"expiry": {
			"duration": 24,
			"unit": "hours",
		},
	}
	response = requests.post(
		PRODUCTION_SNAP_URL if _is_production() else SANDBOX_SNAP_URL,
		auth=(server_key, ""),
		headers={
			"Accept": "application/json",
			"Content-Type": "application/json",
			"X-Override-Notification": get_url(
				"/api/method/lms.lms.midtrans.handle_notification"
			),
		},
		json=payload,
		timeout=30,
	)
	if not response.ok:
		frappe.log_error(
			title="Midtrans transaction creation failed",
			message=f"HTTP {response.status_code}: {response.text[:1000]}",
		)
		frappe.throw(
			_("The payment gateway could not start the transaction. Please try again.")
		)

	data = response.json()
	redirect_url = data.get("redirect_url")
	if not redirect_url:
		frappe.throw(_("Midtrans did not return a payment URL."))
	return redirect_url


@frappe.whitelist(allow_guest=True)
def handle_notification():
	"""Verify a Midtrans webhook and activate access only after confirmed payment."""
	notification = frappe.request.get_json(silent=True) or {}
	if not _has_valid_signature(notification):
		frappe.local.response.http_status_code = 403
		return {"status": "invalid_signature"}

	order_id = notification.get("order_id")
	payment_name = frappe.db.get_value("LMS Payment", {"order_id": order_id}, "name")
	if not payment_name:
		frappe.local.response.http_status_code = 404
		return {"status": "payment_not_found"}

	# Re-query Midtrans over an authenticated channel instead of trusting only
	# the caller-provided status.
	status = _get_transaction_status(order_id)
	payment = frappe.get_doc("LMS Payment", payment_name)
	if status.get("currency") != "IDR" or not _amount_matches(payment, status):
		frappe.log_error(
			title="Midtrans payment amount mismatch",
			message=f"Order {order_id} did not match LMS Payment {payment.name}.",
		)
		frappe.local.response.http_status_code = 400
		return {"status": "amount_mismatch"}

	transaction_status = (status.get("transaction_status") or "").lower()
	fraud_status = (status.get("fraud_status") or "accept").lower()
	is_success = transaction_status == "settlement" or (
		transaction_status == "capture" and fraud_status == "accept"
	)
	if not is_success:
		return {"status": transaction_status or "pending"}

	if not payment.payment_received:
		frappe.db.set_value(
			"LMS Payment",
			payment.name,
			{
				"payment_received": 1,
				"payment_id": status.get("transaction_id"),
				"order_id": order_id,
			},
		)
		original_user = frappe.session.user
		try:
			frappe.set_user(payment.member)
			complete_enrollment(
				payment.name,
				payment.payment_for_document_type,
				payment.payment_for_document,
			)
		finally:
			frappe.set_user(original_user)
		frappe.db.commit()

	return {"status": "paid"}


def _get_transaction_status(order_id):
	response = requests.get(
		f"{PRODUCTION_API_URL if _is_production() else SANDBOX_API_URL}/{order_id}/status",
		auth=(_get_server_key(), ""),
		headers={"Accept": "application/json"},
		timeout=30,
	)
	if not response.ok:
		frappe.throw(_("Unable to verify the payment status with Midtrans."))
	return response.json()


def _has_valid_signature(notification):
	required = ("order_id", "status_code", "gross_amount", "signature_key")
	if not all(notification.get(field) for field in required):
		return False
	message = (
		f"{notification['order_id']}"
		f"{notification['status_code']}"
		f"{notification['gross_amount']}"
		f"{_get_server_key()}"
	)
	expected = hashlib.sha512(message.encode()).hexdigest()
	return hmac.compare_digest(expected, notification["signature_key"])


def _amount_matches(payment, status):
	try:
		expected = Decimal(str(payment.amount_with_gst or payment.amount)).quantize(
			Decimal("0.01")
		)
		received = Decimal(str(status.get("gross_amount"))).quantize(Decimal("0.01"))
	except (InvalidOperation, TypeError):
		return False
	return expected == received


def _as_idr_amount(amount):
	try:
		value = Decimal(str(amount))
	except InvalidOperation:
		frappe.throw(_("Invalid payment amount."))
	if value <= 0 or value != value.to_integral_value():
		frappe.throw(_("IDR payment amount must be a positive whole number."))
	return int(value)


def _get_server_key(throw=True):
	server_key = frappe.conf.get("midtrans_server_key") or os.getenv(
		"MIDTRANS_SERVER_KEY"
	)
	if not server_key and throw:
		frappe.throw(
			_("Midtrans is not configured. Please contact the administrator."),
			title=_("Payment Gateway Not Configured"),
		)
	return server_key


def _is_production():
	value = frappe.conf.get("midtrans_is_production")
	if value is None:
		value = os.getenv("MIDTRANS_IS_PRODUCTION", "0")
	return bool(cint(value))
