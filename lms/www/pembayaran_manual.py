import frappe
from frappe.utils import format_datetime

no_cache = 1
sitemap = 0


def rupiah(value):
	return "Rp " + "{:,.0f}".format(float(value or 0)).replace(",", ".")


def get_context(context):
	context.no_cache = 1
	if frappe.session.user == "Guest":
		frappe.local.flags.redirect_location = "/masuk"
		raise frappe.Redirect(302)
	from lms.lms.manual_payment import order_view

	order = frappe.form_dict.get("order")
	try:
		view = order_view(order)
	except (frappe.DoesNotExistError, frappe.PermissionError) as error:
		context.error = str(error) or "Pesanan tidak ditemukan."
		context.order = None
		return context
	context.error = None
	context.order = view
	context.total_text = rupiah(view.total)
	context.transfer_text = rupiah(view.transfer_amount)
	context.transfer_digits = str(int(round(view.transfer_amount)))
	context.expires_text = format_datetime(view.expires, "dd-MM-yyyy HH:mm") if view.expires else ""
	context.course_url = "/lms/courses/" + view.course if view.doctype == "LMS Course" else "/lms/dashboard"
	context.csrf_token = frappe.sessions.get_csrf_token()
	context.title = "Pembayaran transfer bank"
	return context
