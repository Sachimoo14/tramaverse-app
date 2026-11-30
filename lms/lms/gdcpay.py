import base64
import hashlib
import hmac
import json
import os
import uuid
from datetime import datetime, timedelta, timezone
from decimal import Decimal, InvalidOperation

import frappe
import requests
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import padding
from frappe import _
from frappe.utils import cint

from lms.lms.utils import complete_enrollment, get_lms_route

SANDBOX_BASE_URL = "https://neo-sandbox-api.gdc.co.id/snap"
TOKEN_PATH = "/v1.0/access-token/b2b"
QR_CREATE_PATH = "/v1.0/qr/qr-mpm-generate"
QR_STATUS_PATH = "/v1.0/qr/qr-mpm-query"
VA_CREATE_PATH = "/v1.0/transfer-va/create-va"
VA_STATUS_PATH = "/v1.0/transfer-va/status"
JAKARTA_TZ = timezone(timedelta(hours=7))


def is_configured():
	required = [
		"client_key",
		"private_key",
		"client_secret",
		"partner_id",
		"channel_id",
		"account_number",
	]
	if cint(_setting("is_production", throw=False) or 0):
		required.append("base_url")
	return all(_setting(key, throw=False) for key in required) and bool(
		get_available_payment_methods()
	)


def get_available_payment_methods():
	methods = []
	if _setting("merchant_id", throw=False):
		methods.append("qris")
	if _setting("bank_code", throw=False):
		methods.append("va")
	return methods


def create_payment_redirect(payment, payment_details):
	"""Create a GDCPay SNAP payment and return the local instruction page."""
	_validate_currency_and_amount(payment_details)
	available_methods = get_available_payment_methods()
	default_method = (_setting("payment_method", throw=False) or "qris").lower()
	method = (payment_details.get("payment_method") or default_method).lower()
	if method not in available_methods:
		frappe.throw(
			_("The selected GDCPay payment method is not configured."),
			title=_("Payment Method Not Available"),
		)

	partner_reference = str(uuid.uuid4())
	external_id = _external_id()
	amount = _money(payment_details["amount"])
	remarks = f"TRAMAVERSE {payment_details['reference_docname']}"[:100]

	if method == "qris":
		merchant_id = _setting("merchant_id")
		payload = {
			"partnerReferenceNo": partner_reference,
			"amount": {"value": amount, "currency": "IDR"},
			"feeAmount": {"value": "0.00", "currency": "IDR"},
			"merchantId": merchant_id,
			"additionalInfo": {
				"accountNumber": _setting("account_number"),
				"remarks": remarks,
			},
		}
		data = _request("POST", QR_CREATE_PATH, payload, external_id=external_id)
		if data.get("responseCode") != "2004200" or not data.get("qrContent"):
			_gateway_error("GDCPay QRIS creation failed", data)
		values = {
			"order_id": data.get("partnerReferenceNo") or partner_reference,
			"payment_id": data.get("referenceNo"),
			"payment_channel": "QRIS",
			"gateway_qr_content": data.get("qrContent"),
		}
	else:
		expires_at = datetime.now(JAKARTA_TZ) + timedelta(hours=24)
		payload = {
			"virtualAccountName": payment_details["payer_name"][:100],
			"trxId": partner_reference,
			"virtualAccountTrxType": _setting("va_transaction_type", throw=False)
				or "C",
			"expiredDate": expires_at.isoformat(timespec="seconds"),
			"totalAmount": {"value": amount, "currency": "IDR"},
			"additionalInfo": {
				"accountNumber": _setting("account_number"),
				"bankCode": _setting("bank_code"),
				"remarks": remarks,
			},
		}
		data = _request("POST", VA_CREATE_PATH, payload, external_id=external_id)
		va = data.get("virtualAccountData") or {}
		if data.get("responseCode") != "2002700" or not va.get("virtualAccountNo"):
			_gateway_error("GDCPay Virtual Account creation failed", data)
		values = {
			"order_id": va.get("trxId") or partner_reference,
			"payment_id": va.get("referenceNo"),
			"payment_channel": "VA",
			"gateway_va_number": va.get("virtualAccountNo"),
			"gateway_expires_at": expires_at.replace(tzinfo=None),
		}

	values.update(
		{
			"payment_gateway": "GDCPay",
			"gateway_external_id": external_id,
			"gateway_status": "PENDING",
			"gateway_response": json.dumps(data, ensure_ascii=False),
		}
	)
	frappe.db.set_value("LMS Payment", payment.name, values)
	return get_lms_route(f"gdcpay/{payment.name}")


