"""Private participant support conversations, backed by native topics and replies."""
import json
from pathlib import PurePosixPath
from zoneinfo import ZoneInfo

import frappe
from frappe.rate_limiter import rate_limit
from frappe.utils import escape_html, strip_html, now_datetime, cint

PARENT = "__tv_discussion"
KINDS = {"material": "Pertanyaan materi", "error": "Laporan error", "feedback": "Masukan"}


def metadata(name):
    value = frappe.db.get_value("DefaultValue", {"parent": PARENT, "defkey": name}, "defvalue")
    return json.loads(value) if value else {}


def save_metadata(name, value):
    frappe.defaults.set_default(name, json.dumps(value, default=str), PARENT)


def timestamp(value):
    from frappe.utils import get_datetime, get_system_timezone
    date = get_datetime(value)
    return date.replace(tzinfo=ZoneInfo(get_system_timezone())).isoformat() if date.tzinfo is None else date.isoformat()


def private_topic(topic):
    return topic.reference_doctype in ("Course Lesson", "User")


def topic_course(topic):
    return frappe.db.get_value("Course Lesson", topic.reference_docname, "course") if topic.reference_doctype == "Course Lesson" else None


def permitted(topic, user=None, action="view"):
    user = user or frappe.session.user
    if user == "Guest":
        return False
    if topic.owner == user:
        return True
    from lms.lms.access import can
    return can("discussion", action, course=topic_course(topic), owner=topic.owner, user=user)


def query_condition(doctype, user):
    # Applied to native list APIs too, so bypassing the new page cannot expose a peer's chat.
    from lms.lms.access import policy, record
    permission = policy(user).get("discussion") or {}
    if "view" in permission.get("actions", []) and permission.get("scope") == "all":
        return ""
    clauses = ["reference_doctype not in ('Course Lesson','User')", "owner=" + frappe.db.escape(user)]
    if "view" in permission.get("actions", []) and permission.get("scope") == "assigned":
        assignments = record("access/user/" + user)[1].get("assignments") or {}
        courses = set(assignments.get("courses", []))
        courses.update(frappe.get_all("Course Instructor", {"instructor": user, "parenttype": "LMS Course"}, pluck="parent"))
        if courses:
            values = ",".join(frappe.db.escape(course) for course in courses)
            clauses.append(f"(reference_doctype='Course Lesson' and reference_docname in (select name from `tabCourse Lesson` where course in ({values})))")
    allowed = " or ".join(clauses)
    if doctype == "Discussion Reply":
        return f"`tabDiscussion Reply`.topic in (select name from `tabDiscussion Topic` where {allowed})"
    # Qualify fields to avoid ambiguity in native permission joins.
    return "(" + allowed.replace("reference_doctype", "`tabDiscussion Topic`.reference_doctype").replace("reference_docname", "`tabDiscussion Topic`.reference_docname").replace("owner=", "`tabDiscussion Topic`.owner=") + ")"


def checked(name, action="view"):
    topic = frappe.get_doc("Discussion Topic", name)
    if not permitted(topic, action=action):
        frappe.throw("Percakapan hanya dapat dilihat oleh pengirim dan admin yang berwenang.", frappe.PermissionError)
    from lms.lms.admin_panel import hidden_discussions
    if name in hidden_discussions()[0]:
        frappe.throw("Percakapan tidak tersedia.", frappe.PermissionError)
    return topic


def authenticated():
    if frappe.session.user == "Guest":
        frappe.throw("Silakan masuk sebagai peserta.", frappe.PermissionError)


def context(lesson):
    if not lesson:
        return {}
    doc = frappe.get_doc("Course Lesson", lesson)
    from lms.lms.permissions import resolve_lesson_access
    from lms.lms.utils import get_membership, can_modify_course, get_lesson_index
    _, allowed = resolve_lesson_access(lesson)
    if not allowed or not (get_membership(doc.course) or can_modify_course(doc.course)):
        frappe.throw("Anda belum memiliki akses ke materi ini.", frappe.PermissionError)
    return lesson_snapshot(doc)


def lesson_snapshot(doc):
    from lms.lms.utils import get_lesson_index
    return {"lesson": doc.name, "lesson_title": doc.title, "course": doc.course,
            "course_title": frappe.db.get_value("LMS Course", doc.course, "title"),
            "module_title": frappe.db.get_value("Course Chapter", doc.chapter, "title") if doc.chapter else "",
            "lesson_index": get_lesson_index(doc.name)}


