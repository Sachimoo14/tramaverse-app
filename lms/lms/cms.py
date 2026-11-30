"""Website presentation CMS. Courses, prices and publications stay in native LMS."""
import copy
import json
import re
from urllib.parse import urlsplit, urlencode

import frappe
from frappe.utils import cint, now_datetime
from frappe.utils.html_utils import sanitize_html

from lms.lms.access import record, store, require, can, audit, RECORD

PAGES = {
	"dashboard": ("Dashboard Peserta", "/lms/dashboard", ["hero", "stats", "classes", "recommendations", "updates", "footer"]),
	"admin": ("Tampilan Admin LMS", "/lms/user/administrator", ["appearance"]),
	"home": ("Home", "/lms/courses", ["hero", "categories", "recommendations", "free-cta", "benefits", "videos", "updates", "faq", "account-cta", "footer"]),
	"courses": ("Other Courses", "/lms/courses?catalog=1", ["hero", "filters", "courses", "faq", "footer"]),
	"roadmap": ("Roadmap", "/lms/roadmap", ["hero", "foundation", "paths", "cta", "footer"]),
	"blog": ("Blog", "/lms/news-events", ["hero", "categories", "posts", "footer"]),
	"login": ("Login", "/lms/courses?login=1", ["appearance"]),
	"signup": ("Sign Up", "/lms/courses?signup=1", ["appearance"]),
	"global": ("Website global", "/lms/courses", ["navigation", "footer", "branding", "faq", "seo", "redirects"]),
}


