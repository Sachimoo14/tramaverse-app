"""Rollback checks for participant notification history and saved preferences."""
import frappe


def run_checks():
    from lms.lms.participant_notifications import get_history, get_preferences, save_preferences, category_for
    previous = frappe.session.user
    try:
        frappe.set_user('peserta.demo@example.com')
        data = get_history()
        assert data['counts']['all'] == frappe.db.count('Notification Log', {'for_user':frappe.session.user})
        assert data['counts']['unread'] == frappe.db.count('Notification Log', {'for_user':frappe.session.user,'read':0})
        own = set(frappe.get_all('Notification Log', {'for_user':frappe.session.user}, pluck='name'))
        assert all(row.name in own for row in data['items'])
        for name, subject in [('Security','Login perangkat baru'),('Reminder','Pengingat deadline kuis'),('Success','Sertifikat diterbitkan'),('Promotion','Promo webinar'),('Learning','Lanjutkan course'),('Info','Video edukasi baru')]:
            assert category_for({'subject':subject}) == name
        before = get_preferences()
        data = {**before, 'email':not before['email'], 'categories':{**before['categories'],'Promotion':False,'Security':False}}
        result = save_preferences(data)
        assert result['categories']['Security'] is True
        assert result['categories']['Promotion'] is False
        assert result['email'] != before['email']
        assert get_preferences() == result
        frappe.set_user('Guest')
        try:
            get_history()
            raise AssertionError('Guest must not access history')
        except frappe.PermissionError:
            pass
        return {'passed':True,'checks':'own-account data, unread counts, six categories, preference persistence, mandatory security, native email settings, guest denial'}
    finally:
        frappe.db.rollback()
        frappe.set_user(previous)
