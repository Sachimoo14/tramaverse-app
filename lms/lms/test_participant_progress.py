"""Run with bench execute lms.lms.test_participant_progress.run_checks."""
from datetime import timedelta
from unittest.mock import patch

import frappe
from frappe.utils import getdate


def run_checks():
    from lms.lms.participant_progress import get_progress

    user = frappe.session.user
    today = getdate()
    course = frappe._dict(name="report-test", title="Kelas uji", image=None, category="Cyber Security",
                          progress=50, status_label="Berlangsung")
    nodes = [dict(chapter="module-a", number="1-1", kind="material", reference="lesson-a", title="Materi",
                  complete=True, locked=False),
             dict(chapter="module-a", number="1-2", kind="lab", reference="lab-a", title="Lab Windows",
                  complete=True, locked=False),
             dict(chapter="module-b", number="2-1", kind="quiz", reference="quiz-a", title="Kuis",
                  complete=False, locked=False, block_id="quiz-block")]
    rows = {
        "LMS Course Progress": [frappe._dict(lesson="lesson-a", course=course.name, creation=today, modified=today),
                                frappe._dict(lesson="lesson-old", course=course.name,
                                             creation=today-timedelta(days=40), modified=today-timedelta(days=40))],
        "LMS Quiz Submission": [frappe._dict(name="try-a", quiz="quiz-a", quiz_title="Kuis", course=course.name,
                                             percentage=60, passing_percentage=70, creation=today)],
        "LMS Video Watch Duration": [frappe._dict(watch_time=7200, modified=today)],
        "LMS Assignment Submission": [frappe._dict(assignment="lab-a", status="Pass", modified=today)],
        "LMS Batch Enrollment": ["batch-a"],
        "LMS Batch Timetable": [frappe._dict(name="schedule-a", reference_doctype="LMS Quiz",
                                             reference_docname="quiz-a", date=today+timedelta(days=2))],
    }

    def read(doctype, filters, *args, **kwargs):
        if doctype in ("LMS Course Progress", "LMS Quiz Submission", "LMS Video Watch Duration", "LMS Assignment Submission"):
            assert filters["member"] == user
            assert filters["course"] == ["in", [course.name]]
        if doctype == "LMS Batch Timetable":
            assert filters["parent"] == ["in", ["batch-a"]]
        return rows[doctype]

    with patch("lms.lms.participant_dashboard.get_dashboard", return_value={"courses": [course], "weekly_goal": 5}), \
            patch("lms.lms.learning_path.course_path", return_value=nodes), \
            patch("frappe.get_all", side_effect=read):
        current = get_progress("30")
        assert current["summary"] == {"hours": 2.0, "lessons": 1, "quiz": 60.0, "labs": 1}
        assert current["previous"]["lessons"] == 1
        assert sum(week["hours"] for week in current["weeks"]) == 2
        assert current["skills"][0]["progress"] == 67
        assert current["courses"][0]["chapters_done"] == 1
        assert current["courses"][0]["step"]["chapterNumber"] == 2
        assert current["retry"]["step"]["activity"] == "quiz-block"
        assert current["deadlines"][0]["name"] == "schedule-a"
        assert get_progress("7")["summary"]["lessons"] == 1
        assert get_progress("all")["summary"]["lessons"] == 2
        assert get_progress("all")["previous"] is None
        # The player's authoritative pass state survives a later failed retry.
        nodes[2]["complete"] = True
        assert get_progress("30")["retry"] is None
        nodes[2]["complete"] = False
        # An updated native grade immediately changes the report and retry state.
        rows["LMS Quiz Submission"][0].percentage = 90
        nodes[2]["complete"] = True
        updated = get_progress("30")
        assert updated["summary"]["quiz"] == 90
        assert updated["retry"] is None and updated["deadlines"] == []
        assert updated["skills"][0]["progress"] == 100
        for doctype in rows:
            rows[doctype] = []
        empty = get_progress("30")
        assert empty["summary"]["quiz"] is None and empty["summary"]["hours"] == 0
        assert empty["quiz_trend"] == [] and empty["retry"] is None
    return "PASS: periods, own scope, measured duration, native grades, ordered continuation, deadlines and empty states"
