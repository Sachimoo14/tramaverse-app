"""Explicit entry points for administration, learners and staff previews."""
from urllib.parse import urlencode, unquote

import frappe


def is_admin():
    from lms.lms.access import is_staff
    return is_staff(area="lms")


def lesson_from_index(course, index):
    from lms.lms.utils import get_course_outline
    try:
        chapter, lesson = [int(part) for part in str(index).split("-")]
        if chapter < 1 or lesson < 1:
            return None
        return get_course_outline(course)[chapter - 1].lessons[lesson - 1].name
    except (ValueError, IndexError, TypeError):
        return None


def admin_target(app_path, args):
    # Content staff used the legacy editor too. Route them through admin login
    # without granting System Manager or bypassing the studio's API permissions.
    staff = is_admin()
    if not staff or args.get("preview") == "1" or args.get("studentPreview") == "1":
        return None
    path = str(app_path or "").strip("/")
    # Public and learner routes must never be reinterpreted by the user's roles.
    sections = {"admin": "dashboard", "quizzes": "kuis", "assignments": "penilaian", "statistics": "dashboard"}
    query = {"section": sections[path]} if path in sections else None
    allowed = {"dashboard", "dashboard-peserta", "konten", "kursus", "editor", "lab", "kuis", "peserta", "penjualan", "diskusi", "penilaian", "pengaturan", "profil", "belajar", "sertifikat", "notifikasi", "admins", "permissions", "audit", "pricing", "videos", "enrollment", "keuangan", "home-content"}
    if path == "admin" or path.startswith("admin/"):
        section = path.split("/", 1)[1] if "/" in path else args.get("section", "dashboard")
        if section in allowed:
            query = {"section": section, **{key:args[key] for key in ("course","quiz","lesson","lessonIndex") if args.get(key)}}
    parts = path.split("/")
    if len(parts) == 2 and parts[0] == "courses" and (args.get('editLesson') or args.get('lessonMode') == 'edit'):
        course = unquote(parts[1])
        if frappe.db.exists("LMS Course", course):
            query = {"section": "editor", "course": course}
            lesson = lesson_from_index(course, args.get("editLesson")) if args.get("editLesson") else None
            if lesson:
                query["lesson"] = lesson
    if not query:
        return None
    target = "/lms/user/administrator?" + urlencode(query)
    return target if is_admin() else "/admin-login?" + urlencode({"next":target})


def redirect_legacy_admin(app_path):
    target = admin_target(app_path, frappe.form_dict)
    if target:
        frappe.local.flags.redirect_location = target
        raise frappe.Redirect(302)
