"""Manajemen Admin & Hak Akses.

Every admin account carries exactly one catalog role. A role is described as a feature
matrix (Penuh / Sebagian / Lihat / —); the matrix is compiled into the module/action
grants that lms.lms.access.policy() enforces on every endpoint.
"""
import copy
import re
import time

import frappe
from frappe.utils import cint, now_datetime

from lms.lms.access import (ACTIONS, LMS_MODULES, ROLE_DEFAULTS, audit, can, policy, record, require, store)

ALL = list(ACTIONS)
LEVELS = ("full", "partial", "view", "none")
SCOPES = ("own", "assigned", "all")
COURSE_SCOPED = {"courses", "lessons", "quiz", "grading", "certificates", "discussion", "participants", "enrollment"}
SUPER_ROLE = "Super Admin LMS"
SUPER_LIMIT = 2
IDLE_SECONDS = 30 * 60
NATIVE_ALIASES = ("Moderator", "Course Creator", "Batch Evaluator")
CMS_ROLES = ("Super Admin CMS", "Website Editor")

# key, group, label, actions granted per level
FEATURES = [
	("dashboard", "Umum", "Dashboard", {"full": {"dashboard": ["view", "export"]}, "partial": {"dashboard": ["view"]}, "view": {"dashboard": ["view"]}}),
	("courses", "Pembelajaran", "Manajemen Course", {"full": {"courses": ALL, "lessons": ALL}, "partial": {"courses": ["view"], "lessons": ["view", "create", "edit"]}, "view": {"courses": ["view"], "lessons": ["view"]}}),
	("labs", "Pembelajaran", "Lab Praktik", {"full": {"labs": ALL}, "partial": {"labs": ["view", "create", "edit"]}, "view": {"labs": ["view"]}}),
	("quiz", "Pembelajaran", "Kuis di Course", {"full": {"quiz": ALL}, "partial": {"quiz": ["view", "create", "edit"]}, "view": {"quiz": ["view"]}}),
	("roadmap", "Pembelajaran", "Roadmap & Rekomendasi", {"full": {"roadmap": ALL}, "partial": {"roadmap": ["view", "edit"]}, "view": {"roadmap": ["view"]}}),
	("grading", "Pembelajaran", "Penilaian", {"full": {"grading": ["view", "edit", "approve", "export"]}, "partial": {"grading": ["view", "edit"]}, "view": {"grading": ["view"]}}),
	("certificates", "Pembelajaran", "Sertifikat", {"full": {"certificates": ALL}, "partial": {"certificates": ["view", "create"]}, "view": {"certificates": ["view"]}}),
	("content", "Konten", "Content Hub", {"full": {"content": ALL}, "partial": {"content": ["view", "create", "edit"]}, "view": {"content": ["view"]}}),
	("videos", "Konten", "Pilihan Video Home", {"full": {"content": ["view", "edit"]}, "partial": {"content": ["view", "edit"]}, "view": {"content": ["view"]}}),
	("media", "Konten", "Pustaka media (video, gambar, PDF)", {"full": {"content": ["view", "create", "edit", "delete"]}, "partial": {"content": ["view", "create", "edit"]}, "view": {"content": ["view"]}}),
	("participants", "Peserta", "Peserta & Enrollment", {"full": {"participants": ALL, "enrollment": ALL}, "partial": {"participants": ["view", "edit"], "enrollment": ["view", "create", "edit", "manage"]}, "view": {"participants": ["view"], "enrollment": ["view"]}}),
	("discussion", "Peserta", "Diskusi", {"full": {"discussion": ALL}, "partial": {"discussion": ["view", "create", "edit"]}, "view": {"discussion": ["view"]}}),
	("sales", "Penjualan", "Pesanan & Transaksi", {"full": {"sales": ALL}, "partial": {"sales": ["view", "create", "approve"]}, "view": {"sales": ["view"]}}),
	("refunds", "Penjualan", "Refund", {"full": {"refunds": ALL}, "partial": {"refunds": ["view", "create"]}, "view": {"refunds": ["view"]}}),
	("pricing", "Penjualan", "Voucher & promo", {"full": {"pricing": ALL}, "partial": {"pricing": ["view", "create", "edit"]}, "view": {"pricing": ["view"]}}),
	("finance", "Keuangan", "Laporan Keuangan", {"full": {"finance": ALL}, "partial": {"finance": ["view", "export"]}, "view": {"finance": ["view"]}}),
	("notifications", "Administrasi", "Notifikasi / broadcast", {"full": {"notifications": ALL}, "partial": {"notifications": ["view", "create", "edit"]}, "view": {"notifications": ["view"]}}),
	("admins", "Administrasi", "Manajemen Admin & peran", {"full": {"admins": ALL, "permissions": ALL}, "partial": {"admins": ["view"], "permissions": ["view"]}, "view": {"admins": ["view"], "permissions": ["view"]}}),
	("audit", "Administrasi", "Audit Log", {"full": {"audit": ["view", "export"]}, "partial": {"audit": ["view"]}, "view": {"audit": ["view"]}}),
]
FEATURE_KEYS = [f[0] for f in FEATURES]


