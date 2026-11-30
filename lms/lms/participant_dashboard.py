"""Participant dashboard data, restricted to the current session's enrollments."""

import frappe
from urllib.parse import urlencode
from frappe.rate_limiter import rate_limit
from frappe.utils import flt, getdate

from lms.lms.utils import get_course_card_details, get_course_fields, get_lesson_icon


@frappe.whitelist()
def participant_records(kind: str="purchases"):
	if frappe.session.user == "Guest":
		frappe.throw("Silakan login.", frappe.PermissionError)
	from lms.lms.access import preview_request
	if preview_request():
		return []
	if kind == "purchases":
		from lms.lms.manual_payment import purchase_rows
		return purchase_rows(frappe.session.user)
	courses = frappe.get_all("LMS Enrollment", {"member": frappe.session.user}, pluck="course")
	lessons = frappe.get_all("Course Lesson", {"course": ["in", courses or [""]]}, ["name", "course"])
	by_lesson = {row.name: row.course for row in lessons}
	rows = frappe.get_all("Discussion Topic", {"owner": frappe.session.user, "reference_doctype": "Course Lesson", "reference_docname": ["in", list(by_lesson) or [""]]}, ["name", "title", "reference_docname", "creation"], order_by="creation desc", limit_page_length=100)
	for row in rows:
		row.reference_docname = by_lesson[row.reference_docname]
	return rows


@frappe.whitelist()
def get_certificates():
	"""Issued certificates for this participant only; never create example awards."""
	if frappe.session.user == "Guest":
		frappe.throw("Silakan login untuk melihat sertifikat Anda.", frappe.PermissionError)
	from lms.lms.access import preview_request
	return {"items": [], "categories": []} if preview_request() else certificates_for_member(frappe.session.user)


def certificates_for_member(member):
	"""Internal reader; public caller always binds member to its own session."""
	certificates = frappe.get_all(
		"LMS Certificate", {"member": member},
		["name", "course", "course_title", "batch_name", "batch_title", "issue_date", "expiry_date", "template", "member_name", "creation"],
		order_by="creation desc", limit_page_length=0,
	)
	course_names = list({row.course for row in certificates if row.course})
	courses = {row.name: row for row in frappe.get_all(
		"LMS Course", {"name": ["in", course_names]}, ["name", "title", "category"],
	)} if course_names else {}
	unread = set(frappe.get_all("Notification Log", filters={"for_user": member, "document_type": "LMS Certificate", "document_name": ["in", [row.name for row in certificates]], "read": 0}, pluck="document_name")) if certificates else set()
	for certificate in certificates:
		certificate.is_new = certificate.name in unread
		course = courses.get(certificate.course) or {}
		certificate.title = course.get("title") or certificate.course_title or certificate.batch_title or "Sertifikat"
		certificate.category = course.get("category") or ("Batch" if certificate.batch_name else "Lainnya")
		certificate.download_url = "/api/method/frappe.utils.print_format.download_pdf?" + urlencode({
			"doctype": "LMS Certificate", "name": certificate.name, "format": certificate.template or "Certificate",
		})
	categories = set(frappe.get_all("LMS Category", pluck="name"))
	categories.update(frappe.get_all("LMS Course", filters={"published": 1}, pluck="category", distinct=True))
	categories.update(row.category for row in certificates)
	categories.update(["Cyber Security", "Lainnya"])
	return {"items": certificates, "categories": sorted(value for value in categories if value)}


@frappe.whitelist()
def mark_certificate_seen(name: str):
	if frappe.session.user == "Guest" or not frappe.db.exists("LMS Certificate", {"name": name, "member": frappe.session.user}):
		frappe.throw("Sertifikat tidak ditemukan.", frappe.PermissionError)
	for notification in frappe.get_all("Notification Log", filters={"for_user": frappe.session.user, "document_type": "LMS Certificate", "document_name": name, "read": 0}, pluck="name"):
		frappe.get_doc("Notification Log", notification).db_set("read", 1)
	return {"seen": True}


