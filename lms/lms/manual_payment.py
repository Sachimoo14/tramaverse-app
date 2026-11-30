"""Transfer bank manual for paid courses.

Used automatically when no online payment gateway (Midtrans / GDCPay) is active and the
admin has filled in "Rekening & instruksi" in Admin Studio > Pengaturan. The learner gets an
order with a unique transfer code, uploads the transfer proof, and the order shows up in
Admin > Pesanan & Transaksi for verification (verify_payment then activates the course).
"""
import json
import random

import frappe
from frappe.utils import add_to_date, flt, get_datetime, now_datetime

ALLOWED_PROOF = {".jpg", ".jpeg", ".png", ".webp", ".pdf"}
MAX_PROOF_BYTES = 5 * 1024 * 1024
PAY_WITHIN_HOURS = 24


def studio_settings():
	payload = frappe.db.get_value("LMS Admin Panel Record", {"record_key": "settings/app", "archived": 0}, "payload")
	try:
		return json.loads(payload or "{}")
	except ValueError:
		return {}


def bank_info():
	settings = studio_settings()
	return (settings.get("bankInfo") or "").strip(), (settings.get("paymentNote") or "").strip()


def is_available():
	return bool(bank_info()[0])


def sales_meta(name):
	from lms.lms.access import record
	return record("sales/payment/" + name)[1]


def store_meta(name, meta):
	from lms.lms.access import store
	store("sales/payment/" + name, meta)


def create_manual_order(payment, total_amount):
	"""Turn a freshly recorded LMS Payment into a manual bank-transfer order."""
	unique_code = random.randint(101, 499)
	frappe.db.set_value("LMS Payment", payment.name, {
		"payment_gateway": "",
		"payment_channel": "BANK_TRANSFER",
		"gateway_status": "PENDING",
		"gateway_expires_at": add_to_date(now_datetime(), hours=PAY_WITHIN_HOURS),
	})
	meta = sales_meta(payment.name)
	# Admin > Pesanan already shows "Pesanan dibuat" and "Bukti transfer diunggah" from the
	# payment and its attached file, so only the transfer details are stored here.
	meta.update({"unique_code": unique_code, "transfer_amount": flt(total_amount) + unique_code})
	store_meta(payment.name, meta)
	return "/pembayaran-manual?order=" + payment.name


def owned_order(order):
	if frappe.session.user == "Guest":
		frappe.throw("Silakan login untuk melihat pesanan Anda.", frappe.PermissionError)
	if not order or not frappe.db.exists("LMS Payment", order):
		frappe.throw("Pesanan tidak ditemukan.", frappe.DoesNotExistError)
	doc = frappe.get_doc("LMS Payment", order)
	if doc.member != frappe.session.user:
		frappe.throw("Pesanan ini bukan milik akun Anda.", frappe.PermissionError)
	return doc


def latest_proof(order):
	files = frappe.get_all("File", filters={"attached_to_doctype": "LMS Payment", "attached_to_name": order, "is_folder": 0},
		fields=["file_url", "file_name", "creation"], order_by="creation desc", limit_page_length=1)
	return files[0] if files else None


def order_state(doc, proof=None):
	status = (doc.gateway_status or "").upper()
	if doc.payment_received:
		return "paid"
	if status in ("REFUNDED", "REFUND_REQUESTED", "REFUND_PENDING"):
		return "refund"
	if status in ("FAILED", "EXPIRED", "CANCELLED", "CANCELED"):
		return "failed"
	if proof:
		return "review"
	if doc.gateway_expires_at and get_datetime(doc.gateway_expires_at) < now_datetime():
		return "expired"
	return "pending"


