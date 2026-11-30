"""Published news shared by the participant dashboard and News & Event page."""
import frappe
from frappe.utils import cint, getdate

CATEGORIES = ["Artikel", "News", "Event", "Promo", "Video"]
CATEGORY_ALIASES = {"Blog": "Artikel", "E-Learning": "Artikel", "Lainnya": "Artikel", "Berita": "News"}
CARD_FIELDS = ["name", "title", "category", "image", "summary", "published_on", "display_date", "author_name", "display_slot", "display_order", "course_category", "reading_minutes", "promo_month"]


def course_topics():
	return frappe.get_all("LMS Category", pluck="name", order_by="name asc")


@frappe.whitelist(allow_guest=True)
def get_blog_home() -> dict:
	sections = []
	for category in CATEGORIES:
		feed = get_news(category=category, limit=12)
		key = {"Artikel": "article", "News": "news", "Event": "event"}.get(category)
		lead = feed["spotlights"].get(key) if key else None
		items = ([lead] if lead else []) + [item for item in feed["items"] if not lead or item.name != lead.name]
		sections.append({"category": category, "items": items[:6]})
	return {"categories": CATEGORIES, "sections": sections}


@frappe.whitelist(allow_guest=True)
def get_blog_category(category: str = "Artikel", topic: str = "", search: str = "", start: int = 0, month: str = "") -> dict:
	if category not in CATEGORIES:
		frappe.throw("Kategori tidak ditemukan.", frappe.DoesNotExistError)
	filters = {"category": category, "published": 1, "published_on": ["<=", getdate()]}
	if category == "Promo" and month:
		import calendar
		import re
		if not re.fullmatch(r"[0-9]{4}-(0[1-9]|1[0-2])", month) or int(month[:4]) < 1:
			frappe.throw("Pilih bulan dan tahun promo yang valid.")
		year, number = map(int, month.split("-"))
		first = month + "-01"
		last = month + "-" + str(calendar.monthrange(year, number)[1])
		names = frappe.db.sql("""select name from `tabLMS News Event`
			where category = %s and published = 1 and published_on <= %s
			and COALESCE(promo_month, published_on) between %s and %s""",
			("Promo", getdate(), first, last), pluck=True)
		filters["name"] = ["in", names or [""]]
	order = "published_on desc, display_order desc, modified desc, name asc"
	fields = CARD_FIELDS + ["event_start", "event_location"]
	leads = frappe.get_all("LMS News Event", filters=filters, fields=fields, order_by=order, page_length=1)
	featured = leads[0] if leads else None
	if featured:
		if filters.get("name") and filters["name"][0] == "in":
			filters["name"] = ["in", [name for name in filters["name"][1] if name != featured.name] or [""]]
		else:
			filters["name"] = ["!=", featured.name]
	if topic and category != "Promo":
		filters["course_category"] = topic
	if search.strip():
		filters["title"] = ["like", "%" + search.strip()[:150] + "%"]
	return {"featured": featured, "items": frappe.get_all("LMS News Event", filters=filters,
		fields=fields, order_by=order, start=max(0, cint(start)), page_length=8),
		"total": frappe.db.count("LMS News Event", filters), "topics": course_topics(), "page_size": 8}


@frappe.whitelist(allow_guest=True)
def get_blog_highlights(category: str | None = None) -> dict:
	"""One current promo, event and video; reuse public publication rules."""
	if category and category != "Semua":
		return get_news(category=category, limit=3)
	items = []
	for label in ("Promo", "Event", "Video"):
		items.extend(get_news(category=label, limit=1)["items"])
	return {"items": items}


@frappe.whitelist(allow_guest=True)
def get_dashboard_updates() -> dict:
	items = [row for category in CATEGORIES for row in get_news(category=category,limit=1)['items']]
	items.sort(key=lambda row:str(row.published_on),reverse=True)
	return {'items':items[:3]}


def _require_login():
	if frappe.session.user == "Guest":
		frappe.throw("Silakan login untuk membaca News & Event.", frappe.PermissionError)