def cell(level, note="", **extra):
	return {"level": level, "note": note, **extra}


DEFAULT_ROLES = [
	{"key": "super", "name": "Super Admin", "role": SUPER_ROLE, "color": "#161b26", "protected": True, "scope_label": "Semua",
	 "description": "Akses penuh ke semua menu, kelola akun admin & peran, pengaturan sistem, dan menyetujui pembukaan kembali tutup buku.",
	 "example": "pemilik / kepala platform",
	 "cells": {**{k: cell("full") for k in FEATURE_KEYS}, "dashboard": cell("full", "Semua bagian")}},
	{"key": "akademik", "name": "Admin Akademik", "role": "Admin Akademik", "color": "#2f4fd8", "scope_label": "Semua kursus",
	 "description": "Mengelola kursus, lab, kuis, penilaian, dan sertifikat. Me-review & menerbitkan konten dari Admin Konten. Tidak melihat data pembayaran.",
	 "example": "instruktur, kurikulum",
	 "cells": {"dashboard": cell("view", "Bagian pembelajaran saja"), "courses": cell("full", "Termasuk terbitkan materi"), "labs": cell("full"),
		"quiz": cell("full"), "roadmap": cell("full"), "grading": cell("full", "Hanya kursus yang ditugaskan"), "certificates": cell("full", "Terbitkan & cabut"),
		"content": cell("full", "Review & terbitkan"), "videos": cell("full"), "media": cell("full"), "participants": cell("view", "Progres & nilai"),
		"discussion": cell("full"), "notifications": cell("partial", "Ke peserta kursusnya"), "audit": cell("view", "Aktivitas sendiri", scope="own")}},
	{"key": "konten", "name": "Admin Konten", "role": "Admin Konten", "color": "#7b4fd8", "scope_label": "Content Hub, Video Home, materi",
	 "description": "Khusus upload konten: artikel & video Content Hub, Pilihan Video Home, dan materi lesson sebagai draf. Tidak melihat data peserta, nilai, atau pembayaran.",
	 "example": "content editor, video editor, penulis",
	 "cells": {"dashboard": cell("view", "Statistik konten saja"), "courses": cell("partial", "Upload & ubah materi lesson (draf)"),
		"labs": cell("view", "Untuk menautkan lab ke materi"),
		"content": cell("full", "Upload, ubah, jadwalkan · tayang setelah review", actions={"content": ["view", "create", "edit", "delete"]}),
		"videos": cell("full", "Atur urutan & thumbnail"), "media": cell("full", "Upload & kelola file"), "audit": cell("view", "Aktivitas sendiri", scope="own")}},
	{"key": "operasional", "name": "Admin Operasional", "role": "Admin Operasional", "color": "#e27a1b", "scope_label": "Semua",
	 "description": "Mengurus peserta & enrollment, menjawab diskusi, memverifikasi transfer manual, dan mengajukan refund.",
	 "example": "customer support, admin harian",
	 "cells": {"dashboard": cell("view", "Peserta & pesanan"), "courses": cell("view", "Untuk menjawab peserta"), "labs": cell("view", "Lihat status lab peserta"),
		"certificates": cell("partial", "Lihat & terbitkan ulang"), "participants": cell("full", "Tambah, ubah akses, perpanjang"), "discussion": cell("full", "Jawab & moderasi"),
		"sales": cell("partial", "Verifikasi transfer manual & buat invoice"), "refunds": cell("partial", "Ajukan refund"), "pricing": cell("view", "Cek kode voucher"),
		"notifications": cell("full", "Ke peserta"), "audit": cell("view", "Aktivitas sendiri", scope="own")}},
	{"key": "finance", "name": "Finance", "role": "Finance", "color": "#1a9a5c", "scope_label": "Semua transaksi",
	 "description": "Membaca semua transaksi, menyetujui refund, rekonsiliasi, ekspor laporan, dan tutup buku bulanan. Tidak bisa mengubah kursus.",
	 "example": "akuntansi, keuangan",
	 "cells": {"dashboard": cell("view", "Ringkasan penjualan"), "participants": cell("view", "Data pembeli"),
		"sales": cell("partial", "Lihat semua, rekonsiliasi, ekspor", actions={"sales": ["view", "export", "manage"]}),
		"refunds": cell("full", "Setujui & catat dana kembali"), "pricing": cell("view", "Laporan pemakaian"),
		"finance": cell("full", "Termasuk tutup buku"), "audit": cell("view", "Aktivitas sendiri", scope="own")}},
]