def page_defaults(page):
	from lms.lms.admin_content import _home_recommendations, home_presentation_defaults
	_, legacy = _home_recommendations()
	presentation = {key: legacy[key] for key in home_presentation_defaults()}
	sections = [{"id": key, "type": key, "enabled": True, "fields": {}} for key in PAGES[page][2]]
	if page == "home":
		fields = {"hero": {"title": presentation["hero_title"], "subtitle": presentation["hero_description"], "image": "/assets/lms/landing/home-trami.png", "button": "Mulai Belajar Gratis", "secondary_button": "Jelajahi Kursus"},
			"categories": {"title": presentation["category_title"], "subtitle": presentation["category_description"]},
			"recommendations": {"title": presentation["courses_title"], "subtitle": presentation["courses_description"]},
			"videos": {"title": presentation["video_title"], "subtitle": presentation["video_description"], "button": presentation["video_button"], "secondary_button": presentation["video_more_button"]},
			"updates": {"title": presentation["updates_title"], "subtitle": presentation["updates_description"], "button": "Lihat Semua Blog"},
			"free-cta": {"title": "DAFTAR GRATIS, DAPAT KELAS GRATIS!", "subtitle": "Buat akun TRAMAVERSE sekarang dan dapatkan akses Basic Cyber Security GRATIS. Mulai perjalanan belajar keamanan siber kamu dari nol!", "button": "DAFTAR SEKARANG", "secondary_button": "Klaim Kelas Gratis", "image": "/assets/lms/landing/cta/free-class.png"},
			"account-cta": {"title": "Mulai Membangun Keahlian Cyber Security Kamu hari ini!", "button": "Buat Akun Sekarang", "image": "/assets/lms/landing/cta/create-account.png"}}
		for section in sections:
			section["fields"] = fields.get(section["id"], {})
	elif page == "roadmap":
		from lms.lms.roadmap import defaults
		_, saved = record("roadmap/public")
		config = saved.get("published") or defaults()
		sections[0]["fields"] = {"title": config["hero_title"], "subtitle": config["hero_description"], "image": config["hero_image"], "label": config.get("hero_chip", "Cyber Security")}
		sections[-2]["fields"] = {"title": config["cta_title"], "subtitle": config["cta_description"], "image": config["cta_image"]}
	elif page == "global":
		fields = {
			"navigation": {"logo": presentation["logo"], "login_label": presentation["login_label"], "signup_label": presentation["signup_label"], "links": presentation["navigation"]},
			"branding": {"site_name": "TRAMAVERSE", "logo":presentation['logo'],"favicon":frappe.db.get_single_value('Website Settings','favicon') or '/assets/lms/frontend/favicon.png', "primary_color": "#6848fa", "button_color": "#6848fa", "subline_size": presentation["subline_size"]},
			"footer": {"logo": "/assets/lms/landing/tramaverse2.png", "tagline": "#Tingkatkan Skill, Wujudkan Potensi.", "description": "Tingkatkan keterampilan digital melalui kursus online IT yang praktis dan fleksibel, kapan saja dan di mana saja.", "phone": "0851 8833 7500", "whatsapp": "https://wa.me/6285188337500", "email": "info@tramatek.id", "instagram": "https://www.instagram.com/tramaverse", "tiktok": "https://www.tiktok.com/@tramaverse?lang=en", "youtube": "https://www.youtube.com/@tramaverse", "facebook": "", "linkedin": "", "mascot": "/assets/lms/landing/footer-trami-latest.png"},
			"faq": {"title": "Pertanyaan yang\nSering Diajukan", "subtitle": "Masih ragu? Tanyakan langsung ke tim kami, gratis.", "button": "Tanya via WhatsApp", "link": "https://wa.me/6285188337500", "image": "/assets/lms/landing/faq-tara.png", "items": [
				{"question": "Apa itu Trama Verse?", "answer": "TRAMAVERSE adalah platform kursus online yang menyediakan berbagai materi pembelajaran untuk membantu Anda mengembangkan skill dan kompetensi yang relevan dengan kebutuhan dunia kerja."},
				{"question": "Siapa yang bisa mengikuti kursus TRAMAVERSE?", "answer": "TRAMAVERSE cocok untuk pemula, mahasiswa, karyawan, profesional, maupun siapa saja yang ingin mempelajari skill baru dan meningkatkan kemampuan."},
				{"question": "Apa saja materi yang didapatkan?", "answer": "Peserta akan mendapatkan materi pembelajaran berupa video, modul tulisan, lab praktik, quiz, dan panduan belajar yang disusun secara terstruktur."},
				{"question": "Apakah course bisa diakses selamanya?", "answer": "Ya. Setelah bergabung, peserta dapat mengakses course yang sudah dibeli selamanya tanpa batas waktu."},
				{"question": "Apakah ada lab praktik?", "answer": "Ya. Beberapa course dilengkapi dengan lab praktik agar peserta tidak hanya memahami teori, tetapi juga bisa langsung mencoba dan menerapkan materi."}]},
			"seo": {"title": "TRAMAVERSE — Belajar Skill Digital", "description": "Belajar teknologi melalui course, video, dan praktik terarah bersama TRAMAVERSE.", "og_image": "/assets/lms/landing/catalog-header/logo.png"},
			"redirects": {"rules": []},
		}
		for section in sections:
			section["fields"] = fields.get(section["id"], {})
	else:
		sections[0]["fields"] = {"title": "", "subtitle": "", "image": ""}
	return {"page": page, "title": PAGES[page][0], "sections": sections, "seo": {"title": "", "description": "", "og_image": "", "canonical": "", "noindex": False}}


def page_record(page):
	if page not in PAGES:
		frappe.throw("Halaman CMS tidak ditemukan.", frappe.DoesNotExistError)
	doc, payload = record("cms/page/" + page)
	if not payload:
		defaults = page_defaults(page)
		payload = {"draft": defaults, "published": copy.deepcopy(defaults), "published_at": None}
	elif page == 'global':
		for version in ('draft','published'):
			branding = next((s for s in payload[version]['sections'] if s['id']=='branding'),None)
			if branding:
				branding['fields'].setdefault('logo', fields_for(payload[version],'navigation').get('logo') or '/assets/lms/landing/catalog-header/logo.png')
				branding['fields'].setdefault('favicon', frappe.db.get_single_value('Website Settings','favicon') or '/assets/lms/frontend/favicon.png')
	return doc, payload


