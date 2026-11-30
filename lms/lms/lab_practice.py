"""Lab Practice room: admin-authored tasks, server-checked answers and a timed lab machine.

Answer keys stay on the server. Participants only receive the shape of an answer
(word lengths) and whether they already solved a task.
"""
import json
import re

import frappe
from frappe.rate_limiter import rate_limit
from frappe.utils import add_to_date, cint, get_datetime, now_datetime

from lms.lms.utils import get_lesson_index

POINTS_PER_TASK = 20
SESSION_MINUTES = 60
MAX_SESSION_MINUTES = 180
ACTIONS = ("start", "terminal", "browser")


def _normalize(value):
	return re.sub(r"\s+", " ", str(value or "").strip().lower()).strip(" .,!?;:'\"")


def _desktop(lab):
	value = str(lab.get("desktop") or "").lower()
	if value in ("windows", "linux", "web"):
		return value
	return "windows" if "windows" in str(lab.get("os") or "").lower() else "linux"


def _tasks(lab):
	tasks = []
	for item in (lab.get("tasks") or [])[:20]:
		if not isinstance(item, dict) or not str(item.get("title") or "").strip():
			continue
		answers = [a.strip() for a in str(item.get("answers") or "").split("|") if a.strip()]
		tasks.append({
			"title": str(item.get("title"))[:120],
			"body": str(item.get("body") or "")[:20000],
			"action": item.get("action") if item.get("action") in ACTIONS else "",
			"question": str(item.get("question") or "")[:500],
			"answers": answers,
			"hint": str(item.get("hint") or "")[:300],
		})
	return tasks


def _locate(assignment):
	"""Return the lab behind a Lab Task the current user may open, or raise."""
	from lms.lms.admin_panel import RECORD, unpack
	from lms.lms.learning_path import require_reference
	from lms.lms.permissions import can_access_lesson

	require_reference("task", assignment)
	task = frappe.db.get_value("LMS Assignment", assignment, ["name", "title", "course"], as_dict=True)
	if not task or not task.course:
		frappe.throw("Lab tidak tersedia.", frappe.PermissionError)
	lesson_name = None
	for lesson in frappe.get_all("Course Lesson", {"course": task.course, "content": ["like", f"%{assignment}%"]}, ["name", "content"]):
		try:
			blocks = frappe.parse_json(lesson.content or "{}").get("blocks", [])
		except (TypeError, ValueError):
			continue
		if any(b.get("type") == "assignment" and b.get("data", {}).get("assignment") == assignment for b in blocks) and can_access_lesson(lesson.name):
			lesson_name = lesson.name
			break
	if not lesson_name:
		frappe.throw("Anda tidak memiliki akses lab.", frappe.PermissionError)
	for row in frappe.get_all(RECORD, {"record_key": ["like", "courses/%"], "archived": 0}, ["payload", "native_refs"]):
		data = unpack(row.payload, {})
		if (unpack(row.native_refs, {}).get("name") or data.get("_native_name")) != task.course:
			continue
		for number, module in enumerate(data.get("modules", []), 1):
			for lesson in module.get("lessons", []):
				for block in lesson.get("blocks", []):
					content = block.get("content", {})
					if block.get("type") != "tasklab" or content.get("_assignment") != assignment:
						continue
					lab_id = str(content.get("labId") or "")
					lab = unpack(frappe.db.get_value(RECORD, {"record_key": "labs/" + lab_id, "archived": 0}, "payload"), {}) if lab_id else {}
					if not lab:
						frappe.throw("Lab belum dihubungkan oleh admin.")
					return frappe._dict(assignment=assignment, task=task, lesson=lesson_name, course=task.course,
						course_title=frappe.db.get_value("LMS Course", task.course, "title") or data.get("title") or "",
						module_title=module.get("title") or "", module_number=number, lab_id=lab_id, lab=lab)
	frappe.throw("Lab belum dihubungkan oleh admin.")


def _key(assignment):
	return f"tv_lab:{assignment}"


