"""Admin-only editorial CRUD and read-only learner dashboard review."""
import re
import unicodedata
from urllib.parse import urlsplit, parse_qs

import frappe
from frappe.utils import cint, flt, getdate

from lms.lms.admin_panel import require_admin
from lms.lms.news import CATEGORIES, CATEGORY_ALIASES, course_topics

FIELDS = ["name", "title", "slug", "category", "published", "published_on", "display_date", "image", "summary", "content", "external_url", "author_name", "event_start", "event_end", "event_location", "display_slot", "display_order", "course_category", "reading_minutes", "promo_month", "modified"]
FIELDS += ["workflow_state", "approved_by", "approved_at", "tags", "seo_title", "seo_description"]

def home_video_url(value):
	try:
		url=urlsplit(value or '')
		if url.hostname=='youtu.be':
			identifier=url.path.strip('/').split('/')[0]
		elif url.hostname in ('youtube.com','www.youtube.com','m.youtube.com','music.youtube.com'):
			identifier=(parse_qs(url.query).get('v') or [''])[0]
			if not identifier and url.path.startswith(('/shorts/','/embed/')):
				identifier=url.path.strip('/').split('/')[1]
		else:return ''
		return 'https://www.youtube.com/watch?v='+identifier if re.fullmatch(r'[A-Za-z0-9_-]{11}',identifier) else ''
	except (ValueError, IndexError):return ''


def home_presentation_defaults():
	return {"hero_title": "Kembangkan Skill Baru,\nTingkatkan Peluang Karier!",
		"hero_description": "Kembangkan skill Anda bersama TRAMAVERSE melalui kursus online yang fleksibel, terstruktur, dan relevan dengan kebutuhan dunia kerja, untuk meningkatkan kompetensi dan membuka peluang karier yang lebih luas.",
		"category_title": "Saatnya Upgrade Skill dan Buka Peluang Baru!",
		"category_description": "Jelajahi berbagai kelas online TramaVerse, mulai dari Cyber Security, Data Analyst, hingga AI & Automation. Pilih kelas sesuai minatmu dan bangun kemampuan yang relevan dengan perkembangan dunia kerja.",
		"courses_title": "Temukan Course yang Cocok untuk Mulai Belajar di TRAMAVERSE",
		"courses_description": "Pilih kelas sesuai cara belajar kamu",
		"video_title": "Belajar Lebih Seru Lewat Video TramaVerse!",
		"video_description": "Eksplor berbagai video menarik seputar Cyber Security, Artificial Intelligence (AI), Data Analytics, dan tren teknologi terbaru. Dari tips, tutorial, hingga insight dunia digital, semuanya bisa kamu tonton di sini!",
		"video_button": "Tonton Video", "video_more_button": "Jelajahi Video Lainnya",
		"video_urls": ["https://www.youtube.com/watch?v=qQCz_BEdqpE", "https://www.youtube.com/watch?v=P5hf8wbnRvs", "https://www.youtube.com/watch?v=6Ad-gm5ZObc"],
		"updates_title": "Update Terbaru, Insight Menarik & Banyak Hal Seru!",
		"updates_description": "Jelajahi berita teknologi terbaru, artikel edukatif, event menarik, promo spesial, hingga video inspiratif. Temukan informasi dan insight yang bikin kamu terus update bersama TramaVerse!",
		"subline_size": 24, "logo": "/assets/lms/landing/catalog-header/logo.png", "login_label": "Login", "signup_label": "Sign Up",
		"navigation": [{"key": "home", "label": "Home", "url": "/lms/courses"}, {"key": "courses", "label": "Other Courses", "url": "/lms/courses?catalog=1"}, {"key": "roadmap", "label": "Roadmap", "url": "/lms/roadmap"}, {"key": "articles", "label": "Blog", "url": "/lms/news-events"}]}


def _home_recommendations():
	import json
	name = frappe.db.get_value("LMS Admin Panel Record", {"record_key": "home/recommendations"}, "name")
	doc = frappe.get_doc("LMS Admin Panel Record", name) if name else None
	config = {"mode": "automatic", "courses": [], **home_presentation_defaults()}
	if doc:
		config.update(json.loads(doc.payload or "{}"))
	return doc, config


