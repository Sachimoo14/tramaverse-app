"""Authenticated adapter for the supplied TRAMAVERSE administration studio.

Native LMS documents remain authoritative. Panel records hold presentation
metadata and features which don't have a native LMS equivalent.
"""
import copy
import hashlib
import json
import re
from datetime import datetime

import frappe
from frappe.utils import cint, flt, get_datetime, now_datetime, strip_html, escape_html

RECORD = "LMS Admin Panel Record"
COLLECTIONS = {"courses", "quizzes", "labs", "vouchers", "settings", "members", "grants", "submissions", "threads", "invites", "games", "players"}
SETTING_FIELDS={"allowGuest":"allow_guest_access","disableSignup":"disable_signup","dwellTime":"lesson_dwell_time","enforceVideo":"enforce_video_completion","enforceQuiz":"enforce_quiz_completion","enforceAssignment":"enforce_assignment_completion","preventSkip":"prevent_skipping_videos","disablePwa":"disable_pwa"}


def require_admin(module=None, action="view", resource=None, **scope):
	from lms.lms.access import is_staff, require
	if module:
		return require(module, action, resource, **scope)
	if not is_staff(area="lms"):
		frappe.throw("Akses Admin LMS diperlukan.", frappe.PermissionError)


def unpack(value, default=None):
	try:
		return json.loads(value) if isinstance(value, str) and value else copy.deepcopy(value if value is not None else default)
	except (ValueError, TypeError):
		return copy.deepcopy(default)


def milliseconds(value):
	return int(get_datetime(value).timestamp() * 1000) if value else 0


def digest(value):
	return hashlib.sha256(json.dumps(value, sort_keys=True, ensure_ascii=False).encode()).hexdigest()


def merge(target, patch):
	for key, value in patch.items():
		if isinstance(value, dict) and isinstance(target.get(key), dict):
			merge(target[key], value)
		else:
			target[key] = copy.deepcopy(value)
	return target


def records():
	return {row.record_key: row for row in frappe.get_all(RECORD, fields=["name", "record_key", "payload", "native_refs", "modified", "archived", "owner"], limit_page_length=10000)}


def record_data(row):
	return unpack(row.payload, {}) if row else {}


def native_id(collection, identifier, rows=None):
	row = (rows or records()).get(collection + "/" + identifier)
	return (unpack(row.native_refs, {}) or {}).get("name", identifier) if row else identifier


def reverse_ids(collection, rows):
	return {unpack(row.native_refs, {}).get("name", path.split("/", 1)[1]): path.split("/", 1)[1] for path, row in rows.items() if path.startswith(collection + "/")}


def native_block(block):
	"""Project a native EditorJS block while retaining its lossless original."""
	kind, data = block.get("type"), block.get("data", {})
	content, out_type, title = {}, "materi", "Materi Pembelajaran"
	if kind == "quiz": out_type, title, content = "quiz", "Kuis modul", {"quizId":data.get("quiz", "")}
	elif kind == "markdown": content = {"body": data.get("text", "")}
	elif kind == "paragraph": content = {"body": strip_html(data.get("text", ""))}
	elif kind == "header": content = {"body": "#" * min(3, cint(data.get("level")) or 2) + " " + strip_html(data.get("text", ""))}
	elif kind == "list":
		def item_text(item): return item.get("content", "") if isinstance(item, dict) else str(item)
		content = {"body": "\n".join("- " + item_text(item) for item in data.get("items", []))}
	elif kind == "notebook": title, content = data.get("title") or "Catatan", {"body": data.get("text", "")}
	elif kind == "embed": out_type, title, content = "video", "Video Pembelajaran", {"url": data.get("source") or data.get("embed", ""), "notes": data.get("caption", ""), "source": "link"}
	elif kind in ("upload", "image"):
		url = data.get("file_url") or data.get("url") or (data.get("file") or {}).get("url", "")
		ext = str(data.get("file_type") or url.split(".")[-1]).lower()
		out_type = "video" if ext in ("mp4", "webm", "mov") else "image" if ext in ("png", "jpg", "jpeg", "gif", "webp", "svg") or kind == "image" else "resource"
		title, content = {"video":"Video Pembelajaran", "image":"Ilustrasi", "resource":"Lampiran"}[out_type], {"assetUrl":url, "caption":data.get("caption", ""), "source":"upload", "fileName":url.split("/")[-1]}
	elif kind == "assignment" and frappe.db.exists("LMS Assignment", data.get("assignment")):
		task = frappe.get_doc("LMS Assignment", data["assignment"])
		out_type = "tasklab" if data.get("task_type") == "Lab Task" else "minitask"
		title, content = task.title, {"prompt":task.question, "objective":task.question, "answerType":"file" if task.type in ("Document", "PDF", "Image") else "link" if task.type == "URL" else "text", "_assignment":task.name, "points":100, "steps":[]}
	else:
		# Keep unknown interactive blocks intact; don't flatten or discard them.
		content, title = {"body":"Blok " + str(kind) + ". Gunakan editor LMS untuk pengaturan lanjutan."}, "Blok " + str(kind)
	out = {"id":block.get("id") or "b-" + digest(block)[:12], "type":out_type, "title":title, "collapsed":False, "hidden":False, "content":content}
	out["_native"] = copy.deepcopy(block)
	out["_source"] = digest({"type":out_type, "title":title, "content":content, "hidden":False})
	return out