def _progress(assignment, user=None):
	stored = frappe.db.get_value("DefaultValue", {"parent": user or frappe.session.user, "defkey": _key(assignment)}, "defvalue")
	try:
		value = json.loads(stored or "{}")
	except (TypeError, ValueError):
		value = {}
	if not isinstance(value, dict):
		value = {}
	value.setdefault("answers", {})
	return value


def _save(assignment, progress):
	frappe.defaults.set_user_default(_key(assignment), json.dumps(progress), user=frappe.session.user)


def _machine(progress):
	machine = progress.get("machine") or {}
	if not machine.get("expires"):
		return {"status": "off"}
	remaining = int((get_datetime(machine["expires"]) - now_datetime()).total_seconds())
	if remaining <= 0:
		return {"status": "off", "expired": True}
	used = int((get_datetime(machine["expires"]) - get_datetime(machine["started"])).total_seconds())
	return {"status": "on", "remaining": remaining, "can_extend": used + SESSION_MINUTES * 60 <= MAX_SESSION_MINUTES * 60,
		"session": cint(machine.get("session"))}


def _state(ctx, progress):
	lab, tasks = ctx.lab, _tasks(ctx.lab)
	answers = progress["answers"]
	remote = lab.get("remote") or {}
	url = str(remote.get("url") or "")
	cover = str(lab.get("cover") or "")
	done = sum(1 for i in range(len(tasks)) if str(i) in answers)
	submission = frappe.db.get_value("LMS Assignment Submission", {"assignment": ctx.assignment, "member": frappe.session.user}, "status")
	return {
		"assignment": ctx.assignment, "lesson": ctx.lesson, "course": ctx.course, "course_title": ctx.course_title,
		"module_title": ctx.module_title, "module_number": ctx.module_number, "lesson_number": get_lesson_index(ctx.lesson),
		"block_id": _block_id(ctx), "title": lab.get("title") or ctx.task.title,
		"intro": lab.get("intro") or lab.get("desc") or "", "os": lab.get("os") or "Kali Linux", "desktop": _desktop(lab),
		"mode": lab.get("mode", "sim"), "url": url if url.startswith(("https://", "http://")) and lab.get("mode") == "remote" else "",
		"ip": str(lab.get("ip") or "10.10.24.50")[:45], "target_host": str((lab.get("target") or {}).get("host") or "")[:80],
		"target_name": str((lab.get("target") or {}).get("name") or "")[:60],
		"duration_minutes": max(1, min(480, cint(lab.get("duration_minutes") or 30))),
		"difficulty": str(lab.get("difficulty") or "Menengah")[:60],
		"cover": cover if cover.startswith(("/files/", "/assets/", "https://")) else "",
		"cwd": lab.get("cwd") or "", "user": lab.get("user") or "student", "hostname": lab.get("hostname") or "lab",
		"motd": str(lab.get("motd") or "")[:2000],
		"files": [{k: str(f.get(k) or "") for k in ("path", "content")} for f in lab.get("files", []) if isinstance(f, dict)],
		"commands": [{k: str(c.get(k) or "") for k in ("cmd", "output")} for c in lab.get("commands", []) if isinstance(c, dict)],
		"tasks": [{
			"title": t["title"], "body": t["body"], "action": t["action"], "question": t["question"],
			"needs_answer": bool(t["answers"]),
			"words": [len(w) for w in _normalize(t["answers"][0]).split(" ")] if t["answers"] else [],
			"has_hint": bool(t["answers"]),
			"done": str(i) in answers, "answer": (answers.get(str(i)) or {}).get("a", ""),
		} for i, t in enumerate(tasks)],
		"done": done, "points_per_task": POINTS_PER_TASK, "points": done * POINTS_PER_TASK,
		"machine": _machine(progress), "session_minutes": SESSION_MINUTES, "max_minutes": MAX_SESSION_MINUTES,
		"completed": submission == "Pass",
		"mini_task": _mini_task_link(ctx),
	}


def _mini_task_link(ctx):
	"""The Mini Task in the same lesson, offered as a refresher before the lab."""
	content = frappe.db.get_value("Course Lesson", ctx.lesson, "content")
	try:
		blocks = frappe.parse_json(content or "{}").get("blocks", [])
	except (TypeError, ValueError):
		return None
	block = next((b for b in blocks if b.get("type") == "assignment" and (b.get("data") or {}).get("task_type") == "Mini Task"), None)
	if not block:
		return None
	return {"title": frappe.db.get_value("LMS Assignment", block["data"]["assignment"], "title") or "Mini Task", "block_id": block.get("id")}


