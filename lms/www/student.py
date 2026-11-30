import frappe
from lms.lms.utils import get_lms_route

no_cache = 1


def get_context(context):
    context.no_cache = 1
    if frappe.session.user == "Guest":
        target = "/masuk"
    else:
        target = get_lms_route("dashboard")
    frappe.local.flags.redirect_location = target
    raise frappe.Redirect(302)

sitemap = 0