RULES = [
	"Semua akun admin wajib 2FA. Akun tanpa 2FA dibatasi ke mode lihat.",
	"Refund di atas Rp 1.000.000 butuh dua orang: Operasional mengajukan, Finance menyetujui.",
	"Konten & materi dari Admin Konten tayang ke peserta setelah di-review Admin Akademik.",
	"Tutup buku hanya oleh Finance. Membuka kembali periode butuh persetujuan Super Admin.",
	"Setiap ekspor data, perubahan peran, dan verifikasi pembayaran tercatat di Audit Log.",
	"Super Admin maksimal 2 akun. Pekerjaan harian memakai peran yang lebih sempit.",
	"Sesi admin berakhir setelah 30 menit tidak aktif.",
]


# ---------------------------------------------------------------- catalog
def catalog():
	cache = getattr(frappe.local, "lms_role_catalog", None)
	if cache is not None:
		return cache
	_, saved = record("access/catalog")
	edits = saved.get("edits") or {}
	roles = []
	for base in DEFAULT_ROLES:
		role = copy.deepcopy(base)
		if base["key"] in edits and not base.get("protected"):
			role.update({k: v for k, v in edits[base["key"]].items() if k in ("color", "description", "example", "scope_label", "cells")})
		roles.append(role)
	for custom in saved.get("custom") or []:
		roles.append({**custom, "custom": True})
	frappe.local.lms_role_catalog = roles
	return roles


def clear_catalog_cache():
	if hasattr(frappe.local, "lms_role_catalog"):
		del frappe.local.lms_role_catalog


def catalog_role_names():
	return {r["role"] for r in catalog() if r["role"] != SUPER_ROLE}


def role_by(field, value):
	return next((r for r in catalog() if r.get(field) == value), None)


def compile_cells(cells, assigned=False):
	result = {}
	for key, _group, _label, levels in FEATURES:
		value = (cells or {}).get(key) or {}
		level = value.get("level", "none")
		if level not in levels:
			continue
		for module, actions in (value.get("actions") or levels[level]).items():
			scope = value.get("scope") or ("assigned" if assigned and module in COURSE_SCOPED else "all")
			current = result.setdefault(module, {"actions": [], "scope": scope})
			current["actions"] = sorted(set(current["actions"]) | set(actions))
			if SCOPES.index(scope) > SCOPES.index(current["scope"]):
				current["scope"] = scope
	return result


def assignments_of(user):
	_, saved = record("access/user/" + user)
	return saved.get("assignments") or {}


def role_permissions(role_name, user):
	role = role_by("role", role_name)
	if not role or role["role"] == SUPER_ROLE:
		return None
	return compile_cells(role.get("cells"), bool(assignments_of(user).get("courses")))


