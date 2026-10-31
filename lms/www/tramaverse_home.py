import frappe


def get_context(context):
	"""Send the public site root to the TRAMAVERSE landing page."""
	context.no_cache = 1
	frappe.local.flags.redirect_location = "/lms/courses"
	raise frappe.Redirect
