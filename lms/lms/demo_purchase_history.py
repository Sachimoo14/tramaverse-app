"""Explicit local example: record an existing free demo enrollment, never a paid gateway receipt."""
import frappe


def create_for_local_admin():
    return create("admin@tramaverse.local")


def create(user: str = "peserta.demo@example.com"):
    if frappe.local.site != "localhost":
        frappe.throw("Contoh riwayat hanya untuk localhost.")
    if user not in ("peserta.demo@example.com", "admin@tramaverse.local"):
        frappe.throw("Akun ini bukan akun contoh lokal.")
    course = "demo-cyber-security-modul-kuis-dan-praktik"
    previous = frappe.session.user
    try:
        frappe.set_user(user)
        enrollment = frappe.db.get_value("LMS Enrollment", {"member": user, "course": course}, ["name", "progress"], as_dict=True)
        if not enrollment:
            frappe.throw("Contoh ini memerlukan akses kelas demo yang sudah ada.")
        details = frappe.db.get_value("LMS Course", course, ["title", "paid_course", "course_price"], as_dict=True)
        if details.paid_course and details.course_price:
            frappe.throw("Kelas berbayar tidak boleh dicatat sebagai pembelian gratis.")
        payment = frappe.db.get_value("LMS Payment", {"member": user, "payment_for_document_type": "LMS Course",
            "payment_for_document": course, "payment_for_certificate": 0, "payment_received": 1}, "name")
        if not payment:
            source = "Contoh Enrollment Gratis"
            if not frappe.db.exists("LMS Source", source):
                frappe.get_doc(dict(doctype="LMS Source", source=source)).insert(ignore_permissions=True, ignore_if_duplicate=True)
            from lms.lms.payments import record_payment
            name = frappe.db.get_value("User", user, "full_name")
            row = record_payment(frappe._dict(billing_name=name, address_line1="Kelas demo gratis", city="Online",
                country="Indonesia", source=source, member_consent=1), "LMS Course", course, 0, 0, "IDR")
            payment = row.name
            frappe.db.set_value("LMS Payment", payment, dict(payment_received=1, payment_gateway="Free",
                payment_channel="FREE", gateway_status="PAID"))
            # Keep the existing enrollment and its progress untouched.
            frappe.db.commit()
        from lms.lms.participant_orders import history
        result = history(search=payment)
        assert result["total"] == 1 and result["items"][0]["total"] == 0
        assert frappe.db.get_value("LMS Enrollment", enrollment.name, "progress") == enrollment.progress
        return dict(user=user, course=details.title, payment=payment, amount=0, status="paid", url="/lms/riwayat-pembelian")
    except Exception:
        frappe.db.rollback()
        raise
    finally:
        frappe.set_user(previous)