def _module(section):
	return {"navigation": "cms.navigation", "footer": "cms.footer", "branding": "cms.branding", "seo": "cms.seo", "redirects":"cms.settings"}.get(section, "cms.pages")


def safe_url(value, allow_email=False):
	if not value:
		return ""
	if not isinstance(value, str) or len(value) > 2000 or any(c in value for c in ("\\", "\r", "\n")):
		frappe.throw("URL CMS tidak valid.")
	parsed = urlsplit(value)
	if value.startswith("/") and not value.startswith("//") and ".." not in parsed.path.split("/") or parsed.scheme in ("http", "https") and parsed.netloc or allow_email and parsed.scheme in ("mailto", "tel"):
		return value
	frappe.throw("URL CMS harus path lokal atau HTTP/HTTPS.")


def clean_fields(value, key="", depth=0):
	if depth > 6:
		frappe.throw("Konten CMS terlalu bertingkat.")
	if isinstance(value, str):
		if len(value) > 50000:
			frappe.throw("Teks CMS terlalu panjang.")
		if key in ('image','logo','favicon','mascot','og_image') and value.startswith('/private/'):
			frappe.throw('Gunakan media publik untuk tampilan website.')
		if key in ("url", "link", "image", "logo", "favicon", "mascot", "og_image", "canonical", "whatsapp", "instagram", "tiktok", "youtube", "facebook", "linkedin", "source", "target"):
			return safe_url(value, True)
		return sanitize_html(value, always_sanitize=True) if key == "rich_text" else frappe.utils.strip_html(value)
	if isinstance(value, list) and len(value) <= 60:
		return [clean_fields(item, key, depth + 1) for item in value]
	if isinstance(value, dict) and len(value) <= 60:
		return {str(k): clean_fields(v, str(k), depth + 1) for k, v in value.items() if not str(k).startswith("_")}
	if value is None or isinstance(value, (bool, int, float)):
		return value
	frappe.throw("Jenis data CMS tidak didukung.")


@frappe.whitelist()
def dashboard():
	from lms.lms.access import is_staff
	if not is_staff(area='cms'):
		frappe.throw('Akses CMS diperlukan.',frappe.PermissionError)
	items = []
	for page, (label, url, _) in PAGES.items():
		doc, payload = page_record(page)
		items.append({"page": page, "title": label, "url": url, "modified": str(doc.modified) if doc else "", "published_at": payload.get("published_at"), "has_draft": payload["draft"] != payload["published"]})
	return {"pages": items}


@frappe.whitelist()
def editor(page: str="home"):
	if page!='global' or not any(can(m) for m in ('cms.navigation','cms.footer','cms.branding','cms.seo','cms.settings')):
		require("cms.pages")
	doc, payload = page_record(page)
	if page!='global':
		require('cms.pages','view','cms/page/'+page,owner=doc.owner if doc else frappe.session.user)
	elif not any(can(_module(s['id']),'view','cms/page/global',owner=doc.owner if doc else frappe.session.user) for s in payload['draft']['sections']):
		frappe.throw('Halaman di luar scope CMS Anda.',frappe.PermissionError)
	return {"data": payload["draft"], "published": payload["published"], "version": str(doc.modified) if doc else "", "url": PAGES[page][1]}