def _validate_home_presentation(config):
	from urllib.parse import urlsplit, parse_qs
	defaults = home_presentation_defaults()
	result = {}
	for key, default in defaults.items():
		if isinstance(default, str) and key != "logo":
			value = config.get(key, default)
			if not isinstance(value, str) or not value.strip() or len(value) > 4000:
				frappe.throw("Teks tampilan Home tidak valid.")
			result[key] = value.strip()
	def safe_url(value):
		if not isinstance(value, str) or len(value) > 2000 or any(c in value for c in ("\\", "\n", "\r")):
			frappe.throw("Tautan tidak valid.")
		parsed = urlsplit(value)
		if not ((value.startswith("/") and not value.startswith("//")) or parsed.scheme in ("https", "http") and parsed.netloc):
			frappe.throw("Gunakan tautan website HTTP/HTTPS atau path lokal.")
		return value
	result["logo"] = safe_url(config.get("logo", defaults["logo"]))
	navigation = config.get("navigation", defaults["navigation"])
	if not isinstance(navigation, list) or not 1 <= len(navigation) <= 8:
		frappe.throw("Menu navigasi harus berisi 1 sampai 8 tautan.")
	result["navigation"] = []
	for item in navigation:
		if not isinstance(item, dict) or item.get("key") not in ("home", "courses", "roadmap", "articles") or not isinstance(item.get("label"), str) or not 1 <= len(item["label"].strip()) <= 40:
			frappe.throw("Item menu navigasi tidak valid.")
		result["navigation"].append({"key": item["key"], "label": item["label"].strip(), "url": safe_url(item.get("url"))})
	urls = config.get("video_urls", defaults["video_urls"])
	if not isinstance(urls, list) or len(urls) != 3:
		frappe.throw("Isi satu video utama dan dua video terbaru.")
	for value in urls:
		parsed = urlsplit(safe_url(value))
		video_id = parsed.path.strip("/") if parsed.hostname == "youtu.be" else parse_qs(parsed.query).get("v", [""])[0]
		if parsed.hostname not in ("youtu.be", "youtube.com", "www.youtube.com", "m.youtube.com") or not re.fullmatch(r"[A-Za-z0-9_-]{11}", video_id):
			frappe.throw("Gunakan tautan video YouTube yang valid.")
	result["video_urls"] = urls
	size = flt(config.get("subline_size", 24))
	if not 18 <= size <= 32:
		frappe.throw("Ukuran subheadline harus 18 sampai 32 px pada desain Home.")
	result["subline_size"] = size
	return result


@frappe.whitelist()
def get_home_settings():
	require_admin('cms.pages', 'view')
	doc, config = _home_recommendations()
	return {"config": config, "version": str(doc.modified) if doc else "", "courses": frappe.get_all(
		"LMS Course", fields=["name", "title", "published"], order_by="title asc")}


@frappe.whitelist(methods=["POST"])
def save_home_settings(config: dict, expected: str = ""):
	require_admin("cms.pages", "edit")
	frappe.throw("Editor tampilan dipindahkan ke /cms. Pilihan course rekomendasi dikelola di Admin LMS.")


@frappe.whitelist(allow_guest=True)
def get_home_feed(preview: int = 0):
	from lms.lms.news import get_news
	from lms.lms.utils import get_courses
	_, config = _home_recommendations()
	filters = {"published": 1}
	selected = config.get("mode") == "selected"
	if selected:
		filters["name"] = ["in", config.get("courses") or [""]]
	courses = get_courses(filters=filters)
	if selected:
		order = {name: index for index, name in enumerate(config.get("courses", []))}
		courses.sort(key=lambda row: order.get(row.name, 99))
	posts = []
	for category in ("Artikel", "News", "Event", "Video", "Promo"):
		posts.extend(get_news(category=category, limit=1)["items"])
	from lms.lms.cms import published_appearance
	from lms.lms.access import record
	appearance = published_appearance(bool(cint(preview)))
	_, video_config = record("content/home-videos")
	appearance["video_urls"] = video_config.get("video_urls") or config.get("video_urls") or home_presentation_defaults()["video_urls"]
	if video_config.get('video_posts'):
		videos={row.name:home_video_url(row.external_url) for row in frappe.get_all('LMS News Event',{'name':['in',video_config['video_posts']],'category':'Video','published':1,'published_on':['<=',getdate()]},['name','external_url'])}
		appearance['video_urls']=[videos[name] for name in video_config['video_posts'] if videos.get(name)]
	return {"courses": courses[:3], "posts": posts, "appearance": appearance}