# ---------------------------------------------------------------- 2FA
def two_fa_enforced():
	return bool(cint(frappe.db.get_single_value("System Settings", "enable_two_factor_auth")))


def has_2fa(user):
	if frappe.db.get_default(user + "_otpsecret"):
		return True
	method = frappe.db.get_single_value("System Settings", "two_factor_method") or "OTP App"
	return two_fa_enforced() and method in ("Email", "SMS")


def restrict_without_2fa(user, permissions):
	"""Rule 1: while 2FA is switched on, an admin without 2FA keeps read access only."""
	try:
		if not permissions or not two_fa_enforced() or has_2fa(user):
			return permissions
	except Exception:
		return permissions
	return {m: {**v, "actions": [a for a in v["actions"] if a == "view"]} for m, v in permissions.items()}


# ---------------------------------------------------------------- roles in Frappe
def ensure_catalog_roles():
	for role in catalog():
		if role["role"] == SUPER_ROLE or frappe.db.exists("Role", role["role"]):
			continue
		frappe.get_doc({"doctype": "Role", "role_name": role["role"], "desk_access": 0, "two_factor_auth": 1}).insert(ignore_permissions=True)


def admin_role_names():
	return (set(ROLE_DEFAULTS) - set(CMS_ROLES)) | catalog_role_names() | {SUPER_ROLE}


def role_of(user, roles=None):
	"""The single catalog role shown for an account (or the legacy roles it still has)."""
	roles = set(roles if roles is not None else frappe.get_roles(user))
	if user == "Administrator" or "System Manager" in roles or SUPER_ROLE in roles:
		return role_by("role", SUPER_ROLE), []
	for role in catalog():
		if role["role"] in roles:
			return role, []
	legacy = sorted((roles & (set(ROLE_DEFAULTS) - set(CMS_ROLES))) | (roles & set(NATIVE_ALIASES)))
	return None, legacy


# ---------------------------------------------------------------- overview
def scope_label(role, user):
	courses = assignments_of(user).get("courses") or []
	if courses and role and not role.get("protected"):
		titles = [frappe.db.get_value("LMS Course", c, "title") or c for c in courses]
		return ", ".join(titles[:3]) + (f" +{len(titles) - 3}" if len(titles) > 3 else "")
	return (role or {}).get("scope_label") or "Sesuai peran lama"


def accounts():
	rows = []
	enforced = two_fa_enforced()
	admin_roles = admin_role_names() | set(NATIVE_ALIASES) | {"System Manager"}
	users = frappe.get_all("User", filters={"name": ["!=", "Guest"]}, fields=["name", "full_name", "email", "enabled", "last_login", "user_type"], order_by="creation asc")
	for user in users:
		roles = set(frappe.get_roles(user.name))
		if not roles & admin_roles and user.name != "Administrator":
			continue
		role, legacy = role_of(user.name, roles)
		_, invite = record("access/invite/" + user.name)
		twofa = has_2fa(user.name)
		protected = user.name == "Administrator" or "System Manager" in roles
		if not user.enabled:
			status = "disabled"
		elif invite.get("sent_at") and not user.last_login:
			status = "invited"
		elif enforced and not twofa and not protected:
			status = "restricted"
		else:
			status = "active"
		rows.append({"name": user.name, "full_name": user.full_name or user.name, "email": user.email or user.name,
			"role": role["key"] if role else None, "legacy": legacy, "scope": scope_label(role, user.name),
			"courses": assignments_of(user.name).get("courses") or [], "two_fa": twofa, "last_login": str(user.last_login) if user.last_login else None,
			"enabled": cint(user.enabled), "status": status, "protected": protected, "me": user.name == frappe.session.user,
			"invited_at": invite.get("sent_at"), "reminded_at": record("access/2fa-reminder/" + user.name)[1].get("sent_at")})
	return rows


def public_role(role, counts):
	return {k: role.get(k) for k in ("key", "name", "role", "color", "description", "example", "scope_label", "cells")} | {
		"protected": bool(role.get("protected")), "custom": bool(role.get("custom")), "count": counts.get(role["key"], 0)}