@frappe.whitelist(allow_guest=True)
def get_news(category: str | None = None, start: int = 0, limit: int = 12) -> dict:
	filters = {"published": 1, "published_on": ["<=", getdate()]}
	if category and category != "Semua":
		filters["category"] = CATEGORY_ALIASES.get(category, category)
	start, limit = max(0, cint(start)), max(1, min(30, cint(limit)))
	items = frappe.get_all("LMS News Event", filters, CARD_FIELDS, order_by="published_on desc, display_order desc, modified desc, name asc", start=start, page_length=limit)
	spotlights = {}
	if limit >= 12:
		for key, slot in (("article", "Artikel Utama"), ("news", "Berita Utama"), ("event", "Event Utama")):
			rows = frappe.get_all("LMS News Event", filters={**filters, "display_slot": slot}, fields=CARD_FIELDS, order_by="published_on desc, display_order desc, modified desc, name asc", page_length=1)
			spotlights[key] = rows[0] if rows else None
	return {"items": items, "spotlights": spotlights, "total": frappe.db.count("LMS News Event", filters), "categories": CATEGORIES}


@frappe.whitelist(allow_guest=True)
def get_news_detail(name: str, preview: bool = False) -> dict:
	filters = {"name": name, "published": 1, "published_on": ["<=", getdate()]}
	if cint(preview):
		from lms.lms.access import require
		require("content", "view", name)
		filters = {"name": name}
	item = frappe.db.get_value("LMS News Event", filters, CARD_FIELDS + ["content", "external_url", "event_start", "event_end", "event_location", "published", "seo_title", "seo_description", "tags"], as_dict=True)
	if not item:
		frappe.throw("Konten tidak ditemukan atau belum dipublikasikan.", frappe.DoesNotExistError)
	return item


def seed_reference_news():
	"""User-approved reference content. Never overwrite subsequent editorial changes."""
	if not frappe.db.exists("DocType", "LMS News Event"):
		return
	items = [
		{"slug": "diskon-akhir-tahun", "title": "Diskon Akhir Tahun hingga 70%", "category": "Promo", "display_date": "31 Okt 2026", "image": "promo.png", "summary": "Dapatkan harga spesial untuk semua course kategori Cyber Security."},
		{"slug": "webinar-karier-cyber-security", "title": "Webinar: Karier di Dunia Cyber Security", "category": "Event", "display_date": "12 Nov 2026", "image": "event.png", "summary": "Sesi live bersama praktisi industri, lengkap dengan tanya jawab."},
		{"slug": "tutorial-dasar-phishing-awareness", "title": "Tutorial YouTube: Dasar Phishing Awareness", "category": "Video", "display_date": "Baru rilis", "image": "video.png", "summary": "Tonton video terbaru di kanal YouTube Tramaverse.", "external_url": "https://www.youtube.com/@tramaverse"},
	]
	for row in items:
		if frappe.db.exists("LMS News Event", row["slug"]):
			continue
		frappe.get_doc({"doctype": "LMS News Event", **row, "published": 1, "published_on": "2026-10-31", "image": "/assets/lms/news/" + row["image"], "content": "<p>" + row["summary"] + "</p>"}).insert(ignore_permissions=True)