@frappe.whitelist()
def get_payment_details(payment_name):
	payment = _authorized_payment(payment_name)
	from lms.lms.participant_orders import expected_total
	return {
		"name": payment.name,
		"title": frappe.db.get_value(
			payment.payment_for_document_type,
			payment.payment_for_document,
			"title",
		),
		"amount": _money(expected_total(payment)),
		"currency": payment.currency,
		"channel": payment.payment_channel,
		"qr_content": payment.gateway_qr_content,
		"va_number": payment.gateway_va_number,
		"expires_at": payment.gateway_expires_at,
		"status": "PAID" if payment.payment_received else payment.gateway_status,
		"redirect_to": _redirect_for(payment),
	}


@frappe.whitelist()
def check_payment_status(payment_name):
	payment = _authorized_payment(payment_name)
	if payment.payment_received:
		return {"status": "PAID", "redirect_to": _redirect_for(payment)}

	data = _query_status(payment)
	status = _status_from_response(payment.payment_channel, data)
	from lms.lms.participant_orders import sync_gateway_state
	sync_gateway_state(payment, status)
	frappe.db.set_value(
		"LMS Payment",
		payment.name,
		{
			"gateway_status": status,
			"gateway_response": json.dumps(data, ensure_ascii=False),
		},
	)
	if status == "PAID":
		_verify_paid_amount(payment, data)
		_complete_payment(payment, data)
	frappe.db.commit()
	return {"status": status, "redirect_to": _redirect_for(payment)}


@frappe.whitelist(allow_guest=True)
def handle_notification():
	"""Accept a signed SNAP callback, then re-query GDCPay before enrollment."""
	raw_body = frappe.request.get_data(as_text=True) or "{}"
	if not _valid_callback_signature(raw_body):
		frappe.local.response.http_status_code = 403
		return {"responseCode": "4010000", "responseMessage": "Invalid Signature"}

	payload = frappe.request.get_json(silent=True) or {}
	reference = _first_value(
		payload,
		("originalPartnerReferenceNo", "partnerReferenceNo", "trxId"),
	)
	payment_name = frappe.db.get_value("LMS Payment", {"order_id": reference}, "name")
	if not payment_name:
		frappe.local.response.http_status_code = 404
		return {"responseCode": "4040001", "responseMessage": "Payment Not Found"}

	payment = frappe.get_doc("LMS Payment", payment_name)
	data = _query_status(payment)
	status = _status_from_response(payment.payment_channel, data)
	from lms.lms.participant_orders import sync_gateway_state
	sync_gateway_state(payment, status)
	if status == "PAID":
		_verify_paid_amount(payment, data)
		_complete_payment(payment, data)
	frappe.db.set_value("LMS Payment", payment.name, "gateway_status", status)
	frappe.db.commit()
	return {"responseCode": "2000000", "responseMessage": "Successful"}


def _query_status(payment):
	stored = _stored_response(payment)
	if payment.payment_channel == "QRIS":
		payload = {
			"originalReferenceNo": payment.payment_id,
			"originalPartnerReferenceNo": payment.order_id,
			"originalExternalId": payment.gateway_external_id,
			"serviceCode": "47",
		}
		return _request("POST", QR_STATUS_PATH, payload)

	va = stored.get("virtualAccountData") or {}
	payment_request_id = va.get("paymentRequestId") or payment.order_id
	inquiry_request_id = va.get("inquiryRequestId") or payment.order_id
	payload = {
		"virtualAccountNo": payment.gateway_va_number,
		"paymentRequestId": payment_request_id,
		"inquiryRequestId": inquiry_request_id,
	}
	return _request("POST", VA_STATUS_PATH, payload)


def _request(method, path, payload, external_id=None):
	token = _access_token()
	timestamp = _timestamp()
	external_id = external_id or _external_id()
	body = json.dumps(payload, separators=(",", ":"), ensure_ascii=False)
	headers = {
		"Accept": "application/json",
		"Content-Type": "application/json",
		"Authorization": f"Bearer {token}",
		"X-PARTNER-ID": _setting("partner_id"),
		"CHANNEL-ID": _setting("channel_id"),
		"X-TIMESTAMP": timestamp,
		"X-EXTERNAL-ID": external_id,
		"X-SIGNATURE": _transaction_signature(method, path, body, timestamp),
	}
	response = requests.request(
		method,
		f"{_base_url()}{path}",
		headers=headers,
		data=body.encode("utf-8"),
		timeout=30,
	)
	try:
		data = response.json()
	except ValueError:
		data = {"responseMessage": response.text[:1000]}
	if not response.ok:
		_gateway_error(f"GDCPay request failed ({response.status_code})", data)
	return data


