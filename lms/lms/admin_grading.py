"""Penilaian: ranking peserta dari kuis, mini task, dan lab praktik (native LMS submissions).

Scores: quiz = best percentage; mini task / lab = score given by an admin when present,
otherwise Pass = 100 and Fail = 0 (native assignment submissions carry no numeric grade).
Native submissions do not record working time or lab hints, so those columns stay empty
until such data exists.

Everything is decided by the system: there is no admin review queue. With "ulang otomatis"
(default on) a learner who has not passed a quiz may retry without waiting for an admin;
the quiz attempt limit only applies once the learner has passed.
"""
import json
import re

import frappe
from frappe.utils import add_days, cint, flt, getdate, now_datetime

from lms.lms.access import audit, can, record, require, store

DEFAULT_SETTINGS = {"weights": {"quiz": 40, "mini": 30, "lab": 30}, "min_items": 3, "require_all": 1, "green": 85, "red": 70, "kkm": 70, "auto_retry": 1}
KIND_LABEL = {"quiz": "Kuis", "mini": "Mini task", "lab": "Lab"}
STOP = {"dan", "untuk", "di", "ke", "the", "of", "&", "-", "dengan", "yang"}
MONTHS = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"]


def settings():
	_, saved = record("grading/settings")
	result = json.loads(json.dumps(DEFAULT_SETTINGS))
	for key, value in (saved or {}).items():
		if key == "weights" and isinstance(value, dict):
			result["weights"].update({k: cint(v) for k, v in value.items() if k in result["weights"]})
		elif key in result:
			result[key] = cint(value)
	return result


def course_code(title, used):
	words = [w for w in re.split(r"[\s/]+", title or "") if w and w.lower() not in STOP]
	code = ("".join(w[0] for w in words[:4]) if len(words) > 1 else (words[0][:3] if words else "KRS")).upper()
	base, n = code, 2
	while code in used:
		code = f"{base}{n}"
		n += 1
	used.add(code)
	return code


def lab_assignments():
	ids = set()
	for lesson in frappe.db.sql("select content from `tabCourse Lesson` where content like '%%Lab Task%%'", as_dict=True):
		try:
			for block in frappe.parse_json(lesson.content).get("blocks", []):
				if block.get("type") == "assignment" and block.get("data", {}).get("task_type") == "Lab Task":
					ids.add(block["data"]["assignment"])
		except (ValueError, TypeError, KeyError, AttributeError):
			continue
	return ids


def cohort_label(value):
	d = getdate(value)
	return f"{MONTHS[d.month - 1]} {d.year}"


def admin_scores():
	rows = frappe.get_all("LMS Admin Panel Record", filters={"record_key": ["like", "grading/score/%"], "archived": 0}, fields=["record_key", "payload"])
	return {r.record_key.split("/", 2)[2]: flt(json.loads(r.payload or "{}").get("score")) for r in rows}


def may_retry(member, quiz):
	"""Automatic retry: a learner who has not passed this quiz yet is never blocked by the attempt limit."""
	if not member or member == "Guest" or not settings().get("auto_retry"):
		return False
	passing = flt(frappe.db.get_value("LMS Quiz", quiz, "passing_percentage")) or settings()["kkm"]
	return not frappe.db.exists("LMS Quiz Submission", {"member": member, "quiz": quiz, "percentage": [">=", passing]})


