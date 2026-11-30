"""Shared CMS/LMS authorization. Native Users and Roles remain authoritative."""
import copy
import json
from contextlib import contextmanager

import frappe
from frappe.utils import cint, now_datetime
from frappe.rate_limiter import rate_limit

RECORD = "LMS Admin Panel Record"
ACTIONS = ("view", "create", "edit", "delete", "publish", "unpublish", "approve", "export", "manage")
MODULES = ("dashboard", "courses", "lessons", "labs", "quiz", "roadmap", "grading", "certificates", "content",
	"participants", "enrollment", "discussion", "sales", "refunds", "finance", "pricing", "notifications", "settings", "admins", "permissions", "audit",
	"cms.dashboard", "cms.pages", "cms.media", "cms.navigation", "cms.footer", "cms.branding", "cms.seo", "cms.publish", "cms.admins", "cms.audit", "cms.settings")
LMS_MODULES = tuple(m for m in MODULES if not m.startswith("cms."))
CMS_MODULES = tuple(m for m in MODULES if m.startswith("cms."))
READ = ("view",)
EDIT = ("view", "create", "edit", "delete", "publish", "unpublish")


def grants(modules, actions=EDIT, scope="all"):
	return {module: {"actions": list(actions), "scope": scope} for module in modules}


ROLE_DEFAULTS = {
	"Super Admin LMS": grants(LMS_MODULES, ACTIONS),
	"Content Admin": {**grants(("dashboard",), READ), **grants(("content", "notifications"))},
	"Course Manager": {**grants(("dashboard", "participants"), READ), **grants(("courses", "lessons", "labs", "quiz", "roadmap", "pricing"))},
	"Instructor": {**grants(("dashboard",), READ), **grants(("courses", "lessons", "labs", "quiz", "discussion"), EDIT, "assigned"), **grants(("grading",), ("view", "edit", "approve"), "assigned")},
	"Evaluator": grants(("dashboard", "grading"), ("view", "edit", "approve"), "assigned"),
	"Enrollment Admin": {**grants(("dashboard", "courses"), READ), **grants(("participants", "enrollment"), ("view", "create", "edit", "manage", "export"))},
	"Sales & Finance Admin": {**grants(("dashboard", "participants"), READ), **grants(("sales", "refunds", "finance", "pricing"), ACTIONS)},
	"Support Admin": {**grants(("dashboard", "participants", "enrollment"), READ), **grants(("discussion", "notifications"), ("view", "create", "edit"))},
	"Custom Admin": {},
	"Super Admin CMS": grants(CMS_MODULES, ACTIONS),
	"Website Editor": {**grants(("cms.dashboard", "cms.audit"), READ), **grants(("cms.pages", "cms.media", "cms.navigation", "cms.footer", "cms.branding", "cms.seo"), ("view", "create", "edit"))},
}
ROLE_DEFAULTS["Course Manager"]["courses"]["actions"].append("manage")


def record(key):
	name = frappe.db.get_value(RECORD, {"record_key": key, "archived": 0}, "name")
	doc = frappe.get_doc(RECORD, name) if name else None
	return doc, json.loads(doc.payload or "{}") if doc else {}


def store(key, payload):
	doc, _ = record(key)
	doc = doc or frappe.get_doc({"doctype": RECORD, "record_key": key})
	doc.payload = frappe.as_json(payload)
	doc.archived = 0
	doc.save(ignore_permissions=True)
	return doc


def policy(user=None):
	user = user or frappe.session.user
	if user == "Guest" or not frappe.db.get_value("User", user, "enabled"):
		return {}
	roles = set(frappe.get_roles(user))
	if user == "Administrator" or "System Manager" in roles:
		return grants(MODULES, ACTIONS)
	result = {}
	from lms.lms.admin_roles import catalog_role_names, restrict_without_2fa, role_permissions
	catalog_roles = roles & catalog_role_names()
	# Existing staff retain authoring access, but are not promoted to System Manager.
	# Accounts given one catalog role in Manajemen Admin are not widened by native aliases.
	aliases = {"Moderator": "Course Manager", "Course Creator": "Instructor", "Batch Evaluator": "Evaluator"}
	for native, target in aliases.items():
		if native in roles and not catalog_roles:
			roles.add(target)
	for role in roles & ROLE_DEFAULTS.keys():
		_, saved = record("access/role/" + role)
		for module, value in saved.get("permissions", ROLE_DEFAULTS[role]).items():
			current = result.setdefault(module, {"actions": [], "scope": value["scope"]})
			current["actions"] = sorted(set(current["actions"]) | set(value["actions"]))
			if ("own", "assigned", "all").index(value["scope"]) > ("own", "assigned", "all").index(current["scope"]):
				current["scope"] = value["scope"]
	for role in catalog_roles:
		for module, value in (role_permissions(role, user) or {}).items():
			current = result.setdefault(module, {"actions": [], "scope": value["scope"]})
			current["actions"] = sorted(set(current["actions"]) | set(value["actions"]))
			if ("own", "assigned", "all").index(value["scope"]) > ("own", "assigned", "all").index(current["scope"]):
				current["scope"] = value["scope"]
	_, custom = record("access/user/" + user)
	for module, value in custom.get("permissions", {}).items():
		result[module] = copy.deepcopy(value)
	return restrict_without_2fa(user, result)


