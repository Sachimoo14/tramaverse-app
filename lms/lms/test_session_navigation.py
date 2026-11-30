"""Local browser fixture for stale-token navigation. No participant data is modified."""
import frappe


def prepare():
    assert frappe.local.site == 'localhost'
    frappe.set_user('Administrator')
    email = 'csrf-nav-check-'+frappe.generate_hash(length=10)+'@example.com'
    password = 'CsrfNav!2026'
    frappe.get_doc({'doctype':'User','email':email,'first_name':'Navigation Check',
                    'user_type':'Website User','send_welcome_email':0,'new_password':password,
                    'roles':[{'role':'LMS Student'}]}).insert(ignore_permissions=True)
    frappe.get_doc({'doctype':'LMS Enrollment','member':email,
                    'course':'demo-cyber-security-modul-kuis-dan-praktik'}).insert(ignore_permissions=True)
    frappe.db.commit()
    return {'email':email,'password':password}


def cleanup(email):
    assert frappe.local.site == 'localhost' and email.startswith('csrf-nav-check-') and email.endswith('@example.com')
    frappe.set_user('Administrator')
    for doctype in ('LMS Course Progress','LMS Enrollment'):
        frappe.db.delete(doctype, {'member':email})
    frappe.db.delete('DefaultValue', {'parent':email})
    if frappe.db.exists('User', email):
        frappe.delete_doc('User', email, force=True, ignore_permissions=True)
    frappe.db.commit()
    return {'cleaned':True}
