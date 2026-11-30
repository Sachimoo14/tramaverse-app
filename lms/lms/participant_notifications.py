"""Participant notification history and preferences, bound to the current session."""
import json
import re

import frappe
from frappe.utils import cint, getdate, strip_html

CATEGORIES = ('Info', 'Learning', 'Promotion', 'Success', 'Reminder', 'Security')
PREFERENCE_KEY = 'tramaverse_notification_preferences'


def _member():
    if frappe.session.user == 'Guest':
        frappe.throw('Silakan masuk untuk melihat notifikasi.', frappe.PermissionError)
    return frappe.session.user


def category_for(row):
    if row.get('type') in CATEGORIES:
        return row['type']
    text = ' '.join(str(row.get(key) or '') for key in ('subject', 'type', 'document_type', 'link')).lower()
    for category, pattern in (
        ('Security', r'keamanan akun|login|perubahan password|password diubah|kata sandi diubah|mencurigakan|perangkat baru'),
        ('Reminder', r'reminder|pengingat|deadline|batas waktu|akan berakhir|tertunda'),
        ('Success', r'success|berhasil|sertifikat|certificate|lulus|pembayaran diterima|course selesai'),
        ('Promotion', r'promotion|promo|diskon|voucher|webinar|workshop|event'),
        ('Learning', r'learning|course|kelas|lesson|quiz|kuis|belajar|tugas|assignment|lab task'),
    ):
        if re.search(pattern, text):
            return category
    return 'Info'


@frappe.whitelist()
def get_history(tab: str='all', category: str='all', start: int=0, limit: int=30):
    member = _member()
    if tab not in ('all', 'unread', 'read') or category not in ('all', *CATEGORIES):
        frappe.throw('Filter notifikasi tidak valid.')
    rows = frappe.get_all('Notification Log', filters={'for_user': member}, fields=[
        'name', 'subject', 'email_content', 'link', 'read', 'creation', 'type', 'document_type',
    ], order_by='creation desc, name desc', limit_page_length=0)
    counts = {'all': len(rows), 'unread': sum(not row.read for row in rows), 'read': sum(bool(row.read) for row in rows)}
    for row in rows:
        row.category = category_for(row)
        row.title = strip_html(row.subject or '').strip()
        row.summary = strip_html(row.email_content or '').strip()
        row.date = str(getdate(row.creation))
        row.action_label = ('Unduh sertifikat' if 'sertifikat' in row.title.lower() or 'certificate' in row.title.lower()
                            else 'Tonton video' if 'video' in row.title.lower()
                            else {'Learning':'Lanjut belajar', 'Promotion':'Lihat promo', 'Reminder':'Lihat pengingat', 'Security':'Periksa aktivitas'}.get(row.category, 'Baca selengkapnya'))
        # Only route notification actions into the application, never arbitrary schemes.
        if not str(row.link or '').startswith(('/lms/', '/student/', '/courses/', '/sertifikat')):
            row.link = ''
    filtered = [row for row in rows if (category == 'all' or row.category == category)
                and (tab == 'all' or bool(row.read) == (tab == 'read'))]
    start, limit = max(0, cint(start)), max(1, min(50, cint(limit)))
    return {'items': filtered[start:start+limit], 'total': len(filtered), 'counts': counts, 'tab': tab, 'category': category}


@frappe.whitelist()
def get_preferences():
    member = _member()
    stored = frappe.db.get_value('DefaultValue', {'parent': member, 'defkey': PREFERENCE_KEY}, 'defvalue')
    try:
        saved = json.loads(stored or '{}')
    except (ValueError, TypeError):
        saved = {}
    email = frappe.db.get_value('Notification Settings', member, 'enable_email_notifications')
    return {'categories': {key: bool(saved.get('categories', {}).get(key, True)) for key in CATEGORIES} | {'Security': True},
            'email': True if email is None else bool(email), 'whatsapp': False,
            'browser': bool(saved.get('browser', True)),
            'quiet_start': _hour(saved.get('quiet_start'), '22:00'), 'quiet_end': _hour(saved.get('quiet_end'), '07:00'),
            'email_address': frappe.db.get_value('User', member, 'email') or member}


def _hour(value, fallback):
    # Quiet hours are whole hours stored as HH:00.
    return value if isinstance(value, str) and re.fullmatch(r'([01]\d|2[0-3]):00', value) else fallback


@frappe.whitelist(methods=['POST'])
def save_preferences(preferences: dict):
    member = _member()
    values = frappe.parse_json(preferences) if isinstance(preferences, str) else preferences
    if not isinstance(values, dict) or not isinstance(values.get('categories'), dict):
        frappe.throw('Pengaturan notifikasi tidak valid.')
    if values.get('whatsapp'):
        frappe.throw('Saluran WhatsApp belum dikonfigurasi.')
    for key in ('quiet_start', 'quiet_end'):
        if key in values and _hour(values[key], None) is None:
            frappe.throw('Jam tenang tidak valid.')
    data = {'categories': {key: bool(values['categories'].get(key, True)) for key in CATEGORIES} | {'Security': True},
            'browser': bool(values.get('browser', True)),
            'quiet_start': _hour(values.get('quiet_start'), '22:00'), 'quiet_end': _hour(values.get('quiet_end'), '07:00')}
    frappe.defaults.set_user_default(PREFERENCE_KEY, json.dumps(data))
    if frappe.db.exists('Notification Settings', member):
        settings = frappe.get_doc('Notification Settings', member)
    else:
        settings = frappe.get_doc({'doctype': 'Notification Settings', 'name': member, 'enabled': 1})
    settings.enable_email_notifications = int(bool(values.get('email')))
    settings.save(ignore_permissions=True)
    return get_preferences()