def is_staff(user=None, area=None):
	modules = policy(user)
	return any(value.get("actions") and (module.startswith("cms.") if area == "cms" else not module.startswith("cms.") if area == "lms" else True) for module, value in modules.items())


def in_scope(module, resource=None, *, course=None, owner=None, member=None, user=None):
	user = user or frappe.session.user
	permission = policy(user).get(module) or {}
	if permission.get("scope") == "all":
		return True
	if owner == user:
		return True
	if resource and module in ("courses", "content", "quiz", "grading", "certificates"):
		doctype = {"courses": "LMS Course", "content": "LMS News Event", "quiz": "LMS Quiz", "grading": "LMS Assignment Submission", "certificates": "LMS Certificate"}[module]
		row = frappe.db.get_value(doctype, resource, ["owner"] + (["course"] if module in ("quiz", "grading", "certificates") else []), as_dict=True) or {}
		if row.get("owner") == user:
			return True
		course = course or (resource if module == "courses" else row.get("course"))
	if permission.get("scope") == "own":
		return False
	_, assignment = record("access/user/" + user)
	assigned = assignment.get("assignments") or {}
	if resource and resource in assigned.get('resources', []):
		return True
	if course:
		return course in assigned.get("courses", []) or bool(frappe.db.exists("Course Instructor", {"parent": course, "instructor": user}))
	if member:
		return member in assigned.get("members", []) or bool(assigned.get("courses") and frappe.db.exists("LMS Enrollment", {"member":member,"course":["in",assigned["courses"]]}))
	return bool(resource and resource in assigned.get("resources", []))


def can(module, action="view", resource=None, **scope):
	permission = policy(scope.get("user")).get(module) or {}
	if action not in permission.get("actions", []):
		return False
	if resource or any(scope.get(key) for key in ("course", "owner", "member")):
		return in_scope(module, resource, **scope)
	return True


def require(module, action="view", resource=None, **scope):
	if not can(module, action, resource, **scope):
		frappe.throw("Anda tidak memiliki izin untuk tindakan atau data ini.", frappe.PermissionError)


def audit(module, action, subject="", details=None):
	# No passwords, reset/invitation tokens, uploaded content or payment credentials.
	store("audit/" + frappe.generate_hash(length=24), {"actor": frappe.session.user, "module": module,
		"action": action, "subject": str(subject)[:250], "time": str(now_datetime()),
		"details": {k: v for k, v in (details or {}).items() if not any(word in k.lower() for word in ("password", "token", "secret", "key"))}})


def validate_permissions(values):
	if not isinstance(values, dict):
		frappe.throw("Matriks permission tidak valid.")
	result = {}
	for module, value in values.items():
		if module not in MODULES or not isinstance(value, dict) or value.get("scope") not in ("all", "assigned", "own") or not isinstance(value.get("actions"), list) or any(a not in ACTIONS for a in value["actions"]):
			frappe.throw("Module, action, atau scope tidak valid.")
		result[module] = {"actions": sorted(set(value["actions"])), "scope": value["scope"]}
	return result


def ensure_roles():
	for role in ROLE_DEFAULTS:
		if not frappe.db.exists("Role", role):
			frappe.get_doc({"doctype": "Role", "role_name": role, "desk_access": 0}).insert(ignore_permissions=True)
	from lms.lms.admin_roles import ensure_catalog_roles
	ensure_catalog_roles()
	return {"roles": list(ROLE_DEFAULTS)}


@frappe.whitelist()
def session_access():
	if frappe.session.user == "Guest":
		frappe.throw("Silakan login.", frappe.PermissionError)
	return {"user": frappe.session.user, "permissions": policy(), "lms": is_staff(area="lms"), "cms": is_staff(area="cms"),
		"csrf": frappe.sessions.get_csrf_token()}


