"""Temporary notification fixtures for local participant UI checks."""
import frappe


def seed(email, count=14):
    assert frappe.local.site == 'localhost' and email.startswith('csrf-nav-check-')
    frappe.set_user('Administrator')
    count = max(1, min(100, int(count)))
    for i in range(count):
        subject = ['Video edukasi baru', 'Lanjutkan course', 'Promo spesial', 'Sertifikat berhasil diterbitkan'][i % 4]
        frappe.get_doc({'doctype':'Notification Log','for_user':email,'from_user':'Administrator','subject':f'{subject} {i+1}', 'email_content':'<p>Detail notifikasi untuk pengujian akun sementara.</p>', 'type':'Alert', 'read':int(i < count - 10)}).insert(ignore_permissions=True)
    frappe.db.commit()
    return {'count':count}


def cleanup(email):
    assert frappe.local.site == 'localhost' and email.startswith('csrf-nav-check-')
    frappe.db.delete('Notification Log', {'for_user':email})
    frappe.db.commit()
    return {'cleaned':True}
