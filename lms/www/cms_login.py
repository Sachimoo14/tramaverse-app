import frappe
from lms.lms.access import is_staff

no_cache=1
sitemap=0

def get_context(context):
    if is_staff(area='cms'):
        frappe.local.flags.redirect_location='/cms'
        raise frappe.Redirect(302)
    context.login_area='cms'
    context.login_title='Website CMS'
    context.admin_target='/cms'
    context.current_account=frappe.session.user if frappe.session.user!='Guest' else ''
    context.current_role=''
    context.csrf_token=frappe.sessions.get_csrf_token()