@frappe.whitelist()
def get_overview():
	require("admins")
	ensure_catalog_roles()
	items = accounts()
	counts = {}
	for row in items:
		if row["role"]:
			counts[row["role"]] = counts.get(row["role"], 0) + 1
	return {
		"roles": [public_role(r, counts) for r in catalog()],
		"features": [{"key": k, "group": g, "label": l} for k, g, l, _ in FEATURES],
		"accounts": items,
		"rules": RULES,
		"courses": frappe.get_all("LMS Course", fields=["name", "title"], order_by="title asc", limit_page_length=500),
		"two_fa": {"enforced": two_fa_enforced(), "method": frappe.db.get_single_value("System Settings", "two_factor_method") or "OTP App"},
		"super_limit": SUPER_LIMIT,
		"can": {"accounts": can("admins", "manage"), "roles": can("permissions", "manage")},
		"me": frappe.session.user,
	}


# ---------------------------------------------------------------- guards
def assert_within_own_grants(permissions):
	"""A delegated admin manager cannot hand out more than they hold."""
	mine = policy()
	for module, value in permissions.items():
		held = mine.get(module) or {}
		if SCOPES.index(value["scope"]) > SCOPES.index(held.get("scope", "own")) or set(value["actions"]) - set(held.get("actions", [])):
			frappe.throw(f"Peran ini memberi akses lebih luas dari akses Anda sendiri ({module}).", frappe.PermissionError)


def clean_cells(cells):
	if not isinstance(cells, dict):
		frappe.throw("Matriks hak akses tidak valid.")
	result = {}
	for key in FEATURE_KEYS:
		value = cells.get(key) or {}
		level = value.get("level", "none") if isinstance(value, dict) else "none"
		if level not in LEVELS:
			frappe.throw("Tingkat akses tidak valid.")
		if level != "none":
			result[key] = {"level": level, "note": str(value.get("note") or "").strip()[:80]}
	return result


# ---------------------------------------------------------------- roles API
@frappe.whitelist(methods=["POST"])
def save_role(data: dict):
	require("permissions", "manage")
	if not isinstance(data, dict):
		frappe.throw("Data peran tidak valid.")
	name = re.sub(r"\s+", " ", str(data.get("name") or "")).strip()[:60]
	color = str(data.get("color") or "#5b6170")
	if not re.fullmatch(r"#[0-9a-fA-F]{6}", color):
		color = "#5b6170"
	cells = clean_cells(data.get("cells") or {})
	key = str(data.get("key") or "")
	_, saved = record("access/catalog")
	saved.setdefault("edits", {})
	saved.setdefault("custom", [])
	existing = role_by("key", key) if key else None
	if existing and existing.get("protected"):
		frappe.throw("Peran Super Admin dilindungi dan tidak dapat diubah.")
	text = {"description": str(data.get("description") or "").strip()[:300], "example": str(data.get("example") or "").strip()[:120],
		"scope_label": str(data.get("scope_label") or "").strip()[:80] or "Semua", "color": color}
	if existing and not existing.get("custom"):
		# keep fine-grained defaults (e.g. no publish for Admin Konten) while the level is unchanged
		base = next(r for r in DEFAULT_ROLES if r["key"] == key)["cells"]
		merged = {k: ({**base[k], "note": v["note"]} if k in base and base[k]["level"] == v["level"] else v) for k, v in cells.items()}
		assert_within_own_grants(compile_cells(merged))
		saved["edits"][key] = {**text, "cells": merged}
	else:
		if not name:
			frappe.throw("Nama peran wajib diisi.")
		if existing is None and (role_by("name", name) or frappe.db.exists("Role", name) or name in ROLE_DEFAULTS):
			frappe.throw("Nama peran sudah dipakai. Pilih nama lain.")
		assert_within_own_grants(compile_cells(cells))
		if existing:
			saved["custom"] = [({**r, **text, "cells": cells} if r["key"] == key else r) for r in saved["custom"]]
		else:
			key = "c-" + frappe.generate_hash(length=8)
			saved["custom"].append({"key": key, "name": name, "role": name, **text, "cells": cells})
	store("access/catalog", saved)
	clear_catalog_cache()
	ensure_catalog_roles()
	audit("permissions", "edit" if existing else "create", (existing or {}).get("name") or name, {"role_key": key})
	return {"key": key}


