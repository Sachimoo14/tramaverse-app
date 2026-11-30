# Copyright (c) 2021, FOSS United and contributors
# For license information, please see license.txt

import frappe
from frappe import _
from frappe.desk.doctype.notification_log.notification_log import make_notification_logs
from frappe.model.document import Document
from frappe.utils import cint


class LMSQuizSubmission(Document):
	def validate(self):
		from lms.lms.access import is_staff
		if not is_staff():
			from lms.lms.learning_path import require_reference
			require_reference('quiz',self.quiz)
		self.validate_if_max_attempts_exceeded()
		from lms.lms.learning_experience import quiz_presentation
		if quiz_presentation(self.quiz).get('mode') == 'game':
			# The native link fetches total_marks; game scoring needs question count instead.
			self.score_out_of = cint(frappe.db.get_value('LMS Quiz', self.quiz, 'limit_questions_to')) or frappe.db.count('LMS Quiz Question', {'parent': self.quiz})
		self.validate_marks()
		self.set_percentage()

	def on_update(self):
		self.notify_member()
		if self.course and self.member:
			from lms.lms.doctype.lms_certificate.lms_certificate import issue_completion_certificate
			issue_completion_certificate(self.course, self.member)

	def validate_if_max_attempts_exceeded(self):
		from lms.lms.learning_experience import quiz_presentation
		if quiz_presentation(self.quiz).get('mode') == 'game':
			return
		max_attempts = frappe.db.get_value("LMS Quiz", self.quiz, ["max_attempts"])
		if max_attempts == 0:
			return
		# Ulang otomatis (Penilaian): a learner who has not passed yet may always retry.
		from lms.lms.admin_grading import may_retry

		if may_retry(self.member, self.quiz):
			return

		current_user_submission_count = frappe.db.count(
			self.doctype, filters={"quiz": self.quiz, "member": self.member}
		)
		if current_user_submission_count >= max_attempts:
			frappe.throw(
				_("You have exceeded the maximum number of attempts ({0}) for this quiz").format(
					max_attempts
				),
				MaximumAttemptsExceededError,
			)

	def validate_marks(self):
		self.score = 0
		for row in self.result:
			if cint(row.marks) > cint(row.marks_out_of):
				frappe.throw(
					_(
						"Marks for question number {0} cannot be greater than the marks allotted for that question."
					).format(row.idx)
				)
			else:
				self.score += cint(row.marks)

	def set_percentage(self):
		if self.score and self.score_out_of:
			self.percentage = (self.score / self.score_out_of) * 100

	def notify_member(self):
		if self.score != 0 and self.has_value_changed("score"):
			notification = frappe._dict(
				{
					"subject": _("You have got a score of {0} for the quiz {1}").format(
						(frappe.bold(self.score)), frappe.bold(self.quiz_title)
					),
					"email_content": _(
						"There has been an update on your submission. You have got a score of {0} for the quiz {1}"
					).format(frappe.bold(self.score), frappe.bold(self.quiz_title)),
					"document_type": self.doctype,
					"document_name": self.name,
					"for_user": self.member,
					"from_user": frappe.session.user,
					"type": "Alert",
					"link": "",
				}
			)

			make_notification_logs(notification, [self.member])


class MaximumAttemptsExceededError(frappe.DuplicateEntryError):
	pass
