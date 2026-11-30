from urllib.parse import urlsplit

import frappe
from lms.lms.portals import is_admin

no_cache = 1


def get_context(context):
    context.no_cache = 1
    target = str(frappe.form_dict.get("next") or "/lms/user/administrator")
    if target == '/cms':
        frappe.local.flags.redirect_location='/cms-login'
        raise frappe.Redirect(302)
    parsed = urlsplit(target)
    if parsed.scheme or parsed.netloc or parsed.path not in {"/admin-studio", "/lms/user/administrator", "/student-preview", "/cms"}:
        target = "/admin-studio"
    from lms.lms.access import is_staff
    if is_staff(area="cms" if target == "/cms" else "lms"):
        frappe.local.flags.redirect_location = target
        raise frappe.Redirect(302)
    context.admin_target = target
    context.login_area='lms'
    context.login_title='Admin LMS'
    context.current_account = frappe.session.user if frappe.session.user != "Guest" else ""
    context.current_role = "Moderator" if "Moderator" in frappe.get_roles() else "Course Creator" if "Course Creator" in frappe.get_roles() else "Peserta"
    context.csrf_token = frappe.sessions.get_csrf_token()

sitemap = 0