# ---------------------------------------------------------------- core computation
def collect(course="", category="", cohort="", member_type="", period="", search=""):
	cfg = settings()
	courses = [c for c in frappe.get_all("LMS Course", fields=["name", "title", "category"], order_by="title asc") if can("grading", course=c.name)]
	used = set()
	for c in courses:
		c.code = course_code(c.title, used)
	by_course = {c.name: c for c in courses}
	enrolls = frappe.get_all("LMS Enrollment", fields=["member", "member_name", "course", "creation", "payment"], filters={"course": ["in", list(by_course) or [""]]})
	_, b2b_members = record("grading/b2b")
	b2b = set(b2b_members.get("members") or [])
	# Category chips count courses with enrolled learners.
	active = {e.course for e in enrolls}
	chips = {}
	for c in courses:
		if c.name in active:
			chips[c.category or "Umum"] = chips.get(c.category or "Umum", 0) + 1
	if course and course in by_course:
		# A chosen course always belongs to its own category (the chip follows the course).
		category = by_course[course].category or "Umum"
	elif course:
		course = ""
	selected = [c for c in courses if c.name in active and (not category or (c.category or "Umum") == category) and (not course or c.name == course)]
	sel = {c.name for c in selected}
	since = add_days(getdate(), -cint(period)) if cint(period) else None
	labs = lab_assignments()
	scores = admin_scores()
	members = {}
	for e in enrolls:
		m = members.setdefault(e.member, {"member": e.member, "name": e.member_name or e.member, "courses": set(), "first": e.creation})
		m["courses"].add(e.course)
		m["first"] = min(m["first"], e.creation)
	for m in members.values():
		m["cohort"] = cohort_label(m["first"])
		m["b2b"] = m["member"] in b2b
	items = {}  # (member, kind, ref) -> item
	def add(member, kind, ref, title, course_name, score, passed, when):
		if course_name not in sel or (since and getdate(when) < since):
			return
		it = items.setdefault((member, kind, ref), {"kind": kind, "ref": ref, "title": title, "course": course_name, "scores": [], "passed_first": None, "member": member})
		if it["passed_first"] is None:
			it["passed_first"] = bool(passed)
		it["scores"].append(score)
	for s in frappe.get_all("LMS Quiz Submission", fields=["member", "quiz", "quiz_title", "course", "percentage", "passing_percentage", "creation"], order_by="creation asc"):
		add(s.member, "quiz", s.quiz, s.quiz_title or s.quiz, s.course, flt(s.percentage), flt(s.percentage) >= flt(s.passing_percentage or cfg["kkm"]), s.creation)
	for s in frappe.get_all("LMS Assignment Submission", fields=["name", "member", "assignment", "assignment_title", "course", "status", "creation"], order_by="creation asc"):
		if s.status not in ("Pass", "Fail") and s.name not in scores:
			continue
		score = scores.get(s.name, 100.0 if s.status == "Pass" else 0.0)
		add(s.member, "lab" if s.assignment in labs else "mini", s.assignment, s.assignment_title or s.assignment, s.course, score, score >= cfg["kkm"], s.creation)
	for it in items.values():
		it["score"] = max(it["scores"])
		it["attempts"] = len(it["scores"])
		it["last"] = it["scores"][-1]
	# available items per course
	available = {}
	for q in frappe.get_all("LMS Quiz", fields=["name", "course"], filters={"course": ["in", list(sel) or [""]]}):
		available.setdefault(q.course, set()).add(("quiz", q.name))
	for a in frappe.get_all("LMS Assignment", fields=["name", "course"], filters={"course": ["in", list(sel) or [""]]}):
		available.setdefault(a.course, set()).add(("lab" if a.name in labs else "mini", a.name))
	kinds_present = {k for v in available.values() for k, _ in v} | {it["kind"] for it in items.values()}
	active_courses = [c for c in courses if c.name in active]
	return cfg, active_courses, by_course, chips, selected, members, items, available, kinds_present


def summarize_member(m, items, cfg, kinds_present, by_course, available):
	mine = [it for it in items.values() if it["member"] == m["member"]]
	comp = {}
	for kind in ("quiz", "mini", "lab"):
		rows = [it for it in mine if it["kind"] == kind]
		comp[kind] = {"score": round(sum(r["score"] for r in rows) / len(rows), 1) if rows else None, "minutes": None,
			"attempts": round(sum(r["attempts"] for r in rows) / len(rows), 1) if rows else None, "hints": None, "count": len(rows)}
	weights = {k: cfg["weights"][k] for k in ("quiz", "mini", "lab") if comp[k]["score"] is not None and cfg["weights"][k] > 0}
	total = round(sum(comp[k]["score"] * w for k, w in weights.items()) / sum(weights.values()), 1) if weights else None
	needed = [k for k in ("quiz", "mini", "lab") if k in kinds_present and cfg["weights"][k] > 0]
	missing = [k for k in needed if comp[k]["score"] is None]
	reason = None
	if len(mine) < cfg["min_items"]:
		reason = f"baru {len(mine)} penilaian (minimal {cfg['min_items']})"
	elif cfg["require_all"] and missing:
		reason = "belum ada " + ", ".join(KIND_LABEL[k].lower() for k in missing)
	total_items = sum(len(available.get(c, ())) for c in m["courses"] if c in by_course)
	codes = sorted({by_course[it["course"]].code for it in mine if it["course"] in by_course} or {by_course[c].code for c in m["courses"] if c in by_course})
	struggles = [it for it in mine if it["attempts"] >= 3 or it["score"] < cfg["kkm"]]
	return {"member": m["member"], "name": m["name"], "codes": codes, "cohort": m["cohort"], "b2b": m["b2b"], "total": total, "quiz": comp["quiz"], "mini": comp["mini"], "lab": comp["lab"],
		"done": len(mine), "available": max(total_items, len(mine)), "minutes": None, "ranked": reason is None and total is not None, "reason": reason,
		"help": bool(struggles) and (total is None or total < cfg["red"] or any(it["attempts"] >= 3 for it in struggles)), "items": mine}