def project_course(course, panel=None, identifier=None):
	from lms.lms.utils import get_course_outline, get_editorjs_blocks
	panel = panel or {}
	result = copy.deepcopy(panel)
	result.update({"id":identifier or course.name, "_native_name":course.name, "_native_modified":str(course.modified), "title":course.title, "slug":course.name, "category":course.category or "", "description":course.description or "", "outcomes":course.get("custom_outcomes") or panel.get("outcomes", ""), "status":"published" if course.published else "draft", "paid":bool(course.paid_course), "price":course.original_price or course.course_price or 0, "salePrice":course.course_price if course.original_price and course.original_price > course.course_price else "", "coverUrl":course.image or "", "certificate":bool(course.enable_certification), "createdAt":milliseconds(course.creation), "updatedAt":milliseconds(course.modified), "color":panel.get("color", "#2F47D8")})
	old_lessons = {lesson.get("_native_name", lesson.get("id")):lesson for module in panel.get("modules", []) for lesson in module.get("lessons", [])}
	old_modules = {module.get("_native_name", module.get("id")):module for module in panel.get("modules", [])}
	modules = []
	for chapter in get_course_outline(course.name):
		old_module = old_modules.get(chapter.name, {})
		module = {**old_module, "id":old_module.get("id", chapter.name), "_native_name":chapter.name, "title":chapter.title, "published":old_module.get("published", True), "lessons":[]}
		for row in chapter.lessons:
			lesson = frappe.get_doc("Course Lesson", row.name)
			old = old_lessons.get(row.name, {})
			if old.get("_native_modified") == str(lesson.modified):
				model = copy.deepcopy(old)
			else:
				blocks = [native_block(block) for block in get_editorjs_blocks(lesson.content)]
				if not blocks and lesson.body: blocks = [{"id":"body-"+lesson.name,"type":"materi","title":"Materi Pembelajaran","hidden":False,"content":{"body":lesson.body}}]
				if lesson.youtube: blocks.insert(0,{"id":"youtube-"+lesson.name,"type":"video","title":"Video Pembelajaran","hidden":False,"content":{"source":"link","url":"https://www.youtube.com/watch?v="+lesson.youtube,"notes":lesson.get("youtube_caption") or ""}})
				model = {**old, "blocks":blocks}
			model.update({"id":old.get("id", lesson.name), "_native_name":lesson.name, "_native_modified":str(lesson.modified), "title":lesson.title, "preview":bool(lesson.include_in_preview), "published":old.get("published", True)})
			model["_source_blocks"] = digest(model.get("blocks", []))
			module["lessons"].append(model)
		for hidden in old_module.get("lessons",[]):
			if hidden.get("published") is False and hidden.get("_native_name") not in {item.get("_native_name") for item in module["lessons"]}: module["lessons"].append(copy.deepcopy(hidden))
		modules.append(module)
	result["modules"] = modules
	for module in panel.get("modules",[]):
		if module.get("published") is False and module.get("_native_name") not in {item.get("_native_name") for item in modules}: modules.append(copy.deepcopy(module))
	return result


def mini_task_outdated(block):
	"""True when a Mini Task with auto-checked questions was compiled before hint letters existed."""
	if not (block.get("content") or {}).get("checks"): return False
	if not block.get("_native"): return False  # panel-authored blocks always compile
	questions = ((block.get("_native") or {}).get("data") or {}).get("questions")
	return not questions or any("letters" not in q for q in questions)


