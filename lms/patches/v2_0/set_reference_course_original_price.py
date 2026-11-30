import frappe


def execute():
	name = frappe.db.exists("LMS Course", {"title": "AI untuk Produktivitas Kerja", "paid_course": 1})
	if name and not frappe.db.get_value("LMS Course", name, "original_price"):
		frappe.db.set_value("LMS Course", name, "original_price", 720000, update_modified=False)