@frappe.whitelist(allow_guest=True)
def get_public_navigation(preview: int = 0):
	from lms.lms.cms import published_appearance
	config = published_appearance(bool(cint(preview)))
	return {key: config.get(key) for key in ("navigation", "logo", "login_label", "signup_label", "primary_color", "button_color")}


@frappe.whitelist()
def get_recommendation_settings():
	require_admin("courses", "manage")
	from lms.lms.access import can
	doc, config = _home_recommendations()
	return {"config": {"mode": config["mode"], "courses": config["courses"]}, "version": str(doc.modified) if doc else "",
		"courses": [c for c in frappe.get_all("LMS Course", fields=["name", "title", "published", "category", "image"], order_by="title") if can("courses", "view", c.name)]}


@frappe.whitelist(methods=["POST"])
def save_recommendation_settings(config: dict, expected: str = ""):
	require_admin("courses", "manage")
	from lms.lms.access import store, require, audit
	if not isinstance(config, dict) or config.get("mode") not in ("automatic", "selected"):
		frappe.throw("Mode rekomendasi tidak valid.")
	names = config.get("courses") or []
	if not isinstance(names, list) or len(names) > 3 or len(set(names)) != len(names):
		frappe.throw("Pilih maksimal tiga course berbeda.")
	for name in names:
		require("courses", "view", name)
		if not frappe.db.exists("LMS Course", name):
			frappe.throw("Course tidak ditemukan.")
	frappe.db.sql("select name from `tabLMS Admin Panel Record` where record_key=%s for update", ("home/recommendations",))
	doc, current = _home_recommendations()
	if str(doc.modified if doc else "") != expected:
		frappe.throw("Rekomendasi berubah di sesi lain.", frappe.TimestampMismatchError)
	current.update({"mode": config["mode"], "courses": names})
	doc = store("home/recommendations", current)
	audit("courses", "recommendations", "home")
	return {"version": str(doc.modified)}


@frappe.whitelist()
def get_home_videos():
	require_admin("content")
	from lms.lms.access import record
	doc, config = record("content/home-videos")
	from lms.lms.access import can
	return {"video_urls": config.get("video_urls") or _home_recommendations()[1]["video_urls"], 'video_posts':config.get('video_posts',[]), 'items':[r for r in frappe.get_all('LMS News Event',{'category':'Video'},['name','title','image','published','published_on','external_url','course_category'],order_by='modified desc') if can('content','view',r.name)], "version": str(doc.modified) if doc else ""}


@frappe.whitelist(methods=["POST"])
def save_home_videos(video_urls: list | None = None, expected: str = "", video_posts: list | None = None):
	require_admin("content", "edit")
	from lms.lms.access import record, store, audit
	if video_posts is not None:
		from lms.lms.access import require
		if not 1<=len(video_posts)<=3 or len(set(video_posts))!=len(video_posts):
			frappe.throw('Pilih satu sampai tiga video berbeda dari Content Hub.')
		video_urls=[]
		for name in video_posts:
			require('content','view',name)
			post=frappe.get_doc('LMS News Event',name)
			if post.category!='Video' or not post.published or getdate(post.published_on)>getdate():
				frappe.throw('Pilih video Content Hub yang sudah terbit.')
			url=home_video_url(post.external_url)
			if not url:
				frappe.throw('Video Home memerlukan tautan YouTube dari Content Hub.')
			video_urls.append(url)
		validated={'video_urls':video_urls}
	else:
		frappe.throw('Pilih video melalui Content Hub, bukan tautan manual.')
	doc, _ = record("content/home-videos")
	if str(doc.modified if doc else "") != expected:
		frappe.throw("Video unggulan berubah di sesi lain.", frappe.TimestampMismatchError)
	doc = store("content/home-videos", {"video_urls": validated["video_urls"], 'video_posts':video_posts})
	audit("content", "edit", "home-videos")
	return {"version": str(doc.modified)}


