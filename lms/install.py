import json
import os
import shutil
from urllib.parse import unquote, urlparse

import frappe
from frappe.permissions import add_permission, update_permission_property

from lms.lms.api import give_discussions_permission
from lms.lms.news import seed_reference_news


def after_install():
	create_batch_source()
	give_discussions_permission()
	give_user_list_permission()
	give_event_permission()


def after_sync():
	create_lms_roles()
	set_default_certificate_print_format()
	give_lms_roles_to_admin()
	set_tramaverse_login_branding()
	configure_public_homepage()
	configure_indonesian_language()
	configure_indonesian_currency()
	configure_midtrans_gateway()
	configure_gdcpay_gateway()
	publish_course_thumbnails()
	seed_demo_content()
	seed_reference_news()
	complete_initial_setup()


def set_tramaverse_login_branding():
	"""Keep the public Frappe login page aligned with the LMS brand."""
	frappe.db.set_single_value("Website Settings", "app_name", "TRAMAVERSE")
	frappe.db.set_single_value(
		"Website Settings",
		"app_logo",
		"/assets/lms/images/tramaverse-logo.png",
	)
	frappe.db.commit()
	frappe.clear_cache()
	return {
		"app_name": frappe.db.get_single_value("Website Settings", "app_name"),
		"app_logo": frappe.db.get_single_value("Website Settings", "app_logo"),
	}


def configure_public_homepage():
	"""Redirect the bare domain to the public LMS catalog landing page."""
	frappe.db.set_single_value("Website Settings", "home_page", "tramaverse_home")
	frappe.db.commit()
	frappe.clear_cache()
	return {
		"home_page": frappe.db.get_single_value("Website Settings", "home_page"),
		"redirect_to": "/lms/courses",
	}


def complete_initial_setup():
	"""Prevent the setup wizard from reopening on the preconfigured LMS site."""
	frappe.db.set_value(
		"Installed Application",
		{"app_name": "frappe"},
		"is_setup_complete",
		1,
	)
	frappe.db.commit()
	frappe.clear_cache()
	return {"setup_complete": frappe.is_setup_complete()}


def configure_indonesian_language():
	"""Enable Indonesian and use it as the default language for TRAMAVERSE."""
	if frappe.db.exists("Language", "id"):
		frappe.db.set_value("Language", "id", "enabled", 1)
	else:
		frappe.get_doc(
			{
				"doctype": "Language",
				"language_code": "id",
				"language_name": "Bahasa Indonesia",
				"enabled": 1,
				"date_format": "dd-mm-yyyy",
				"time_format": "HH:mm",
				"number_format": "#.###,##",
				"first_day_of_the_week": "Monday",
			}
		).insert(ignore_permissions=True)

	frappe.db.set_single_value("System Settings", "language", "id")
	frappe.db.set_value("User", "Administrator", "language", "id")
	frappe.db.commit()
	frappe.clear_cache()
	return {
		"language": frappe.db.get_single_value("System Settings", "language"),
		"indonesian_enabled": bool(frappe.db.get_value("Language", "id", "enabled")),
	}


def configure_indonesian_currency():
	"""Enable Rupiah and use IDR as the default currency across the LMS."""
	currency_values = {
		"enabled": 1,
		"fraction": "Sen",
		"fraction_units": 100,
		"symbol": "Rp",
		"number_format": "#.###,##",
	}
	if frappe.db.exists("Currency", "IDR"):
		frappe.db.set_value("Currency", "IDR", currency_values)
	else:
		frappe.get_doc(
			{
				"doctype": "Currency",
				"currency_name": "IDR",
				**currency_values,
			}
		).insert(ignore_permissions=True)

	frappe.db.set_single_value("LMS Settings", "default_currency", "IDR")
	frappe.db.set_single_value("Global Defaults", "default_currency", "IDR")
	frappe.db.set_default("currency", "IDR")
	frappe.db.commit()
	frappe.clear_cache()
	return {
		"default_currency": frappe.db.get_single_value(
			"LMS Settings", "default_currency"
		),
		"idr_enabled": bool(frappe.db.get_value("Currency", "IDR", "enabled")),
		"symbol": frappe.db.get_value("Currency", "IDR", "symbol"),
	}