def _access_token():
	cache_key = f"gdcpay:token:{_setting('client_key')}"
	cache = frappe.cache()
	cached = cache.get_value(cache_key)
	if cached:
		return cached.decode() if isinstance(cached, bytes) else cached

	timestamp = _timestamp()
	headers = {
		"Accept": "application/json",
		"Content-Type": "application/json",
		"Client-Key": _setting("client_key"),
		"X-Timestamp": timestamp,
		"X-Signature": _token_signature(timestamp),
	}
	response = requests.post(
		f"{_base_url()}{TOKEN_PATH}",
		headers=headers,
		json={"grantType": "client_credentials"},
		timeout=30,
	)
	try:
		data = response.json()
	except ValueError:
		data = {"responseMessage": response.text[:1000]}
	if not response.ok or data.get("responseCode") != "2007300" or not data.get("accessToken"):
		_gateway_error("GDCPay access token request failed", data)

	expires = max(cint(data.get("expiresIn") or 900) - 60, 60)
	cache.set_value(cache_key, data["accessToken"], expires_in_sec=expires)
	return data["accessToken"]


def _token_signature(timestamp):
	private_key = _setting("private_key").replace("\\n", "\n").encode()
	try:
		key = serialization.load_pem_private_key(private_key, password=None)
		value = key.sign(
			f"{_setting('client_key')}|{timestamp}".encode(),
			padding.PKCS1v15(),
			hashes.SHA256(),
		)
	except (TypeError, ValueError) as exc:
		frappe.log_error(title="GDCPay private key error", message=str(exc))
		frappe.throw(_("The GDCPay private key is invalid."))
	return base64.b64encode(value).decode()


def _transaction_signature(method, path, body, timestamp):
	body_hash = hashlib.sha256(body.encode("utf-8")).hexdigest().lower()
	string_to_sign = f"{method.upper()}:{path}:{body_hash}:{timestamp}"
	digest = hmac.new(
		_setting("client_secret").encode(),
		string_to_sign.encode(),
		hashlib.sha512,
	).digest()
	return base64.b64encode(digest).decode()


def _valid_callback_signature(raw_body):
	received = frappe.get_request_header("X-Signature") or ""
	timestamp = frappe.get_request_header("X-Timestamp") or ""
	partner_id = frappe.get_request_header("X-Partner-Id") or ""
	if (
		not received
		or not timestamp
		or not hmac.compare_digest(partner_id, _setting("partner_id"))
	):
		return False
	try:
		callback_time = datetime.fromisoformat(timestamp.replace("Z", "+00:00"))
		if callback_time.tzinfo is None:
			return False
		age = abs(
			(
				datetime.now(timezone.utc)
				- callback_time.astimezone(timezone.utc)
			).total_seconds()
		)
		if age > 300:
			return False
	except ValueError:
		return False
	path = frappe.request.path
	expected = _transaction_signature("POST", path, raw_body, timestamp)
	return hmac.compare_digest(received, expected)