def summary(topic):
    meta = metadata(topic.name)
    from lms.lms.admin_panel import hidden_discussions
    replies = frappe.get_all("Discussion Reply", {"topic": topic.name}, ["name", "owner", "creation", "reply"], order_by="creation asc")
    hidden = hidden_discussions()[1]
    replies = [r for r in replies if r.name not in hidden]
    last = replies[-1] if replies else None
    last_staff = last and last.owner != topic.owner
    read_at = (meta.get("read_at") or {}).get(frappe.session.user, "")
    ctx = meta.get("context") or {}
    if not ctx and topic.reference_doctype == "Course Lesson" and frappe.db.exists("Course Lesson", topic.reference_docname):
        ctx = lesson_snapshot(frappe.get_doc("Course Lesson", topic.reference_docname))
    return {"name": topic.name, "title": topic.title, "kind": meta.get("kind", "material"),
            "status": "closed" if meta.get("closed") else "replied" if last_staff else "waiting",
            "modified": timestamp(last.creation if last else topic.creation), "creation": timestamp(topic.creation),
            "unread": bool(last and last.owner != frappe.session.user and str(last.creation) > read_at), "context": ctx,
            "owner": topic.owner, "participant_name": frappe.db.get_value("User", topic.owner, "full_name") or topic.owner,
            "is_demo": bool(meta.get("demo_example"))}


@frappe.whitelist()
def inbox(lesson: str | None = None):
    authenticated()
    filters = {"owner": frappe.session.user, "reference_doctype": ["in", ["Course Lesson", "User"]]}
    if lesson:
        context(lesson)
        filters.update(reference_doctype="Course Lesson", reference_docname=lesson)
    from lms.lms.admin_panel import hidden_discussions
    hidden = hidden_discussions()[0]
    topics = frappe.get_all("Discussion Topic", filters, ["name", "title", "owner", "creation", "reference_doctype", "reference_docname"], order_by="modified desc")
    result = [summary(row) for row in topics if row.name not in hidden]
    result.sort(key=lambda row: str(row["modified"]), reverse=True)
    return result


@frappe.whitelist()
def admin_inbox():
    authenticated()
    from lms.lms.access import policy
    if "view" not in (policy().get("discussion") or {}).get("actions", []):
        frappe.throw("Akses diskusi admin tidak diizinkan.", frappe.PermissionError)
    from lms.lms.admin_panel import hidden_discussions
    hidden = hidden_discussions()[0]
    topics = frappe.get_all("Discussion Topic", {"reference_doctype": ["in", ["Course Lesson", "User"]]},
        ["name", "title", "owner", "creation", "reference_doctype", "reference_docname"], order_by="modified desc")
    rows = [summary(topic) for topic in topics if topic.name not in hidden and permitted(topic)]
    rows.sort(key=lambda row: str(row["modified"]), reverse=True)
    return rows


@frappe.whitelist()
def materials():
    authenticated()
    from lms.lms.utils import get_membership
    from lms.lms.learning_path import course_path
    courses = [name for name in frappe.get_all("LMS Enrollment", {"member": frappe.session.user}, pluck="course") if get_membership(name)]
    if not courses:
        return []
    titles = {row.name: row.title for row in frappe.get_all("LMS Course", {"name": ["in", courses]}, ["name", "title"])}
    available = {node["lesson"] for course in courses for node in course_path(course) if not node["locked"]}
    chapters = {row.name: row.title for row in frappe.get_all("Course Chapter", {"course": ["in", courses]}, ["name", "title"])}
    return [{"name": row.name, "label": f"{titles.get(row.course, row.course)} · {chapters.get(row.chapter, '')} · {row.title}"}
            for row in frappe.get_all("Course Lesson", {"course": ["in", courses]}, ["name", "title", "course", "chapter"], order_by="course, creation") if row.name in available]


@frappe.whitelist()
def lesson_context(lesson: str):
    authenticated()
    return context(lesson)


def attach(files, topic):
    files = frappe.parse_json(files) if isinstance(files, str) else files or []
    if not isinstance(files, list) or len(files) > 5:
        frappe.throw("Maksimal 5 lampiran.")
    result = []
    for name in files:
        file = frappe.get_doc("File", name)
        suffix = PurePosixPath(file.file_name.lower()).suffix
        if file.owner != frappe.session.user or not file.is_private or file.file_size > 5 * 1024 * 1024 or suffix not in (".png", ".jpg", ".jpeg", ".pdf"):
            frappe.throw("Lampiran harus milik Anda, privat, PNG/JPG/PDF, maksimal 5 MB.", frappe.PermissionError)
        if file.attached_to_name and (file.attached_to_doctype != "Discussion Topic" or file.attached_to_name != topic):
            frappe.throw("Lampiran sudah digunakan pada dokumen lain.", frappe.PermissionError)
        # Verify the actual content, not just the filename supplied by the browser.
        content = file.get_content()
        if isinstance(content, str):
            content = content.encode()
        if not (content.startswith(b"\x89PNG\r\n\x1a\n") or content.startswith(b"\xff\xd8\xff") or content.startswith(b"%PDF-")):
            frappe.throw("Isi lampiran bukan PNG/JPG/PDF yang valid.")
        frappe.db.set_value("File", file.name, {"attached_to_doctype": "Discussion Topic", "attached_to_name": topic})
        result.append({"name": file.file_name, "url": file.file_url})
    return result


def insert_reply(topic, text, files):
    text = (text or "").strip()
    attachments = attach(files, topic.name)
    if len(text) > 6000 or not (text or attachments):
        frappe.throw("Pesan wajib diisi dan maksimal 6000 karakter.")
    html = "<p>" + escape_html(text).replace("\n", "<br>") + "</p>"
    for item in attachments:
        html += '<p><a href="' + escape_html(item["url"]) + '">' + escape_html(item["name"]) + '</a></p>'
    return frappe.get_doc({"doctype": "Discussion Reply", "topic": topic.name, "reply": html}).insert(ignore_permissions=True)


