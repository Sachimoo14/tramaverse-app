"""Local checkout integration checks; gateway is mocked and all writes roll back."""
from unittest.mock import patch
import frappe


def run_checks():
    if frappe.local.site != "localhost":
        frappe.throw("Local checks only.")
    from lms.lms import participant_orders as orders, gdcpay
    user = frappe.session.user
    calls = []
    try:
        frappe.set_user("peserta.demo@example.com")
        base = frappe.get_doc("LMS Course", frappe.get_all("LMS Course", limit_page_length=1, pluck="name")[0])
        names = []
        for i in range(2):
            course = frappe.copy_doc(base)
            course.name = "order-check-" + frappe.generate_hash(length=10)
            course.title = "Checkout integration check " + str(i)
            course.published = 1
            course.paid_course = 1
            course.currency = "IDR"
            course.course_price = 100000 + i*49000
            course.insert(ignore_permissions=True)
            names.append(course.name)
        def gateway(payment, details):
            calls.append(details["amount"])
            frappe.db.set_value("LMS Payment", payment.name, dict(payment_channel="VA", gateway_status="PENDING", gateway_va_number="TEST-ONLY"))
            return "/lms/gdcpay/" + payment.name
        with patch.object(gdcpay, "is_configured", return_value=True), patch.object(gdcpay, "get_available_payment_methods", return_value=["va"]), patch.object(gdcpay, "create_payment_redirect", side_effect=gateway):
            quote = orders.quote(names)
            assert quote["total"] > 0
            try:
                orders.checkout(names, dict(name="Test", email="test@example.com", phone="081234567890"), consent=0, method="va")
            except frappe.ValidationError:
                pass
            else:
                raise AssertionError("Consent required")
            args = dict(courses=names, buyer=dict(name="Order test", email="peserta.demo@example.com", phone="081234567890"), consent=1, method="va")
            name = orders.checkout(**args)["payment"]
            assert orders.checkout(**args)["payment"] == name
            assert len(calls) == 1
            data = orders.detail(name)
            assert len(data["items"]) == 2 and data["status"] == "pending"
            payment = frappe.get_doc("LMS Payment", name)
            assert orders.expected_total(payment) == quote["total"]
            assert gdcpay._authorized_payment(orders.snapshot(name)["payments"][1]).name == name
            orders.sync_gateway_state(payment, "FAILED")
            assert all(frappe.db.get_value("LMS Payment", p, "gateway_status") == "FAILED" for p in orders.snapshot(name)["payments"])
            orders.sync_gateway_state(payment, "PENDING")
            try:
                gdcpay._verify_paid_amount(payment, {"amount": {"value": "1.00", "currency": "IDR"}})
            except frappe.ValidationError:
                pass
            else:
                raise AssertionError("Wrong total must be rejected")
            gdcpay._verify_paid_amount(payment, {"amount": {"value": str(quote["total"]), "currency": "IDR"}})
            gdcpay._complete_payment(payment, {"referenceNo": "TEST-ONLY"})
            gdcpay._complete_payment(payment, {"referenceNo": "TEST-ONLY"})
            assert orders.detail(name)["status"] == "paid"
            group = orders.snapshot(name)
            assert sum(frappe.db.get_value("LMS Payment", p, "amount") for p in group["payments"]) == quote["total"]
            assert all(frappe.db.count("LMS Enrollment", {"member": frappe.session.user, "course": c}) == 1 for c in names)
            listing = orders.history(search=name)
            assert listing["total"] == 1 and listing["summary"]["courses"] == 2
            from lms.lms.invoice_template import pdf
            assert pdf(orders.detail(name)).startswith(b"%PDF"), "A real invoice PDF must be generated"
            frappe.set_user("Guest")
            try:
                orders.detail(name)
            except frappe.PermissionError:
                pass
            else:
                raise AssertionError("Guest cannot read billing data")
            frappe.set_user("admin.lms.demo@example.com")
            try:
                orders.detail(name)
            except frappe.PermissionError:
                pass
            else:
                raise AssertionError("Another account cannot read participant orders")
        return {"passed": True, "checks": "server quote, required consent, duplicate checkout, grouped native admin payments, amount verification, idempotent enrollments, grouped history, owner-only billing"}
    finally:
        frappe.db.rollback()
        frappe.set_user(user)