def trend(ranked):
	_, snap = record("grading/snapshot")
	previous = snap.get("ranks") or {}
	if not snap.get("date") or (getdate() - getdate(snap["date"])).days >= 7:
		store("grading/snapshot", {"date": str(getdate()), "ranks": {r["member"]: i + 1 for i, r in enumerate(ranked)}, "previous": previous})
		previous = snap.get("ranks") or {}
	else:
		previous = snap.get("previous") or {}
	for i, r in enumerate(ranked):
		before = previous.get(r["member"])
		r["trend"] = (before - (i + 1)) if before else None


def detail_rows(person, items, by_course, cfg):
	averages = {}
	for it in items.values():
		averages.setdefault((it["kind"], it["ref"]), []).append(it["score"])
	rows = []
	for it in sorted(person["items"], key=lambda x: (by_course[x["course"]].code if x["course"] in by_course else "", ["quiz", "mini", "lab"].index(x["kind"]), x["title"])):
		avg = sum(averages[(it["kind"], it["ref"])]) / len(averages[(it["kind"], it["ref"])])
		rows.append({"code": by_course[it["course"]].code if it["course"] in by_course else "—", "kind": it["kind"], "title": it["title"], "score": round(it["score"], 1),
			"minutes": None, "attempts": it["attempts"], "vs": round(it["score"] - avg, 1)})
	return rows