@frappe.whitelist()
def get_dashboard():
	if frappe.session.user == "Guest":
		frappe.throw("Please log in to view your dashboard", frappe.PermissionError)
	from lms.lms.access import preview_request, is_staff
	if preview_request():
		if not is_staff(area="lms"):
			frappe.throw("Preview memerlukan akun Admin LMS.", frappe.PermissionError)
		recommended = frappe.get_all("LMS Course", {"published": 1, "upcoming": 0}, get_course_fields(), limit_page_length=12)
		return {"preview": True, "courses": [], "recommendations": get_course_card_details(recommended), "categories": sorted({r.category for r in recommended if r.category}), "events": [], "stats": {"classes": 0, "modules": 0, "total_modules": 0, "videos": 0, "total_videos": 0, "progress": 0}, "activity": []}

	enrollments = frappe.get_all(
		"LMS Enrollment", {"member": frappe.session.user},
		["course", "progress", "current_lesson", "access_status", "access_until"], order_by="modified desc",
	)
	enrollments = [row for row in enrollments if row.access_status != "Revoked" and (not row.access_until or getdate(row.access_until) >= getdate())]
	memberships = {row.course: row for row in enrollments}
	courses = frappe.get_all(
		"LMS Course", {"name": ["in", list(memberships)]}, get_course_fields()
	) if memberships else []
	lessons = frappe.get_all(
		"Course Lesson", {"course": ["in", list(memberships)]},
		["name", "title", "course", "youtube", "content", "body"],
	) if memberships else []
	completed = frappe.get_all(
		"LMS Course Progress",
		{"member": frappe.session.user, "status": "Complete", "course": ["in", list(memberships)]},
		["lesson", "modified"],
	) if memberships else []
	completed_ids = {row.lesson for row in completed}
	video_ids = set()
	for lesson in lessons:
		if lesson.youtube or get_lesson_icon(lesson.body or "", lesson.content) == "icon-youtube":
			video_ids.add(lesson.name)
	for course in courses:
		course.progress = max(0, min(100, flt(memberships[course.name].progress)))
		course.lesson_count = sum(row.course == course.name for row in lessons)
		course.chapter_count = frappe.db.count("Chapter Reference", {"parent": course.name})
		course.status_label = "Selesai" if course.progress >= 100 else "Berlangsung" if course.progress else "Belum mulai"
		course.route = None
		course.access_status = memberships[course.name].access_status or 'Active'
		course.access_until = memberships[course.name].access_until
		course.last_lesson_title = next((row.title for row in lessons if row.name == memberships[course.name].current_lesson), '')
		course.next_lesson_title = ''
		# Keep continuation inside the existing lesson route and its access checks.
		for chapter in frappe.get_all("Chapter Reference", {"parent": course.name}, ["chapter", "idx"], order_by="idx"):
			refs = frappe.get_all("Lesson Reference", {"parent": chapter.chapter}, ["lesson", "idx"], order_by="idx")
			for ref in refs:
				if ref.lesson == memberships[course.name].current_lesson or not course.route:
					course.route = {"chapterNumber": chapter.idx, "lessonNumber": ref.idx}
				if ref.lesson == memberships[course.name].current_lesson:
					break
			else:
				continue
			break
		for chapter in frappe.get_all('Chapter Reference', {'parent':course.name}, ['chapter','idx'], order_by='idx'):
			for ref in frappe.get_all('Lesson Reference', {'parent':chapter.chapter}, ['lesson','idx'], order_by='idx'):
				if ref.lesson not in completed_ids:
					course.next_lesson_title = next((row.title for row in lessons if row.name == ref.lesson), '')
					course.route = {'chapterNumber':chapter.idx,'lessonNumber':ref.idx}
					break
			if course.next_lesson_title:
				break

	recommended = frappe.get_all(
		"LMS Course", {"published": 1, "upcoming": 0, "name": ["not in", list(memberships) or [""]]},
		get_course_fields(), order_by="enrollments desc", limit_page_length=12,
	)
	for course in recommended:
		course.chapter_count = frappe.db.count("Chapter Reference", {"parent": course.name})
	categories = sorted({row.category for row in courses + recommended if row.category})
	batches = frappe.get_all("LMS Batch Enrollment", {"member": frappe.session.user}, pluck="batch")
	events = frappe.get_all(
		"LMS Live Class", {"batch_name": ["in", batches], "date": [">=", getdate()]},
		["name", "title", "description", "date", "batch_name"], order_by="date asc", limit_page_length=2,
	) if batches else []
	tasks = frappe.get_all('LMS Assignment Submission', {'member':frappe.session.user}, ['assignment','status','comments','modified','course'], order_by='modified desc')
	quizzes = frappe.get_all('LMS Quiz Submission', {'member':frappe.session.user}, ['quiz','quiz_title','percentage','creation'], order_by='creation desc')
	types = {}
	for lesson in lessons:
		try:
			for block in (frappe.parse_json(lesson.content or '{}') or {}).get('blocks',[]):
				if block.get('type')=='assignment':
					definition = block.get('data') or {}
					types[definition.get('assignment')] = definition.get('task_type','Mini Task')
		except (ValueError, TypeError, AttributeError):
			pass
	lookup = {row.name: row for row in lessons}
	activity = [{'date':row.modified,'lesson':row.lesson,'title':lookup[row.lesson].title,'course':lookup[row.lesson].course,'kind':'Materi selesai'} for row in completed if row.lesson in lookup]
	task_activity = [{'date':row.modified,'title':row.assignment,'course':row.course,'kind':'Feedback tugas' if row.comments else 'Tugas '+row.status,'feedback':row.comments or ''} for row in tasks[:10]]
	quiz_activity = [{'date':row.creation,'title':row.quiz_title or row.quiz,'kind':'Kuis selesai','score':row.percentage} for row in quizzes[:10]]
	certificate_activity = [{'date':row.creation,'title':row.course_title or row.batch_title or 'Sertifikat','course':row.course,'kind':'Sertifikat diterbitkan'} for row in frappe.get_all('LMS Certificate', {'member':frappe.session.user}, ['creation','course','course_title','batch_title'], order_by='creation desc', limit_page_length=5)]
	# Share the player's authoritative sequence; never skip unfinished assessments.
	from lms.lms.learning_path import course_path
	pending = []
	resume = None
	for course in courses:
		path = course_path(course.name, frappe.session.user)
		remaining = [node for node in path if not node['complete']]
		course.remaining_items = len(remaining)
		course.remaining_quizzes = sum(node['kind'] == 'quiz' for node in remaining)
		step = next((node for node in remaining if not node['locked']), None)
		if step:
			chapter, lesson = step['number'].split('-')
			course.route = {'chapterNumber': int(chapter), 'lessonNumber': int(lesson)}
			course.activity_block = step.get('block_id')
			course.next_lesson_title = step['title']
			if resume is None:
				resume = {'course': course.name, 'title': step['title'], 'course_title': course.title, 'image': course.image, 'progress': course.progress, 'module': int(chapter), 'route': course.route, 'activity_block': step.get('block_id')}
		for node in remaining:
			if node['kind'] != 'material':
				chapter, lesson = node['number'].split('-')
				pending.append({'title': node['title'], 'kind': node['kind'], 'locked': node['locked'], 'course': course.name, 'course_title': course.title, 'module': int(chapter), 'route': {'chapterNumber': int(chapter), 'lessonNumber': int(lesson)}, 'activity_block': node.get('block_id')})
	return {
		"resume": resume,
		"pending": pending,
		"weekly_goal": _learning_preferences(frappe.session.user)["weekly_goal"],
		"courses": courses,
		"recommendations": get_course_card_details(recommended),
		"categories": categories,
		"events": events,
		"stats": {
			"lessons_completed":len(completed_ids),
			"pending_tasks":sum(row.status=='Not Graded' for row in tasks),
			"classes": len(courses),
			"modules": len(completed_ids - video_ids - {None, ""}),
			"total_modules": len(lessons) - len(video_ids),
			"videos": len(completed_ids & video_ids),
			"total_videos": len(video_ids),
			"progress": round(sum(row.progress for row in courses) / len(courses)) if courses else 0,
		},
		"activity": activity,
		"recent_activity":sorted(activity+task_activity+quiz_activity+certificate_activity,key=lambda row:str(row['date']),reverse=True)[:5],
		"achievements":{'quizzes':len(quizzes),'mini_tasks':sum(types.get(row.assignment)=='Mini Task' for row in tasks),'lab_tasks':sum(types.get(row.assignment)=='Lab Task' for row in tasks),'certificates':frappe.db.count('LMS Certificate',{'member':frappe.session.user})},
	}