def seed_article_reference_news():
	"""Create user-requested sample editorial content once, preserving admin edits."""
	from frappe.utils import add_days, today
	frappe.only_for("System Manager")
	articles = [
		("contoh-belajar-online-terarah", "Belajar Online Lebih Terarah: Mulai dari Tujuan Kecil", "E-Learning", "hero-learning.png", "Kenali ritme belajar yang nyaman, susun tujuan mingguan, dan jadikan latihan singkat sebagai kebiasaan.", [
			("Mulai dengan tujuan yang jelas", "Pilih satu keterampilan yang ingin kamu pelajari. Tuliskan hasil sederhana yang ingin dicapai, misalnya menyelesaikan satu modul dan membuat catatan ringkas."),
			("Buat waktu belajar yang realistis", "Sediakan waktu khusus sesuai kegiatan harianmu. Belajar sedikit tetapi konsisten membantu materi lebih mudah diikuti dibanding menumpuk banyak materi sekaligus."),
			("Tutup sesi dengan praktik dan refleksi", "Coba latihan pada materi yang dipelajari, lalu catat bagian yang sudah dipahami dan pertanyaan yang ingin dibahas bersama komunitas.")]),
		("contoh-kebiasaan-belajar-digital", "Lima Kebiasaan Kecil untuk Mengembangkan Skill Digital", "Artikel", "latest-news.png", "Rencana singkat, catatan rapi, dan evaluasi rutin dapat membantu perjalanan belajar terasa lebih terarah.", [
			("Pilih satu fokus", "Mulailah dari topik yang paling dekat dengan kebutuhanmu. Selesaikan bagian dasarnya sebelum berpindah ke materi berikutnya."),
			("Catat dan diskusikan", "Buat rangkuman dengan bahasamu sendiri. Gunakan forum diskusi untuk menanyakan bagian yang belum jelas dan berbagi proses belajar."),
			("Lihat perkembanganmu", "Tinjau kembali catatan setiap minggu. Tandai latihan yang berhasil diselesaikan dan buat target kecil untuk sesi berikutnya.")]),
		("contoh-belajar-bersama-komunitas", "Belajar Bersama Komunitas: Dari Bertanya hingga Berbagi", "Artikel", "classroom.png", "Diskusi yang terbuka memberi ruang untuk bertukar ide dan menemukan sudut pandang baru.", [("Ruang untuk bertanya", "Tuliskan pertanyaan dengan konteks yang jelas, termasuk bagian materi dan langkah yang sudah dicoba."), ("Berbagi proses", "Ceritakan cara kamu menyelesaikan latihan. Penjelasan sederhana sering membantu peserta lain memahami langkah awal."), ("Saling menghargai", "Berikan tanggapan yang relevan dan ramah. Jadikan komunitas sebagai tempat belajar bersama secara bertahap.")]),
		("contoh-jaga-ritme-belajar", "Jaga Ritme Belajar dengan Istirahat yang Terencana", "Artikel", "tennis.png", "Aktivitas ringan dan jeda belajar membantu menjaga rutinitas agar tetap nyaman dijalani.", [("Kenali ritmemu", "Tentukan waktu belajar saat kamu merasa siap untuk fokus. Beri ruang untuk jeda di antara dua bagian materi."), ("Susun sesi singkat", "Pisahkan membaca, menonton, dan praktik menjadi beberapa sesi yang mudah diikuti."), ("Sesuaikan rencana", "Evaluasi jadwal secara berkala. Rencana belajar dapat berubah mengikuti kebutuhan tanpa harus meninggalkan tujuan utamanya.")]),
		("contoh-catatan-materi", "Cara Membuat Catatan Materi yang Mudah Dibaca Ulang", "Artikel", "learning-thumb.png", "Susun catatan menjadi konsep, contoh, dan pertanyaan agar lebih mudah digunakan saat mengulang materi.", [("Ringkas konsep utama", "Ambil beberapa ide inti dari setiap materi dan tuliskan dengan kalimat singkat."), ("Tambahkan contoh", "Sertakan contoh latihan atau gambar yang relevan. Gunakan judul dan daftar untuk memisahkan bagian catatan."), ("Simpan pertanyaan", "Buat daftar pertanyaan untuk dibahas pada sesi diskusi berikutnya.")]),
		("contoh-langkah-lab-pertama", "Menyiapkan Sesi Lab Praktik Pertamamu", "Artikel", "learning-thumb.png", "Baca tujuan latihan, siapkan catatan, dan pahami hasil yang ingin dicapai sebelum memulai praktik.", [("Baca petunjuk", "Mulailah dengan tujuan dan batas latihan. Gunakan lingkungan praktik yang sudah disediakan untuk materi tersebut."), ("Catat langkah", "Tuliskan langkah yang dicoba dan hasilnya. Catatan proses membantu saat mengulang latihan."), ("Tinjau hasil", "Bandingkan hasil dengan tujuan awal dan bahas kendala melalui forum materi.")]),
		("contoh-rencana-skill-digital", "Menyusun Rencana Pengembangan Skill Digital", "Artikel", "learning-thumb.png", "Ubah tujuan besar menjadi beberapa langkah belajar yang bisa ditinjau secara berkala.", [("Tentukan arah", "Pilih keterampilan yang ingin dikembangkan dan alasan mengapa topik itu penting untukmu."), ("Susun tahapan", "Pisahkan materi dasar, latihan, dan proyek ringkas menjadi beberapa tahap."), ("Rayakan kemajuan", "Tandai setiap tahap yang selesai dan gunakan hasil refleksi untuk memilih langkah berikutnya.")]),
	]
	created = []
	for slug, title, category, image, summary, sections in articles:
		if frappe.db.exists("LMS News Event", slug):
			continue
		content = '<p><em>Artikel contoh untuk pratinjau tampilan TRAMAVERSE. Konten dapat diedit oleh admin.</em></p>' + ''.join(f'<h2>{heading}</h2><p>{body}</p>' for heading, body in sections)
		frappe.get_doc({"doctype":"LMS News Event", "slug":slug, "title":title, "category":category, "published":1, "published_on":today(), "image":"/assets/lms/landing/articles/"+image, "summary":summary, "content":content, "author_name":"Tim TRAMAVERSE"}).insert(ignore_permissions=True)
		created.append(slug)
	events = [
		("contoh-event-learning-day", "TRAMAVERSE Learning Day: Belajar, Praktik, dan Berbagi", "event-hall.png", "Contoh agenda komunitas untuk mengenal jalur belajar, berbagi pengalaman, dan mengikuti diskusi terbuka."),
		("contoh-event-sesi-komunitas", "Sesi Komunitas: Bangun Kebiasaan Belajar yang Konsisten", "swimming.png", "Contoh sesi diskusi tentang rutinitas, tantangan belajar, dan cara menyusun target mingguan."),
		("contoh-event-rencana-karier", "Workshop: Menyusun Rencana Belajar dan Portofolio", "motivation.png", "Contoh workshop interaktif untuk merancang tahapan belajar dan mendokumentasikan latihan."),
		("contoh-event-diskusi-digital", "Diskusi Terbuka: Teknologi dan Kolaborasi Digital", "culture.png", "Contoh forum berbagi ide tentang teknologi, pembelajaran, dan kolaborasi dalam komunitas."),
		("contoh-event-tanya-mentor", "Tanya Mentor: Menentukan Langkah Belajar Berikutnya", "culture.png", "Contoh sesi tanya jawab seputar memilih materi, menyiapkan latihan, dan mengevaluasi progres."),
	]
	for index, (slug, title, image, summary) in enumerate(events):
		if frappe.db.exists("LMS News Event", slug):
			continue
		date = str(add_days(today(), 7 + index * 3))
		content = '<p><strong>Event dummy / contoh tampilan, bukan pengumuman agenda resmi.</strong></p><h2>Tentang sesi</h2><p>'+summary+'</p><h2>Rangkaian kegiatan</h2><ul><li>Pembukaan dan pengenalan topik.</li><li>Diskusi serta latihan bersama.</li><li>Tanya jawab dan rangkuman pembelajaran.</li></ul><h2>Informasi peserta</h2><p>Jadwal dan lokasi pada halaman ini hanya contoh. Admin dapat mengganti isi, waktu, gambar, serta tautan pendaftaran melalui News & Event di Admin Studio.</p>'
		frappe.get_doc({"doctype":"LMS News Event", "slug":slug, "title":title, "category":"Event", "published":1, "published_on":today(), "image":"/assets/lms/landing/articles/"+image, "summary":summary, "content":content, "author_name":"Tim TRAMAVERSE", "event_start":date+' 10:00:00', "event_end":date+' 12:00:00', "event_location":"Daring — lokasi contoh"}).insert(ignore_permissions=True)
		created.append(slug)
	frappe.db.commit()
	return {"created":len(created), "items":created}

