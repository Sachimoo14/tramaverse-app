"""Additive migration: preserve native accounts, enrollments, posts and prices."""
import frappe


def execute():
	from lms.lms.access import ensure_roles
	from lms.lms.cms import bootstrap
	ensure_roles()
	frappe.db.sql("""update `tabLMS News Event` set workflow_state=case
		when published=1 and published_on>curdate() then 'Scheduled'
		when published=1 then 'Published' else 'Draft' end
		where ifnull(approved_by,'')='' and workflow_state in ('','Draft')""")
	bootstrap()