def configure_midtrans_gateway():
	"""Register Midtrans and activate it only when a server key is available."""
	if not frappe.db.exists("Payment Gateway", "Midtrans"):
		frappe.get_doc(
			{
				"doctype": "Payment Gateway",
				"gateway": "Midtrans",
			}
		).insert(ignore_permissions=True)

	from lms.lms.midtrans import is_configured

	configured = is_configured()
	if configured:
		frappe.db.set_single_value("LMS Settings", "payment_gateway", "Midtrans")
	frappe.db.commit()
	frappe.clear_cache()
	return {
		"gateway": "Midtrans",
		"configured": configured,
		"active": (
			frappe.db.get_single_value("LMS Settings", "payment_gateway")
			== "Midtrans"
		),
	}


def configure_gdcpay_gateway():
	"""Register GDCPay and select it when its SNAP credentials are available."""
	if not frappe.db.exists("Payment Gateway", "GDCPay"):
		frappe.get_doc(
			{
				"doctype": "Payment Gateway",
				"gateway": "GDCPay",
			}
		).insert(ignore_permissions=True)

	from lms.lms.gdcpay import is_configured

	configured = is_configured()
	if configured:
		frappe.db.set_single_value("LMS Settings", "payment_gateway", "GDCPay")
	frappe.db.commit()
	frappe.clear_cache()
	return {
		"gateway": "GDCPay",
		"configured": configured,
		"active": frappe.db.get_single_value("LMS Settings", "payment_gateway")
		== "GDCPay",
	}


def publish_course_thumbnails():
	"""Make course thumbnails public so they are visible on catalog cards."""
	updated = []
	for course in frappe.get_all("LMS Course", fields=["name", "image"]):
		image_url = (course.image or "").strip()
		if not image_url or image_url.startswith("/assets/"):
			continue

		file_name = unquote(urlparse(image_url).path.rsplit("/", 1)[-1])
		file_name = os.path.basename(file_name)
		file_id = frappe.db.get_value("File", {"file_url": image_url}, "name")
		if not file_id and file_name:
			private_files = frappe.get_all(
				"File",
				filters={"file_name": file_name, "is_private": 1},
				pluck="name",
				order_by="creation desc",
				limit=1,
			)
			file_id = private_files[0] if private_files else None

		file_doc = frappe.get_doc("File", file_id) if file_id else None
		if file_doc and file_doc.is_private:
			file_doc.is_private = 0
			file_doc.save(ignore_permissions=True)

		public_url = file_doc.file_url if file_doc else f"/files/{file_name}"
		public_path = frappe.get_site_path("public", "files", file_name)
		private_path = frappe.get_site_path("private", "files", file_name)
		moved_file = False
		if not os.path.exists(public_path) and os.path.exists(private_path):
			os.makedirs(os.path.dirname(public_path), exist_ok=True)
			shutil.move(private_path, public_path)
			public_url = f"/files/{file_name}"
			moved_file = True
			if file_doc:
				frappe.db.set_value(
					"File",
					file_doc.name,
					{"file_url": public_url, "is_private": 0},
					update_modified=False,
				)

		if not file_doc and not moved_file:
			continue

		if course.image != public_url:
			frappe.db.set_value(
				"LMS Course", course.name, "image", public_url, update_modified=False
			)
		updated.append(
			{"course": course.name, "image": public_url, "moved_file": moved_file}
		)

	frappe.db.commit()
	frappe.clear_cache()
	return {"updated": updated, "count": len(updated)}