def configure_reference_editorial_positions():
	"""One-time placement for the existing reference examples; never edit their text."""
	frappe.only_for("System Manager")
	groups = [
		["contoh-belajar-online-terarah", "contoh-kebiasaan-belajar-digital", "contoh-belajar-bersama-komunitas", "contoh-jaga-ritme-belajar", "contoh-catatan-materi", "contoh-langkah-lab-pertama", "contoh-rencana-skill-digital"],
		["contoh-event-learning-day", "contoh-event-sesi-komunitas", "contoh-event-rencana-karier", "contoh-event-diskusi-digital", "contoh-event-tanya-mentor"],
	]
	for group in groups:
		for index, name in enumerate(group):
			if not frappe.db.exists("LMS News Event", name):
				continue
			doc = frappe.get_doc("LMS News Event", name)
			if (doc.get("display_slot") or "Otomatis") != "Otomatis" or doc.get("display_order"):
				continue
			doc.display_order = -index - 1
			doc.display_slot = "Event Utama" if name == "contoh-event-learning-day" else "Artikel Utama" if name == "contoh-belajar-online-terarah" else "Berita Utama" if name == "contoh-kebiasaan-belajar-digital" else "Otomatis"
			doc.save()
	frappe.db.commit()
	return {"configured": True}

def normalize_editorial_categories():
	"""Unify legacy labels as requested without changing titles, text, media or status."""
	frappe.only_for("System Manager")
	updated = 0
	for old, new in CATEGORY_ALIASES.items():
		for name in frappe.get_all("LMS News Event", {"category": old}, pluck="name"):
			frappe.db.set_value("LMS News Event", name, "category", new, update_modified=False)
			updated += 1
	frappe.db.commit()
	return {"updated": updated, "categories": CATEGORIES}


