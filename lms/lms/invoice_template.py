"""Shared A4 invoice renderer for participant download/email and authorized admin use."""
import base64
from decimal import Decimal
from pathlib import Path

import frappe
from frappe.utils import flt, get_datetime

MONTHS = ("Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember")


def indonesian_date(value, time=False):
    if not value:
        return "—"
    from zoneinfo import ZoneInfo
    from frappe.utils import get_system_timezone
    date = get_datetime(value)
    if date.tzinfo is None:
        date = date.replace(tzinfo=ZoneInfo(get_system_timezone()))
    date = date.astimezone(ZoneInfo("Asia/Jakarta"))
    label = f"{date.day} {MONTHS[date.month-1]} {date.year}"
    return label + date.strftime(", %H.%M WIB") if time else label


def rupiah(value):
    return "Rp" + f"{Decimal(str(value or 0)):,.0f}".replace(",", ".")


def spelled(value):
    n = int(Decimal(str(value or 0)))
    units = ("nol", "satu", "dua", "tiga", "empat", "lima", "enam", "tujuh", "delapan", "sembilan", "sepuluh", "sebelas")
    if n < 12:
        return units[n]
    if n < 20:
        return spelled(n-10) + " belas"
    if n < 100:
        return spelled(n//10) + " puluh" + (" " + spelled(n%10) if n%10 else "")
    if n < 200:
        return "seratus" + (" " + spelled(n-100) if n > 100 else "")
    if n < 1000:
        return spelled(n//100) + " ratus" + (" " + spelled(n%100) if n%100 else "")
    if n < 2000:
        return "seribu" + (" " + spelled(n-1000) if n > 1000 else "")
    for size, label in ((10**12, "triliun"), (10**9, "miliar"), (10**6, "juta"), (1000, "ribu")):
        if n >= size:
            return spelled(n//size) + " " + label + (" " + spelled(n%size) if n%size else "")


def embedded(relative, mime):
    path = Path(frappe.get_app_path("lms", "public", relative))
    return "data:" + mime + ";base64," + base64.b64encode(path.read_bytes()).decode()


def invoice_number(doc):
    """Assign once, under a payment lock, for identical participant/admin/email PDFs."""
    key = "invoice:" + doc.name
    frappe.db.sql("select name from `tabLMS Payment` where name=%s for update", doc.name)
    value = frappe.db.get_value("DefaultValue", {"parent": "__tv_invoice", "defkey": key}, "defvalue")
    if not value:
        from frappe.model.naming import make_autoname
        value = make_autoname(f"INV-{get_datetime(doc.creation).year}-.####")
        frappe.defaults.set_default(key, value, "__tv_invoice")
    return value


def context(data):
    """Use actual payment and course data, never the example's names or amounts."""
    free = flt(data["total"]) == 0
    doc = frappe.get_doc("LMS Payment", data["name"])
    from lms.lms.participant_orders import snapshot
    group = snapshot(doc.name) or {}
    paid_at = group.get("paid_at") or data["modified"]
    invoice = invoice_number(doc)
    order_id = "ORD-" + invoice[4:]
    items = []
    for item in data["items"]:
        modules = item.get("modules") or frappe.db.count("Course Chapter", {"course": item["name"]})
        notes = ["Kelas gratis" if free else "Kelas online", "akses selamanya"]
        if modules:
            notes.append(f"{modules} modul")
        # Do not promise labs, quizzes or certificates absent from the actual course.
        if frappe.db.exists("LMS Quiz", {"course": item["name"]}):
            notes.append("kuis")
        if frappe.db.exists("LMS Assignment", {"course": item["name"]}):
            notes.append("tugas praktik")
        if frappe.db.get_value("LMS Course", item["name"], "enable_certification"):
            notes.append("sertifikat")
        price = flt(item.get("original", item["amount"]))
        items.append(dict(title=item["title"], description=" · ".join(notes), price=rupiah(price)))
    method = "Tanpa pembayaran (kelas gratis)" if free else "GDCPay"
    if not free and doc.payment_gateway == "GDCPay":
        method += " · " + ("QRIS" if doc.payment_channel == "QRIS" else "Virtual Account" if doc.payment_channel == "VA" else "Pembayaran online")
    elif not free and doc.payment_gateway != "GDCPay":
        method = "Pembayaran terdahulu"
    return dict(logo=embedded("landing/catalog-header/logo.png", "image/png"),
        font=embedded("course-card/fonts/Poppins-Regular.ttf", "font/ttf"),
        medium=embedded("course-card/fonts/Poppins-Medium.ttf", "font/ttf"),
        bold=embedded("course-card/fonts/Poppins-SemiBold.ttf", "font/ttf"),
        invoice=invoice, order_id=order_id, buyer=data["buyer"], items=items,
        issue_date=indonesian_date(data["creation"]), paid_date=indonesian_date(paid_at, True),
        stamp_date=indonesian_date(paid_at).upper(), status="FREE" if free else "PAID", free=free,
        total=rupiah(data["total"]), subtotal=rupiah(data["subtotal"]), discount=rupiah(data["discount"]),
        coupon=data.get("coupon") or "", reference=data.get("reference") or "—", method=method,
        words=(spelled(data["total"]) + " rupiah").capitalize())


def render_html(data):
    return frappe.render_template("templates/includes/tramaverse_invoice.html", context(data))


def pdf(data):
    from frappe.utils.pdf import get_pdf
    if data["status"] != "paid":
        frappe.throw("Invoice tersedia setelah pembayaran diterima.")
    return get_pdf(render_html(data), {"page-size": "A4", "orientation": "Portrait",
        "margin-top": "0", "margin-bottom": "0", "margin-left": "0", "margin-right": "0"})