def compile_blocks(blocks, course):
	compiled = []
	for block in blocks:
		if block.get("hidden"): continue
		kind, data = block.get("type"), block.get("content") or {}
		unchanged = block.get("_native") and block.get("_source") == digest({"type":kind,"title":block.get("title"),"content":data,"hidden":False})
		# Recompile Mini Tasks stored in an older question format (no hint letters yet).
		if kind == "minitask" and mini_task_outdated(block): unchanged = False
		if unchanged:
			compiled.append(copy.deepcopy(block["_native"])); continue
		if kind in ("minitask", "tasklab"):
			name = data.get("_assignment")
			task = frappe.get_doc("LMS Assignment", name) if name and frappe.db.exists("LMS Assignment",name) else frappe.new_doc("LMS Assignment")
			task.title = block.get("title") or ("Mini Task" if kind == "minitask" else "Lab Task")
			task.type = {"file":"Document", "link":"URL"}.get(data.get("answerType"), "Text")
			task.course = course
			task.question = data.get("prompt") or data.get("objective") or "<p>Instruksi tugas belum ditambahkan.</p>"
			if kind == "tasklab":
				task.question += "<ol>" + "".join("<li>"+escape_html(str(item))+"</li>" for item in data.get("steps",[]) if item) + "</ol>"
				if data.get("labUrl"): task.question += "<p>Link lab: " + escape_html(data["labUrl"]) + "</p>"
				# Keep existing Linux tasks intact; publish the selected Windows environment.
				lab = {}
				if data.get("labId"):
					payload = frappe.db.get_value(RECORD, {"record_key":"labs/" + str(data["labId"]), "archived":0}, "payload")
					lab = unpack(payload, {}) or {}
				environment = str(lab.get("os") or data.get("environment") or "")
				if "windows" in environment.lower():
					task.question += "<p>Lingkungan lab: " + escape_html(environment) + "</p>"
					remote = lab.get("remote") or {}
					if lab.get("mode") == "remote":
						url = str(remote.get("url") or "")
						if re.match(r"^https?://", url, re.I):
							task.question += '<p>Lab Windows: <a href="' + escape_html(url) + '">Buka lab</a></p>'
						if remote.get("rdpHost"):
							task.question += "<p>RDP: " + escape_html(str(remote["rdpHost"])) + ":" + str(cint(remote.get("rdpPort")) or 3389) + "</p>"
			task.save(ignore_permissions=True)
			data["_assignment"] = task.name
			native = {"assignment":task.name,"task_type":"Lab Task" if kind == "tasklab" else "Mini Task"}
			if kind == "minitask":
				# Auto-checked questions: participants only ever receive salted answer hashes.
				from lms.lms.participant_dashboard import compile_mini_task_checks
				checks = compile_mini_task_checks(task.name, data.get("checks"))
				if checks:
					native.update({"questions":checks,
						"layout":"inline" if data.get("layout") == "inline" else "panel"})
			compiled.append({"id":block["id"],"type":"assignment","data":native})
		elif kind == "quiz":
			quiz_id = data.get("quizId") or ""
			quiz_name = native_id("quizzes", quiz_id, records())
			if not quiz_name or not frappe.db.exists("LMS Quiz", quiz_name):
				frappe.throw("Pilih kuis yang tersedia sebelum menyimpan lesson.")
			quiz_course = frappe.db.get_value("LMS Quiz", quiz_name, "course")
			if quiz_course and quiz_course != course:
				frappe.throw("Kuis tidak sesuai dengan course ini.")
			compiled.append({"id":block["id"],"type":"quiz","data":{"quiz":quiz_name}})
		elif kind == "image": compiled.append({"id":block["id"],"type":"image","data":{"url":data.get("assetUrl", ""),"caption":data.get("caption", "")}})
		elif kind == "video":
			url = data.get("assetUrl") if data.get("source") == "upload" else data.get("url")
			if not url: continue
			match = re.search(r"(?:youtu\.be/|v=|embed/|shorts/)([\w-]{11})",url)
			if match: compiled.append({"id":block["id"],"type":"embed","data":{"service":"youtube","source":url,"embed":"https://www.youtube.com/embed/"+match.group(1),"caption":data.get("notes", "")}})
			else: compiled.append({"id":block["id"],"type":"upload","data":{"file_url":url,"file_type":url.split("?")[0].split(".")[-1]}})
		elif kind == "resource":
			url = data.get("assetUrl") or data.get("url") or ""
			compiled.append({"id":block["id"],"type":"markdown","data":{"text":"## "+(block.get("title") or "Lampiran")+"\n\n"+data.get("desc", "")+"\n\n[Lihat lampiran]("+url+")"}})
		elif kind == "live": compiled.append({"id":block["id"],"type":"markdown","data":{"text":"## "+(block.get("title") or "Sesi Live")+"\n\n"+data.get("datetime", "")+"\n\n"+data.get("agenda", "")+"\n\n[Gabung sesi]("+data.get("meetUrl", "")+")"}})
		else: compiled.append({"id":block["id"],"type":"markdown","data":{"text":data.get("body", "")}})
	return {"time":0,"version":"2.29.0","blocks":compiled}