@frappe.whitelist()
def administration(area: str="lms"):
	require("cms.admins" if area == "cms" else "admins")
	users = []
	for user in frappe.get_all("User", filters={"enabled": ["in", [0, 1]], "name": ["not in", ["Guest"]]}, fields=["name", "full_name", "email", "enabled"]):
		roles = sorted(set(frappe.get_roles(user.name)) & set(ROLE_DEFAULTS))
		area_roles = [r for r in roles if (r in ("Super Admin CMS", "Website Editor")) == (area == "cms")]
		if area_roles or "System Manager" in frappe.get_roles(user.name):
			_, extra = record("access/user/" + user.name)
			users.append({**user, "roles": area_roles, "permissions": policy(user.name), "overrides": extra.get("permissions", {}), "assignments": extra.get("assignments", {}), "protected":"System Manager" in frappe.get_roles(user.name)})
	role_templates = {name: record("access/role/"+name)[1].get("permissions", value) for name,value in ROLE_DEFAULTS.items() if (name in ("Super Admin CMS", "Website Editor")) == (area == "cms")}
	return {"items": users, "roles": role_templates, "modules": CMS_MODULES if area == "cms" else LMS_MODULES, "actions": ACTIONS,
		"courses": frappe.get_all("LMS Course", fields=["name", "title", "category"]) if area!='cms' else [],"resources":[{"name":"cms/page/"+name,"title":name} for name in ('home','courses','roadmap','blog','login','signup','dashboard','admin','global')] if area=='cms' else []}


@frappe.whitelist()
def role_administration(area: str = 'lms'):
	require('cms.admins' if area=='cms' else 'permissions')
	return {'items':[], 'roles':{name:record('access/role/'+name)[1].get('permissions',value) for name,value in ROLE_DEFAULTS.items() if (name in ('Super Admin CMS','Website Editor')) == (area=='cms')}, 'modules':CMS_MODULES if area=='cms' else LMS_MODULES,'actions':ACTIONS,'courses':[]}


@frappe.whitelist(methods=["POST"])
@rate_limit(limit=30, seconds=60)
def save_admin(data: dict, area: str="lms"):
	require("cms.admins" if area == "cms" else "admins", "manage")
	if not isinstance(data, dict):
		frappe.throw("Data admin tidak valid.")
	email = str(data.get("email") or "").strip().lower()
	if email == "administrator":
		frappe.throw("Akun Administrator utama tidak dapat diubah melalui panel ini.")
	frappe.utils.validate_email_address(email, throw=True)
	roles = data.get("roles") or []
	allowed_roles = {r for r in ROLE_DEFAULTS if (r in ("Super Admin CMS", "Website Editor")) == (area == "cms")}
	if not isinstance(roles, list) or any(r not in allowed_roles for r in roles):
		frappe.throw("Role tidak sesuai area administrasi.")
	if not roles:
		frappe.throw("Pilih setidaknya satu role admin, termasuk Custom Admin untuk izin khusus.")
	permissions = validate_permissions(data.get("permissions") or {})
	if any((module.startswith("cms.")) != (area == "cms") for module in permissions):
		frappe.throw("Permission lintas area harus dikelola melalui area yang tepat.")
	# A delegated admin manager cannot grant capabilities they do not possess.
	for module, value in permissions.items():
		if ("own", "assigned", "all").index(value["scope"]) > ("own", "assigned", "all").index((policy().get(module) or {}).get("scope", "own")):
			frappe.throw("Tidak dapat memberikan scope lebih luas dari izin Anda.", frappe.PermissionError)
		for action in value["actions"]:
			require(module, action)
	for role in roles:
		_, saved_role = record("access/role/" + role)
		for module, value in saved_role.get("permissions", ROLE_DEFAULTS[role]).items():
			if ("own", "assigned", "all").index(value["scope"]) > ("own", "assigned", "all").index((policy().get(module) or {}).get("scope", "own")):
				frappe.throw("Role memberikan scope lebih luas dari izin Anda.", frappe.PermissionError)
			for action in value["actions"]:
				require(module, action)
	ensure_roles()
	exists = frappe.db.exists("User", email)
	user = frappe.get_doc("User", email) if exists else frappe.get_doc({"doctype": "User", "email": email, "first_name": data.get("name") or email.split("@")[0], "send_welcome_email": 0, "user_type": "Website User"})
	other_area_roles = set(ROLE_DEFAULTS) - allowed_roles
	if exists and cint(data.get("enabled",1)) != cint(user.enabled) and set(frappe.get_roles(email)) & other_area_roles:
		require("admins" if area == "cms" else "cms.admins", "manage")
	if "System Manager" in {row.role for row in user.roles}:
		frappe.throw("System Manager hanya dapat dikelola melalui administrasi sistem native.")
	remaining = [row for row in user.roles if row.role not in allowed_roles]
	for role in roles:
		remaining.append({"role": role})
	user.set("roles", remaining)
	user.enabled = cint(data.get("enabled", 1))
	if data.get('password'):
		if len(str(data['password']))<8:
			frappe.throw('Password minimal 8 karakter.')
		user.new_password=str(data['password'])
	if data.get("name") and data.get('name') != user.full_name:
		user.first_name = str(data["name"])[:140]
		user.middle_name, user.last_name = '', ''
	# Lock administrators to serialize concurrent attempts to remove the last super admin.
	frappe.db.sql("select name from `tabUser` where name='Administrator' for update")
	for role in ("Super Admin LMS", "Super Admin CMS"):
		if exists and role in frappe.get_roles(email) and (role not in roles and role in allowed_roles or not user.enabled):
			others = frappe.db.sql("""select u.name from tabUser u join `tabHas Role` r on r.parent=u.name
				where u.enabled=1 and u.name!=%s and r.role in (%s,'System Manager')""", (email, role))
			if not others:
				frappe.throw("Super Admin terakhir tidak dapat dinonaktifkan atau dihapus.")
	user.save(ignore_permissions=True)
	_, current = record("access/user/" + email)
	current_permissions = current.get("permissions") or {}
	current_permissions = {m: p for m, p in current_permissions.items() if m not in (CMS_MODULES if area == "cms" else LMS_MODULES)}
	incoming = data.get('assignments') or {}
	if not isinstance(incoming,dict):
		frappe.throw('Assignment tidak valid.')
	previous = current.get('assignments') or {}
	if area=='cms':
		assignments = {**previous,'resources':[r for r in previous.get('resources',[]) if not r.startswith('cms/')]+[r for r in incoming.get('resources',[]) if str(r).startswith('cms/')]}
	else:
		assignments = {**incoming,'resources':[r for r in previous.get('resources',[]) if r.startswith('cms/')]+[r for r in incoming.get('resources',[]) if not str(r).startswith('cms/')]}
	if not isinstance(assignments, dict) or any(not isinstance(assignments.get(k, []), list) for k in ("courses", "members", "resources")):
		frappe.throw("Scope assignment tidak valid.")
	for course in assignments.get("courses", []):
		if not frappe.db.exists("LMS Course", course):
			frappe.throw("Course assignment tidak ditemukan.")
	store("access/user/" + email, {"permissions": {**current_permissions, **permissions}, "assignments": assignments})
	frappe.clear_cache(user=email)
	from frappe.sessions import clear_sessions
	clear_sessions(user=email, keep_current=bool(user.enabled and email == frappe.session.user))
	audit("cms.admins" if area == "cms" else "admins", "edit" if exists else "create", email, {"roles": roles, "enabled": user.enabled})
	return {"user": email}