# --- Participant profile -------------------------------------------------
# Profile data lives on standard/LMS User fields so no schema change is needed:
# city = kota, college = institusi, profession = status, interest = minat.
PROFILE_STATUSES = ("Pelajar", "Mahasiswa", "Fresh graduate", "Karyawan", "Wiraswasta", "Freelancer", "Lainnya")
PROFILE_INTERESTS = (
	"Cyber Security", "Jaringan Komputer", "Cloud Computing", "Programming", "Web Development",
	"Mobile Development", "Data & AI", "DevOps", "UI/UX Design", "Desain Grafis", "Video Editing",
	"Digital Marketing", "Bisnis Digital", "Public Speaking", "Pengembangan Diri", "Persiapan Karier",
)
PROFILE_LANGUAGES = ("id", "en")
PROFILE_TIME_ZONES = ("Asia/Jakarta", "Asia/Makassar", "Asia/Jayapura")


def _require_participant():
	if frappe.session.user == "Guest":
		frappe.throw("Silakan masuk untuk melihat profil Anda.", frappe.PermissionError)
	return frappe.session.user


def _split_interests(value):
	return [item for item in (part.strip() for part in (value or "").split(",")) if item in PROFILE_INTERESTS]


@frappe.whitelist()
def get_profile():
	user = _require_participant()
	from frappe.utils import add_days, get_datetime

	profile = frappe.db.get_value(
		"User", user,
		["name", "email", "enabled", "full_name", "username", "user_image", "mobile_no", "city", "college",
		 "profession", "interest", "linkedin", "github", "language", "time_zone", "creation"],
		as_dict=True,
	)
	profile.interests = _split_interests(profile.pop("interest"))

	completed = frappe.get_all(
		"LMS Course Progress", {"member": user, "status": "Complete"}, ["lesson", "modified"]
	)
	quizzes = frappe.get_all(
		"LMS Quiz Submission", {"member": user}, ["quiz", "percentage", "passing_percentage", "creation"]
	)
	tasks = frappe.get_all("LMS Assignment Submission", {"member": user}, ["creation"])
	passed = {row.quiz for row in quizzes if flt(row.percentage) >= flt(row.passing_percentage)}
	certificates = frappe.db.count("LMS Certificate", {"member": user})

	week_start = getdate()
	week_start = add_days(week_start, -week_start.weekday())
	study_days = {
		getdate(get_datetime(stamp))
		for stamp in [row.modified for row in completed] + [row.creation for row in quizzes + tasks]
		if getdate(get_datetime(stamp)) >= week_start
	}

	profile.achievements = {
		"lessons_completed": len({row.lesson for row in completed}),
		"quizzes_passed": len(passed),
		"certificates": certificates,
		"study_days_this_week": len(study_days),
	}
	return profile