def sync_course(data, refs):
	from lms.lms.utils import can_modify_course
	name = refs.get("name") or data.get("_native_name")
	exists = name and frappe.db.exists("LMS Course",name)
	if exists and not can_modify_course(name): frappe.throw("Anda tidak memiliki izin mengedit course ini.",frappe.PermissionError)
	course = frappe.get_doc("LMS Course",name) if exists else frappe.new_doc("LMS Course")
	if exists and data.get("_native_modified") and str(course.modified) != data["_native_modified"]: frappe.throw("Course berubah di editor lain. Muat ulang sebelum menyimpan.")
	course.title = str(data.get("title") or "Kursus baru")[:140]
	course.description = data.get("description") or "<p>"+escape_html(course.title)+"</p>"
	course.short_introduction = strip_html(course.description)[:200] or course.title
	course.category = data.get("category") or ""
	if course.category and not frappe.db.exists("LMS Category",course.category): frappe.get_doc({"doctype":"LMS Category","category":course.category}).insert(ignore_permissions=True)
	course.paid_course = cint(bool(data.get("paid")))
	course.currency = course.currency or "IDR"
	course.course_price = max(0,flt(data.get("salePrice") if data.get("salePrice") not in (None, "") else data.get("price"))) if course.paid_course else 0
	course.original_price = max(course.course_price,flt(data.get("price"))) if course.paid_course else 0
	if data.get("coverUrl"): course.image = data["coverUrl"]
	course.enable_certification = cint(bool(data.get("certificate")))
	if not course.instructors: course.append("instructors",{"instructor":frappe.session.user})
	published = data.get("status") == "published"
	if not exists: course.published = 0
	course.save(ignore_permissions=True)
	chapter_refs = []
	for mi, module in enumerate(data.get("modules", []),1):
		chapter_name = module.get("_native_name") or module.get("id")
		chapter_exists = frappe.db.exists("Course Chapter",chapter_name)
		if chapter_exists and frappe.db.get_value("Course Chapter",chapter_name,"course") != course.name: frappe.throw("Modul bukan milik course ini.")
		chapter = frappe.get_doc("Course Chapter",chapter_name) if chapter_exists else frappe.new_doc("Course Chapter")
		chapter.title, chapter.course = module.get("title") or "Modul "+str(mi), course.name
		if chapter.is_new(): chapter.save(ignore_permissions=True)
		lesson_refs = []
		for li, model in enumerate(module.get("lessons", []),1):
			lesson_name = model.get("_native_name") or model.get("id")
			lesson_exists = frappe.db.exists("Course Lesson",lesson_name)
			if lesson_exists and frappe.db.get_value("Course Lesson",lesson_name,"course") != course.name: frappe.throw("Lesson bukan milik course ini.")
			lesson = frappe.get_doc("Course Lesson",lesson_name) if lesson_exists else frappe.new_doc("Course Lesson")
			if lesson_exists and model.get("_native_modified") and str(lesson.modified) != model["_native_modified"]: frappe.throw("Materi berubah di editor lain. Muat ulang sebelum menyimpan.")
			lesson.title, lesson.chapter, lesson.course = model.get("title") or "Lesson "+str(li),chapter.name,course.name
			lesson.include_in_preview = cint(bool(model.get("preview")))
			# Lessons holding an outdated Mini Task format recompile once (see compile_blocks).
			stored = lesson.content or "" if lesson_exists else ""
			auto_checks = "\"questions\"" in stored and "\"letters\"" not in stored
			if not lesson_exists or auto_checks or model.get("_source_blocks") != digest(model.get("blocks", [])):
				lesson.content = json.dumps(compile_blocks(model.get("blocks", []),course.name),ensure_ascii=False)
				lesson.youtube = ""
				lesson.youtube_caption = ""
				lesson.body = ""
			lesson.save(ignore_permissions=True)
			model.update({"_native_name":lesson.name,"_native_modified":str(lesson.modified),"_source_blocks":digest(model.get("blocks", []))})
			if model.get("published") is not False: lesson_refs.append({"lesson":lesson.name})
		chapter.set("lessons",lesson_refs)
		chapter.save(ignore_permissions=True)
		module["_native_name"] = chapter.name
		if module.get("published") is not False: chapter_refs.append({"chapter":chapter.name})
	course.reload()
	course.set("chapters",chapter_refs)
	course.lessons=sum(sum(lesson.get("published") is not False for lesson in module.get("lessons",[])) for module in data.get("modules",[]) if module.get("published") is not False)
	course.published = cint(published)
	course.save(ignore_permissions=True)
	data.update({"_native_name":course.name,"_native_modified":str(course.modified),"updatedAt":milliseconds(course.modified)})
	refs["name"] = course.name
	return data