@frappe.whitelist(methods=['POST'])
@rate_limit(limit=10,seconds=60)
def update_profile(name: str, password: str='', current_password: str=''):
	if not is_staff():
		frappe.throw('Akses staff diperlukan.',frappe.PermissionError)
	user=frappe.get_doc('User',frappe.session.user)
	if not name.strip():
		frappe.throw('Nama wajib diisi.')
	user.first_name=name.strip()[:140]
	user.middle_name,user.last_name='',''
	if password:
		from frappe.utils.password import check_password
		check_password(user.name,current_password)
		if len(password)<8:
			frappe.throw('Password minimal 8 karakter.')
		user.new_password=password
	user.save(ignore_permissions=True)
	audit('admins' if is_staff(area='lms') else 'cms.admins','profile',user.name)
	return {'saved':True}


@frappe.whitelist(methods=["POST"])
def invite_admin(email: str, area: str="lms"):
	require("cms.admins" if area == "cms" else "admins", "manage")
	if not is_staff(email, area=area) or email == "Administrator":
		frappe.throw("Pilih akun admin yang aktif.")
	url = frappe.get_doc("User", email)._reset_password(send_email=False)
	audit("cms.admins" if area == "cms" else "admins", "invite", email)
	return {"invitation_url": url, "email_sent": False}


@frappe.whitelist()
def audit_log(area: str="lms", start: int = 0):
	require("cms.audit" if area == "cms" else "audit")
	rows = frappe.get_all(RECORD, filters={"record_key": ["like", "audit/%"]}, fields=["payload"], order_by="creation desc")
	items = [json.loads(row.payload) for row in rows]
	items = [row for row in items if row["module"].startswith("cms.") == (area == "cms")]
	items = [row for row in items if row['module'] not in ('sales','pricing','refunds','finance') or can(row['module'])]
	if (policy().get('audit') or {}).get('scope') == 'own':
		items = [row for row in items if row.get('actor') == frappe.session.user]
	return {"items": items[max(0, cint(start)):max(0, cint(start)) + 30], "total": len(items)}


