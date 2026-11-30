# Copyright (c) 2021, FOSS United and contributors
# For license information, please see license.txt

import frappe
from frappe import _
from frappe.email.doctype.email_template.email_template import get_email_template
from frappe.model.document import Document
from frappe.model.naming import make_autoname
from frappe.utils import nowdate, flt, getdate, escape_html
from frappe.utils.telemetry import capture


class LMSCertificate(Document):
	def validate(self):
		self.validate_criteria()
		self.validate_duplicate_certificate()

	def autoname(self):
		self.name = make_autoname("hash", self.doctype)

	def after_insert(self):
		capture("certificate_issued", "lms")
		self.notify_certificate_ready()
		self.send_certification_email()

	def notify_certificate_ready(self):
		from urllib.parse import urlencode
		from lms.lms.utils import get_lms_route
		if frappe.db.exists("Notification Log", {"for_user": self.member, "document_type": self.doctype, "document_name": self.name}):
			return
		frappe.get_doc({
			"doctype": "Notification Log", "for_user": self.member, "from_user": "Administrator",
			"type": "Alert", "subject": "Sertifikat baru tersedia: " + escape_html(self.course_title or self.batch_title or "Pencapaian belajar"),
			"document_type": self.doctype, "document_name": self.name,
			"link": get_lms_route("sertifikat") + "?" + urlencode({"certificate": self.name}),
		}).insert(ignore_permissions=True)

	def send_certification_email(self):
		outgoing_email_account = frappe.get_cached_value(
			"Email Account", {"default_outgoing": 1, "enable_outgoing": 1}, "name"
		)
		if outgoing_email_account or frappe.conf.get("mail_login"):
			self.send_mail()

	def send_mail(self):
		subject = _("Congratulations on getting certified!")
		template = "certification"
		custom_template = frappe.db.get_single_value("LMS Settings", "certification_template")

		args = {
			"member_name": self.member_name,
			"course_name": self.course,
			"course_title": frappe.db.get_value("LMS Course", self.course, "title"),
			"name": self.name,
			"template": self.template,
		}

		if custom_template:
			email_template = get_email_template(custom_template, args)
			subject = email_template.get("subject")
			content = email_template.get("message")
		frappe.sendmail(
			recipients=self.member,
			subject=subject,
			template=template if not custom_template else None,
			content=content if custom_template else None,
			args=args,
			header=[subject, "green"],
		)

	def validate_criteria(self):
		self.validate_role_of_owner()
		if self.batch_name:
			self.validate_batch_enrollment()
		elif self.course:
			self.validate_course_enrollment()

	def validate_role_of_owner(self):
		roles = frappe.get_roles()
		is_admin = any(role in roles for role in ["Moderator", "Course Creator", "Batch Evaluator"])
		if not self.course and not self.batch_name and not is_admin:
			frappe.throw(_("Course or Batch is required to issue a certificate."))

	def validate_batch_enrollment(self):
		if self.batch_name:
			is_enrolled = frappe.db.exists(
				"LMS Batch Enrollment", {"batch": self.batch_name, "member": self.member}
			)
			if not is_enrolled:
				frappe.throw(_("Certification cannot be issued as the member is not enrolled in this batch."))

	def validate_course_enrollment(self):
		if self.course:
			is_enrolled = frappe.db.exists("LMS Enrollment", {"course": self.course, "member": self.member})
			if not is_enrolled:
				frappe.throw(
					_("Certification cannot be issued as the member is not enrolled in this course.")
				)

			completion_certificate = frappe.db.get_value("LMS Course", self.course, "enable_certification")
			if completion_certificate:
				progress = frappe.db.get_value(
					"LMS Enrollment", {"course": self.course, "member": self.member}, "progress"
				)
				if progress < 100:
					frappe.throw(
						_("Certification cannot be issued as the member has not completed the course.")
					)

	def validate_duplicate_certificate(self):
		self.validate_course_duplicates()
		self.validate_batch_duplicates()

	def validate_course_duplicates(self):
		if self.course:
			course_duplicates = frappe.get_all(
				"LMS Certificate",
				filters={
					"member": self.member,
					"name": ["!=", self.name],
					"course": self.course,
				},
				fields=["name", "course", "course_title"],
			)
			if len(course_duplicates):
				full_name = frappe.db.get_value("User", self.member, "full_name")
				frappe.throw(
					_("{0} is already certified for the course {1}").format(
						full_name, course_duplicates[0].course_title
					)
				)

	def validate_batch_duplicates(self):
		if self.batch_name:
			batch_duplicates = frappe.get_all(
				"LMS Certificate",
				filters={
					"member": self.member,
					"name": ["!=", self.name],
					"batch_name": self.batch_name,
				},
				fields=["name", "batch_name", "batch_title"],
			)
			if len(batch_duplicates):
				full_name = frappe.db.get_value("User", self.member, "full_name")
				frappe.throw(
					_("{0} is already certified for the batch {1}").format(
						full_name, batch_duplicates[0].batch_title
					)
				)

	def on_update(self):
		frappe.share.add_docshare(
			self.doctype,
			self.name,
			self.member,
			write=1,
			share=1,
			flags={"ignore_share_permission": True},
		)