@frappe.whitelist()
def get_board(category: str = "", course: str = "", cohort: str = "", member_type: str = "", period: str = "", search: str = "", member: str = ""):
	require("grading")
	cfg, courses, by_course, chips, selected, members, items, available, kinds_present = collect(course, category, cohort, member_type, period, search)
	people = []
	for m in members.values():
		if not (m["courses"] & {c.name for c in selected}):
			continue
		if cohort and m["cohort"] != cohort:
			continue
		if member_type == "b2b" and not m["b2b"] or member_type == "individu" and m["b2b"]:
			continue
		if search and search.lower() not in (m["name"] or "").lower():
			continue
		people.append(summarize_member(m, items, cfg, kinds_present, by_course, available))
	ranked = sorted([p for p in people if p["ranked"]], key=lambda p: -p["total"])
	trend(ranked)
	for p in ranked:
		p["note"] = ("help", "Butuh bantuan") if p["help"] else None
	unranked = [p for p in people if not p["ranked"]]
	kpis = {}
	sel_items = [it for it in items.values() if any(it["member"] == p["member"] for p in people)]
	for kind in ("quiz", "mini", "lab"):
		rows = [it for it in sel_items if it["kind"] == kind]
		kpis[kind] = {"count": sum(it["attempts"] for it in rows), "score": round(sum(it["score"] for it in rows) / len(rows), 1) if rows else None,
			"minutes": None, "attempts": round(sum(it["attempts"] for it in rows) / len(rows), 1) if rows else None,
			"first_pass": round(100 * sum(1 for it in rows if it["passed_first"]) / len(rows)) if rows else None, "hints": None}
	hard = {}
	for it in sel_items:
		h = hard.setdefault((it["kind"], it["ref"]), {"kind": it["kind"], "title": it["title"], "code": by_course[it["course"]].code if it["course"] in by_course else "", "scores": [], "attempts": [], "passed": 0})
		h["scores"].append(it["score"])
		h["attempts"].append(it["attempts"])
		h["passed"] += it["score"] >= cfg["kkm"]
	hard_rows = sorted([{"kind": h["kind"], "title": h["title"], "code": h["code"], "score": round(sum(h["scores"]) / len(h["scores"]), 1), "minutes": None,
		"attempts": round(sum(h["attempts"]) / len(h["attempts"]), 1), "pass": round(100 * h["passed"] / len(h["scores"]))} for h in hard.values()], key=lambda r: (r["pass"], r["score"]))[:6]
	attention = []
	for p in sorted(people, key=lambda p: p["total"] if p["total"] is not None else 0):
		bad = [it for it in p["items"] if it["attempts"] >= 3 or it["score"] < cfg["kkm"]]
		if not bad:
			continue
		bullets = []
		for it in bad[:3]:
			code = by_course[it["course"]].code if it["course"] in by_course else ""
			if it["score"] >= cfg["kkm"]:
				bullets.append(f"Baru lulus {code} · {it['title']} setelah {it['attempts']}× coba (nilai {it['score']:g})")
			elif it["attempts"] > 1:
				bullets.append(f"Gagal {code} · {it['title']} {it['attempts']}× (nilai terakhir {it['last']:g})")
			else:
				bullets.append(f"{KIND_LABEL[it['kind']]} {it['title']} ({code}) nilai {it['score']:g} — di bawah KKM")
		worst = min(bad, key=lambda x: x["score"])
		if worst["kind"] == "quiz":
			advice = f"Ulang materi {worst['title']} sebelum mencoba lagi." + (" Peserta dapat mengulang kuis otomatis sampai lulus." if cfg["auto_retry"] else "")
		else:
			advice = f"{KIND_LABEL[worst['kind']]} dinilai otomatis. Peserta dapat mempelajari ulang materi {worst['title']} lalu mengerjakan ulang — sistem menilai kembali."
		attention.append({"member": p["member"], "name": p["name"], "issues": len(bad), "bullets": bullets, "advice": advice, "focus": worst["title"], "focus_kind": worst["kind"]})
		if len(attention) >= 3:
			break
	highlights = []
	quiz_best = max((it for it in sel_items if it["kind"] == "quiz"), key=lambda x: x["score"], default=None)
	if quiz_best:
		highlights.append({"label": "Skor kuis tertinggi", "member": members[quiz_best["member"]]["name"], "detail": f"{by_course[quiz_best['course']].code} · {quiz_best['title']} · {quiz_best['attempts']}× coba", "value": f"{quiz_best['score']:g}", "tone": "blue"})
	lab_best = max((it for it in sel_items if it["kind"] == "lab" and it["attempts"] == 1), key=lambda x: x["score"], default=None)
	if lab_best:
		highlights.append({"label": "Lab terbaik, lulus sekali coba", "member": members[lab_best["member"]]["name"], "detail": f"{by_course[lab_best['course']].code} · {lab_best['title']}", "value": f"{lab_best['score']:g}", "tone": "green"})
	focus = member if any(p["member"] == member for p in people) else (ranked[1]["member"] if len(ranked) > 1 else ranked[0]["member"] if ranked else (people[0]["member"] if people else None))
	person = next((p for p in people if p["member"] == focus), None)
	detail = None
	if person:
		rows = detail_rows(person, items, by_course, cfg)
		rank = next((i + 1 for i, p in enumerate(ranked) if p["member"] == focus), None)
		detail = {"member": focus, "name": person["name"], "rank": rank, "rows": rows, "count": len(rows), "minutes": None,
			"attempts": round(sum(r["attempts"] for r in rows) / len(rows), 1) if rows else None}
	for p in people:
		p.pop("items", None)
	cohorts = sorted({m["cohort"] for m in members.values()}, key=lambda c: (int(c.split()[1]), MONTHS.index(c.split()[0])))
	shown = {p["member"] for p in people}
	history = [r for r in history_rows({c.name for c in selected}, by_course, cfg, period=period) if r["member"] in shown]
	recent = history[:6]
	retries = sum(1 for r in history if r["attempt"] > 1)
	return {"settings": cfg, "chips": [{"category": k, "count": v} for k, v in sorted(chips.items())], "courses": [{"name": c.name, "title": c.title, "category": c.category or "Umum", "code": c.code} for c in courses],
		"selected_courses": len(selected), "cohorts": cohorts, "ranked": ranked, "unranked": unranked, "kpis": kpis, "hard": hard_rows, "attention": attention, "highlights": highlights,
		"recent": recent, "retries": retries, "history_total": len(history), "detail": detail, "empty": not items,
		"can": {"settings": can("grading", "approve"), "export": can("grading", "export")}}


