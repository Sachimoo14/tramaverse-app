import frappe
from lms.lms.access import is_staff

no_cache = 1


def get_context(context):
	context.no_cache = 1
	if not is_staff(area="cms"):
		frappe.local.flags.redirect_location = "/cms-login"
		raise frappe.Redirect(302)

sitemap = 0
