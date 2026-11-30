import re
import math
from urllib.parse import urlsplit

import frappe
from frappe.model.document import Document
from frappe.utils import get_datetime, getdate
from lms.lms.news import CATEGORIES, CATEGORY_ALIASES


class LMSNewsEvent(Document):
	def validate(self):
		from frappe.utils.html_utils import sanitize_html
		self.content = sanitize_html(self.content or '', always_sanitize=True)
		from lms.lms.access import require, is_staff
		before = self.get_doc_before_save()
		state = self.get("workflow_state") or "Draft"
		if is_staff() and state == 'Archived' and (not before or before.workflow_state != 'Archived'):
			require('content', 'delete', self.name if before else None, owner=self.owner)
		editorial_changed = bool(before and any(self.get(field) != before.get(field) for field in ("title", "summary", "content", "image", "external_url", "event_start", "event_end", "tags")))
		if state in ("Approved", "Scheduled", "Published") and (not before or before.workflow_state not in ("Approved", "Scheduled", "Published") or editorial_changed) and is_staff():
			require("content", "approve", self.name if before else None, owner=self.owner)
			self.approved_by, self.approved_at = frappe.session.user, frappe.utils.now_datetime()
		if self.published:
			if state not in ("Approved", "Scheduled", "Published"):
				frappe.throw("Konten harus disetujui sebelum dipublikasikan.")
			self.workflow_state = "Scheduled" if getdate(self.published_on) > getdate() else "Published"
		if state == "Archived":
			self.published = 0
		if self.get("promo_month"):
			self.promo_month = getdate(self.promo_month).replace(day=1)
		if not self.get("reading_minutes"):
			self.reading_minutes = max(1, math.ceil(len(re.sub(r"<[^>]+>", " ", self.content or "").split()) / 180))
		if self.get("reading_minutes") and not 0 <= int(self.reading_minutes) <= 240:
			frappe.throw("Durasi baca harus antara 0 dan 240 menit.")
		if self.get("event_start") and self.get("event_end") and get_datetime(self.event_end) < get_datetime(self.event_start):
			frappe.throw("Waktu selesai event tidak boleh sebelum waktu mulai.")
		self.category = (self.category or "Artikel").strip()
		self.category = CATEGORY_ALIASES.get(self.category, self.category)
		if self.category not in CATEGORIES:
			frappe.throw("Pilih kategori Artikel, News, Event, Promo, atau Video.")
		self.display_slot = self.get("display_slot") or "Otomatis"
		if self.display_slot not in {"Otomatis", "Artikel Utama", "Berita Utama", "Event Utama"}:
			frappe.throw("Posisi tampil tidak valid.")
		if self.category == "Event" and self.display_slot in {"Artikel Utama", "Berita Utama"}:
			frappe.throw("Gunakan posisi Event Utama untuk kategori Event.")
		if self.category != "Event" and self.display_slot == "Event Utama":
			frappe.throw("Posisi Event Utama hanya untuk kategori Event.")
		if self.published and (self.image or "").strip().startswith("/private/"):
			frappe.throw("Gambar sampul privat tidak dapat ditampilkan di publik. Unggah melalui editor Artikel & Event.")
		self.category = (self.category or "News").strip()
		if not self.category:
			frappe.throw("Kategori wajib diisi.")
		if not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", self.slug or ""):
			frappe.throw("Slug hanya boleh berisi huruf kecil, angka, dan tanda hubung.")
		if self.external_url:
			url = self.external_url.strip()
			parsed = urlsplit(url)
			if not ((url.startswith("/") and not url.startswith("//")) or (parsed.scheme in ("http", "https") and parsed.netloc)) or any(char in url for char in ("\\", "\n", "\r")):
				frappe.throw("Gunakan tautan HTTP/HTTPS atau path internal yang valid.")
			self.external_url = url
		if self.image:
			image = self.image.strip()
			parsed = urlsplit(image)
			if not ((image.startswith("/") and not image.startswith("//")) or (parsed.scheme in ("http", "https") and parsed.netloc)) or any(char in image for char in ("\\", "\n", "\r")):
				frappe.throw("Gunakan URL gambar HTTP/HTTPS atau file yang diunggah.")
			self.image = image