@frappe.whitelist(methods=["POST"])
def save_page(data: dict, expected: str = "", publish: int = 0):
	if not isinstance(data, dict):
		frappe.throw("Data halaman tidak valid.")
	page = data.get("page")
	if page!='global' or not any(can(m,'edit') for m in ('cms.navigation','cms.footer','cms.branding','cms.seo','cms.settings')):
		require("cms.pages", "edit")
	frappe.db.sql("select name from `tabLMS Admin Panel Record` where record_key=%s for update", ("cms/page/" + str(page),))
	doc, current = page_record(page)
	if page!='global':
		require('cms.pages','edit','cms/page/'+page,owner=doc.owner if doc else frappe.session.user)
	if str(doc.modified if doc else "") != expected:
		frappe.throw("Halaman berubah di sesi lain. Muat ulang sebelum menyimpan.", frappe.TimestampMismatchError)
	sections = data.get("sections")
	if not isinstance(sections, list) or len(sections) > 30:
		frappe.throw("Daftar section tidak valid.")
	known = set(PAGES[page][2])
	if len({s.get("id") for s in sections if isinstance(s, dict)}) != len(sections) or any(not isinstance(s, dict) or s.get("id") not in known for s in sections):
		frappe.throw("Section duplikat atau tidak didukung.")
	previous = {s["id"]: s for s in current["draft"]["sections"]}
	for section in sections:
		if previous.get(section["id"]) != section:
			require(_module(section["id"]) if page == "global" else "cms.pages", "edit",'cms/page/'+page,owner=doc.owner if doc else frappe.session.user)
	data = clean_fields({"page": page, "title": data.get("title", PAGES[page][0]), "sections": sections, "seo": data.get("seo", {})})
	if page == 'global':
		rules = fields_for(data, 'redirects').get('rules', [])
		mapping = {r.get('source'):r.get('target') for r in rules}
		if len(mapping) != len(rules):
			frappe.throw('Sumber redirect harus unik.')
		for source in mapping:
			if not source or not source.startswith('/lms/'):
				frappe.throw('Sumber redirect harus path halaman /lms/.')
			seen, redirect_path = set(), source
			while redirect_path in mapping:
				if redirect_path in seen:
					frappe.throw('Redirect membentuk putaran. Periksa kembali tujuannya.')
				seen.add(redirect_path)
				redirect_path = mapping[redirect_path]
	if current["draft"].get("seo") != data.get("seo"):
		require("cms.seo", "edit")
	current["draft"] = data
	if cint(publish):
		require("cms.publish", "publish")
		current["published"] = copy.deepcopy(data)
		current["published_at"] = str(now_datetime())
	doc = store("cms/page/" + page, current)
	store("cms/revision/" + page + "/" + frappe.generate_hash(length=20), {"page": page, "data": data, "action": "publish" if cint(publish) else "draft", "actor": frappe.session.user, "time": str(now_datetime())})
	audit("cms.pages", "publish" if cint(publish) else "draft", page)
	return {"version": str(doc.modified), "published": bool(cint(publish))}


@frappe.whitelist(allow_guest=True)
def get_page(page: str="home", preview: int = 0):
	if cint(preview):
		editor(page)  # Apply the same view scope as the editor.
	_, payload = page_record(page)
	return copy.deepcopy(payload["draft" if cint(preview) else "published"])


@frappe.whitelist()
def revisions(page: str="home", start: int = 0):
	require("cms.audit")
	page_record(page)
	rows = frappe.get_all(RECORD, filters={"record_key": ["like", "cms/revision/" + page + "/%"]}, fields=["name", "payload"], order_by="creation desc", start=max(0, cint(start)), page_length=30)
	return [{"name": row.name, **{k: v for k, v in json.loads(row.payload).items() if k != "data"}} for row in rows]


@frappe.whitelist(methods=["POST"])
def restore_revision(name: str, expected: str):
	require("cms.pages", "edit")
	doc = frappe.get_doc(RECORD, name)
	if not doc.record_key.startswith("cms/revision/"):
		frappe.throw("Revisi tidak ditemukan.", frappe.PermissionError)
	data = json.loads(doc.payload)
	return save_page(data["data"], expected, publish=0)


@frappe.whitelist()
def media(search: str="", start: int = 0):
	require("cms.media")
	filters = {"is_folder": 0, "is_private": 0}
	if search:
		filters["file_name"] = ["like", "%" + str(search)[:120] + "%"]
	rows = frappe.get_all("File", filters=filters, fields=["name", "file_name", "file_url", "file_size", "creation", "folder"], order_by="creation desc", start=max(0, cint(start)), page_length=30)
	for row in rows:
		_, info = record('cms/media/'+row.name)
		row.update({"collection":info.get('collection',''),"alt_text":info.get('alt_text','')})
	return rows