NATIVE_MODULES = {"LMS Course": "courses", "Course Chapter": "courses", "Course Lesson": "lessons",
	"LMS Quiz": "quiz", "LMS Question": "quiz", "LMS Quiz Submission": "grading", "LMS Assignment": "lessons",
	"LMS Assignment Submission": "grading", "LMS Enrollment": "enrollment", "LMS Payment": "sales", "LMS Coupon": "pricing",
	"LMS News Event": "content", "LMS Certificate": "certificates", "Discussion Topic": "discussion", "Discussion Reply": "discussion",
	"LMS Settings": "settings", "LMS Source": "sales", "LMS Category": "courses"}


def native_has_permission(doc, ptype="read", user=None):
	user = user or frappe.session.user
	if doc.doctype in ("Discussion Topic", "Discussion Reply"):
		from lms.lms.participant_discussions import private_topic, permitted
		topic = frappe.get_doc("Discussion Topic", doc.topic) if doc.doctype == "Discussion Reply" else doc
		if doc.doctype == "Discussion Topic" and not doc.is_new():
			topic = frappe.db.get_value("Discussion Topic", doc.name, ["owner", "reference_doctype", "reference_docname"], as_dict=True) or doc
		if private_topic(topic):
			return permitted(topic, user=user, action="view" if ptype in ("read", "select", "print") else "edit")
	if not is_staff(user):
		if doc.doctype == 'LMS Assignment' and ptype in ('read','select','print'):
			from lms.lms.learning_path import reference_allowed
			return reference_allowed('task',doc.name,user)
		if doc.doctype == "Course Lesson":
			from lms.lms.doctype.course_lesson.course_lesson import has_permission
			return has_permission(doc, ptype, user)
		if doc.doctype == 'LMS Certificate':
			from lms.lms.doctype.lms_certificate.lms_certificate import has_permission
			return has_permission(doc, ptype, user)
		return True  # Defer to native DocPerms; Frappe treats None as a denial.
	module = NATIVE_MODULES.get(doc.doctype)
	if not module:
		return True
	action = {"read": "view", "write": "edit", "create": "create", "delete": "delete", "export": "export", "submit": "approve", "cancel": "unpublish"}.get(ptype, "view")
	meta = frappe.get_meta(doc.doctype)
	fields = ["owner"] + [field for field in ("course", "member") if meta.has_field(field)]
	if doc.doctype=='LMS Payment':
		fields += ['payment_for_document','payment_for_document_type']
	original = frappe.db.get_value(doc.doctype, doc.name, fields, as_dict=True) if doc.name and not doc.is_new() else None
	row = original or doc
	course = doc.name if doc.doctype == "LMS Course" else row.get("course")
	if doc.doctype=='LMS Payment' and row.get('payment_for_document_type')=='LMS Course':
		course=row.get('payment_for_document')
	return can(module, action, doc.name if not doc.is_new() else None, user=user, course=course, owner=row.get("owner"), member=row.get("member"))


def validate_sensitive_changes(doc, method=None):
	if preview_request() and doc.doctype not in ("Session Default Settings", "Activity Log", "Error Log"):
		frappe.throw("Preview Mode tidak dapat menyimpan perubahan.", frappe.PermissionError)
	if doc.doctype not in NATIVE_MODULES or not is_staff():
		return
	module = NATIVE_MODULES[doc.doctype]
	before = doc.get_doc_before_save()
	if before and doc.owner != before.owner:
		require(module, "manage", course=before.get("course"), owner=before.owner)
	if doc.doctype in ("LMS Course", "LMS News Event"):
		published = cint(doc.get("published"))
		if published != cint(before.get("published") if before else 0):
			require(module, "publish" if published else "unpublish", doc.name if before else None, owner=doc.owner)
	if doc.doctype == "LMS Course":
		for field in ("course_price", "original_price", "paid_course"):
			if doc.get(field) != (before.get(field) if before else 0) and (before or doc.get(field)):
				require("pricing", "edit" if before else "create", course=doc.name if before else None)
	if doc.doctype == "LMS Enrollment":
		require("enrollment", "manage", course=doc.course, member=doc.member)
		if before:
			require("enrollment", "manage", course=before.course, member=before.member)
	if doc.doctype == "LMS Payment" and cint(doc.payment_received) != cint(before.payment_received if before else 0):
		require("sales", "approve", course=doc.payment_for_document if doc.payment_for_document_type == "LMS Course" else None, member=doc.member)
	if doc.doctype == "LMS Certificate" and not before and doc.course:
		progress = frappe.db.get_value("LMS Enrollment", {"course": doc.course, "member": doc.member}, "progress") or 0
		if float(progress) < 100:
			frappe.throw("Peserta harus menyelesaikan course sebelum sertifikat diterbitkan.")
	if before and doc.get("course") != before.get("course"):
		require(module, "edit", course=doc.get("course"), owner=doc.owner)
		require(module, "edit", course=before.get("course"), owner=before.owner)