def seed_blog_category_examples():
	"""Explicitly requested sample posts, inserted once; never overwrite admin edits."""
	from html import escape
	from frappe.utils import add_days, today
	frappe.only_for("System Manager")
	topics = sorted(course_topics(), key=lambda topic: (topic != "Cyber Security", topic))
	created = 0
	for category in CATEGORIES:
		for index, topic in enumerate(topics):
			slug = "contoh-blog-" + category.lower() + "-" + frappe.scrub(topic).replace("_", "-")
			if frappe.db.exists("LMS News Event", slug):
				continue
			titles = {
				"Artikel": f"Panduan Dasar {topic}: Langkah Pertama untuk Pemula",
				"News": f"Contoh News: Pembaruan Materi Belajar {topic}",
				"Event": f"Contoh Event: Sesi Belajar dan Diskusi {topic}",
				"Promo": f"Contoh Promo: Penawaran Kelas {topic}",
				"Video": f"Contoh Video: Mengenal Dasar {topic}",
			}
			if category == "Artikel" and topic == "Cyber Security":
				titles[category] = "Mengenal Phishing dan Cara Menghindarinya"
			summary = f"Konten dummy {category.lower()} bertopik {topic} untuk contoh tampilan Blog. Isi, sampul, dan jadwal dapat diedit admin."
			disclaimer = "Contoh untuk demonstrasi, bukan pengumuman kegiatan atau penawaran yang sedang berlaku."
			body = f"<p><strong>{disclaimer}</strong></p><h2>{escape(titles[category])}</h2>"
			if category == "Artikel":
				body += f"<p>Mulai belajar {escape(topic)} dengan menetapkan satu tujuan yang jelas. Pilih materi dasar yang dekat dengan kebutuhanmu, lalu buat jadwal belajar yang realistis.</p><h3>Belajar melalui praktik</h3><p>Catat konsep utama dengan bahasamu sendiri. Setelah membaca, coba satu latihan kecil dan tuliskan hasilnya agar lebih mudah mengevaluasi kemajuan.</p><h3>Evaluasi dan diskusi</h3><p>Tinjau catatan secara berkala. Bawa pertanyaan yang belum terjawab ke grup diskusi dan lanjutkan ke materi berikutnya setelah fondasinya dipahami.</p>"
				if topic == "Cyber Security":
					body += "<p>Periksa alamat pengirim dan domain tautan sebelum memasukkan data. Jangan membagikan kata sandi atau kode OTP. Jika menerima pesan mencurigakan, verifikasi melalui kanal resmi yang kamu buka sendiri.</p>"
			elif category == "Event":
				body += "<p>Contoh susunan sesi: pengenalan topik, demonstrasi singkat, praktik mandiri, dan tanya jawab. Tanggal dan lokasi di halaman ini merupakan data demonstrasi; belum ada pendaftaran kegiatan nyata.</p>"
			elif category == "Promo":
				body += "<p>Admin dapat mengisi periode, syarat, dan tautan penawaran di sini. Contoh postingan ini tidak mengubah harga course maupun memberikan diskon pada transaksi.</p>"
			elif category == "Video":
				body += "<p>Tempat untuk ringkasan tutorial atau rekaman webinar. Admin dapat menambahkan URL video yang sudah tersedia melalui editor Blog. Tidak ada video atau rekaman nyata yang diklaim pada contoh ini.</p>"
			else:
				body += "<p>Contoh berita mengenai perkembangan materi dan pengalaman belajar. Ganti teks ini dengan pengumuman resmi yang sudah diverifikasi sebelum digunakan sebagai berita aktual.</p>"
			data = {"doctype": "LMS News Event", "title": titles[category], "slug": slug,
				"category": category, "course_category": topic, "published": 1,
				"published_on": today(), "display_order": 100 - index,
				"author_name": "Tim Editorial TRAMAVERSE (Contoh)", "summary": summary,
				"content": body, "reading_minutes": 0, "display_slot": "Otomatis"}
			if category == "Event":
				data.update({"event_start": str(add_days(today(), 12 + index)) + " 19:00:00",
					"event_end": str(add_days(today(), 12 + index)) + " 20:30:00", "event_location": "Online (contoh)"})
			frappe.get_doc(data).insert(ignore_permissions=True)
			created += 1
	frappe.db.commit()
	return {"created": created, "topics": topics}