def order_view(order):
	doc = owned_order(order)
	meta = sales_meta(doc.name)
	proof = latest_proof(doc.name)
	total = flt(doc.amount_with_gst) or flt(doc.amount)
	title = frappe.db.get_value(doc.payment_for_document_type, doc.payment_for_document, "title") if doc.payment_for_document_type else doc.payment_for_document
	info, note = bank_info()
	return frappe._dict({
		"doc": doc, "name": doc.name, "title": title or doc.payment_for_document, "course": doc.payment_for_document,
		"doctype": doc.payment_for_document_type, "currency": doc.currency or "IDR", "total": total,
		"unique_code": int(meta.get("unique_code") or 0), "transfer_amount": flt(meta.get("transfer_amount")) or total,
		"state": order_state(doc, proof), "proof": proof, "expires": doc.gateway_expires_at,
		"bank_html": md(info), "note_html": md(note),
		"manual": (doc.payment_channel or "").upper() == "BANK_TRANSFER",
	})


@frappe.whitelist(methods=["POST"])
def upload_proof(order: str):
	"""Learner uploads the transfer proof; the order then waits for admin verification."""
	doc = owned_order(order)
	if doc.payment_received:
		frappe.throw("Pesanan ini sudah dibayar.")
	if (doc.payment_channel or "").upper() != "BANK_TRANSFER":
		frappe.throw("Bukti transfer hanya untuk pesanan transfer bank manual.")
	upload = frappe.request.files.get("file") if frappe.request and frappe.request.files else None
	if not upload or not upload.filename:
		frappe.throw("Pilih file bukti transfer (JPG, PNG, WEBP, atau PDF).")
	ext = "." + upload.filename.rsplit(".", 1)[-1].lower() if "." in upload.filename else ""
	if ext not in ALLOWED_PROOF:
		frappe.throw("Format bukti transfer harus JPG, PNG, WEBP, atau PDF.")
	content = upload.stream.read()
	if not content or len(content) > MAX_PROOF_BYTES:
		frappe.throw("Ukuran bukti transfer maksimal 5 MB.")
	file = frappe.get_doc({"doctype": "File", "file_name": f"bukti-transfer-{doc.name}{ext}", "is_private": 1, "content": content,
		"attached_to_doctype": "LMS Payment", "attached_to_name": doc.name}).insert(ignore_permissions=True)
	if (doc.gateway_status or "").upper() in ("EXPIRED", "FAILED"):
		frappe.db.set_value("LMS Payment", doc.name, "gateway_status", "PENDING")
	return {"saved": True, "file": file.file_url}


def purchase_rows(member):
	"""Riwayat Pembelian: readable title, status and the next step for each order."""
	rows = frappe.get_all("LMS Payment", {"member": member}, ["name", "creation", "amount", "amount_with_gst", "currency", "payment_received",
		"payment_for_document", "payment_for_document_type", "payment_channel", "gateway_status", "gateway_expires_at"], order_by="creation desc", limit_page_length=100)
	labels = {"paid": "Dibayar", "review": "Bukti terkirim · menunggu verifikasi", "pending": "Menunggu pembayaran", "expired": "Kedaluwarsa",
		"failed": "Gagal / dibatalkan", "refund": "Refund"}
	for row in rows:
		doc = frappe._dict(row)
		proof = latest_proof(row.name) if (row.payment_channel or "").upper() == "BANK_TRANSFER" else None
		state = order_state(doc, proof)
		row.title = (frappe.db.get_value(row.payment_for_document_type, row.payment_for_document, "title") if row.payment_for_document_type else None) or row.payment_for_document
		row.amount = flt(row.amount_with_gst) or flt(row.amount)
		row.status = state
		row.status_label = labels[state]
		row.action_url = None
		if (row.payment_channel or "").upper() == "BANK_TRANSFER" and state in ("pending", "review", "expired"):
			row.action_url = "/pembayaran-manual?order=" + row.name
			row.action_label = "Lihat instruksi transfer" if state != "review" else "Lihat status"
		elif state == "paid" and row.payment_for_document_type == "LMS Course":
			row.action_url = "/lms/courses/" + row.payment_for_document
			row.action_label = "Buka kelas"
	return rows


def md(text):
	"""Admin-written Markdown; keep single line breaks (account number, account holder...)."""
	return frappe.utils.md_to_html(text.replace("\n", "  \n")) if text else ""