def preview_request():
	return bool(getattr(frappe.local, "request", None) and frappe.get_request_header("X-Tramaverse-Preview") == "1")


def reject_preview_mutations():
	guard_legacy_endpoint()
	if not preview_request():
		return
	method = str(frappe.form_dict.get("cmd") or (frappe.request.path.split("/api/method/", 1)[1] if "/api/method/" in frappe.request.path else ""))
	read = method.rsplit(".", 1)[-1]
	panel_reader=method in ('lms.lms.admin_panel.snapshot','lms.lms.access.session_access','lms.lms.access.overview','lms.lms.access.administration','lms.lms.access.role_administration','lms.lms.access.audit_log','lms.lms.access.prices','lms.lms.access.enrollments','lms.lms.admin_directory.participants','lms.lms.admin_directory.orders','lms.lms.admin_directory.enrollments','lms.lms.cms.editor','lms.lms.cms.dashboard','lms.lms.cms.revisions','lms.lms.cms.media')
	if "/api/" in frappe.request.path and (not (panel_reader or read in ("get", "get_value", "get_list", "count") or read.startswith(("get_", "list_", "search", "render", "validate_"))) or read.startswith("get_or_create")):
		frappe.throw("Preview Mode bersifat hanya baca; perubahan peserta tidak disimpan.", frappe.PermissionError)
	if '/api/' in frappe.request.path:
		# Read-like legacy endpoints may contain db_set calls. A read-only transaction
		# is the final boundary, in addition to action and document guards above.
		frappe.db.sql('ROLLBACK')
		frappe.db.sql('START TRANSACTION READ ONLY')


def guard_legacy_endpoint():
	"""Legacy role labels must not bypass the new action/scope policy."""
	request = getattr(frappe.local,'request',None)
	if not request or not request.path.startswith('/api/method/') and not frappe.form_dict.get('cmd') or not is_staff():
		return
	method = str(frappe.form_dict.get('cmd') or (request.path.split('/api/method/',1)[1] if '/api/method/' in request.path else ''))
	if not method.startswith('lms.lms.api.'):
		return
	name = method.rsplit('.',1)[-1]
	definitions = {
		'save_role':('admins','manage'),'save_evaluator_role':('admins','manage'),
		'delete_member':('participants','delete'),'get_members':('participants','view'),
		'get_payment_gateway_details':('settings','manage'),'get_new_gateway_fields':('settings','manage'),
		'update_sidebar_item':('settings','edit'),'delete_sidebar_item':('settings','delete'),
		'give_discussions_permission':('settings','manage'),'clear_demo_data':('settings','manage'),
		'get_heatmap_data':('participants','view'),'save_evaluation_details':('grading','edit'),
		'save_certificate_details':('certificates','create'),'delete_course':('courses','delete'),
		'delete_lesson':('lessons','delete'),'create_lesson':('lessons','create'),'add_lesson':('lessons','create'),
		'update_lesson_index':('lessons','edit'),'update_chapter_index':('courses','edit'),
		'upsert_chapter':('courses','edit'),'delete_chapter':('courses','delete'),
		'import_course_from_zip':('courses','create'),'export_course_as_zip':('courses','export')}
	if name=='delete_documents':
		require(NATIVE_MODULES.get(frappe.form_dict.get('doctype'),'settings'),'delete')
	if name not in definitions:
		return
	module,action = definitions[name]
	course = frappe.form_dict.get('course')
	lesson = frappe.form_dict.get('lesson')
	if lesson:
		course = frappe.db.get_value('Course Lesson',lesson,'course') or course
	chapter = frappe.form_dict.get('chapter')
	if chapter:
		course = frappe.db.get_value('Course Chapter',chapter,'course') or course
	require(module,action,course=course,member=frappe.form_dict.get('member') or (frappe.form_dict.get('user') if module=='participants' else None))


def native_audit(doc, method=None):
	if doc.doctype in NATIVE_MODULES and is_staff():
		audit(NATIVE_MODULES[doc.doctype], method or "change", doc.name, {"doctype": doc.doctype})