@frappe.whitelist(methods=['POST'])
def save_media_metadata(name: str, collection: str = '', alt_text: str = ''):
	require('cms.media','edit')
	if not frappe.db.exists('File',{'name':name,'is_private':0,'is_folder':0}):
		frappe.throw('Pilih media publik yang tersedia.')
	store('cms/media/'+name, {'collection':frappe.utils.strip_html(collection)[:120],'alt_text':frappe.utils.strip_html(alt_text)[:300]})
	audit('cms.media','edit',name)
	return {'saved':True}


def media_references(url):
	# Includes unpublished drafts and revisions so a rollback cannot lose its media.
	for row in frappe.get_all(RECORD, filters={"record_key": ["like", "cms/%"]}, fields=["record_key", "payload"]):
		if url in (row.payload or ""):
			return True
	for doctype, fields in (("LMS Course", ["image", "description"]), ("LMS News Event", ["image", "content"]), ("Course Lesson", ["body", "content"]), ("LMS Settings", ["logo"])):
		for field in fields:
			if frappe.get_meta(doctype).has_field(field) and frappe.db.exists(doctype, {field: ["like", "%" + url + "%"]}):
				return True
	return False


@frappe.whitelist(methods=["POST"])
def delete_media(name: str):
	require("cms.media", "delete")
	doc = frappe.get_doc("File", name)
	if doc.is_private or doc.attached_to_name or media_references(doc.file_url):
		frappe.throw("Media masih digunakan, terlampir, atau bersifat privat. Penghapusan dibatalkan.")
	frappe.delete_doc("File", name, ignore_permissions=True)
	audit("cms.media", "delete", name)
	return {"deleted": True}


@frappe.whitelist(methods=["POST"])
def upload_media():
	require("cms.media", "create")
	from lms.lms.admin_panel import upload_asset
	frappe.form_dict.context = "cover-home"
	result = upload_asset()
	audit("cms.media", "upload", result["id"])
	return result


def published_appearance(preview=False):
	from lms.lms.admin_content import home_presentation_defaults
	config = home_presentation_defaults()
	home = get_page("home", cint(preview))
	try:
		global_page = get_page("global", cint(preview))
	except frappe.PermissionError:
		global_page = get_page('global')  # Assigned page editors preview published shared chrome.
	for section in home["sections"]:
		fields = section.get("fields") or {}
		prefix = {"hero": "hero", "categories": "category", "recommendations": "courses", "videos": "video", "updates": "updates"}.get(section["id"])
		if prefix:
			for source, target in (("title", "title"), ("subtitle", "description"), ("button", "button"), ("secondary_button", "more_button")):
				if fields.get(source):
					config[prefix + "_" + target] = fields[source]
	for section in global_page["sections"]:
		if section["id"] == "navigation":
			config.update({key: value for key, value in section.get("fields", {}).items() if key in ("logo", "login_label", "signup_label")})
			config["navigation"] = section.get("fields", {}).get("links") or config["navigation"]
		elif section["id"] == "branding":
			config["subline_size"] = max(18, min(32, float(section.get("fields", {}).get("subline_size", 24))))
			for key in ("primary_color", "button_color"):
				color = section.get("fields", {}).get(key)
				if color and re.fullmatch(r"#[a-fA-F0-9]{6}", color):
					config[key] = color
			if section.get('fields',{}).get('logo'):
				config['logo'] = section['fields']['logo']
	return config


def bootstrap():
	"""Additive import of current presentation. Existing native data is untouched."""
	for page in PAGES:
		if not record("cms/page/" + page)[0]:
			data = page_defaults(page)
			store("cms/page/" + page, {"draft": data, "published": copy.deepcopy(data), "published_at": str(now_datetime())})
	return {"pages": list(PAGES)}


def fields_for(page, key):
	return next((s.get("fields") or {} for s in page["sections"] if s["id"] == key), {})


def website_redirect(path):
	for rule in fields_for(get_page("global"), "redirects").get("rules", []):
		source, target = rule.get("source"), rule.get("target")
		if path == source and target and target != source:
			frappe.local.flags.redirect_location = target
			raise frappe.Redirect(302)
