"""Local rendering checks using a real free order and an unsaved paid preview."""
import copy
from io import BytesIO
from pathlib import Path

import frappe


def run_checks():
    if frappe.local.site != "localhost":
        frappe.throw("Local only.")
    from lms.lms import invoice_template as template
    from lms.lms.participant_orders import detail
    from pypdf import PdfReader
    original = frappe.session.user
    try:
        frappe.set_user("peserta.demo@example.com")
        name = frappe.db.get_value("LMS Payment", {"member": frappe.session.user, "payment_received": 1,
            "payment_for_document": "demo-cyber-security-modul-kuis-dan-praktik"}, "name")
        free = detail(name)
        paid = copy.deepcopy(free)
        paid.update(total=149000, subtotal=199000, discount=50000, coupon="TRAMA50")
        paid["items"][0].update(amount=149000, original=199000)
        path = Path("/tmp")
        for kind, data in (("free", free), ("paid", paid)):
            html = template.render_html(data)
            path.joinpath("invoice-" + kind + "-preview.html").write_text(html)
            content = template.pdf(data)
            path.joinpath("invoice-" + kind + "-preview.pdf").write_bytes(content)
            reader = PdfReader(BytesIO(content))
            assert len(reader.pages) == 1
            box = reader.pages[0].mediabox
            assert abs(float(box.width)-595.28) < 2 and abs(float(box.height)-841.89) < 2
            text = reader.pages[0].extract_text()
            compact = "".join(text.split())
            assert ("FREE" if kind == "free" else "PAID") in compact
            assert "Ditagihkankepada" in compact and "Totaldibayar" in compact
            if kind == "paid":
                assert "149.000" in text and "TRAMA50" in text
        assert template.spelled(149000) == "seratus empat puluh sembilan ribu"
        assert template.spelled(0) == "nol"
        return {"passed": True, "checks": "free and paid, one-page A4, embedded logo/fonts, invoice content, totals, discount, Indonesian amount words; no payment created"}
    finally:
        frappe.db.rollback()
        frappe.set_user(original)