@frappe.whitelist()
def snapshot(section: str = '') -> dict:
	require_admin()
	from lms.lms.admin_panel_data import project_quiz, project_people, project_threads
	rows=records()
	collections={key:[] for key in COLLECTIONS}
	for path,row in rows.items():
		collection,identifier=path.split("/",1)
		if collection not in collections: continue  # Private admin workflow records.
		if not row.archived: collections[collection].append({**record_data(row),"id":identifier})
	course_map=reverse_ids("courses",rows)
	courses=[]
	for name in frappe.get_all("LMS Course",pluck="name",order_by="modified desc"):
		identifier=course_map.get(name,name)
		row=rows.get("courses/"+identifier)
		if row and row.archived: continue
		courses.append(project_course(frappe.get_doc("LMS Course",name),record_data(row),identifier))
	collections["courses"]=courses
	quiz_map=reverse_ids("quizzes",rows)
	collections["quizzes"]=[]
	for name in frappe.get_all("LMS Quiz",pluck="name"):
		identifier=quiz_map.get(name,name)
		row=rows.get("quizzes/"+identifier)
		if row and row.archived: continue
		collections["quizzes"].append(project_quiz(frappe.get_doc("LMS Quiz",name),record_data(row),identifier))
	for quiz in collections["quizzes"]: quiz["courseId"]=course_map.get(quiz.get("courseId"),quiz.get("courseId"))
	from lms.lms.access import is_staff
	light=bool(section and section not in ('penilaian','diskusi','dashboard-peserta'))
	people,grants,submissions,profiles,lesson_map=([],[],[],{}, {}) if light else project_people(rows,courses)
	people = [person for person in people if not is_staff(person["id"])]
	collections.update({"members":people,"grants":grants,"submissions":submissions,"threads":[] if light else project_threads(rows,lesson_map)})
	settings=record_data(rows.get("settings/app"))
	settings.setdefault("siteName","TRAMAVERSE")
	settings.setdefault("currency","IDR")
	settings.setdefault("categories",frappe.get_all("LMS Category",pluck="name",order_by="name"))
	native_settings=frappe.get_single("LMS Settings")
	for key,field in SETTING_FIELDS.items():
		if native_settings.meta.has_field(field): settings[key]=native_settings.get(field)
	collections["settings"]=[{**settings,"id":"app"}]
	# Native coupons also appear even if created in the existing LMS interface.
	voucher_names={unpack(row.native_refs,{}).get("name") for path,row in rows.items() if path.startswith("vouchers/")}
	for coupon in frappe.get_all("LMS Coupon",fields=["name","code","enabled","discount_type","percentage_discount","fixed_amount_discount","usage_limit","redemption_count"]):
		if coupon.name not in voucher_names: collections["vouchers"].append({"id":coupon.code,"code":coupon.code,"type":"percent" if coupon.discount_type=="Percentage" else "fixed","value":coupon.percentage_discount if coupon.discount_type=="Percentage" else coupon.fixed_amount_discount,"active":bool(coupon.enabled),"maxUses":coupon.usage_limit,"used":coupon.redemption_count,"_native_name":coupon.name})
	for collection,items in collections.items():
		for item in items:
			row=rows.get(collection+"/"+item["id"])
			item["_panel_version"]=str(row.modified) if row else ""
	from lms.lms.access import can, policy
	course_native = {row["id"]: row.get("_native_name") or row["id"] for row in courses}
	def visible_course(module, identifier):
		return can(module, "view", course=course_native.get(identifier, identifier))
	collections["courses"] = [row for row in courses if any(visible_course(module, row["id"]) for module in ("courses", "lessons", "grading", "pricing", "enrollment"))]
	for row in collections["courses"]:
		if not any(visible_course(module, row["id"]) for module in ("lessons", "grading")):
			row["modules"] = []
		elif not visible_course('lessons',row['id']):
			for chapter in row.get('modules',[]):
				chapter['lessons'] = [{key:lesson.get(key) for key in ('id','title')}|{'blocks':[{key:block.get(key) for key in ('id','type','title')}|{'content':{key:block.get('content',{}).get(key) for key in ('prompt','objective','rubric','points','needReport')}} for block in lesson.get('blocks',[]) if block.get('type') in ('minitask','tasklab')]} for lesson in chapter.get('lessons',[])]
	collections["quizzes"] = [row for row in collections["quizzes"] if can("quiz", "view", row.get("_native_name") or row["id"], course=course_native.get(row.get("courseId")))]
	visible_members = set()
	for row in grants:
		row["courses"] = {cid: grant for cid, grant in row.get("courses", {}).items() if any(visible_course(module, cid) for module in ("enrollment", "grading", "courses", "discussion"))}
		if row["courses"]:
			visible_members.add(row["id"])
	collections["grants"] = [row for row in grants if row["courses"] and can("enrollment")]
	allowed_people = []
	for person in people:
		uid = person["id"]
		if not (can("participants", member=uid) or can("sales", member=uid) or uid in visible_members and (can("grading") or can("discussion"))):
			continue
		person["orders"] = {key: value for key, value in person.get("orders", {}).items() if can("sales", course=course_native.get(value.get("courseId")), member=uid)}
		if not can("participants", member=uid):
			person.pop("email", None)
		person.pop("roles", None)  # Staff are managed by the separate admin module.
		allowed_people.append(person)
	collections["members"] = allowed_people
	collections["submissions"] = []
	if can("grading") or can("participants"):
		for row in submissions:
			row["answers"] = {key: answer for key, answer in row.get("answers", {}).items() if visible_course("grading", answer.get("courseId"))}
			row["completed"] = {key: value for key, value in row.get("completed", {}).items() if any(visible_course(m, key.split("__")[0]) for m in ("grading", "courses", "participants"))}
			row["attempts"] = [a for a in row.get("attempts", []) if visible_course("grading", a.get("courseId"))]
			if row["answers"] or row["completed"] or row["attempts"]:
				collections["submissions"].append(row)
	if not can("discussion"):
		collections["threads"] = []
	else:
		for row in collections["threads"]:
			row["posts"] = {key: post for key, post in row.get("posts", {}).items() if visible_course("discussion", post.get("courseId"))}
		collections["threads"] = [row for row in collections["threads"] if row.get("posts")]
	for collection, module in (("vouchers", "pricing"), ("labs", "labs"), ("invites", "participants"), ("games", "quiz"), ("players", "quiz")):
		if not can(module):
			collections[collection] = []
	if not can("settings"):
		collections["settings"] = [{"id": "app", "siteName": settings.get("siteName", "TRAMAVERSE"), "currency": settings.get("currency", "IDR")}]
	profiles = {uid: {"name": value.get("name")} for uid, value in profiles.items() if uid in {row["id"] for row in allowed_people}}
	versions = {collection + "/" + item["id"]: item.get("_panel_version", "") for collection, items in collections.items() for item in items}
	return {"collections":collections,"versions":versions,"profiles":profiles,"permissions":policy(),"user":{"id":frappe.session.user,"name":frappe.get_cached_value("User",frappe.session.user,"full_name"),"canEdit":True,"permissions":policy()},"csrf":frappe.sessions.get_csrf_token() if getattr(frappe.local,"session_obj",None) else ""}