def _complete_payment(payment, data):
	from lms.lms.participant_orders import complete_group
	if complete_group(payment, data):
		return
	if payment.payment_received:
		return
	frappe.db.set_value(
		"LMS Payment",
		payment.name,
		{
			"payment_received": 1,
			"payment_id": _first_value(data, ("referenceNo",)) or payment.payment_id,
			"gateway_status": "PAID",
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


def _verify_paid_amount(payment, data):
	from lms.lms.participant_orders import expected_total
	amount = _first_value(data, ("amount", "totalAmount", "billAmount"))
	if isinstance(amount, dict):
		currency = amount.get("currency")
		value = amount.get("value")
	else:
		currency = value = None
	try:
		expected = Decimal(str(expected_total(payment))).quantize(
			Decimal("0.01")
		)
		received = Decimal(str(value)).quantize(Decimal("0.01"))
	except (InvalidOperation, TypeError):
		frappe.throw(_("GDCPay did not return a valid paid amount."))
	if currency != "IDR" or expected != received:
		frappe.log_error(
			title="GDCPay payment amount mismatch",
			message=f"Payment {payment.name}: expected {expected} IDR, received {value} {currency}",
		)
		frappe.throw(_("The GDCPay payment amount does not match the order."))


def _status_from_response(channel, data):
	if channel == "QRIS":
		if data.get("responseCode") != "2005100":
			return "PENDING"
		status = str(data.get("latestTransactionStatus") or "").upper()
	else:
		if data.get("responseCode") != "2002600":
			return "PENDING"
		status = str(
			(data.get("virtualAccountData") or {}).get("paymentFlagStatus") or ""
		).upper()
	if status in {"00", "SUCCESS", "PAID", "COMPLETED"}:
		return "PAID"
	if status in {"05", "06", "EXPIRED", "FAILED", "CANCELLED", "CANCELED"}:
		return "FAILED"
	return "PENDING"


def _authorized_payment(payment_name):
	if frappe.session.user == "Guest":
		frappe.throw(_("Please log in to view this payment."), frappe.PermissionError)
	payment = frappe.get_doc("LMS Payment", payment_name)
	roles = set(frappe.get_roles())
	if payment.member != frappe.session.user and not roles.intersection(
		{"System Manager", "Moderator"}
	):
		frappe.throw(_("You are not allowed to view this payment."), frappe.PermissionError)
	if payment.payment_gateway != "GDCPay":
		frappe.throw(_("This is not a GDCPay transaction."))
	# Admin reconciliation may select any native course payment in the cart.
	# Query the single actual gateway transaction, never a child without VA/QR data.
	from lms.lms.participant_orders import snapshot
	group = snapshot(payment.name)
	if group and group["leader"] != payment.name:
		payment = frappe.get_doc("LMS Payment", group["leader"])
	return payment


def _redirect_for(payment):
	from lms.lms.participant_orders import snapshot
	group = snapshot(payment.name)
	if group and len(group["payments"]) > 1:
		return get_lms_route("ruang-belajar")
	if payment.payment_for_certificate:
		return get_lms_route(
			f"courses/{payment.payment_for_document}/certification"
		)
	if payment.payment_for_document_type == "LMS Course":
		return get_lms_route(f"courses/{payment.payment_for_document}")
	return get_lms_route(f"batches/{payment.payment_for_document}")


def _validate_currency_and_amount(details):
	if details["currency"] != "IDR":
		frappe.throw(_("GDCPay payments must use IDR."))
	_money(details["amount"])


def _money(value):
	try:
		amount = Decimal(str(value)).quantize(Decimal("0.01"))
	except (InvalidOperation, TypeError):
		frappe.throw(_("Invalid payment amount."))
	if amount <= 0:
		frappe.throw(_("Payment amount must be greater than zero."))
	return f"{amount:.2f}"


def _stored_response(payment):
	try:
		return json.loads(payment.gateway_response or "{}")
	except (TypeError, ValueError):
		return {}


def _first_value(data, keys):
	if not isinstance(data, dict):
		return None
	for key in keys:
		if data.get(key) not in (None, ""):
			return data[key]
	for value in data.values():
		found = _first_value(value, keys)
		if found not in (None, ""):
			return found
	return None


def _gateway_error(title, data):
	frappe.log_error(title=title, message=json.dumps(data, ensure_ascii=False)[:4000])
	frappe.throw(
		_("GDCPay could not process the transaction. Please try again."),
		title=_("Payment Gateway Error"),
	)


def _setting(name, throw=True):
	config_key = f"gdcpay_{name}"
	value = frappe.conf.get(config_key) or os.getenv(config_key.upper())
	if not value and throw:
		frappe.throw(
			_("GDCPay is not fully configured. Missing: {0}").format(config_key),
			title=_("Payment Gateway Not Configured"),
		)
	return value


def _base_url():
	configured = _setting("base_url", throw=False)
	if configured:
		return configured.rstrip("/")
	if cint(_setting("is_production", throw=False) or 0):
		frappe.throw(
			_("GDCPAY_BASE_URL must be configured before enabling production mode."),
			title=_("Payment Gateway Not Configured"),
		)
	return SANDBOX_BASE_URL


def _timestamp():
	return datetime.now(JAKARTA_TZ).isoformat(timespec="seconds")


def _external_id():
	return f"{int(datetime.now(JAKARTA_TZ).timestamp() * 1000)}{uuid.uuid4().int % 1000000:06d}"
