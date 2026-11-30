"""Participant checkout. Native LMS Payment rows remain the admin's source of truth.

A cart order groups native per-course payments; only its leader talks to GDCPay.
Server-owned snapshots keep the quoted prices and billing data stable.
"""
import json
from decimal import Decimal

import frappe
from frappe.utils import cint, flt, get_datetime, now_datetime
from frappe.rate_limiter import rate_limit

PREFIX = "tv_checkout:"


def member():
    if frappe.session.user == "Guest":
        frappe.throw("Silakan masuk sebagai peserta.", frappe.PermissionError)
    return frappe.session.user


def snapshot(payment):
    raw = frappe.db.get_value("DefaultValue", {"parent": "__tv_checkout", "defkey": PREFIX + payment}, "defvalue")
    return frappe.parse_json(raw) if raw else None


def store(payment, data):
    # Not a global/user default: billing snapshots must never enter boot defaults.
    frappe.defaults.set_default(PREFIX + payment, json.dumps(data, default=str), "__tv_checkout")


def owned(payment):
    user = member()
    doc = frappe.get_doc("LMS Payment", payment)
    if doc.member != user:
        frappe.throw("Pesanan ini bukan milik akun Anda.", frappe.PermissionError)
    return doc


def course_item(name, coupon=""):
    from lms.lms.utils import get_order_summary
    course = frappe.db.get_value("LMS Course", name,
        ["name", "title", "image", "published", "paid_course", "course_price", "currency"], as_dict=True)
    if not course or not course.published:
        frappe.throw("Kelas tidak tersedia.")
    if frappe.db.exists("LMS Enrollment", {"member": member(), "course": name}):
        frappe.throw("Anda sudah memiliki akses kelas " + course.title)
    details = get_order_summary("LMS Course", name, coupon=coupon or None, country="Indonesia") if course.paid_course else frappe._dict(original_amount=0, amount=0, currency="IDR")
    if details.currency != "IDR":
        frappe.throw("Checkout GDCPay hanya mendukung harga IDR.")
    return dict(name=name, title=course.title, image=course.image,
        modules=frappe.db.count("Course Chapter", {"course": name}),
        original=flt(details.original_amount), amount=flt(details.amount),
        discount=flt(details.get("discount_amount")), coupon=details.get("coupon"))


@frappe.whitelist()
def quote(courses: list | str | None = None, coupon: str = ""):
    user = member()
    names = frappe.parse_json(courses) if isinstance(courses, str) else courses
    names = list(dict.fromkeys(names or []))
    if len(names) > 20 or any(not isinstance(x, str) for x in names):
        frappe.throw("Keranjang tidak valid (maksimal 20 kelas).")
    coupon = str(coupon or "").strip()[:100]
    eligible = set()
    coupon_doc = None
    if coupon:
        from lms.lms.utils import validate_coupon
        coupon_name = frappe.db.exists("LMS Coupon", {"code": coupon, "enabled": 1})
        if not coupon_name:
            frappe.throw("Kode promo tidak valid.")
        coupon_doc = frappe.get_doc("LMS Coupon", coupon_name)
        validate_coupon(coupon, coupon_doc)
        eligible = set(frappe.get_all("LMS Coupon Item", {"parent": coupon_name, "reference_doctype": "LMS Course"}, pluck="reference_name"))
    items = [course_item(name, coupon if name in eligible else "") for name in names]
    used = sum(bool(item["coupon"]) for item in items)
    if coupon and not used:
        frappe.throw("Promo tidak berlaku untuk kelas dalam keranjang ini.")
    if coupon_doc and coupon_doc.usage_limit and cint(coupon_doc.redemption_count) + used > cint(coupon_doc.usage_limit):
        frappe.throw("Sisa kuota promo tidak cukup untuk keranjang ini.")
    subtotal = sum(Decimal(str(x["original"])) for x in items)
    total = sum(Decimal(str(x["amount"])) for x in items)
    from lms.lms import gdcpay
    profile = frappe.db.get_value("User", user, ["full_name", "email", "mobile_no"], as_dict=True)
    enrolled = set(frappe.get_all("LMS Enrollment", {"member": user}, pluck="course"))
    purchased = set(frappe.get_all("LMS Payment", {"member": user, "payment_received": 1,
        "payment_for_document_type": "LMS Course", "payment_for_certificate": 0}, pluck="payment_for_document"))
    excluded = enrolled | purchased | set(names)
    recommendations = frappe.get_all("LMS Course", {"published": 1, "paid_course": 1,
        "course_price": [">", 0], "currency": "IDR", "name": ["not in", list(excluded) or [""]]},
        ["name", "title", "image", "paid_course", "course_price", "currency"], limit_page_length=3)
    return dict(items=items, subtotal=float(subtotal), total=float(total), discount=float(subtotal-total),
        coupon=coupon, fee=0, buyer=dict(name=profile.full_name, email=profile.email or user, phone=profile.mobile_no or ""),
        gateway="GDCPay", ready=bool(gdcpay.is_configured()),
        methods=gdcpay.get_available_payment_methods(),
        recommendations=recommendations)


