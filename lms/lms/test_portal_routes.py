"""Regression checks for role-independent participant entry points."""
from unittest.mock import patch

import frappe


def create_local_demo_admins():
    """Explicit local-only setup; never reset an existing account."""
    assert frappe.local.site == 'localhost'
    from lms.lms.access import save_admin
    frappe.set_user('Administrator')
    created=[]
    for email,name,area,role,password in (
        ('admin.lms.demo@example.com','Admin LMS Demo','lms','Super Admin LMS','LmsDemo!2026'),
        ('admin.cms.demo@example.com','Admin CMS Demo','cms','Super Admin CMS','CmsDemo!2026'),
    ):
        if not frappe.db.exists('User',email):
            save_admin({'email':email,'name':name,'roles':[role],'password':password,'enabled':1},area)
            created.append(email)
    frappe.db.commit()
    return {'created':created}


def run_checks():
    from lms.lms.portals import admin_target
    from lms.lms.user import sign_up
    previous = frappe.session.user
    try:
        frappe.set_user('Administrator')
        for path in ('', 'dashboard', 'courses', 'courses/keamanan-siber-dasar'):
            for args in ({}, {'catalog': '1'}, {'login': '1'}, {'signup': '1'}):
                assert admin_target(path, args) is None, (path, args)
        assert '/lms/user/administrator?' in admin_target('admin', {})
        email = 'portal-regression-learner@example.invalid'
        assert not frappe.db.exists('User', email)
        # Even a misconfigured portal default must not grant administrative roles.
        with patch('lms.lms.user.is_signup_disabled', return_value=False), patch('lms.lms.user.set_country_from_ip'):
            result = sign_up(email, 'Portal regression', True, '', 'PortalTest!2026')
        assert result[0] == 1
        from lms.lms.access import is_staff
        assert 'LMS Student' in frappe.get_roles(email)
        assert not is_staff(email)
        frappe.set_user(email)
        assert admin_target('courses', {'catalog': '1'}) is None
        return {'public_routes_stay_public': True, 'admin_route_retained': True, 'signup_student_only': True}
    finally:
        frappe.db.rollback()
        frappe.set_user(previous)
