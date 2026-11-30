import frappe

no_cache = 1


def get_context(context):
    from lms.lms.admin_certificates import verification
    context.award = verification(str(frappe.form_dict.get('name') or ''), str(frappe.form_dict.get('token') or ''))
    context.title = 'Verifikasi Sertifikat TramaVerse'