def _block_id(ctx):
	"""Id of the Lab Task block, used to link back to its place in the lesson."""
	content = frappe.db.get_value("Course Lesson", ctx.lesson, "content")
	try:
		blocks = frappe.parse_json(content or "{}").get("blocks", [])
	except (TypeError, ValueError):
		return ""
	return next((b.get("id") for b in blocks if b.get("type") == "assignment" and (b.get("data") or {}).get("assignment") == ctx.assignment), "")


def _complete(ctx, progress):
	from frappe.utils import escape_html

	from lms.lms.doctype.course_lesson.course_lesson import save_progress

	tasks = _tasks(ctx.lab)
	answer = "<ol>" + "".join(
		f"<li><p>{escape_html(t['title'])}</p><p><strong>{escape_html((progress['answers'].get(str(i)) or {}).get('a', '') or '✓')}</strong></p></li>"
		for i, t in enumerate(tasks)) + "</ol>"
	name = frappe.db.get_value("LMS Assignment Submission", {"assignment": ctx.assignment, "member": frappe.session.user})
	if not name:
		name = frappe.get_doc({"doctype": "LMS Assignment Submission", "assignment": ctx.assignment,
			"member": frappe.session.user, "lesson": ctx.lesson, "answer": answer}).insert().name
	# Every answer was verified on the server, so the Lab Task passes without manual grading.
	frappe.db.set_value("LMS Assignment Submission", name, "status", "Pass")
	save_progress(ctx.lesson, ctx.course)


@frappe.whitelist()
def get_room(assignment: str):
	ctx = _locate(assignment)
	return _state(ctx, _progress(assignment))


@frappe.whitelist(methods=["POST"])
@rate_limit(limit=60, seconds=60)
def submit_answer(assignment: str, index: int, answer: str = ""):
	ctx = _locate(assignment)
	tasks, index = _tasks(ctx.lab), cint(index)
	if not 0 <= index < len(tasks):
		frappe.throw("Tugas tidak ditemukan.")
	task, progress = tasks[index], _progress(assignment)
	answer = str(answer or "").strip()[:300]
	if task["answers"]:
		if not _normalize(answer):
			frappe.throw("Jawaban masih kosong.")
		correct = _normalize(answer) in {_normalize(a) for a in task["answers"]}
	else:
		correct, answer = True, ""
	if correct and str(index) not in progress["answers"]:
		progress["answers"][str(index)] = {"a": answer, "at": str(now_datetime())}
		_save(assignment, progress)
	completed = False
	if correct and all(str(i) in progress["answers"] for i in range(len(tasks))):
		if frappe.db.get_value("LMS Assignment Submission", {"assignment": assignment, "member": frappe.session.user}, "status") != "Pass":
			_complete(ctx, progress)
		completed = True
	done = sum(1 for i in range(len(tasks)) if str(i) in progress["answers"])
	return {"correct": correct, "completed": completed, "done": done, "points": done * POINTS_PER_TASK}


@frappe.whitelist()
def get_hint(assignment: str, index: int):
	ctx = _locate(assignment)
	tasks, index = _tasks(ctx.lab), cint(index)
	if not 0 <= index < len(tasks) or not tasks[index]["answers"]:
		frappe.throw("Petunjuk tidak tersedia.")
	first = _normalize(tasks[index]["answers"][0])
	shape = " ".join((w[0].upper() + "_" * (len(w) - 1)) for w in first.split(" ") if w)
	return {"text": tasks[index]["hint"] or "Perhatikan kembali output pada mesin lab.", "shape": shape}


