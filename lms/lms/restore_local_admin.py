"""Explicit local restoration of the owner's full LMS administrator access."""
import frappe


def run():
    if frappe.local.site != 'localhost':
        frappe.throw('Pemulihan ini hanya untuk localhost.')
    from lms.lms.admin_roles import role_by, save_account
    from lms.lms.access import policy
    email='admin@tramaverse.local'
    if not frappe.db.exists('User',email): frappe.throw('Akun admin lokal tidak ditemukan.')
    previous=frappe.session.user
    try:
        frappe.set_user('Administrator')
        role=role_by('role','Super Admin LMS')
        save_account({'email':email,'role':role['key'],'enabled':1,'courses':[]})
        modules=[m for m,p in policy(email).items() if 'view' in p.get('actions',[])]
        assert all(m in modules for m in ('certificates','settings','sales','finance','content','admins','audit'))
        frappe.db.commit()
        return {'user':email,'role':'Super Admin LMS','menus':modules,'password_unchanged':True}
    except Exception:
        frappe.db.rollback()
        raise
    finally:
        frappe.set_user(previous)