def seed_demo_content():
	"""Create a small, repeatable Indonesian catalog for public demonstrations."""
	if frappe.db.count("LMS Course"):
		return {"courses":0,"chapters":0,"lessons":0,"skipped":True,"reason":"Existing catalog and administrator settings preserved"}
	demo_courses = [
		{
			"title": "Literasi Digital untuk Pemula",
			"intro": "Pelajari keterampilan digital dasar untuk belajar dan bekerja lebih efektif.",
			"description": (
				"<p>Kursus pengantar untuk memahami ekosistem digital, etika komunikasi, "
				"pengelolaan berkas, dan kolaborasi daring.</p>"
			),
			"category": "Teknologi",
			"tags": "Literasi Digital,Produktivitas,Pemula",
			"image": "/assets/lms/images/course-threat-detector.png",
			"featured": 1,
			"paid_course": 0,
			"price": 0,
			"chapters": [
				(
					"Fondasi Dunia Digital",
					[
						(
							"Mengenal Ekosistem Digital",
							[
								"Memahami perangkat, aplikasi, akun, dan layanan cloud.",
								"Mengenali jejak digital yang terbentuk dari aktivitas daring.",
								"Memilih alat digital sesuai kebutuhan belajar dan bekerja.",
							],
						),
						(
							"Etika Berkomunikasi di Internet",
							[
								"Gunakan bahasa yang jelas, sopan, dan sesuai konteks.",
								"Periksa sumber informasi sebelum membagikannya.",
								"Hormati privasi dan hak cipta milik orang lain.",
							],
						),
					],
				),
				(
					"Produktivitas Digital",
					[
						(
							"Mengelola Berkas dan Folder",
							[
								"Gunakan struktur folder yang konsisten.",
								"Beri nama berkas dengan tanggal dan versi yang jelas.",
								"Simpan cadangan pada lokasi yang aman.",
							],
						),
						(
							"Kolaborasi Dokumen Daring",
							[
								"Tentukan hak akses lihat, komentar, dan edit.",
								"Gunakan komentar untuk menjaga diskusi tetap kontekstual.",
								"Tinjau riwayat versi sebelum memulihkan perubahan.",
							],
						),
					],
				),
			],
		},
		{
			"title": "AI untuk Produktivitas Kerja",
			"intro": "Gunakan AI secara praktis untuk menulis, merangkum, dan menyusun ide.",
			"description": (
				"<p>Pelajari cara menyusun prompt yang efektif, memeriksa hasil AI, "
				"serta menerapkannya secara aman dalam pekerjaan sehari-hari.</p>"
			),
			"category": "Pengembangan Diri",
			"tags": "AI,Prompt,Produktivitas",
			"image": "/assets/lms/images/course-threat-detector.png",
			"featured": 1,
			"paid_course": 1,
			"price": 149000,
			"chapters": [
				(
					"Dasar Penggunaan AI",
					[
						(
							"Cara Kerja AI Generatif",
							[
								"AI menghasilkan jawaban berdasarkan pola dalam data.",
								"Hasil AI perlu diperiksa karena dapat mengandung kesalahan.",
								"Jangan masukkan data rahasia atau informasi pribadi.",
							],
						),
						(
							"Rumus Prompt yang Efektif",
							[
								"Jelaskan peran, tujuan, konteks, dan format keluaran.",
								"Berikan contoh bila Anda membutuhkan gaya tertentu.",
								"Perbaiki prompt secara bertahap berdasarkan hasil.",
							],
						),
					],
				),
				(
					"Praktik Produktivitas",
					[
						(
							"Merangkum dan Menyusun Ide",
							[
								"Mintalah ringkasan berdasarkan poin keputusan dan tindakan.",
								"Gunakan AI untuk membuat beberapa alternatif struktur.",
								"Pastikan hasil akhir tetap ditinjau oleh manusia.",
							],
						),
						(
							"Membuat Rencana Kerja",
							[
								"Pecah tujuan besar menjadi tugas yang terukur.",
								"Tentukan prioritas, penanggung jawab, dan tenggat.",
								"Gunakan AI sebagai pendamping, bukan pengambil keputusan.",
							],
						),
					],
				),
			],
		},
		{
			"title": "Keamanan Siber Dasar",
			"intro": "Lindungi akun, perangkat, dan data dari risiko keamanan digital.",
			"description": (
				"<p>Kursus praktis tentang kata sandi, autentikasi berlapis, phishing, "
				"pembaruan perangkat, dan kebiasaan aman saat menggunakan internet.</p>"
			),
			"category": "Teknologi",
			"tags": "Keamanan Siber,Privasi,Phishing",
			"image": "/assets/lms/images/course-threat-detector.png",
			"featured": 1,
			"paid_course": 0,
			"price": 0,
			"chapters": [
				(
					"Melindungi Akun",
					[
						(
							"Kata Sandi dan Autentikasi",
							[
								"Gunakan kata sandi unik untuk setiap layanan.",
								"Aktifkan autentikasi dua faktor bila tersedia.",
								"Simpan kode pemulihan di tempat yang aman.",
							],
						),
						(
							"Mengenali Phishing",
							[
								"Periksa alamat pengirim dan domain tautan.",
								"Waspadai pesan mendesak yang meminta data sensitif.",
								"Konfirmasi permintaan melalui saluran resmi.",
							],
						),
					],
				),
				(
					"Melindungi Perangkat dan Data",
					[
						(
							"Pembaruan dan Cadangan Data",
							[
								"Pasang pembaruan keamanan secara berkala.",
								"Buat cadangan data penting pada media terpisah.",
								"Uji proses pemulihan data secara berkala.",
							],
						),
						(
							"Aman Menggunakan Jaringan Publik",
							[
								"Hindari transaksi sensitif pada Wi-Fi publik.",
								"Gunakan situs HTTPS dan matikan berbagi berkas.",
								"Keluar dari akun setelah menggunakan perangkat bersama.",
							],
						),
					],
				),
			],
		},
	]

	created = {"courses": 0, "chapters": 0, "lessons": 0}
	for course_data in demo_courses:
		if not frappe.db.exists("LMS Category", course_data["category"]):
			frappe.get_doc(
				{
					"doctype": "LMS Category",
					"category": course_data["category"],
				}
			).insert(ignore_permissions=True)

		course_name = frappe.db.exists("LMS Course", {"title": course_data["title"]})
		if course_name:
			course = frappe.get_doc("LMS Course", course_name)
		else:
			course = frappe.new_doc("LMS Course")
			course.title = course_data["title"]
			course.original_price = 720000 if course_data["paid_course"] else 0
			course.append("instructors", {"instructor": "Administrator"})
			created["courses"] += 1

		course.update(
			{
				"short_introduction": course_data["intro"],
				"description": course_data["description"],
				"category": course_data["category"],
				"tags": course_data["tags"],
				"image": (
					course.image
					if course.image and course.image not in (
						"/assets/lms/images/desk.png",
						"/assets/lms/images/instructor.png",
						"/assets/lms/images/course_card.jpeg",
					)
					else course_data["image"]
				),
				"published": 1,
				"featured": course_data["featured"],
				"paid_course": course_data["paid_course"],
				"course_price": course_data["price"],
				"currency": "IDR" if course_data["paid_course"] else None,
			}
		)
		course.save(ignore_permissions=True)

		for chapter_index, (chapter_title, lessons) in enumerate(
			course_data["chapters"], start=1
		):
			chapter_name = frappe.db.exists(
				"Course Chapter",
				{"course": course.name, "title": chapter_title},
			)
			if chapter_name:
				chapter = frappe.get_doc("Course Chapter", chapter_name)
			else:
				chapter = frappe.get_doc(
					{
						"doctype": "Course Chapter",
						"course": course.name,
						"title": chapter_title,
					}
				).insert(ignore_permissions=True)
				created["chapters"] += 1

			if not frappe.db.exists(
				"Chapter Reference",
				{"parent": course.name, "chapter": chapter.name},
			):
				frappe.get_doc(
					{
						"doctype": "Chapter Reference",
						"chapter": chapter.name,
						"parent": course.name,
						"parenttype": "LMS Course",
						"parentfield": "chapters",
						"idx": chapter_index,
					}
				).insert(ignore_permissions=True)

			for lesson_index, (lesson_title, points) in enumerate(lessons, start=1):
				lesson_name = frappe.db.exists(
					"Course Lesson",
					{"course": course.name, "title": lesson_title},
				)
				content = _demo_lesson_content(lesson_title, points)
				if lesson_name:
					lesson = frappe.get_doc("Course Lesson", lesson_name)
					lesson.content = content
					lesson.save(ignore_permissions=True)
				else:
					lesson = frappe.get_doc(
						{
							"doctype": "Course Lesson",
							"course": course.name,
							"chapter": chapter.name,
							"title": lesson_title,
							"content": content,
						}
					).insert(ignore_permissions=True)
					created["lessons"] += 1

				if not frappe.db.exists(
					"Lesson Reference",
					{"parent": chapter.name, "lesson": lesson.name},
				):
					frappe.get_doc(
						{
							"doctype": "Lesson Reference",
							"lesson": lesson.name,
							"parent": chapter.name,
							"parenttype": "Course Chapter",
							"parentfield": "lessons",
							"idx": lesson_index,
						}
					).insert(ignore_permissions=True)

	paid_demo_course = frappe.db.get_value(
		"LMS Course",
		{"title": "AI untuk Produktivitas Kerja"},
		"name",
	)
	coupon_name = frappe.db.exists("LMS Coupon", {"code": "DEMO100"})
	coupon = (
		frappe.get_doc("LMS Coupon", coupon_name)
		if coupon_name
		else frappe.new_doc("LMS Coupon")
	)
	coupon.update(
		{
			"code": "DEMO100",
			"enabled": 1,
			"discount_type": "Percentage",
			"percentage_discount": 100,
			"expires_on": frappe.utils.add_years(frappe.utils.nowdate(), 2),
			"usage_limit": 1000,
		}
	)
	coupon.set(
		"applicable_items",
		[
			{
				"reference_doctype": "LMS Course",
				"reference_name": paid_demo_course,
			}
		],
	)
	coupon.save(ignore_permissions=True)
	frappe.db.set_single_value("LMS Settings", "disable_signup", 0)
	frappe.db.set_single_value("Website Settings", "disable_signup", 0)
	frappe.db.set_single_value("System Settings", "default_app", "lms")
	frappe.db.set_single_value(
		"LMS Settings",
		"custom_signup_content",
		"Saya menyetujui pembuatan akun dan penggunaan data untuk keperluan pembelajaran.",
	)

	frappe.db.commit()
	frappe.clear_cache()
	from lms.lms.utils import get_order_summary

	demo_total = get_order_summary(
		"LMS Course",
		paid_demo_course,
		coupon="DEMO100",
		country="Indonesia",
	).total_amount
	return {
		**created,
		"published_demo_courses": len(demo_courses),
		"demo_coupon": "DEMO100",
		"demo_checkout_total": demo_total,
	}