def _clean(value, limit=140):
	return (value or "").strip()[:limit]


@frappe.whitelist(methods=["POST"])
def update_profile(full_name: str, username: str, mobile_no: str = "", city: str = "", college: str = "",
		profession: str = "", interests: str | list | None = None, linkedin: str = "", github: str = ""):
	import re

	user = _require_participant()
	full_name = " ".join(_clean(full_name).split())
	username = _clean(username).lower()
	if not full_name:
		frappe.throw("Nama lengkap wajib diisi.")
	if not re.fullmatch(r"[a-z0-9._]{4,20}", username):
		frappe.throw("Username harus 4–20 karakter: huruf kecil, angka, titik, atau garis bawah.")
	if frappe.db.exists("User", {"username": username, "name": ["!=", user]}):
		frappe.throw("Username sudah dipakai. Pilih username lain.")
	if profession and profession not in PROFILE_STATUSES:
		frappe.throw("Status / pekerjaan tidak valid.")
	interests = frappe.parse_json(interests) if isinstance(interests, str) else (interests or [])
	interests = [item for item in PROFILE_INTERESTS if item in set(interests)]
	links = {"linkedin": (_clean(linkedin, 200), "linkedin.com"), "github": (_clean(github, 200), "github.com")}
	for label, (url, host) in links.items():
		if url and not re.fullmatch(rf"https://(www\.)?{re.escape(host)}/\S+", url):
			frappe.throw(f"Tautan {'LinkedIn' if label == 'linkedin' else 'GitHub'} harus diawali https://{host}/")

	names = full_name.split(" ", 1)
	doc = frappe.get_doc("User", user)
	doc.update({
		"first_name": names[0],
		"middle_name": "",
		"last_name": names[1] if len(names) > 1 else "",
		"username": username,
		"mobile_no": _clean(mobile_no, 30),
		"city": _clean(city, 80),
		"college": _clean(college),
		"profession": profession,
		"interest": ", ".join(interests),
		"linkedin": links["linkedin"][0],
		"github": links["github"][0],
	})
	doc.save(ignore_permissions=True)
	return get_profile()