def native_query(doctype, user=None):
	user = user or frappe.session.user
	if doctype in ("Discussion Topic", "Discussion Reply"):
		from lms.lms.participant_discussions import query_condition
		return query_condition(doctype, user)
	if not is_staff(user):
		if doctype == "LMS Certificate":
			from lms.lms.doctype.lms_certificate.lms_certificate import get_permission_query_conditions
			return get_permission_query_conditions(user)
		return ""
	module = NATIVE_MODULES[doctype]
	permissions = policy(user).get(module) or {}
	if "view" not in permissions.get("actions", []):
		return "1=0"
	if permissions.get("scope") == "all":
		return ""
	_, assignment = record("access/user/" + user)
	table = "`tab" + doctype + "`"
	conditions = [table + ".owner=" + frappe.db.escape(user)]
	if permissions.get("scope") == "assigned":
		courses = set((assignment.get("assignments") or {}).get("courses", []))
		courses.update(frappe.get_all("Course Instructor", {"instructor": user, "parenttype": "LMS Course"}, pluck="parent"))
		field = "name" if doctype == "LMS Course" else "course" if frappe.get_meta(doctype).has_field("course") else None
		if courses and field:
			conditions.append(table + "." + field + " in (" + ",".join(frappe.db.escape(c) for c in courses) + ")")
		if courses and doctype=='LMS Payment':
			conditions.append(table+".payment_for_document_type='LMS Course' and "+table+".payment_for_document in ("+','.join(frappe.db.escape(c) for c in courses)+')')
		assigned = assignment.get('assignments') or {}
		if assigned.get('resources'):
			conditions.append(table+'.name in ('+','.join(frappe.db.escape(name) for name in assigned['resources'])+')')
		if assigned.get('members') and frappe.get_meta(doctype).has_field('member'):
			conditions.append(table+'.member in ('+','.join(frappe.db.escape(member) for member in assigned['members'])+')')
	return "(" + " or ".join(conditions) + ")"


@frappe.whitelist()
def overview():
	if not is_staff(area="lms"):
		frappe.throw("Akses Admin LMS diperlukan.", frappe.PermissionError)
	counts = {}
	for module, doctype in (("courses", "LMS Course"), ("content", "LMS News Event"), ("enrollment", "LMS Enrollment"), ("grading", "LMS Assignment Submission"), ("certificates", "LMS Certificate"), ("quiz", "LMS Quiz")):
		if can(module):
			query = native_query(doctype)
			if module=='enrollment':
				query = ("("+query+") and " if query else "")+"ifnull(access_status,'Active')!='Revoked' and (access_until is null or access_until>=curdate())"
			counts[module] = frappe.db.sql("select count(*) from `tab" + doctype + "`" + (" where " + query if query else ""))[0][0]
	if can('participants'):
		from lms.lms.admin_directory import member_condition
		counts['participants']=frappe.db.sql('select count(*) from tabUser u where '+member_condition())[0][0]
	if can('courses'):
		query=native_query('LMS Course')
		counts['course_drafts']=frappe.db.sql("select count(*) from `tabLMS Course` where published=0"+(' and '+query if query else ''))[0][0]
	if can('lessons'):
		query = native_query('Course Lesson')
		counts['lessons'] = frappe.db.sql('select count(*) from `tabCourse Lesson`'+(' where '+query if query else ''))[0][0]
	if can('grading'):
		query = native_query('LMS Assignment Submission')
		counts['pending_grading'] = frappe.db.sql("select count(*) from `tabLMS Assignment Submission` where status='Not Graded'"+(' and '+query if query else ''))[0][0]
	if can("sales"):
		query = native_query("LMS Payment")
		counts["revenue_by_currency"] = frappe.db.sql("select currency, coalesce(sum(amount),0) as amount from `tabLMS Payment` where payment_received=1" + (" and " + query if query else "") + " group by currency", as_dict=True)
		counts["pending_payments"] = frappe.db.count("LMS Payment", {"payment_received": 0}) if policy()["sales"]["scope"] == "all" else None
	if can("content"):
		query = native_query("LMS News Event")
		counts["content_drafts"] = frappe.db.sql("select count(*) from `tabLMS News Event` where published=0" + (" and " + query if query else ""))[0][0]
		counts["content_scheduled"] = frappe.db.sql("select count(*) from `tabLMS News Event` where published=1 and published_on>curdate()" + (" and " + query if query else ""))[0][0]
		counts['content_review'] = frappe.db.sql("select count(*) from `tabLMS News Event` where workflow_state='Review'"+(" and "+query if query else ""))[0][0]
	return {"counts": counts, "permissions": policy(), 'recent_admin_activity':audit_log()['items'][:5] if can('audit') else []}


@frappe.whitelist(methods=["POST"])
def save_role(role: str, permissions: dict, area: str="lms"):
	require("cms.admins" if area == "cms" else "permissions", "manage")
	if role not in ROLE_DEFAULTS or role.startswith("Super Admin"):
		frappe.throw("Role Super Admin tetap dilindungi; gunakan permission per akun untuk penugasan.")
	if (role == "Website Editor") != (area == "cms"):
		frappe.throw("Role tidak sesuai area.")
	values = validate_permissions(permissions)
	for module, value in values.items():
		if module.startswith("cms.") != (area == "cms"):
			frappe.throw("Module lintas area tidak diizinkan.")
		if ("own", "assigned", "all").index(value["scope"]) > ("own", "assigned", "all").index((policy().get(module) or {}).get("scope", "own")):
			frappe.throw("Scope role melebihi izin Anda.", frappe.PermissionError)
		for action in value["actions"]:
			require(module, action)
	store("access/role/" + role, {"permissions": values})
	audit("cms.admins" if area == "cms" else "permissions", "edit", role)
	return {"saved": True}