def _demo_lesson_content(title, points):
	markdown = f"## {title}\n\n" + "\n".join(f"- {point}" for point in points)
	return json.dumps(
		{
			"time": 0,
			"blocks": [
				{
					"id": frappe.generate_hash(length=10),
					"type": "markdown",
					"data": {"text": markdown},
				}
			],
			"version": "2.29.0",
		},
		ensure_ascii=False,
	)


def before_uninstall():
	delete_custom_fields()
	delete_lms_roles()


def create_lms_roles():
	create_course_creator_role()
	create_moderator_role()
	create_evaluator_role()
	create_lms_student_role()


def create_course_creator_role():
	if frappe.db.exists("Role", "Course Creator"):
		frappe.db.set_value("Role", "Course Creator", "desk_access", 0)
	else:
		role = frappe.get_doc(
			{
				"doctype": "Role",
				"role_name": "Course Creator",
				"home_page": "",
				"desk_access": 0,
			}
		)
		role.save()


def create_moderator_role():
	if frappe.db.exists("Role", "Moderator"):
		frappe.db.set_value("Role", "Moderator", "desk_access", 0)
	else:
		role = frappe.get_doc(
			{
				"doctype": "Role",
				"role_name": "Moderator",
				"home_page": "",
				"desk_access": 0,
			}
		)
		role.save()