@frappe.whitelist(methods=["POST"])
def delete_role(key: str):
	require("permissions", "manage")
	role = role_by("key", key)
	if not role or not role.get("custom"):
		frappe.throw("Hanya peran khusus yang dapat dihapus.")
	if frappe.db.exists("Has Role", {"role": role["role"], "parenttype": "User"}):
		frappe.throw("Peran masih dipakai akun admin. Pindahkan akun ke peran lain dulu.")
	_, saved = record("access/catalog")
	saved["custom"] = [r for r in saved.get("custom") or [] if r["key"] != key]
	store("access/catalog", saved)
	clear_catalog_cache()
	audit("permissions", "delete", role["name"])
	return {"deleted": True}


# ---------------------------------------------------------------- accounts API
def super_admins(excluding=None):
	rows = frappe.db.sql("""select distinct u.name from tabUser u join `tabHas Role` r on r.parent=u.name and r.parenttype='User'
		where u.enabled=1 and u.name not in ('Administrator','Guest')
		and r.role in (%s,'System Manager')""", (SUPER_ROLE,))
	return [r[0] for r in rows if r[0] != excluding]


@frappe.whitelist(methods=["POST"])
def save_account(data: dict):
	require("admins", "manage")
	if not isinstance(data, dict):
		frappe.throw("Data akun tidak valid.")
	email = str(data.get("email") or "").strip().lower()
	if email in ("administrator", "guest"):
		frappe.throw("Akun sistem tidak dapat diubah dari panel ini.")
	frappe.utils.validate_email_address(email, throw=True)
	role = role_by("key", str(data.get("role") or ""))
	if not role:
		frappe.throw("Pilih peran admin.")
	courses = [c for c in (data.get("courses") or []) if isinstance(c, str)]
	for course in courses:
		if not frappe.db.exists("LMS Course", course):
			frappe.throw("Kursus pada scope tidak ditemukan.")
	if role["role"] == SUPER_ROLE:
		courses = []
		if not can("admins", "manage") or SUPER_ROLE not in frappe.get_roles() and "System Manager" not in frappe.get_roles():
			frappe.throw("Hanya Super Admin yang dapat menunjuk Super Admin.", frappe.PermissionError)
	else:
		assert_within_own_grants(compile_cells(role.get("cells"), bool(courses)))
	enabled = cint(data.get("enabled", 1))
	exists = frappe.db.exists("User", email)
	user = frappe.get_doc("User", email) if exists else frappe.get_doc({"doctype": "User", "email": email,
		"first_name": str(data.get("full_name") or email.split("@")[0]).strip()[:140], "send_welcome_email": 0, "user_type": "Website User"})
	current = {r.role for r in user.roles}
	if "System Manager" in current:
		frappe.throw("Akun System Manager dikelola melalui pengaturan sistem Frappe.")
	# Rule 6: at most two Super Admin accounts.
	if role["role"] == SUPER_ROLE and enabled and email not in super_admins() and len(super_admins()) >= SUPER_LIMIT:
		frappe.throw(f"Super Admin maksimal {SUPER_LIMIT} akun. Pakai peran yang lebih sempit untuk pekerjaan harian.")
	frappe.db.sql("select name from `tabUser` where name='Administrator' for update")
	if SUPER_ROLE in current and (role["role"] != SUPER_ROLE or not enabled) and not super_admins(excluding=email):
		frappe.throw("Super Admin terakhir tidak dapat dipindah peran atau dinonaktifkan.")
	managed = admin_role_names()
	user.set("roles", [{"role": r.role} for r in user.roles if r.role not in managed] + [{"role": role["role"]}])
	if data.get("full_name") and str(data["full_name"]).strip() != (user.full_name or ""):
		user.first_name = str(data["full_name"]).strip()[:140]
		user.middle_name, user.last_name = "", ""
	user.enabled = enabled
	ensure_catalog_roles()
	user.save(ignore_permissions=True)
	_, extra = record("access/user/" + email)
	extra["permissions"] = {m: p for m, p in (extra.get("permissions") or {}).items() if m not in LMS_MODULES}
	extra["assignments"] = {**(extra.get("assignments") or {}), "courses": courses}
	store("access/user/" + email, extra)
	frappe.clear_cache(user=email)
	if exists and email != frappe.session.user:
		from frappe.sessions import clear_sessions
		clear_sessions(user=email)
	audit("admins", "edit" if exists else "create", email, {"role": role["name"], "enabled": enabled, "courses": len(courses)})
	result = {"user": email}
	if not exists or data.get("invite"):
		result.update(send_invite_for(email))
	return result