@frappe.whitelist()
def prices():
	require("pricing")
	return {"items": [row for row in frappe.get_all("LMS Course", fields=["name", "title", "course_price", "original_price", "currency", "modified"]) if can("pricing", course=row.name)]}


@frappe.whitelist(methods=["POST"])
def save_price(course: str, price: float, original: float, currency: str, expected: str):
	require("pricing", "edit", course=course)
	doc = frappe.get_doc("LMS Course", course)
	if str(doc.modified) != expected:
		frappe.throw("Course telah berubah. Muat ulang sebelum menyimpan.", frappe.TimestampMismatchError)
	if price < 0 or original < 0 or original and original < price or not frappe.db.exists("Currency", currency):
		frappe.throw("Harga atau mata uang tidak valid.")
	doc.course_price, doc.original_price, doc.currency, doc.paid_course = price, original, currency, int(price > 0)
	doc.save(ignore_permissions=True)
	audit("pricing", "edit", course, {"price": price, "currency": currency})
	return {"version": str(doc.modified)}


@frappe.whitelist()
def enrollments():
	require("enrollment")
	rows = [row for row in frappe.get_all("LMS Enrollment", fields=["name", "course", "member", "member_name", "progress", "access_status", "access_until", "creation", "modified"], order_by="modified desc") if can("enrollment", course=row.course, member=row.member)]
	courses = [r for r in frappe.get_all("LMS Course", fields=["name", "title"]) if can("enrollment", course=r.name)]
	members = [r for r in frappe.get_all("User", {"enabled":1,"name":["not in",["Guest","Administrator"]]}, ["name","full_name"]) if not is_staff(r.name) and can("enrollment", member=r.name)]
	return {"items": rows, "courses": courses, "members": members}


@frappe.whitelist(methods=["POST"])
def set_enrollment(member: str, course: str, until: str = "", revoked: int = 0):
	require("enrollment", "manage", course=course, member=member)
	if is_staff(member) or not frappe.db.exists("User", {"name":member,"enabled":1}):
		frappe.throw("Pilih peserta aktif.")
	if until and frappe.utils.getdate(until) < frappe.utils.getdate():
		frappe.throw("Masa akses tidak boleh sebelum hari ini.")
	name = frappe.db.exists("LMS Enrollment", {"course":course,"member":member})
	doc = frappe.get_doc("LMS Enrollment", name) if name else frappe.get_doc({"doctype":"LMS Enrollment","course":course,"member":member})
	doc.access_status, doc.access_until = "Revoked" if cint(revoked) else "Active", until or None
	doc.save(ignore_permissions=True)
	audit("enrollment", "revoke" if cint(revoked) else "grant", doc.name, {"course":course,"member":member,"until":until})
	return {"name":doc.name}


@frappe.whitelist()
def export_records(module: str):
	import csv
	import io
	require(module, "export")
	definitions = {"sales":("LMS Payment",["name","member","amount","currency","payment_received","creation"]),"participants":("User",["name","full_name","email","enabled"]),"enrollment":("LMS Enrollment",["name","member","course","progress","access_status","access_until"]),"courses":("LMS Course",["name","title","category","published"])}
	if module not in definitions:
		frappe.throw("Ekspor module tidak didukung.")
	doctype, fields = definitions[module]
	rows = frappe.get_all(doctype, fields=fields, limit_page_length=10000)
	rows = [row for row in rows if can(module, course=row.get('course') or (row.name if module=='courses' else None), member=row.get('member') or (row.name if module=='participants' else None)) and (module!='participants' or row.name!='Guest' and not is_staff(row.name))]
	buffer = io.StringIO()
	writer = csv.writer(buffer)
	writer.writerow(fields)
	for row in rows:
		# Prevent spreadsheet formula execution when imported into Excel.
		writer.writerow(["'"+str(row.get(key)) if str(row.get(key) or '').startswith(('=','+','-','@')) else row.get(key) for key in fields])
	audit(module, 'export', details={'rows':len(rows)})
	return {"csv":buffer.getvalue(),"filename":module+'.csv',"rows":len(rows)}


def _query_for(doctype):
	return lambda user=None: native_query(doctype, user)


for _doctype in NATIVE_MODULES:
	globals()["query_" + frappe.scrub(_doctype)] = _query_for(_doctype)