@frappe.whitelist(methods=["POST"])
def update_account(mobile_no: str = "", language: str = "id", time_zone: str = "Asia/Jakarta"):
	user = _require_participant()
	if language not in PROFILE_LANGUAGES:
		frappe.throw("Bahasa tidak valid.")
	if time_zone not in PROFILE_TIME_ZONES:
		frappe.throw("Zona waktu tidak valid.")
	doc = frappe.get_doc("User", user)
	doc.update({"mobile_no": _clean(mobile_no, 30), "language": language, "time_zone": time_zone})
	doc.save(ignore_permissions=True)
	return get_profile()


@frappe.whitelist(methods=["POST"])
def set_profile_photo(file_url: str = ""):
	"""Empty file_url restores the built-in TramaVerse character."""
	user = _require_participant()
	file_url = _clean(file_url, 500)
	if file_url and not file_url.startswith("/files/"):
		frappe.throw("Foto profil tidak valid.")
	frappe.db.set_value("User", user, "user_image", file_url)
	return {"user_image": file_url}


# --- Learning preferences ------------------------------------------------
LEARNING_KEY = "tramaverse_learning_preferences"
REMINDER_DAYS = ("mon", "tue", "wed", "thu", "fri", "sat", "sun")
LEARNING_DEFAULTS = {"weekly_goal": 5, "reminder_days": ["mon", "wed", "fri"], "reminder_time": "19:00",
	"autoplay_next": True, "quiz_sound": True}


def _learning_preferences(user):
	import json

	stored = frappe.db.get_value("DefaultValue", {"parent": user, "defkey": LEARNING_KEY}, "defvalue")
	try:
		saved = json.loads(stored or "{}")
	except (TypeError, ValueError):
		saved = {}
	prefs = dict(LEARNING_DEFAULTS)
	if isinstance(saved.get("weekly_goal"), int) and 1 <= saved["weekly_goal"] <= 20:
		prefs["weekly_goal"] = saved["weekly_goal"]
	if isinstance(saved.get("reminder_days"), list):
		prefs["reminder_days"] = [day for day in REMINDER_DAYS if day in saved["reminder_days"]]
	if isinstance(saved.get("reminder_time"), str) and _valid_hour(saved["reminder_time"]):
		prefs["reminder_time"] = saved["reminder_time"]
	for key in ("autoplay_next", "quiz_sound"):
		if isinstance(saved.get(key), bool):
			prefs[key] = saved[key]
	return prefs


def _valid_hour(value):
	import re

	return bool(re.fullmatch(r"([01]\d|2[0-3]):00", value or ""))


@frappe.whitelist()
def get_learning_preferences():
	return _learning_preferences(_require_participant())