def create_evaluator_role():
	if frappe.db.exists("Role", "Batch Evaluator"):
		frappe.db.set_value("Role", "Batch Evaluator", "desk_access", 0)
	else:
		role = frappe.new_doc("Role")
		role.update(
			{
				"role_name": "Batch Evaluator",
				"home_page": "",
				"desk_access": 0,
			}
		)
		role.save()


def create_lms_student_role():
	if frappe.db.exists("Role", "LMS Student"):
		frappe.db.set_value("Role", "LMS Student", "desk_access", 0)
	else:
		role = frappe.new_doc("Role")
		role.update(
			{
				"role_name": "LMS Student",
				"home_page": "",
				"desk_access": 0,
			}
		)
		role.save()


def set_default_certificate_print_format():
	filters = {
		"doc_type": "LMS Certificate",
		"property": "default_print_format",
	}
	if not frappe.db.exists("Property Setter", filters):
		filters.update(
			{
				"doctype_or_field": "DocType",
				"property_type": "Data",
				"value": "Certificate",
			}
		)

		doc = frappe.new_doc("Property Setter")
		doc.update(filters)
		doc.save()


def delete_custom_fields():
	fields = [
		"user_category",
		"headline",
		"college",
		"city",
		"verify_terms",
		"country",
		"preferred_location",
		"preferred_functions",
		"preferred_industries",
		"work_environment_column",
		"time",
		"role",
		"carrer_preference_details",
		"skill",
		"certification_details",
		"internship",
		"branch",
		"github",
		"medium",
		"linkedin",
		"profession",
		"open_to",
		"cover_image" "work_environment",
		"dream_companies",
		"career_preference_column",
		"attire",
		"collaboration",
		"location_preference",
		"company_type",
		"skill_details",
		"certification",
		"education",
		"work_experience",
		"education_details",
		"hide_private",
		"work_experience_details",
		"profile_complete",
	]

	for field in fields:
		frappe.db.delete("Custom Field", {"fieldname": field})