def current_data(collection,identifier,rows):
	row=rows.get(collection+"/"+identifier)
	if collection in ("courses","members","threads","submissions","grants","quizzes"):
		# Native projections supply IDs/values for documents not edited in the
		# studio yet and prevent a patch from discarding native fields.
		for item in snapshot()["collections"][collection]:
			if item["id"]==identifier: return item
	return record_data(row)


@frappe.whitelist(methods=["POST"])
def write_record(path: str, data: dict, mode: str = "set", expected: str = "") -> dict:
	require_admin()
	from lms.lms.admin_panel_data import sync_quiz,sync_member,sync_grants,sync_grades,sync_threads,sync_voucher
	if "/" not in path: frappe.throw("Lokasi data tidak valid.")
	collection,identifier=path.split("/",1)
	if collection not in COLLECTIONS or not identifier or len(path)>250: frappe.throw("Lokasi data tidak valid.")
	if mode not in ("set","update","delete"): frappe.throw("Operasi tidak valid.")
	if not isinstance(data,dict) or len(json.dumps(data))>5_000_000: frappe.throw("Data panel tidak valid atau terlalu besar.")
	rows=records();row=rows.get(path)
	from lms.lms.access import require, can, audit
	module = {"courses":"courses", "quizzes":"quiz", "members":"participants", "grants":"enrollment", "submissions":"grading", "threads":"discussion", "vouchers":"pricing", "labs":"labs", "settings":"settings", "invites":"participants", "games":"quiz", "players":"quiz"}[collection]
	resource = native_id(collection, identifier, rows)
	action = "delete" if mode == "delete" else "edit" if row or frappe.db.exists({"courses":"LMS Course", "quizzes":"LMS Quiz"}.get(collection, RECORD), resource) else "create"
	if collection in ("members", "grants"):
		require(module, "manage" if collection == "grants" else "edit", member=identifier)
	elif collection in ("submissions", "threads"):
		require(module, "edit")
	elif collection in ("courses", "quizzes") and action != "create":
		require(module, action, resource)
	else:
		require(module, action, path, owner=row.owner if row else frappe.session.user)
	if collection == "members":
		current = current_data(collection, identifier, rows)
		if "roles" in data:
			frappe.throw("Kelola role melalui Manajemen Admin, bukan Data Peserta.", frappe.PermissionError)
		if "orders" in data and digest(data["orders"]) != digest(current.get("orders", {})):
			require("sales", "edit", member=identifier)
	if collection in ('quizzes','labs'):
		if data.get('courseId'):
			require(module,'edit',course=native_id('courses',data['courseId'],rows))
		if data.get('status') and data.get('status')!=record_data(row).get('status','draft'):
			require(module,'publish' if data['status']=='published' else 'unpublish',resource if row else None,owner=row.owner if row else frappe.session.user)
	if collection == "courses":
		current = project_course(frappe.get_doc("LMS Course", resource), record_data(row), identifier) if frappe.db.exists("LMS Course", resource) else {}
		for field in ("price", "salePrice", "paid"):
			if field in data and data[field] != current.get(field) and (current or data[field]):
				require("pricing", "edit" if current else "create", course=resource if current else None)
		if "modules" in data and digest(data["modules"]) != digest(current.get("modules", [])):
			require("lessons", "edit" if current else "create", course=resource if current else None)
		if "status" in data and data["status"] != current.get("status"):
			require("courses", "publish" if data["status"] == "published" else "unpublish", resource if current else None)
	if collection == "grants":
		for cid in data.get("courses", {}):
			require("enrollment", "manage", course=native_id("courses", cid, rows))
	if collection == "submissions":
		for answer in data.get("answers", {}).values():
			submission = answer.get("_native_submission")
			course = frappe.db.get_value("LMS Assignment Submission", submission, "course") if submission else None
			require("grading", "edit", course=course or native_id("courses", answer.get("courseId", ""), rows))
	if collection == "threads":
		for post in data.get("posts", {}).values():
			if post.get("parent"):
				parent = post["parent"]
				topic = parent.get("pid")
				root = record_data(rows.get("threads/" + parent.get("uid", ""))).get("posts", {}).get(topic, {})
				topic = root.get("_native_topic") or topic
				lesson = frappe.db.get_value("Discussion Topic", topic, "reference_docname")
				course = frappe.db.get_value("Course Lesson", lesson, "course") if lesson else None
				if not course and frappe.db.get_value("Discussion Topic", topic, "reference_doctype") != "User":
					frappe.throw("Sumber diskusi tidak ditemukan.")
				require("discussion", "edit", course=course)
			if post.get("courseId"):
				require("discussion", "edit", course=native_id("courses", post["courseId"], rows))
	if row and expected and str(row.modified)!=expected: frappe.throw("Data berubah oleh admin lain. Muat ulang sebelum menyimpan.")
	refs=unpack(row.native_refs,{}) if row else {}
	if mode=="delete":
		if collection in ("members","submissions","grants","threads"): frappe.throw("Data peserta tidak dapat dihapus dari panel ini.")
		if collection=="courses":
			name=refs.get("name") or identifier
			if frappe.db.exists("LMS Course",name):
				course=frappe.get_doc("LMS Course",name);course.published=0;course.save(ignore_permissions=True);refs["name"]=name
		payload=record_data(row)
	else:
		payload=merge(current_data(collection,identifier,rows),data) if mode=="update" else copy.deepcopy(data)
		payload["id"]=identifier
		if collection in ("courses","quizzes") and not row and identifier!=payload.get("_native_name"):
			def detach(value):
				if isinstance(value,dict):
					for key in ("_native_name","_native_modified","_source_blocks","_panel_version"): value.pop(key,None)
					if value.get("type") in ("minitask","tasklab"):
						value.pop("_native",None);value.pop("_source",None);value.get("content",{}).pop("_assignment",None)
					for child in value.values(): detach(child)
				elif isinstance(value,list):
					for child in value: detach(child)
			detach(payload)
		if collection=="courses": payload=sync_course(payload,refs)
		elif collection=="quizzes": payload=sync_quiz(payload,refs,rows)
		elif collection=="members": payload=sync_member(identifier,payload,refs,rows,changed=data)
		elif collection=="grants": sync_grants(identifier,payload,rows)
		elif collection=="submissions": sync_grades(identifier,payload)
		elif collection=="threads": payload=sync_threads(identifier,payload,rows)
		elif collection=="vouchers": payload=sync_voucher(payload,refs,rows)
		elif collection=="settings" and identifier=="app":
			settings=frappe.get_single("LMS Settings")
			for key,field in SETTING_FIELDS.items():
				if key in payload and settings.meta.has_field(field): settings.set(field,payload[key])
			settings.save(ignore_permissions=True)
			for category in payload.get("categories",[]):
				if category and not frappe.db.exists("LMS Category",category): frappe.get_doc({"doctype":"LMS Category","category":category}).insert(ignore_permissions=True)
		elif collection=="invites":
			frappe.only_for("System Manager")
			email=str(payload.get("email") or "").strip().lower()
			if not email or "@" not in email: frappe.throw("Email peserta tidak valid.")
			if not frappe.db.exists("User",email):
				frappe.get_doc({"doctype":"User","email":email,"first_name":payload.get("name") or email.split("@")[0],"send_welcome_email":0,"user_type":"Website User"}).insert(ignore_permissions=True)
			sync_member(email,{"roles":payload.get("roles") or {"lms_student":True}},refs,rows,changed={"roles":True})
			payload["uid"]=email
	doc=frappe.get_doc(RECORD,row.name) if row else frappe.get_doc({"doctype":RECORD,"record_key":path})
	stored_payload = merge(record_data(row), payload) if row and collection in ('grants','submissions','threads') else payload
	doc.payload=json.dumps(stored_payload,ensure_ascii=False)
	doc.native_refs=json.dumps(refs)
	doc.archived=cint(mode=="delete")
	doc.save(ignore_permissions=True)
	audit(module, action, path)
	payload["_panel_version"]=str(doc.modified)
	return {"data":payload,"modified":str(doc.modified)}