@frappe.whitelist(methods=["POST"])
def save_learning_preferences(weekly_goal: int = 5, reminder_days: str | list | None = None,
		reminder_time: str = "19:00", autoplay_next: bool = True, quiz_sound: bool = True):
	import json
	from frappe.utils import cint, sbool

	user = _require_participant()
	weekly_goal = cint(weekly_goal)
	if not 1 <= weekly_goal <= 20:
		frappe.throw("Target lesson per minggu harus 1–20.")
	days = frappe.parse_json(reminder_days) if isinstance(reminder_days, str) else (reminder_days or [])
	if not isinstance(days, list) or any(day not in REMINDER_DAYS for day in days):
		frappe.throw("Hari pengingat tidak valid.")
	if not _valid_hour(reminder_time):
		frappe.throw("Jam pengingat tidak valid.")
	data = {"weekly_goal": weekly_goal, "reminder_days": [day for day in REMINDER_DAYS if day in days],
		"reminder_time": reminder_time, "autoplay_next": bool(sbool(autoplay_next)), "quiz_sound": bool(sbool(quiz_sound))}
	frappe.defaults.set_user_default(LEARNING_KEY, json.dumps(data), user=user)
	return _learning_preferences(user)


def send_study_reminders():
	"""Hourly: in-app study reminder at each participant's chosen day and hour (their time zone)."""
	from datetime import datetime, timezone
	from zoneinfo import ZoneInfo
	from frappe.utils import get_system_timezone

	from lms.lms.participant_notifications import PREFERENCE_KEY

	now = datetime.now(timezone.utc)
	for user in frappe.get_all("DefaultValue", {"defkey": LEARNING_KEY}, pluck="parent"):
		if not frappe.db.get_value("User", user, "enabled"):
			continue
		prefs = _learning_preferences(user)
		try:
			zone = ZoneInfo(frappe.db.get_value("User", user, "time_zone") or get_system_timezone())
		except Exception:
			zone = ZoneInfo("Asia/Jakarta")
		local = now.astimezone(zone)
		if REMINDER_DAYS[local.weekday()] not in prefs["reminder_days"] or local.strftime("%H:00") != prefs["reminder_time"]:
			continue
		notif = frappe.db.get_value("DefaultValue", {"parent": user, "defkey": PREFERENCE_KEY}, "defvalue") or "{}"
		if frappe.parse_json(notif).get("categories", {}).get("Reminder") is False:
			continue
		subject = "Pengingat belajar: saatnya lanjutkan kelas Anda"
		if frappe.db.exists("Notification Log", {"for_user": user, "subject": subject, "creation": [">=", local.strftime("%Y-%m-%d 00:00:00")]}):
			continue
		frappe.get_doc({"doctype": "Notification Log", "for_user": user, "type": "Alert", "subject": subject,
			"email_content": f"Target Anda {prefs['weekly_goal']} lesson minggu ini. Lanjutkan belajar dari Ruang Belajar.",
			"link": "/lms/dashboard"}).insert(ignore_permissions=True)
	frappe.db.commit()


# --- Course access -------------------------------------------------------
@frappe.whitelist()
def get_course_access():
	user = _require_participant()
	rows = frappe.get_all("LMS Enrollment", {"member": user},
		["course", "creation", "payment", "access_status", "access_until"], order_by="creation desc")
	items = []
	for row in rows:
		course = frappe.db.get_value("LMS Course", row.course, ["title", "image", "paid_course"], as_dict=True)
		if not course:
			continue
		payment = frappe.db.get_value("LMS Payment", row.payment, ["creation", "payment_received"], as_dict=True) if row.payment else None
		if row.access_status == "Revoked":
			access = {"label": "Akses dicabut", "tone": "red"}
		elif row.access_until and getdate(row.access_until) < getdate():
			access = {"label": "Akses berakhir", "tone": "red"}
		elif row.access_until:
			access = {"label": f"Akses s/d {frappe.utils.formatdate(row.access_until, 'd MMM yyyy')}", "tone": "amber"}
		else:
			access = {"label": "Akses selamanya", "tone": "green"}
		if payment and payment.payment_received:
			source = {"verb": "Dibeli", "date": payment.creation, "note": "pembayaran terverifikasi"}
		elif payment:
			source = {"verb": "Dipesan", "date": payment.creation, "note": "menunggu verifikasi pembayaran"}
		elif course.paid_course:
			source = {"verb": "Terdaftar", "date": row.creation, "note": "akses diberikan admin"}
		else:
			source = {"verb": "Terdaftar", "date": row.creation, "note": "kelas gratis"}
		items.append({"course": row.course, "title": course.title, "image": course.image, "access": access, **source})
	return items