@frappe.whitelist(methods=["POST"])
@rate_limit(limit=20, seconds=60)
def create(kind: str, title: str, detail: str, lesson: str | None = None, area: str | None = None,
           happened_at: str | None = None, rating: int | None = None, device: str | None = None,
           error_code: str | None = None, files: list | None = None):
    authenticated()
    title, detail = (title or "").strip(), (detail or "").strip()
    if kind not in KINDS or not title or len(title) > 140 or not detail or len(detail) > 6000:
        frappe.throw("Pilih jenis, isi judul (maksimal 140 karakter) dan detail (maksimal 6000 karakter).")
    if rating and (str(rating) not in ("1", "2", "3", "4", "5") or kind != "feedback"):
        frappe.throw("Nilai kepuasan tidak valid.")
    ctx = context(lesson)
    if kind == "material" and not ctx:
        frappe.throw("Pilih materi yang ditanyakan.")
    topic = frappe.get_doc({"doctype": "Discussion Topic", "title": title,
        "reference_doctype": "Course Lesson" if ctx else "User", "reference_docname": lesson if ctx else frappe.session.user}).insert(ignore_permissions=True)
    save_metadata(topic.name, {"kind": kind, "context": ctx, "area": str(area or "")[:100],
        "happened_at": str(happened_at or "")[:100], "device": str(device or "")[:250],
        "error_code": str(error_code or "")[:80], "rating": cint(rating) or None})
    insert_reply(topic, detail, files)
    return {"name": topic.name}


@frappe.whitelist()
def conversation(name: str):
    authenticated()
    topic = checked(name)
    data = summary(topic)
    meta = metadata(name)
    data.update({key: meta.get(key) for key in ("area", "happened_at", "device", "error_code", "rating")})
    from lms.lms.admin_panel import hidden_discussions
    hidden = hidden_discussions()[1]
    data["messages"] = []
    for row in frappe.get_all("Discussion Reply", {"topic": name}, ["name", "owner", "reply", "creation"], order_by="creation asc"):
        if row.name in hidden:
            continue
        person = frappe.db.get_value("User", row.owner, ["full_name", "user_image"], as_dict=True) or {}
        data["messages"].append({**row, "creation": timestamp(row.creation), "full_name": person.get("full_name"), "image": person.get("user_image"), "own": row.owner == frappe.session.user})
    return data


@frappe.whitelist(methods=["POST"])
def mark_read(name: str):
    checked(name)
    meta = metadata(name)
    meta.setdefault("read_at", {})[frappe.session.user] = str(now_datetime())
    save_metadata(name, meta)
    return {"saved": True}


@frappe.whitelist(methods=["POST"])
@rate_limit(limit=40, seconds=60)
def reply(name: str, text: str = "", files: list | None = None):
    topic = checked(name, "edit")
    if metadata(name).get("closed"):
        frappe.throw("Buka lagi percakapan sebelum membalas.")
    insert_reply(topic, text, files)
    return {"saved": True}


@frappe.whitelist(methods=["POST"])
def set_closed(name: str, closed: int):
    checked(name, "edit")
    meta = metadata(name)
    meta["closed"] = bool(cint(closed))
    save_metadata(name, meta)
    return {"saved": True}


def validate_reply(doc):
    topic = frappe.get_doc("Discussion Topic", doc.topic)
    if private_topic(topic):
        if not permitted(topic, action="edit"):
            frappe.throw("Anda tidak memiliki akses ke percakapan ini.", frappe.PermissionError)
        if metadata(topic.name).get("closed"):
            frappe.throw("Percakapan sudah selesai. Buka lagi sebelum membalas.")


def validate_topic(doc, method=None):
    if not private_topic(doc):
        return
    authenticated()
    if doc.is_new():
        if doc.reference_doctype == "Course Lesson":
            from lms.lms.access import can
            if not can("discussion", "create", course=topic_course(doc)):
                context(doc.reference_docname)
        elif doc.reference_docname != frappe.session.user:
            frappe.throw("Percakapan akun harus menggunakan akun Anda sendiri.", frappe.PermissionError)
    elif not permitted(frappe.get_doc("Discussion Topic", doc.name), action="edit"):
        frappe.throw("Anda tidak memiliki akses ke percakapan ini.", frappe.PermissionError)


def notify(doc):
    """No class-wide mentions: send support replies only to the topic owner."""
    topic = frappe.get_doc("Discussion Topic", doc.topic)
    if topic.owner != doc.owner:
        frappe.get_doc({"doctype": "Notification Log", "subject": "Balasan admin: " + topic.title,
            "email_content": strip_html(doc.reply)[:400], "for_user": topic.owner,
            "type": "Alert", "document_type": "Discussion Topic", "document_name": topic.name,
            "from_user": doc.owner, "link": "/lms/diskusi-kelas?thread=" + topic.name}).insert(ignore_permissions=True)
