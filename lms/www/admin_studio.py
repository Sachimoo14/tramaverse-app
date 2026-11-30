import frappe
from urllib.parse import urlencode
from lms.lms.portals import is_admin

no_cache = 1

def get_context(context):
    context.no_cache = 1
    if not is_admin():
        allowed = {key:frappe.form_dict[key] for key in ("section","course","lesson","lessonIndex","quiz") if frappe.form_dict.get(key)}
        target = "/admin-studio" + ("?" + urlencode(allowed) if allowed else "")
        frappe.local.flags.redirect_location = "/admin-login?" + urlencode({"next":target})
        raise frappe.Redirect(302)
    if getattr(frappe.local, "request", None) and frappe.request.path == "/admin-studio":
        allowed = {key:frappe.form_dict[key] for key in ("section","course","lesson","lessonIndex","quiz") if frappe.form_dict.get(key)}
        frappe.local.flags.redirect_location = "/lms/user/administrator" + ("?" + urlencode(allowed) if allowed else "")
        raise frappe.Redirect(302)
    context.selected_lesson = frappe.form_dict.get("lesson") or ""
    if not context.selected_lesson and frappe.form_dict.get("course") and frappe.form_dict.get("lessonIndex"):
        from lms.lms.portals import lesson_from_index
        context.selected_lesson = lesson_from_index(frappe.form_dict.course, frappe.form_dict.lessonIndex) or ""

sitemap = 0
