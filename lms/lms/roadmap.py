"""Database-backed roadmap editing and public, published course links."""
import copy
import json
import re
from pathlib import Path
from urllib.parse import urlsplit

import frappe
from lms.lms.access import require, audit
from frappe.utils import cint

RECORD = "LMS Admin Panel Record"
KEY = "roadmap/public"
TEXT_FIELDS = ("hero_chip", "hero_title", "hero_description", "intro_title", "intro_description", "foundation_title",
	"foundation_description", "specializations_title", "specializations_description", "cta_title", "cta_description")
ICONS = {"shield", "code", "sun", "infinity", "target"}


def defaults():
	return json.loads(Path(__file__).with_name("roadmap_defaults.json").read_text(encoding="utf-8"))


def _record():
	name = frappe.db.get_value(RECORD, {"record_key": KEY}, "name")
	return frappe.get_doc(RECORD, name) if name else None


def _payload(doc):
	return json.loads(doc.payload or "{}") if doc else {"draft": defaults(), "published": defaults()}


def _text(value, limit=4000):
	if not isinstance(value, str) or len(value) > limit:
		frappe.throw("Teks Roadmap tidak valid atau terlalu panjang.")
	return value.strip()


def _course(value):
	value = _text(value or "", 140)
	if value and not frappe.db.exists("LMS Course", value):
		frappe.throw("Course tujuan tidak ditemukan. Pilih kembali course yang tersedia.")
	return value


def _image(value):
	value = _text(value or "", 2000)
	if not value:
		return ""
	parsed = urlsplit(value)
	if any(char in value for char in ("\\", "\n", "\r")) or ".." in parsed.path.split("/"):
		frappe.throw("URL gambar tidak valid.")
	if not (value.startswith(("/files/", "/assets/")) or parsed.scheme in ("http", "https") and parsed.netloc):
		frappe.throw("Gunakan gambar publik atau URL HTTP/HTTPS.")
	return value


def validate(data):
	if not isinstance(data, dict):
		frappe.throw("Data Roadmap tidak valid.")
	result = {key: _text(data.get(key, "")) for key in TEXT_FIELDS}
	if not result["hero_title"] or not result["intro_title"]:
		frappe.throw("Judul header dan judul Roadmap wajib diisi.")
	result.update({"hero_image": _image(data.get("hero_image")), "cta_image": _image(data.get("cta_image")),
		"cta_course": _course(data.get("cta_course"))})
	seen = set()
	def identifier(value):
		value = str(value or frappe.generate_hash(length=16))
		if not re.fullmatch(r"[a-zA-Z0-9_-]{1,80}", value) or value in seen:
			frappe.throw("ID tahap atau jalur tidak valid atau duplikat.")
		seen.add(value)
		return value
	def node(item, with_level=False):
		if not isinstance(item, dict):
			frappe.throw("Tahap Roadmap tidak valid.")
		title = _text(item.get("title", ""), 180)
		if not title:
			frappe.throw("Judul setiap tahap wajib diisi.")
		row = {"id": identifier(item.get("id")), "title": title, "description": _text(item.get("description", "")), "course": _course(item.get("course"))}
		if with_level:
			row["level"] = item.get("level") or "Menengah"
			if row["level"] not in {"Dasar", "Menengah", "Lanjut"}:
				frappe.throw("Level tahap tidak valid.")
		return row
	for key, maximum in (("foundations", 30), ("paths", 12)):
		if not isinstance(data.get(key), list) or len(data[key]) > maximum:
			frappe.throw("Jumlah tahap atau jalur Roadmap tidak valid.")
	result["foundations"] = [node(item) for item in data["foundations"]]
	result["paths"] = []
	for item in data["paths"]:
		path = node(item)
		path.pop("course")
		path["icon"], path["color"] = item.get("icon", "shield"), item.get("color", "#6848fa")
		if path["icon"] not in ICONS or not re.fullmatch(r"#[a-fA-F0-9]{6}", path["color"]):
			frappe.throw("Ikon atau warna jalur tidak valid.")
		if not isinstance(item.get("steps"), list) or len(item["steps"]) > 50:
			frappe.throw("Daftar tahap jalur tidak valid.")
		path["steps"] = [node(step, True) for step in item["steps"]]
		result["paths"].append(path)
	return result


@frappe.whitelist(allow_guest=True)
def get_courses():
	return frappe.get_all("LMS Course", filters={"published": 1}, fields=["name", "title"], order_by="title asc")


@frappe.whitelist(allow_guest=True)
def get_roadmap(preview: int = 0):
	if cint(preview):
		require('roadmap','view')
	payload = _payload(_record())
	config = copy.deepcopy(payload.get("draft" if cint(preview) else "published") or defaults())
	published = get_courses()
	names = {item.name for item in published}
	normalize = lambda value: re.sub(r"[^a-z0-9]", "", value.lower())
	by_title = {normalize(item.title): item.name for item in published}
	for item in config["foundations"] + [step for path in config["paths"] for step in path["steps"]]:
		item["course"] = item.get("course") if item.get("course") in names else by_title.get(normalize(item["title"])) if not item.get("course") else None
	cta = config.get("cta_course")
	config["cta_course"] = cta if cta in names else (config["foundations"][0].get("course") if config["foundations"] and not cta else None)
	return {"config": config, "preview": bool(cint(preview))}


@frappe.whitelist()
def get_editor():
	require("roadmap", "view", KEY)
	doc = _record()
	payload = _payload(doc)
	return {"published_data": payload.get("published") or defaults(), "data": payload.get("draft") or defaults(), "version": str(doc.modified) if doc else "",
		"courses": frappe.get_all("LMS Course", fields=["name", "title", "published"], order_by="title asc")}


@frappe.whitelist(methods=["POST"])
def save(data: dict, expected: str = "", publish: int = 0):
	require("roadmap", "edit", KEY)
	if cint(publish):
		require("roadmap", "publish")
	validated = validate(data)
	frappe.db.sql("select name from `tabLMS Admin Panel Record` where record_key=%s for update", (KEY,))
	doc = _record()
	if str(doc.modified if doc else "") != expected:
		frappe.throw("Roadmap berubah di sesi lain. Muat ulang sebelum menyimpan.", frappe.TimestampMismatchError)
	payload = _payload(doc)
	payload["draft"] = validated
	if cint(publish):
		payload["published"] = copy.deepcopy(validated)
	if not doc:
		doc = frappe.get_doc({"doctype": RECORD, "record_key": KEY})
	doc.payload = frappe.as_json(payload)
	doc.archived = 0
	doc.save(ignore_permissions=True)
	audit("roadmap", "publish" if cint(publish) else "draft", KEY)
	return {"data": validated, "version": str(doc.modified), "published": bool(cint(publish))}


def initialize():
	require("roadmap", "manage", KEY)
	if _record():
		return {"created": False}
	save(defaults(), publish=1)
	frappe.db.commit()
	return {"created": True}


def update_hero_reference():
	"""Update requested hero fields only, preserving all other saved data."""
	require("roadmap", "manage", KEY)
	doc = _record()
	if not doc:
		initialize()
		doc = _record()
	payload = _payload(doc)
	reference = defaults()
	for version in ("draft", "published"):
		config = payload.setdefault(version, defaults())
		for key in ("hero_title", "hero_description", "hero_image", "hero_chip"):
			config[key] = reference[key]
	doc.payload = frappe.as_json(payload)
	doc.save(ignore_permissions=True)
	frappe.db.commit()
	return {"updated": True}