def configure_blog_sample_media():
	"""Apply user-supplied media to example posts; preserve existing cover edits."""
	from frappe.utils import today
	frappe.only_for("System Manager")
	covers = {"Artikel": "/assets/lms/landing/articles/learning-thumb.png",
		"News": "/assets/lms/landing/articles/latest-news.png",
		"Event": "/assets/lms/news/event.png", "Promo": "/assets/lms/news/promo.png",
		"Video": "/assets/lms/landing/articles/learning-thumb.png"}
	updated = 0
	for row in frappe.get_all("LMS News Event", filters={"name": ["like", "contoh-blog-%"]}, fields=["name", "category", "image"]):
		if not row.image and row.category in covers:
			frappe.get_doc("LMS News Event", row.name).update({"image": covers[row.category]}).save()
			updated += 1
	created = 0
	for index, video_id in enumerate(("chX4vzhNSa0", "NPqtL1dtrlA"), 1):
		slug = f"contoh-video-pilihan-{index}"
		if frappe.db.exists("LMS News Event", slug):
			continue
		frappe.get_doc({"doctype": "LMS News Event", "slug": slug,
			"title": f"Contoh Video Pilihan {index}", "category": "Video", "published": 1,
			"published_on": today(), "display_order": 112 - index,
			"image": f"https://i.ytimg.com/vi/{video_id}/hqdefault.jpg",
			"summary": "Contoh video YouTube dari tautan yang dibagikan untuk tampilan Blog dan dashboard.",
			"content": "<p>Video contoh dari tautan yang dibagikan. Gunakan kontrol pemutar YouTube untuk menonton atau buka tautan YouTube di bawah. Video ini merupakan contoh tampilan, bukan materi course tertentu.</p>",
			"external_url": f"https://www.youtube.com/watch?v={video_id}",
			"author_name": "Contoh video dari tautan pengguna", "display_slot": "Otomatis"}).insert(ignore_permissions=True)
		created += 1
	frappe.db.commit()
	return {"covers_updated": updated, "videos_created": created}


def seed_promo_period_examples():
	"""Requested promotion labels; examples do not change checkout prices."""
	from frappe.utils import today
	frappe.only_for("System Manager")
	current = getdate()
	rows = [("bulan", "Promo Bulan", current.replace(day=1)),
		("hari-raya", "Promo Hari Raya", current.replace(day=1)),
		("tahun-baru", "Promo Tahun Baru", current.replace(year=current.year + 1, month=1, day=1)),
		("natal", "Promo Natal", current.replace(month=12, day=1))]
	created = 0
	for slug, title, period in rows:
		name = "contoh-promo-periode-" + slug
		if frappe.db.exists("LMS News Event", name):
			continue
		frappe.get_doc({"doctype": "LMS News Event", "slug": name, "title": title,
			"category": "Promo", "published": 1, "published_on": today(), "promo_month": period,
			"display_order": 200 - created, "image": "/assets/lms/news/promo.png",
			"summary": "Contoh tampilan promo yang dapat diedit admin.",
			"content": "<p>Contoh promo untuk demonstrasi tampilan. Periode, gambar, isi, dan tautan penawaran dapat diganti admin. Contoh ini tidak memberikan diskon atau mengubah harga course.</p>",
			"author_name": "Tim Editorial TRAMAVERSE (Contoh)", "display_slot": "Otomatis"}).insert(ignore_permissions=True)
		created += 1
	frappe.db.commit()
	return {"created": created}


def match_example_event_covers():
	"""Use the current wide featured-event image for the requested sample cards."""
	frappe.only_for("System Manager")
	section = next((row for row in get_blog_home()["sections"] if row["category"] == "Event"), {})
	items = section.get("items", [])
	image = items[0].get("image") if items else None
	if not image:
		return {"updated": 0}
	updated = 0
	for row in frappe.get_all("LMS News Event", filters={"category": "Event", "name": ["like", "contoh-blog-event-%"]}, fields=["name", "image"]):
		if row.image in (None, "", "/assets/lms/news/event.png"):
			frappe.db.set_value("LMS News Event", row.name, "image", image, update_modified=False)
			updated += 1
	frappe.db.commit()
	return {"updated": updated, "image": image}
