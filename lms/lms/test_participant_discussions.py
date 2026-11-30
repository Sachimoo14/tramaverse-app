"""Transactional integration checks for participant private support conversations."""
import frappe


def run_checks():
    from lms.lms import participant_discussions as api
    from lms.lms.access import native_has_permission, native_query
    from lms.lms.utils import get_discussion_topics, get_discussion_replies
    original = frappe.session.user
    try:
        user = "peserta.demo@example.com"
        enrollment = frappe.get_all("LMS Enrollment", {"member": user}, pluck="course")
        assert enrollment, "Demo participant must have an enrolled course"
        frappe.set_user(user)
        from lms.lms.learning_path import course_path
        lesson = next(node["lesson"] for course in enrollment for node in course_path(course) if node["kind"] == "material" and not node["locked"])
        from unittest.mock import patch
        with patch("frappe.publish_realtime") as realtime:
            created = api.create("material", "Uji diskusi privat", "Bagaimana prinsip kerahasiaan diterapkan?", lesson=lesson)
        assert not any((call.kwargs.get("event") or (call.args[0] if call.args else "")) in ("publish_message", "update_message") for call in realtime.call_args_list)
        name = created["name"]
        view = api.conversation(name)
        assert view["kind"] == "material" and view["status"] == "waiting"
        assert len(view["messages"]) == 1 and view["context"]["lesson"] == lesson
        assert frappe.get_doc("Discussion Reply", view["messages"][0]["name"]).__class__.__name__ == "PrivateSupportReply"
        assert any(row["name"] == name for row in api.inbox())
        topic = frappe.get_doc("Discussion Topic", name)
        assert native_has_permission(topic, user=user)
        frappe.set_user("Guest")
        try:
            api.conversation(name)
            raise AssertionError("Guest was allowed")
        except frappe.PermissionError:
            pass
        assert not native_has_permission(topic, user="Guest")
        # Another participant must not read the document or bypass the new UI using legacy APIs.
        other = "support-privacy-test@example.invalid"
        frappe.set_user(other)
        assert not api.permitted(topic)
        assert not native_has_permission(topic, user=other)
        assert not any(row.name == name for row in get_discussion_topics("Course Lesson", lesson))
        try:
            get_discussion_replies(name)
            raise AssertionError("Peer read private replies")
        except frappe.PermissionError:
            pass
        assert name not in native_query("Discussion Topic", other)
        frappe.set_user("admin.lms.demo@example.com")
        assert api.permitted(topic, action="edit"), "Admin discussion permission missing"
        api.reply(name, "Gunakan hak akses minimum.")
        frappe.set_user(user)
        assert api.conversation(name)["status"] == "replied"
        assert next(row for row in api.inbox() if row["name"] == name)["unread"]
        api.mark_read(name)
        assert not next(row for row in api.inbox() if row["name"] == name)["unread"]
        api.set_closed(name, 1)
        assert api.conversation(name)["status"] == "closed"
        try:
            api.reply(name, "Tidak boleh terkirim saat selesai")
            raise AssertionError("Closed conversation accepted a reply")
        except frappe.ValidationError:
            pass
        api.set_closed(name, 0)
        api.reply(name, "Terima kasih.")
        assert api.conversation(name)["status"] == "waiting"
        general = api.create("error", "Masalah akun", "Tidak dapat mengganti avatar", area="Akun", device="Test browser")
        assert api.conversation(general["name"])["device"] == "Test browser"
        from lms.lms.admin_panel_data import project_threads
        frappe.set_user("admin.lms.demo@example.com")
        projected = project_threads({}, {lesson: (enrollment[0], lesson)})
        posts = next(row["posts"] for row in projected if row["id"] == user)
        assert general["name"] in posts and "Laporan error" in posts[general["name"]]["text"]
        from lms.lms.admin_panel import write_record
        write_record("threads/admin.lms.demo@example.com", {"posts": {"support-integration-reply": {
            "parent": {"uid": user, "pid": general["name"]}, "text": "Balasan melalui panel admin yang sudah ada.",
            "courseId": "", "lessonId": ""}}}, mode="update")
        frappe.set_user(user)
        assert api.conversation(general["name"])["status"] == "replied"
        feedback = api.create("feedback", "Saran materi", "Tambahkan contoh kasus", rating=4)
        assert api.conversation(feedback["name"])["rating"] == 4
        try:
            api.create("feedback", "Nilai salah", "Detail", rating=8)
            raise AssertionError("Invalid rating accepted")
        except frappe.ValidationError:
            pass
        return {"passed": True, "checks": ["native topics and replies", "private owner/admin access", "legacy API isolation", "no public realtime broadcast", "existing admin panel reply", "read status", "close/reopen", "general error", "feedback rating"]}
    finally:
        frappe.db.rollback()
        frappe.set_user(original)


def cleanup_browser_checks():
    """Remove only records created by the named browser test, never participant content."""
    names = frappe.get_all("Discussion Topic", {"owner": "peserta.demo@example.com", "title": ["like", "[Support browser test]%"]}, pluck="name")
    for name in names:
        for file in frappe.get_all("File", {"attached_to_doctype": "Discussion Topic", "attached_to_name": name, "owner": "peserta.demo@example.com"}, pluck="name"):
            frappe.delete_doc("File", file, ignore_permissions=True)
        frappe.db.delete("Notification Log", {"document_type": "Discussion Topic", "document_name": name})
        frappe.db.delete("Discussion Reply", {"topic": name})
        frappe.db.delete("DefaultValue", {"parent": "__tv_discussion", "defkey": name})
        frappe.db.delete("Discussion Topic", {"name": name})
    return {"removed_test_conversations": len(names)}