# --- Auto-checked Mini Task ----------------------------------------------
# Authors write one question per line: "pertanyaan | jawaban | jawaban alternatif".
# The lesson only stores salted hashes, so answers are never sent to participants.
def _normalize_answer(value):
	import re

	return re.sub(r"\s+", " ", str(value or "").strip().lower()).strip(" .,!?;:")


def _answer_hash(assignment, value):
	import hashlib

	return hashlib.sha256(f"{assignment}:{_normalize_answer(value)}".encode()).hexdigest()


HIDDEN_PREFIX = "(sembunyi)"


def compile_mini_task_checks(assignment, text):
	"""Lines: "pertanyaan | jawaban | jawaban lain | petunjuk: …". Lines starting with
	"(sembunyi)" are hidden by the author and not compiled."""
	import html
	import re

	# Older Studio versions stored this field as rich text: each paragraph is one question.
	text = re.sub(r"(?i)<br\s*/?>|</(p|div|li|h\d)>", "\n", str(text or ""))
	text = html.unescape(re.sub(r"<[^>]+>", "", text))
	questions = []
	for line in text.splitlines():
		if line.strip().lower().startswith(HIDDEN_PREFIX):
			continue
		parts = [part.strip() for part in line.split("|")]
		# A part starting with "petunjuk:" is the optional hint text, not an accepted answer.
		hint = next((p.split(":", 1)[1].strip() for p in parts[1:] if p.lower().startswith("petunjuk:")), "")
		title = next((p.split(":", 1)[1].strip() for p in parts[1:] if p.lower().startswith("judul:")), "")
		answers = [p for p in parts[1:] if p and not p.lower().startswith(("petunjuk:", "judul:"))]
		if not parts[0] or not answers:
			continue
		words = _normalize_answer(answers[0]).split(" ")
		questions.append({
			"q": parts[0][:500],
			"title": title[:120],
			"words": [len(word) for word in words],
			# First/last letters for hints 2 and 3; removed from lesson content sent to participants.
			"letters": [[word[0], word[-1]] for word in words],
			"hint": hint[:300],
			"hash": [_answer_hash(assignment, answer) for answer in answers],
		})
	return questions[:20]


def redact_mini_task_block(data):
	"""Participants get only a question count in lesson content; details come from get_mini_task."""
	if isinstance(data, dict) and isinstance(data.get("questions"), list):
		data["questions"] = [{} for _ in data["questions"]]


def _mini_task_block(course, block_id):
	"""Find the compiled Mini Task block and check the participant may open it."""
	import json

	from lms.lms.access import is_staff
	from lms.lms.learning_path import require_reference

	user = _require_participant()
	block_id = str(block_id or "")
	if not block_id or '"' in block_id:
		frappe.throw("Mini Task tidak ditemukan.")
	for lesson in frappe.get_all("Course Lesson", {"course": course, "content": ["like", f'%"{block_id}"%']}, ["name", "content"]):
		try:
			blocks = json.loads(lesson.content or "{}").get("blocks", [])
		except (TypeError, ValueError):
			continue
		block = next((b for b in blocks if b.get("id") == block_id and b.get("type") == "assignment"), None)
		if block and (block.get("data") or {}).get("questions"):
			data = block["data"]
			if not is_staff():
				require_reference("task", data["assignment"])
			return user, lesson.name, data
	frappe.throw("Mini Task tidak ditemukan.")


def _mini_task_progress(user, assignment):
	stored = frappe.db.get_value("DefaultValue", {"parent": user, "defkey": f"tv_minitask:{assignment}"}, "defvalue")
	try:
		value = frappe.parse_json(stored or "{}")
	except Exception:
		value = {}
	return value if isinstance(value, dict) else {}


def _word_lengths(item):
	# Blocks compiled before word lengths existed only stored the total length.
	return item.get("words") or [item.get("len") or 0]