@frappe.whitelist(methods=["POST"])
@rate_limit(limit=10, seconds=60)
def checkout(courses: list | str, buyer: dict | str, consent: int = 0, coupon: str = "", method: str = ""):
    user = member()
    if not cint(consent):
        frappe.throw("Setujui syarat layanan dan kebijakan privasi.")
    buyer = frappe._dict(frappe.parse_json(buyer))
    from frappe.utils import validate_email_address
    buyer.name = str(buyer.get("name") or "").strip()[:140]
    buyer.email = validate_email_address(str(buyer.get("email") or ""), throw=True)
    buyer.phone = str(buyer.get("phone") or "").strip()[:30]
    if not buyer.name or not buyer.email or not buyer.phone or len(''.join(c for c in buyer.phone if c.isdigit())) < 8:
        frappe.throw("Lengkapi nama, email, dan nomor WhatsApp yang valid.")
    # Serialize checkouts for this member, including simultaneous double-clicks.
    frappe.db.sql("select name from `tabUser` where name=%s for update", user)
    cart = quote(courses, coupon)
    if not cart["items"]:
        frappe.throw("Keranjang masih kosong.")
    from lms.lms import gdcpay
    if cart["total"] > 0 and not cart["ready"]:
        frappe.throw("GDCPay belum diaktifkan. Hubungi admin untuk konfigurasi pembayaran.")
    if cart["total"] > 0 and method not in cart["methods"]:
        frappe.throw("Kanal GDCPay tidak tersedia.")
    signature = json.dumps([cart["items"], buyer, method], sort_keys=True, default=str)
    key = "tv_checkout_last"
    raw = frappe.db.get_value("DefaultValue", {"parent": user, "defkey": key}, "defvalue")
    last = frappe.parse_json(raw) if raw else {}
    if last.get("signature") == signature and (now_datetime()-get_datetime(last["created"])).total_seconds() < 60:
        return {"payment": last["payment"]}
    from lms.lms.payments import record_payment
    source = "Website GDCPay"
    if not frappe.db.exists("LMS Source", source):
        frappe.get_doc(dict(doctype="LMS Source", source=source)).insert(ignore_permissions=True, ignore_if_duplicate=True)
    address = frappe._dict(billing_name=buyer.name, address_line1="Pembelian kelas online", city="Online",
        country="Indonesia", phone=buyer.phone, member_consent=1, source=source)
    payments = []
    for item in cart["items"]:
        payment = record_payment(address, "LMS Course", item["name"], item["amount"], item["original"], "IDR",
            discount_amount=item["discount"], coupon_code=coupon or None, coupon=item["coupon"])
        frappe.db.set_value("LMS Payment", payment.name, dict(payment_gateway="GDCPay", gateway_status="PENDING"))
        payments.append(payment)
    leader = payments[0]
    data = dict(items=cart["items"], total=cart["total"], subtotal=cart["subtotal"], discount=cart["discount"],
        buyer=buyer, payments=[p.name for p in payments], member=user, leader=leader.name, coupon=coupon)
    for payment in payments:
        store(payment.name, data)
    if cart["total"] > 0:
        gdcpay.create_payment_redirect(leader, dict(amount=cart["total"], currency="IDR", payment_method=method,
            payer_name=buyer.name, reference_docname=leader.payment_for_document))
        leader.reload()
        for payment in payments[1:]:
            frappe.db.set_value("LMS Payment", payment.name, dict(payment_channel=leader.payment_channel,
                gateway_expires_at=leader.gateway_expires_at))
    else:
        complete_group(leader, {})
    frappe.defaults.set_user_default(key, json.dumps(dict(signature=signature, payment=leader.name, created=str(now_datetime()))), user=user)
    return {"payment": leader.name}


def expected_total(payment):
    data = snapshot(payment.name)
    return data["total"] if data else payment.amount_with_gst or payment.amount


def sync_gateway_state(payment, status):
    data = snapshot(payment.name)
    if data and status != "PAID":
        for name in data["payments"]:
            if not frappe.db.get_value("LMS Payment", name, "payment_received"):
                frappe.db.set_value("LMS Payment", name, "gateway_status", status)


def complete_group(payment, response):
    """Called only after the gateway's signed callback/status and amount verification."""
    data = snapshot(payment.name)
    if not data:
        return False
    from lms.lms.utils import complete_enrollment
    previous = frappe.session.user
    try:
        frappe.set_user(data["member"])
        for name in sorted(data["payments"]):
            frappe.db.sql("select name from `tabLMS Payment` where name=%s for update", name)
        for name in data["payments"]:
            row = frappe.get_doc("LMS Payment", name)
            if row.payment_received:
                continue
            frappe.db.set_value("LMS Payment", name, dict(payment_received=1, gateway_status="PAID",
                payment_id=response.get("referenceNo") or payment.payment_id))
            complete_enrollment(name, row.payment_for_document_type, row.payment_for_document)
    finally:
        frappe.set_user(previous)
    return True