@frappe.whitelist()
def list_content(search: str = "", category: str = "", status: str = "", start: int = 0, limit: int = 20):
    require_admin('content', 'view')
    filters = {}
    if search:
        filters["title"] = ["like", "%" + search[:150] + "%"]
    if category:
        filters["category"] = category
    if status == "draft":
        filters["published"] = 0
    elif status in ("published", "scheduled"):
        filters.update({"published": 1, "published_on": [">" if status == "scheduled" else "<=", getdate()]})
    fields = [field for field in FIELDS if field != "content"]
    if status in ("Review", "Approved", "Archived"):
        filters["workflow_state"] = status
    items = frappe.get_all("LMS News Event", filters=filters, fields=fields, order_by="modified desc", limit_page_length=0)
    from lms.lms.access import can
    items = [item for item in items if can("content", "view", item.name)]
    start = max(0, cint(start))
    return {"items": items[start:start + min(50, max(1, cint(limit)))], "total": len(items), "categories": CATEGORIES, "course_categories": course_topics()}


@frappe.whitelist()
def get_content(name: str):
    require_admin('content', 'view', name)
    doc = frappe.get_doc("LMS News Event", name)
    return {field: doc.get(field) for field in FIELDS}


@frappe.whitelist(methods=["POST"])
def save_content(data: dict):
    require_admin('content', 'edit' if isinstance(data, dict) and data.get('name') else 'create')
    if not isinstance(data, dict):
        frappe.throw("Data konten tidak valid.")
    if data.get("promo_month") and len(str(data["promo_month"])) == 7:
        if not re.fullmatch(r"[0-9]{4}-(0[1-9]|1[0-2])", str(data["promo_month"])):
            frappe.throw("Pilih bulan dan tahun promo yang valid.")
        data = {**data, "promo_month": str(data["promo_month"]) + "-01"}
    title = str(data.get("title") or "").strip()
    summary = str(data.get("summary") or "").strip()
    if not title or not summary:
        frappe.throw("Judul dan ringkasan wajib diisi.")
    if len(str(data.get("content") or "")) > 2_000_000:
        frappe.throw("Isi konten terlalu panjang.")
    name = data.get("name")
    doc = frappe.get_doc("LMS News Event", name) if name else frappe.new_doc("LMS News Event")
    original_published = cint(doc.published)
    if name and (not data.get("modified") or str(doc.modified) != str(data["modified"])):
        frappe.throw("Konten berubah di sesi lain. Muat ulang konten sebelum menyimpan.")
    if name and data.get("slug") and data["slug"] != doc.slug:
        frappe.throw("Slug konten yang sudah tersimpan tidak dapat diubah.")
    slug = doc.slug if name else data.get("slug") or re.sub(r"[^a-z0-9]+", "-", unicodedata.normalize("NFKD", title).encode("ascii", "ignore").decode().lower()).strip("-")
    if not name and frappe.db.exists("LMS News Event", slug):
        frappe.throw("Slug sudah dipakai. Gunakan slug lain.")
    for field in FIELDS:
        if field in data and field not in {"name", "modified", "slug", "approved_by", "approved_at"}:
            doc.set(field, data[field])
    doc.title, doc.summary, doc.slug = title, summary, slug
    doc.category = str(data.get("category") or "Artikel").strip()
    doc.category = CATEGORY_ALIASES.get(doc.category, doc.category)
    categories = set(CATEGORIES)
    if doc.category not in categories:
        frappe.throw("Pilih kategori News & Event yang sudah tersedia.")
    from lms.lms.access import require, audit
    require("content", "edit" if data.get("name") else "create", data.get("name"), owner=frappe.session.user if not data.get("name") else None)
    if cint(data.get("published")) != original_published:
        require("content", "publish" if cint(data.get("published")) else "unpublish", data.get("name"), owner=frappe.session.user if not data.get("name") else None)
    doc.published = 1 if cint(data.get("published")) else 0
    doc.published_on = getdate(data.get("published_on") or getdate())
    doc.save(ignore_permissions=True)
    audit("content", "edit" if data.get("name") else "create", doc.name)
    return {field: doc.get(field) for field in FIELDS}


