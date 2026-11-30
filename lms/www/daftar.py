import frappe
no_cache=1
sitemap=0
def get_context(context):
    frappe.local.flags.redirect_location='/lms/courses?signup=1&website=1&preview=1'
    raise frappe.Redirect(302)
