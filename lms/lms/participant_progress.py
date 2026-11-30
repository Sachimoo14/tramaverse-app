"""Read-only participant report using the same records as the LMS administration.

No illustrative scores, durations, deadlines or competencies are inserted. Video
watch duration is the only native measured duration; it is labelled accordingly.
"""
from collections import defaultdict
from datetime import timedelta

import frappe
from frappe.utils import cint, flt, getdate


def _average(rows):
    return round(sum(flt(row.percentage) for row in rows) / len(rows), 1) if rows else None


def _in_period(value, start, end):
    return bool(value) and (start is None or getdate(value) >= start) and getdate(value) <= end


@frappe.whitelist()
def get_progress(period: str = "30"):
    from lms.lms.participant_dashboard import get_dashboard
    from lms.lms.learning_path import course_path

    if period not in ("7", "30", "all"):
        frappe.throw("Periode progres tidak valid.")
    dashboard = get_dashboard()  # Enforces session/preview and active enrollment scope.
    courses = dashboard.get("courses", [])
    names = [course.name for course in courses]
    user = frappe.session.user
    today = getdate()
    start = today - timedelta(days=int(period) - 1) if period != "all" else None
    previous_end = start - timedelta(days=1) if start else None
    previous_start = start - timedelta(days=int(period)) if start else None
    scope = {"member": user, "course": ["in", names or [""]]}
    completed = frappe.get_all("LMS Course Progress", {**scope, "status": "Complete"},
                               ["lesson", "course", "creation", "modified"])
    quizzes = frappe.get_all("LMS Quiz Submission", scope,
                             ["name", "quiz", "quiz_title", "course", "percentage", "passing_percentage", "creation"],
                             order_by="creation asc, name asc")
    videos = frappe.get_all("LMS Video Watch Duration", scope, ["watch_time", "modified"])
    tasks = frappe.get_all("LMS Assignment Submission", scope, ["assignment", "status", "modified"])
    paths = {course.name: course_path(course.name, user) for course in courses}
    lab_ids = {node["reference"] for path in paths.values() for node in path if node["kind"] == "lab"}

    def summary(begin, end):
        lessons = {row.lesson for row in completed if _in_period(row.creation, begin, end)}
        scores = [row for row in quizzes if _in_period(row.creation, begin, end)]
        labs = {row.assignment for row in tasks if row.assignment in lab_ids and row.status == "Pass"
                and _in_period(row.modified, begin, end)}
        seconds = sum(max(0, flt(row.watch_time)) for row in videos if _in_period(row.modified, begin, end))
        return {"hours": round(seconds / 3600, 1), "lessons": len(lessons), "quiz": _average(scores), "labs": len(labs)}

    current = summary(start, today)
    previous = summary(previous_start, previous_end) if start else None
    week_start = today - timedelta(days=today.weekday())
    # Four/five calendar buckets, bounded by the selected period.
    chart_start = start or (min([getdate(row.modified) for row in videos], default=today) - timedelta(days=6))
    chart_start = max(chart_start, today - timedelta(days=364))
    weeks = []
    cursor = chart_start - timedelta(days=chart_start.weekday())
    while cursor <= today:
        end = min(cursor + timedelta(days=6), today)
        seconds = sum(max(0, flt(row.watch_time)) for row in videos
                      if _in_period(row.modified, max(cursor, chart_start), end))
        weeks.append({"label": f"M{len(weeks) + 1}", "start": str(max(cursor, chart_start)),
                      "end": str(end), "hours": round(seconds / 3600, 2)})
        cursor += timedelta(days=7)
    latest_scores = {}
    for row in quizzes:
        latest_scores[row.quiz] = row
    completed_quizzes = {node["reference"] for path in paths.values() for node in path
                         if node["kind"] == "quiz" and node["complete"]}
    retry = next((row for row in reversed(quizzes) if latest_scores[row.quiz].name == row.name
                  and row.quiz not in completed_quizzes
                  and flt(row.percentage) < flt(row.passing_percentage)), None)
    if retry:
        node = next((node for node in paths.get(retry.course, []) if node["kind"] == "quiz" and node["reference"] == retry.quiz), None)
        retry = {**retry, "step": _step(node, retry.course) if node else None}
    report_courses = []
    competencies = defaultdict(lambda: {"complete": 0, "total": 0, "courses": []})
    for course in courses:
        path = paths[course.name]
        chapter_ids = {node["chapter"] for node in path}
        chapters_done = sum(all(node["complete"] for node in path if node["chapter"] == chapter) for chapter in chapter_ids)
        course_scores = [row for row in quizzes if row.course == course.name]
        dates = [row.modified for row in completed if row.course == course.name] + [row.creation for row in course_scores]
        pending = next((node for node in path if not node["complete"] and not node["locked"]), None)
        report_courses.append({"name": course.name, "title": course.title, "image": course.image,
                               "progress": round(flt(course.progress), 1), "status": course.status_label,
                               "chapters": len(chapter_ids), "chapters_done": chapters_done,
                               "quiz_average": _average(course_scores), "last_activity": str(max(dates)) if dates else None,
                               "next_title": pending["title"] if pending else None,
                               "step": _step(pending, course.name) if pending else None})
        category = course.category or "Umum"
        competencies[category]["total"] += len(path)
        competencies[category]["complete"] += sum(node["complete"] for node in path)
        competencies[category]["courses"].append({"name": course.name, "title": course.title})
    skills = [{"title": title, "progress": round(row["complete"] / row["total"] * 100) if row["total"] else 0,
               "courses": row["courses"]} for title, row in competencies.items()]
    skills.sort(key=lambda row: (-row["progress"], row["title"]))
    days = {getdate(row.creation) for row in completed}
    streak = 0
    day = today if today in days else today - timedelta(days=1)
    while day in days:
        streak += 1
        day -= timedelta(days=1)
    weekly_completed = len({row.lesson for row in completed if _in_period(row.creation, week_start, today)})
    deadlines = []
    batches = frappe.get_all("LMS Batch Enrollment", {"member": user}, pluck="batch")
    if batches:
        references = {(node["kind"], node["reference"]): (node, course.name, course.title)
                      for course in courses for node in paths[course.name] if not node["complete"]}
        scheduled = frappe.get_all("LMS Batch Timetable",
                                   {"parent": ["in", batches], "parenttype": "LMS Batch",
                                    "date": [">=", today - timedelta(days=30)]},
                                   ["name", "reference_doctype", "reference_docname", "date"], order_by="date asc")
        for item in scheduled:
            kinds = ("quiz",) if item.reference_doctype == "LMS Quiz" else ("task", "lab") if item.reference_doctype == "LMS Assignment" else ()
            match = next((references[(kind, item.reference_docname)] for kind in kinds
                          if (kind, item.reference_docname) in references), None)
            if match:
                node, course_name, course_title = match
                deadlines.append({"name": item.name, "title": node["title"], "date": str(item.date),
                                  "course_title": course_title, "step": _step(node, course_name)})
    quiz_trend = [dict(row) for row in quizzes if _in_period(row.creation, start, today)][-8:]
    thresholds = {flt(row["passing_percentage"]) for row in quiz_trend}
    return {"period": period, "summary": current, "previous": previous, "courses": report_courses,
            "weeks": weeks, "quiz_trend": quiz_trend,
            "passing_threshold": next(iter(thresholds)) if len(thresholds) == 1 else None,
            "retry": retry, "skills": skills, "deadlines": deadlines[:3],
            "weekly": {"completed": weekly_completed, "goal": cint(dashboard.get("weekly_goal")) or 5,
                       "days_left": 6 - today.weekday(), "streak": streak},
            "duration_source": "video", "as_of": str(today)}


def _step(node, course):
    if not node:
        return None
    chapter, lesson = node["number"].split("-")
    return {"course": course, "chapterNumber": int(chapter), "lessonNumber": int(lesson),
            "activity": node.get("block_id")}