@frappe.whitelist(methods=["POST"])
def archive_content(name: str):
    require_admin("content", "delete", name)
    doc = frappe.get_doc("LMS News Event", name)
    doc.workflow_state, doc.published = "Archived", 0
    doc.save(ignore_permissions=True)
    from lms.lms.access import audit
    audit("content", "archive", name)
    return {"archived": True}


@frappe.whitelist()
def get_participants():
    require_admin('participants', 'view')
    members = set(frappe.get_all("Has Role", filters={"role": "LMS Student", "parenttype": "User"}, pluck="parent"))
    users = frappe.get_all("User", filters={"name": ["in", list(members)], "enabled": 1}, fields=["name", "full_name", "email"], order_by="full_name") if members else []
    from lms.lms.access import is_staff, can
    staff = {"System Manager", "Moderator", "Course Creator", "Batch Evaluator"}
    return [user for user in users if user.name != "Guest" and not is_staff(user.name) and can("participants", member=user.name)]


@frappe.whitelist()
def participant_overview(member: str):
    require_admin('participants', 'view', member=member)
    user = frappe.db.get_value("User", {"name": member, "enabled": 1}, ["name", "full_name", "email"], as_dict=True)
    from lms.lms.access import is_staff
    if not user or member == "Guest" or is_staff(member):
        frappe.throw("Peserta tidak ditemukan.", frappe.DoesNotExistError)
    courses = []
    for enrollment in frappe.get_all("LMS Enrollment", filters={"member": member}, fields=["course", "progress", "creation"], order_by="creation desc"):
        course = frappe.db.get_value("LMS Course", enrollment.course, ["name", "title", "image", "category", "lessons", "published"], as_dict=True)
        if course:
            completed = frappe.db.count("LMS Course Progress", {"member": member, "course": course.name, "status": "Complete"})
            courses.append({**course, "progress": max(0, min(100, flt(enrollment.progress))), "joined_on": enrollment.creation, "completed_lessons": completed})
    purchases = frappe.get_all("LMS Payment", filters={"member": member}, fields=["name", "payment_for_document_type", "payment_for_document", "amount", "currency", "payment_received", "gateway_status", "creation"], order_by="creation desc")
    from lms.lms.access import can
    if not can("sales", "view", member=member):
        purchases = []
    for payment in purchases:
        payment["title"] = frappe.db.get_value(payment.payment_for_document_type, payment.payment_for_document, "title") if payment.payment_for_document_type in {"LMS Course", "LMS Batch"} else payment.payment_for_document
    updates = frappe.get_all("LMS News Event", filters={"published": 1, "published_on": ["<=", getdate()]}, fields=["name", "title", "category", "summary", "image", "published_on", "display_date", "event_start", "event_location"], order_by="published_on desc, modified desc", limit_page_length=6)
    from lms.lms.participant_dashboard import certificates_for_member
    certificates = certificates_for_member(member)
    return {"member": user, "courses": courses, "certificates": certificates["items"], "purchases": purchases, "updates": updates, "summary": {"enrolled": len(courses), "completed": sum(course["progress"] >= 100 for course in courses), "average_progress": round(sum(course["progress"] for course in courses) / len(courses), 1) if courses else 0, "purchases": len(purchases)}}


@frappe.whitelist(methods=["POST"])
def issue_completed_certificates(member: str):
    require_admin('certificates', 'create')
    from lms.lms.doctype.lms_certificate.lms_certificate import issue_completion_certificate
    if not frappe.db.exists("User", {"name": member, "enabled": 1}) or member == "Guest":
        frappe.throw("Peserta tidak ditemukan.", frappe.DoesNotExistError)
    for enrollment in frappe.get_all("LMS Enrollment", {"member": member, "progress": [">=", 100]}, ["course"]):
        require_admin('certificates', 'create', course=enrollment.course, member=member)
        issue_completion_certificate(enrollment.course, member)
    return participant_overview(member)