def create_batch_source():
	sources = [
		"Newsletter",
		"LinkedIn",
		"Twitter",
		"Website",
		"Friend/Colleague/Connection",
		"Google Search",
	]

	for source in sources:
		if not frappe.db.exists("LMS Source", source):
			doc = frappe.new_doc("LMS Source")
			doc.source = source
			doc.save()


def give_lms_roles_to_admin():
	roles = ["Course Creator", "Moderator", "Batch Evaluator"]
	for role in roles:
		if not frappe.db.exists("Has Role", {"parent": "Administrator", "role": role}):
			doc = frappe.new_doc("Has Role")
			doc.parent = "Administrator"
			doc.parenttype = "User"
			doc.parentfield = "roles"
			doc.role = role
			doc.save()


def give_user_list_permission():
	doctype = "User"
	roles = ["Course Creator", "Moderator", "Batch Evaluator"]
	for role in roles:
		permlevel = 0
		create_role(doctype, role, permlevel)
	create_role(doctype, "System Manager", 1)


def give_event_permission():
	doctype = "Event"
	roles = ["Moderator", "Batch Evaluator"]
	for role in roles:
		permlevel = 0
		create_role(doctype, role, permlevel, 1, 1)
	create_role(doctype, "System Manager", 0, 1, 1)


def create_role(doctype, role, permlevel, write=0, create=0):
	if frappe.db.exists("Custom DocPerm", {"parent": doctype, "role": role, "permlevel": permlevel}):
		return

	add_permission(doctype, role, permlevel)
	update_permission_property(doctype, role, permlevel, "select", 1)

	if role in ["Moderator", "System Manager"] or write == 1:
		update_permission_property(doctype, role, permlevel, "write", 1)
	if role == "Moderator" or create == 1:
		update_permission_property(doctype, role, permlevel, "create", 1)


def delete_lms_roles():
	roles = ["Course Creator", "Moderator", "Batch Evaluator", "LMS Student"]
	for role in roles:
		if frappe.db.exists("Role", role):
			frappe.db.delete("Has Role", {"role": role})
			frappe.db.delete("Custom DocPerm", {"role": role})
			frappe.db.delete("Role", role)