# ---------------------------------------------------------------- actions
@frappe.whitelist(methods=["POST"])
def save_settings(data: dict):
	require("grading", "approve")
	if not isinstance(data, dict):
		frappe.throw("Pengaturan tidak valid.")
	weights = {k: max(0, min(100, cint((data.get("weights") or {}).get(k)))) for k in ("quiz", "mini", "lab")}
	if sum(weights.values()) != 100:
		frappe.throw("Total bobot kuis, mini task, dan lab harus 100%.")
	green, red = cint(data.get("green")), cint(data.get("red"))
	if not 0 < red < green <= 100:
		frappe.throw("Batas merah harus lebih kecil dari batas hijau (1–100).")
	value = {"weights": weights, "min_items": max(1, min(50, cint(data.get("min_items")))), "require_all": 1 if data.get("require_all") else 0,
		"green": green, "red": red, "kkm": max(1, min(100, cint(data.get("kkm")) or red)), "auto_retry": 1 if data.get("auto_retry") else 0}
	store("grading/settings", value)
	audit("grading", "settings", "ranking", value)
	return value


# ---------------------------------------------------------------- history (read-only)
def history_rows(course_names, by_course, cfg, kind="", search="", period=""):
	"""Every graded attempt, newest first, numbered per learner and item."""
	names = list(course_names) or [""]
	labs = lab_assignments()
	scores = admin_scores()
	rows = []
	if kind in ("", "quiz"):
		for s in frappe.get_all("LMS Quiz Submission", fields=["member", "member_name", "quiz", "quiz_title", "course", "percentage", "passing_percentage", "creation"], filters={"course": ["in", names]}):
			passing = flt(s.passing_percentage) or cfg["kkm"]
			rows.append({"when": s.creation, "member": s.member, "name": s.member_name or s.member, "course": s.course, "kind": "quiz", "ref": s.quiz,
				"title": s.quiz_title or s.quiz, "score": flt(s.percentage), "passed": flt(s.percentage) >= passing})
	if kind in ("", "mini", "lab"):
		for s in frappe.get_all("LMS Assignment Submission", fields=["name", "member", "member_name", "assignment", "assignment_title", "course", "status", "creation"], filters={"course": ["in", names]}):
			k = "lab" if s.assignment in labs else "mini"
			if kind and k != kind:
				continue
			graded = s.status in ("Pass", "Fail") or s.name in scores
			score = scores.get(s.name, 100.0 if s.status == "Pass" else 0.0) if graded else None
			rows.append({"when": s.creation, "member": s.member, "name": s.member_name or s.member, "course": s.course, "kind": k, "ref": s.assignment,
				"title": s.assignment_title or s.assignment, "score": score, "passed": (score >= cfg["kkm"]) if graded else None})
	rows.sort(key=lambda r: r["when"])
	counter = {}
	for r in rows:
		key = (r["member"], r["kind"], r["ref"])
		counter[key] = counter.get(key, 0) + 1
		r["attempt"] = counter[key]
	since = add_days(getdate(), -cint(period)) if cint(period) else None
	needle = (search or "").strip().lower()
	rows = [r for r in rows if (not since or getdate(r["when"]) >= since) and (not needle or needle in (r["name"] or "").lower() or needle in (r["title"] or "").lower())]
	rows.reverse()
	for r in rows:
		c = by_course.get(r["course"])
		r.update({"code": c.code if c else "—", "course_title": c.title if c else r["course"], "when": str(r["when"])[:19]})
		r.pop("ref", None)
	return rows


@frappe.whitelist()
def get_history(category: str = "", course: str = "", kind: str = "", search: str = "", period: str = "", start: int = 0):
	require("grading")
	cfg, courses, by_course, chips, selected, members, items, available, kinds_present = collect(course, category, "", "", "", "")
	kind = kind if kind in ("quiz", "mini", "lab") else ""
	rows = history_rows({c.name for c in selected}, by_course, cfg, kind, search, period)
	start = max(0, cint(start))
	return {"chips": [{"category": k, "count": v} for k, v in sorted(chips.items())], "courses": [{"name": c.name, "title": c.title, "category": c.category or "Umum", "code": c.code} for c in courses],
		"selected_courses": len(selected), "settings": cfg, "total": len(rows), "start": start, "rows": rows[start:start + 50],
		"summary": {"attempts": len(rows), "passed": sum(1 for r in rows if r["passed"]), "retries": sum(1 for r in rows if r["attempt"] > 1)}, "empty": not rows and not items}


@frappe.whitelist(methods=["POST"])
def log_export(rows: int = 0):
	require("grading", "export")
	audit("grading", "export", "ranking", {"rows": cint(rows)})
	return {"logged": True}