def has_website_permission(doc, ptype, user, verbose=False):
	if ptype in ["read", "print"] and doc.published:
		return True
	if doc.member == user and ptype == "create":
		return True
	return False


def is_certified(course):
	certificate = frappe.get_all("LMS Certificate", {"member": frappe.session.user, "course": course})
	if len(certificate):
		return certificate[0].name
	return


@frappe.whitelist()
def create_certificate(course: str):
	existing = is_certified(course)
	if existing:
		return frappe.get_doc("LMS Certificate", existing)
	validate_certification_eligibility(course)
	certificate = issue_completion_certificate(course, frappe.session.user)
	if not certificate:
		frappe.throw(_("Certificate requirements are not met or the certificate template is not configured."))
	return frappe.get_doc("LMS Certificate", certificate)


def issue_completion_certificate(course, member):
	"""Server-side issuance from real completion; serialize awards per enrollment."""
	from lms.lms.utils import get_course_progress
	if not member or member == "Guest":
		return
	enrollment = frappe.db.get_value("LMS Enrollment", {"course": course, "member": member}, ["name", "progress", "purchased_certificate"], as_dict=True)
	if not enrollment or flt(enrollment.progress) < 100:
		return
	frappe.db.sql("select name from `tabLMS Enrollment` where name=%s for update", enrollment.name)
	existing = frappe.db.get_value("LMS Certificate", {"course": course, "member": member}, "name")
	if existing:
		return existing
	settings = frappe.db.get_value("LMS Course", course, ["enable_certification", "paid_certificate"], as_dict=True)
	if not settings or not settings.enable_certification or get_course_progress(course, member) < 100:
		return
	chapters = frappe.get_all("Chapter Reference", filters={"parent": course}, pluck="chapter")
	lessons = set(frappe.get_all("Lesson Reference", filters={"parent": ["in", chapters]}, pluck="lesson")) if chapters else set()
	completed = set(frappe.get_all("LMS Course Progress", filters={"course": course, "member": member, "status": "Complete"}, pluck="lesson"))
	if not lessons or not lessons.issubset(completed):
		return
	if settings.paid_certificate and not enrollment.purchased_certificate:
		return
	from lms.lms.admin_certificates import resolve_course, meets_rules
	rule = resolve_course(course)
	if not meets_rules(course, member, rule):
		return
	template = rule.get('template')
	if not template:
		return
	completion = frappe.get_all("LMS Course Progress", filters={"course": course, "member": member, "status": "Complete"}, fields=["modified"], order_by="modified desc", limit_page_length=1)
	completed_at = completion[0].modified if completion else None
	certificate = frappe.get_doc({
		"doctype": "LMS Certificate", "member": member,
		"member_name": frappe.db.get_value("User", member, "full_name"),
		"course": course, "issue_date": getdate(completed_at) if completed_at else nowdate(), "template": template,
	})
	if rule.get('expiry_years'):
		from frappe.utils import add_years
		certificate.expiry_date = add_years(certificate.issue_date, rule['expiry_years'])
	certificate.insert(ignore_permissions=True)
	frappe.db.set_value("LMS Enrollment", enrollment.name, "certificate", certificate.name, update_modified=False)
	return certificate.name


def get_default_certificate_template():
	default_certificate_template = frappe.db.get_value(
		"Property Setter",
		{
			"doc_type": "LMS Certificate",
			"property": "default_print_format",
		},
		"value",
	)
	if not default_certificate_template:
		default_certificate_template = frappe.db.get_value(
			"Print Format",
			{
				"doc_type": "LMS Certificate",
			},
		)

	return default_certificate_template


def validate_certification_eligibility(course):
	if not frappe.db.exists("LMS Enrollment", {"course": course, "member": frappe.session.user}):
		frappe.throw(_("You are not enrolled in this course."))

	if not frappe.db.get_value("LMS Course", course, "enable_certification"):
		frappe.throw(_("Certification is not enabled for this course."))

	progress = frappe.db.get_value(
		"LMS Enrollment", {"course": course, "member": frappe.session.user}, "progress"
	)
	if progress < 100:
		frappe.throw(_("You have not completed the course yet."))


def has_permission(doc, ptype="read", user=None):
	user = user or frappe.session.user
	roles = frappe.get_roles(user)
	if "Moderator" in roles or "Course Creator" in roles or "Batch Evaluator" in roles:
		return True
	if doc.owner == user:
		return True
	if ptype not in ("read", "select", "print"):
		return False
	return doc.published


def get_permission_query_conditions(user):
	user = user or frappe.session.user
	roles = frappe.get_roles(user)
	if "Moderator" in roles or "Course Creator" in roles or "Batch Evaluator" in roles:
		return None
	return """(`tabLMS Certificate`.published = 1)"""
