"""Read-only checks for the participant dashboard's native-data projection."""
import frappe


def run_checks():
    from lms.lms.participant_dashboard import get_dashboard
    from lms.lms.learning_path import course_path
    previous = frappe.session.user
    try:
        frappe.set_user('peserta.demo@example.com')
        data = get_dashboard()
        enrollments = set(frappe.get_all('LMS Enrollment', {'member': frappe.session.user}, pluck='course'))
        assert all(course.name in enrollments for course in data['courses'])
        assert not any(course.name in enrollments for course in data['recommendations'])
        for course in data['courses']:
            remaining = [node for node in course_path(course.name) if not node['complete']]
            assert course.remaining_items == len(remaining)
            step = next((node for node in remaining if not node['locked']), None)
            if step:
                assert course.next_lesson_title == step['title']
                assert course.activity_block == step.get('block_id')
                assert f"{course.route['chapterNumber']}-{course.route['lessonNumber']}" == step['number']
        expected = sum(node['kind'] != 'material' and not node['complete'] for course in data['courses'] for node in course_path(course.name))
        assert len(data['pending']) == expected
        frappe.set_user('Guest')
        try:
            get_dashboard()
            raise AssertionError('Guest dashboard should be denied')
        except frappe.PermissionError:
            pass
        return {'passed': True, 'courses': len(data['courses']), 'pending': expected, 'checks': 'session isolation, native sequence, recommendation exclusions, guest denial'}
    finally:
        frappe.set_user(previous)