def outgoing_email():
	return bool(frappe.db.exists("Email Account", {"enable_outgoing": 1}))


def send_invite_for(email):
	user = frappe.get_doc("User", email)
	link, sent = None, False
	try:
		link = user._reset_password(send_email=outgoing_email())
		sent = outgoing_email()
	except Exception:
		frappe.clear_last_message()
		link = user._reset_password(send_email=False)
	store("access/invite/" + email, {"sent_at": str(now_datetime()), "by": frappe.session.user, "emailed": sent})
	audit("admins", "invite", email, {"emailed": sent})
	return {"invite_link": link, "emailed": sent}


@frappe.whitelist(methods=["POST"])
def send_invite(email: str):
	require("admins", "manage")
	if email in ("Administrator", "Guest") or not frappe.db.exists("User", email):
		frappe.throw("Akun tidak ditemukan.")
	return send_invite_for(email)


@frappe.whitelist(methods=["POST"])
def remind_2fa(email: str):
	require("admins", "manage")
	if not frappe.db.exists("User", email):
		frappe.throw("Akun tidak ditemukan.")
	subject = "Aktifkan verifikasi dua langkah (2FA) akun admin Anda"
	message = ("Halo,<br><br>Akun admin Anda di Tramaverse LMS belum mengaktifkan verifikasi dua langkah (2FA). "
		"Akun admin tanpa 2FA dibatasi ke mode lihat. Login kembali dan ikuti langkah pemasangan aplikasi autentikator untuk mengaktifkannya.")
	emailed = False
	try:
		if outgoing_email():
			frappe.sendmail(recipients=[email], subject=subject, message=message, now=False)
			emailed = True
	except Exception:
		frappe.clear_last_message()
	try:
		frappe.get_doc({"doctype": "Notification Log", "for_user": email, "type": "Alert", "subject": subject, "email_content": message,
			"from_user": frappe.session.user}).insert(ignore_permissions=True)
	except Exception:
		pass
	store("access/2fa-reminder/" + email, {"sent_at": str(now_datetime()), "by": frappe.session.user})
	audit("admins", "remind_2fa", email, {"emailed": emailed})
	return {"emailed": emailed}


# ---------------------------------------------------------------- rule 7: idle admin sessions
def enforce_idle_timeout():
	try:
		user = frappe.session.user
		sid = getattr(frappe.session, "sid", None)
		if not user or user == "Guest" or not sid or frappe.local.request.path.startswith(("/assets", "/files", "/socket.io")):
			return
		cache = frappe.cache()
		staff = cache.get_value("lms_admin_staff:" + user)
		if staff is None:
			from lms.lms.access import is_staff
			staff = 1 if is_staff(user, area="lms") else 0
			cache.set_value("lms_admin_staff:" + user, staff, expires_in_sec=300)
		if not cint(staff):
			return
		key = "lms_admin_idle:" + sid
		now = time.time()
		last = cache.get_value(key)
		if last and now - float(last) > IDLE_SECONDS:
			cache.delete_value(key)
			from frappe.sessions import delete_session
			delete_session(sid, reason="Sesi admin berakhir setelah 30 menit tidak aktif")
			frappe.db.commit()
			raise frappe.SessionExpired("Sesi admin berakhir setelah 30 menit tidak aktif. Silakan login kembali.")
		cache.set_value(key, now, expires_in_sec=IDLE_SECONDS + 3600)
	except frappe.SessionExpired:
		raise
	except Exception:
		return