@frappe.whitelist()
def upload_asset():
	from lms.lms.access import require
	from frappe.utils.file_manager import save_file
	file=frappe.request.files.get("file")
	if not file: frappe.throw("Pilih file untuk diunggah.")
	content=file.read()
	if len(content)>20*1024*1024: frappe.throw("Ukuran file maksimal 20 MB.")
	filename=file.filename
	ext=filename.rsplit(".",1)[-1].lower()
	if ext not in {"png","jpg","jpeg","gif","webp","mp4","mov","webm","mp3","wav","ogg","pdf","ipynb","txt","csv","zip"}: frappe.throw("Tipe file tidak didukung.")
	context=frappe.form_dict.get("context") or ""
	module = "cms.media" if context in ("logo", "favicon", "cover-home") else "quiz" if context == "quiz-content" else "content" if context.startswith("cover-article") or context == "cover-news" else "roadmap" if context == "cover-roadmap" else "lessons"
	require(module, "create", course=frappe.form_dict.get("course") or None)
	public=context.startswith("cover-") or context in {"logo","favicon"}
	if public and ext not in {"png","jpg","jpeg","gif","webp"}: frappe.throw("Gambar harus PNG, JPG, GIF, atau WebP.")
	if public:
		from io import BytesIO
		from PIL import Image
		try:
			with Image.open(BytesIO(content)) as image:
				if image.width * image.height > 40_000_000:
					frappe.throw("Dimensi gambar terlalu besar.")
				image.verify()
		except Exception:
			frappe.throw("Isi file bukan gambar valid.")
	course=native_id("courses",frappe.form_dict.get("course") or "")
	attached=bool(course and frappe.db.exists("LMS Course",course))
	attachment=save_file(filename,content,"LMS Course" if attached else None,course if attached else None,is_private=not public)
	return {"id":attachment.name,"url":attachment.file_url,"sizeBytes":len(content)}


def hidden_discussions():
	"""Internal filter; it exposes no panel payload to learners."""
	topics,replies=set(),set()
	if not frappe.db.exists("DocType",RECORD): return topics,replies
	for row in frappe.get_all(RECORD,filters={"record_key":["like","threads/%"],"archived":0},fields=["payload"]):
		for post in record_data(row).get("posts",{}).values():
			if post.get("hidden"):
				if post.get("_native_topic"): topics.add(post["_native_topic"])
				if post.get("_native_reply"): replies.add(post["_native_reply"])
	return topics,replies
