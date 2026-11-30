from urllib.parse import quote, urlencode

import frappe
from lms.lms.utils import get_lms_route

no_cache = 1


def get_context(context):
    context.no_cache = 1
    if frappe.session.user == "Guest":
        frappe.local.flags.redirect_location = "/login?redirect-to=/student-preview"
        raise frappe.Redirect(302)
    from lms.lms.access import is_staff, can
    if not is_staff(area="lms"):
        frappe.throw("Pratinjau siswa hanya untuk Admin LMS.", frappe.PermissionError)
    course = frappe.form_dict.get("course")
    news = frappe.form_dict.get("news")
    path = "dashboard"
    if news:
        from lms.lms.access import require
        require('content', 'view', news)
        if not frappe.db.exists("LMS News Event", news):
            frappe.throw("Konten tidak ditemukan.", frappe.DoesNotExistError)
        path = "news-events/" + quote(news, safe="")
    elif course:
        if not frappe.db.exists("LMS Course", course):
            frappe.throw("Course tidak ditemukan.", frappe.DoesNotExistError)
        if not (can("courses", "view", course) or can("lessons", "view", course=course)):
            frappe.throw("Course di luar penugasan Anda.", frappe.PermissionError)
        path = "courses/" + quote(course, safe="")
        if frappe.form_dict.get("lesson"):
            from lms.lms.utils import get_course_outline
            found = False
            for chapter_index, chapter in enumerate(get_course_outline(course), 1):
                for lesson_index, lesson in enumerate(chapter.lessons, 1):
                    if lesson.name == frappe.form_dict.lesson:
                        path += "/learn/" + str(chapter_index) + "-" + str(lesson_index)
                        found = True
                        break
                if found:
                    break
            if not found:
                frappe.throw("Lesson tidak ditemukan dalam course ini.", frappe.DoesNotExistError)
    elif frappe.form_dict.get("catalog") == "1":
        path = "courses"
    context.preview_url = get_lms_route(path) + "?" + urlencode({"preview": "1", "studentPreview": "1", **({"catalog": "1"} if path == "courses" else {}), **({"contentPreview": "1"} if news else {})})

sitemap = 0