def _mini_task_state(user, data, lesson=None):
	assignment, questions = data["assignment"], data["questions"]
	progress = _mini_task_progress(user, assignment)
	task = frappe.db.get_value("LMS Assignment", assignment, ["title", "question"], as_dict=True) or {}
	submission = frappe.db.get_value("LMS Assignment Submission", {"assignment": assignment, "member": user},
		["name", "status"], as_dict=True)
	# Display the task objective authored in Studio, not course/module coordinates.
	kicker = task.get("title")
	return {
		"assignment": assignment, "title": kicker, "instructions": task.get("question") or "",
		"layout": "inline" if data.get("layout") == "inline" else "panel",
		"questions": [{
			"q": item["q"],
			"title": item.get("title") or item["q"],
			"words": _word_lengths(item),
			# First hint refers to the material; second reveals boundary letters.
			"hints": 2 if item.get("letters") else 0,
			"answer": progress.get(str(index)),
		} for index, item in enumerate(questions)],
		"completed": bool(submission),
	}


@frappe.whitelist()
def get_mini_task(course: str, block_id: str):
	user, lesson, data = _mini_task_block(course, block_id)
	return _mini_task_state(user, data, lesson)


@frappe.whitelist()
def get_mini_task_hint(course: str, block_id: str, index: int, level: int):
	"""Two uses: a material clue, then first and last letters of each word."""
	from frappe.utils import cint

	_user, _lesson, data = _mini_task_block(course, block_id)
	index, level = cint(index), cint(level)
	if not 0 <= index < len(data["questions"]):
		frappe.throw("Pertanyaan tidak ditemukan.")
	item = data["questions"][index]
	if level not in (1, 2) or not item.get("letters"):
		frappe.throw("Petunjuk tidak tersedia.")
	words = []
	for length, (first, last) in zip(_word_lengths(item), item["letters"]):
		cells = ["_"] * length
		if length:
			cells[0] = first.upper()
		if level == 2 and length > 1:
			cells[-1] = last.upper()
		words.append(cells)
	clue = item.get("hint") or "Cari konsep yang ditanyakan pada materi lesson ini."
	return {"level": level, "words": words if level == 2 else [],
		"text": "Baca kembali materi lesson ini: " + clue if level == 1 else "Perhatikan huruf pertama dan terakhir setiap kata."}


def _complete_mini_task(user, lesson, course, data):
	"""All answers verified by the server: record the Mini Task as done (no grading, no points)."""
	from frappe.utils import escape_html

	from lms.lms.doctype.course_lesson.course_lesson import save_progress

	progress = _mini_task_progress(user, data["assignment"])
	answer = "<ol>" + "".join(
		f"<li><p>{escape_html(item['q'])}</p><p><strong>{escape_html(progress.get(str(index), ''))}</strong></p></li>"
		for index, item in enumerate(data["questions"])) + "</ol>"
	name = frappe.db.get_value("LMS Assignment Submission", {"assignment": data["assignment"], "member": user})
	if not name:
		doc = frappe.get_doc({"doctype": "LMS Assignment Submission", "assignment": data["assignment"],
			"member": user, "lesson": lesson, "answer": answer}).insert()
		name = doc.name
	# Participants cannot set grading fields themselves; the server checked every answer.
	frappe.db.set_value("LMS Assignment Submission", name, "status", "Pass")
	save_progress(lesson, course)


@frappe.whitelist(methods=["POST"])
@rate_limit(limit=60, seconds=60)
def check_mini_task_answer(course: str, block_id: str, index: int, answer: str):
	import json
	from frappe.utils import cint

	user, lesson, data = _mini_task_block(course, block_id)
	index = cint(index)
	if not 0 <= index < len(data["questions"]):
		frappe.throw("Pertanyaan tidak ditemukan.")
	answer = str(answer or "").strip()[:300]
	if not _normalize_answer(answer):
		frappe.throw("Jawaban masih kosong.")
	correct = _answer_hash(data["assignment"], answer) in data["questions"][index]["hash"]
	completed = False
	if correct:
		progress = _mini_task_progress(user, data["assignment"])
		progress[str(index)] = answer
		frappe.defaults.set_user_default(f"tv_minitask:{data['assignment']}", json.dumps(progress), user=user)
		if all(str(i) in progress for i in range(len(data["questions"]))):
			_complete_mini_task(user, lesson, course, data)
			completed = True
	return {"correct": correct, "completed": completed}