@frappe.whitelist(methods=["POST"])
@rate_limit(limit=30, seconds=60)
def machine(assignment: str, action: str):
	"""start | extend | reset | stop. Answers are kept whatever happens to the machine."""
	_locate(assignment)
	progress, now = _progress(assignment), now_datetime()
	current = _machine(progress)
	session = progress.get("machine") or {}
	if action in ("start", "reset") and (action == "reset" or current["status"] == "off"):
		progress["machine"] = {"started": str(now), "expires": str(add_to_date(now, minutes=SESSION_MINUTES)), "session": cint(session.get("session")) + 1}
	elif action == "extend":
		if current["status"] != "on":
			frappe.throw("Mesin belum menyala.")
		if not current["can_extend"]:
			frappe.throw(f"Waktu pakai maksimal {MAX_SESSION_MINUTES // 60} jam.")
		session["expires"] = str(add_to_date(get_datetime(session["expires"]), minutes=SESSION_MINUTES))
		progress["machine"] = session
	elif action == "stop":
		progress.pop("machine", None)
	elif action != "start":
		frappe.throw("Aksi mesin tidak dikenal.")
	_save(assignment, progress)
	return _machine(progress)


@frappe.whitelist()
def list_labs():
	"""Labs in the participant's enrolled courses, in course order."""
	from lms.lms.admin_panel import RECORD, unpack
	from lms.lms.learning_path import reference_allowed

	user = frappe.session.user
	if user == "Guest":
		frappe.throw("Silakan masuk terlebih dahulu.", frappe.PermissionError)
	courses = {row.course for row in frappe.get_all("LMS Enrollment", {"member": user}, ["course"])}
	if not courses:
		return []
	labs = []
	for row in frappe.get_all(RECORD, {"record_key": ["like", "courses/%"], "archived": 0}, ["payload", "native_refs"]):
		data = unpack(row.payload, {})
		course = unpack(row.native_refs, {}).get("name") or data.get("_native_name")
		if course not in courses:
			continue
		title = frappe.db.get_value("LMS Course", course, "title") or data.get("title") or ""
		for module in data.get("modules", []):
			for lesson in module.get("lessons", []):
				for block in lesson.get("blocks", []):
					content = block.get("content", {})
					assignment, lab_id = content.get("_assignment"), content.get("labId")
					if block.get("type") != "tasklab" or block.get("hidden") or not assignment or not lab_id:
						continue
					lab = unpack(frappe.db.get_value(RECORD, {"record_key": "labs/" + str(lab_id), "archived": 0}, "payload"), {})
					if not lab:
						continue
					tasks, progress = _tasks(lab), _progress(assignment)
					cover = str(lab.get("cover") or "")
					native_lesson = frappe.db.get_value("Course Lesson", {"course": course, "content": ["like", f"%{assignment}%"]}, "name")
					labs.append({
						"assignment": assignment, "course": course, "block_id": block.get("id"),
						"lesson_number": get_lesson_index(native_lesson) if native_lesson else "1-1", "title": lab.get("title") or block.get("title") or "Lab Practice",
						"intro": lab.get("intro") or lab.get("desc") or "", "os": lab.get("os") or "Kali Linux", "desktop": _desktop(lab),
						"course_title": title, "module_title": module.get("title") or "",
						"difficulty": str(lab.get("difficulty") or "Menengah")[:60],
						"duration_minutes": max(1, min(480, cint(lab.get("duration_minutes") or 30))),
						"cover": cover if cover.startswith(("/files/", "/assets/", "https://")) else "",
						"tasks": len(tasks), "done": sum(1 for i in range(len(tasks)) if str(i) in progress["answers"]),
						"running": _machine(progress)["status"] == "on",
						"locked": not reference_allowed("task", assignment),
						"room": bool(tasks),
					})
	return labs


def lab_points(members, start, end):
	"""Rank points: POINTS_PER_TASK for each lab task solved inside the period."""
	from collections import defaultdict

	scores = defaultdict(int)
	if not members:
		return scores
	for row in frappe.get_all("DefaultValue", {"parent": ["in", members], "defkey": ["like", "tv_lab:%"]}, ["parent", "defvalue"]):
		try:
			answers = json.loads(row.defvalue or "{}").get("answers", {})
		except (TypeError, ValueError, AttributeError):
			continue
		for item in answers.values():
			try:
				at = get_datetime(item.get("at"))
			except Exception:
				continue
			if at and at < end and (not start or at >= start):
				scores[row.parent] += POINTS_PER_TASK
	return scores