def state(doc):
    value = str(doc.gateway_status or "").upper()
    if value.startswith("REFUND"):
        return "refund"
    if doc.payment_received:
        return "paid"
    if value == "EXPIRED" or (value not in ("FAILED", "CANCELLED", "CANCELED") and doc.gateway_expires_at and get_datetime(doc.gateway_expires_at) < now_datetime()):
        return "expired"
    return "failed" if value in ("FAILED", "CANCELLED", "CANCELED") else "pending"


@frappe.whitelist()
def detail(payment: str):
    doc = owned(payment)
    return payment_detail(doc)


def payment_detail(doc):
    """Internal projection; the caller must authorize the native payment first."""
    payment = doc.name
    data = snapshot(payment)
    if data and data["leader"] != payment:
        return payment_detail(frappe.get_doc("LMS Payment", data["leader"]))
    if not data:
        title = frappe.db.get_value(doc.payment_for_document_type, doc.payment_for_document, "title") or doc.payment_for_document
        data = dict(items=[dict(name=doc.payment_for_document, title=title,
            image=frappe.db.get_value("LMS Course", doc.payment_for_document, "image") if doc.payment_for_document_type == "LMS Course" else None,
            amount=flt(doc.amount), original=flt(doc.original_amount or doc.amount), modules=0)],
            total=flt(doc.amount_with_gst or doc.amount), subtotal=flt(doc.original_amount or doc.amount), discount=flt(doc.discount_amount),
            buyer=dict(name=doc.billing_name, email=doc.member, phone=""), payments=[doc.name], coupon=doc.coupon_code)
    return dict(name=doc.name, invoice=doc.name, creation=doc.creation, modified=doc.modified,
        status=state(doc), items=data["items"], buyer=data["buyer"], total=data["total"], subtotal=data["subtotal"],
        discount=data["discount"], coupon=data.get("coupon"), gateway=doc.payment_gateway,
        reference=doc.payment_id, channel=doc.payment_channel if doc.payment_gateway == "GDCPay" else None,
        va_number=doc.gateway_va_number if doc.payment_gateway == "GDCPay" else None,
        qr_content=doc.gateway_qr_content if doc.payment_gateway == "GDCPay" else None, expires_at=doc.gateway_expires_at)


@frappe.whitelist()
def history(search: str = "", status: str = "", start_date: str = "", end_date: str = "", page: int = 1):
    user = member()
    filters = {"member": user}
    if start_date:
        filters["creation"] = [">=", get_datetime(start_date)]
    rows = frappe.get_all("LMS Payment", filters, ["name"], order_by="creation desc", limit_page_length=0)
    items, seen = [], set()
    for row in rows:
        data = snapshot(row.name)
        name = data["leader"] if data else row.name
        if name in seen:
            continue
        seen.add(name)
        entry = detail(name)
        if end_date and str(entry["creation"])[:10] > end_date:
            continue
        if search and search.casefold() not in (entry["name"]+" "+" ".join(i["title"] for i in entry["items"])).casefold():
            continue
        if status and entry["status"] != status:
            continue
        items.append(entry)
    offset = (max(1, cint(page))-1)*10
    return dict(items=items[offset:offset+10], total=len(items),
        summary=dict(spent=sum(i["total"] for i in items if i["status"] == "paid"),
            courses=sum(len(i["items"]) for i in items if i["status"] == "paid"), pending=sum(i["status"] == "pending" for i in items)))


@frappe.whitelist(methods=["POST"])
@rate_limit(limit=20, seconds=60)
def refresh(payment: str):
    doc = owned(payment)
    data = snapshot(payment)
    if data and data["leader"] != payment:
        return refresh(data["leader"])
    if doc.payment_gateway == "GDCPay" and state(doc) == "pending":
        from lms.lms.gdcpay import check_payment_status
        check_payment_status(doc.name)
    return detail(doc.name)


@frappe.whitelist()
def invoice(payment: str):
    data = detail(payment)
    from lms.lms.invoice_template import pdf, invoice_number
    frappe.local.response.filecontent = pdf(data)
    frappe.local.response.filename = invoice_number(frappe.get_doc("LMS Payment", data["name"])) + ".pdf"
    frappe.local.response.type = "pdf"
    # GET PDF downloads must persist their one-time invoice number as well.
    frappe.db.commit()


@frappe.whitelist(methods=["POST"])
@rate_limit(limit=3, seconds=3600)
def email_invoice(payment: str):
    data = detail(payment)
    if not frappe.db.exists("Email Account", {"default_outgoing": 1, "enable_outgoing": 1}) and not frappe.conf.get("mail_login"):
        frappe.throw("Email pengiriman belum diatur. Invoice tetap bisa diunduh sebagai PDF.")
    invoice(payment)
    content = frappe.local.response.pop("filecontent")
    frappe.local.response.pop("type", None)
    filename = frappe.local.response.pop("filename", "invoice-" + data["name"] + ".pdf")
    from frappe.utils import escape_html
    frappe.sendmail(recipients=[data["buyer"]["email"]], subject="Invoice TramaVerse " + data["name"],
        message="Pembayaran Anda telah diterima. Invoice pesanan " + escape_html(data["name"]) + " terlampir.",
        attachments=[dict(fname=filename, fcontent=content)])
    return {"queued": True}
