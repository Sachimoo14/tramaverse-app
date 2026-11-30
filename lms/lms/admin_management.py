"""System Manager tools for native certificates and draft app announcements."""
import json
from urllib.parse import unquote, urlsplit

import frappe
from frappe.utils import cint, escape_html, getdate, get_datetime, now_datetime

from lms.lms.admin_panel import RECORD, digest, require_admin, unpack
from lms.lms.admin_content import get_participants

PREFIX = "admin-notifications/"


def _members(module):
    from lms.lms.access import can, is_staff
    ids = frappe.get_all("Has Role", {"role": "LMS Student", "parenttype": "User"}, pluck="parent")
    return [r for r in frappe.get_all("User", {"enabled": 1, "name": ["in", ids or [""]]}, ["name", "full_name"]) if not is_staff(r.name) and can(module, member=r.name)]


@frappe.whitelist()
def options():
    from lms.lms.access import can
    if not (can("certificates") or can("notifications")):
        frappe.throw("Akses notifikasi atau sertifikat diperlukan.", frappe.PermissionError)
    from lms.lms.utils import get_lms_route
    courses = frappe.get_all("LMS Course", fields=["name", "title", "category", "enable_certification"], order_by="title")
    courses = [row for row in courses if can("certificates", course=row.name) or can("notifications", course=row.name)]
    members = {r.name: r for module in ("certificates", "notifications") if can(module) for r in _members(module)}
    return {"members": list(members.values()), "courses": courses,"default_link":get_lms_route("dashboard"),
        "categories": sorted(set(frappe.get_all("LMS Category", pluck="name")) | {c.category for c in courses if c.category}),
        "templates": frappe.get_all("Print Format", filters={"doc_type":"LMS Certificate", "disabled":0}, pluck="name", order_by="name")}


@frappe.whitelist()
def list_certificates(search: str = "", member: str = "", category: str = "", start: int = 0):
    require_admin('certificates', 'view')
    filters = {}
    if member: filters["member"] = member
    if category:
        filters["course"] = ["in", frappe.get_all("LMS Course", filters={"category":category}, pluck="name")]
    or_filters = None
    if search:
        term = "%" + str(search)[:140] + "%"
        or_filters = [[field,"like",term] for field in ("name","member_name","course_title","batch_title")]
    fields = ["name","member","member_name","course","course_title","batch_name","batch_title","issue_date","expiry_date","template","modified","owner"]
    from lms.lms.access import can
    all_rows = [row for row in frappe.get_all("LMS Certificate", filters=filters, or_filters=or_filters, fields=fields, order_by="creation desc", limit_page_length=0) if can("certificates", course=row.course, member=row.member, owner=row.get("owner"))]
    rows = all_rows[max(0,cint(start)):max(0,cint(start))+20]
    courses = {row.name:row for row in frappe.get_all("LMS Course", fields=["name","title","category"])}
    from urllib.parse import urlencode
    for row in rows:
        course = courses.get(row.course) or {}
        row.title = course.get("title") or row.course_title or row.batch_title or "Sertifikat"
        row.category = course.get("category") or ("Batch" if row.batch_name else "Lainnya")
        row.download_url = "/api/method/frappe.utils.print_format.download_pdf?" + urlencode({"doctype":"LMS Certificate","name":row.name,"format":row.template or "Certificate"})
    count = frappe.get_all("LMS Certificate", filters=filters, or_filters=or_filters, pluck="name")
    return {"items":rows,"total":len(all_rows)}


@frappe.whitelist(methods=["POST"])
def issue_certificate(member: str, course: str):
    require_admin('certificates', 'create', course=course, member=member)
    from lms.lms.doctype.lms_certificate.lms_certificate import issue_completion_certificate
    if member not in {row.name for row in _members('certificates')}:
        frappe.throw("Pilih peserta aktif yang tersedia.")
    name = issue_completion_certificate(course,member)
    if not name:
        frappe.throw("Belum memenuhi syarat: aktifkan sertifikat course, selesaikan seluruh lesson hingga 100%, dan penuhi pembayaran sertifikat bila diperlukan.")
    return {"name":name}


@frappe.whitelist(methods=["POST"])
def save_certificate(data: dict):
    require_admin('certificates', 'edit')
    if not isinstance(data,dict): frappe.throw("Data sertifikat tidak valid.")
    doc = frappe.get_doc("LMS Certificate",data.get("name"))
    require_admin('certificates', 'edit', course=doc.course, member=doc.member)
    if not data.get("modified") or str(doc.modified)!=str(data["modified"]):
        frappe.throw("Sertifikat berubah di sesi lain. Muat ulang sebelum menyimpan.")
    template = data.get("template")
    if not frappe.db.exists("Print Format",{"name":template,"doc_type":"LMS Certificate","disabled":0}):
        frappe.throw("Pilih template sertifikat yang aktif.")
    issue = getdate(data.get("issue_date") or doc.issue_date)
    expiry = getdate(data["expiry_date"]) if data.get("expiry_date") else None
    if expiry and expiry<issue: frappe.throw("Tanggal kedaluwarsa tidak boleh sebelum tanggal penerbitan.")
    doc.issue_date,doc.expiry_date,doc.template = issue,expiry,template
    doc.member_name = frappe.db.get_value("User",doc.member,"full_name")
    doc.save(ignore_permissions=True)
    return {"name":doc.name,"modified":str(doc.modified)}


def _draft(name):
    if not name or not str(name).startswith(PREFIX): frappe.throw("Draf notifikasi tidak valid.")
    docname = frappe.db.get_value(RECORD,{"record_key":name,"archived":0},"name")
    if not docname: frappe.throw("Draf tidak ditemukan.",frappe.DoesNotExistError)
    doc = frappe.get_doc(RECORD,docname)
    data = unpack(doc.payload,{})
    require_admin('notifications', 'view', name, owner=doc.owner, course=data.get('course'), member=data.get('member'))
    return doc,{**data,"name":doc.record_key,"modified":str(doc.modified)}


def _target(value):
    from lms.lms.utils import get_lms_route
    value = str(value or get_lms_route("dashboard")).strip()
    parsed = urlsplit(value)
    path = unquote(parsed.path)
    base = get_lms_route("").rstrip("/")
    if parsed.scheme or parsed.netloc or "\\" in path or any(ord(c)<32 for c in value) or any(part in (".","..") for part in path.split("/")) or not path.startswith(base+"/"):
        frappe.throw("Tautan tujuan harus menuju halaman LMS, misalnya /lms/news-events.")
    return value


def _recipients(data):
    members = _members('notifications')
    if data.get("audience")=="all": return members
    if data.get("audience")=="course":
        if not frappe.db.exists("LMS Course",data.get("course")): frappe.throw("Pilih course yang tersedia.")
        enrolled = set(frappe.get_all("LMS Enrollment",filters={"course":data["course"]},pluck="member"))
        return [row for row in members if row.name in enrolled]
    if data.get("audience")=="member":
        selected = [row for row in members if row.name==data.get("member")]
        if not selected: frappe.throw("Pilih peserta aktif yang tersedia.")
        return selected
    frappe.throw("Pilih sasaran notifikasi.")


@frappe.whitelist()
def list_notifications(start: int = 0, search: str = ""):
    require_admin('notifications', 'view')
    drafts = []
    for row in frappe.get_all(RECORD,filters={"record_key":["like",PREFIX+"%"],"archived":0},fields=["record_key","payload","modified","owner"],order_by="modified desc"):
        data = unpack(row.payload,{})
        if search and str(search).lower() not in str(data.get("title","")).lower(): continue
        from lms.lms.access import can
        if not can('notifications', resource=row.record_key, owner=row.get('owner'), course=data.get('course'), member=data.get('member')):
            continue
        drafts.append({**data,"name":row.record_key,"modified":str(row.modified)})
    filters = {"subject":["like","%"+str(search)[:140]+"%"]} if search else {}
    logs = frappe.get_all("Notification Log",filters=filters,fields=["name","subject","for_user","read","creation","link","document_type"],order_by="creation desc",limit_page_length=50)
    from lms.lms.access import can
    logs = [row for row in logs if can('notifications', member=row.for_user)]
    manual={name:d.get('notification_type','Info') for d in drafts for name in d.get('sent_logs',[])}
    for row in logs:
        row.origin='Admin' if row.name in manual or not row.document_type else 'Otomatis'
        row.notification_type=manual.get(row.name) or ('Sertifikat' if row.document_type=='LMS Certificate' else 'Course' if row.document_type in ('LMS Course','LMS Enrollment','Course Lesson') else 'Pembayaran' if row.document_type=='LMS Payment' else 'Info')
    return {"items":drafts[max(0,cint(start)):max(0,cint(start))+20],"total":len(drafts),"logs":logs}


@frappe.whitelist(methods=["POST"])
def save_notification(data: dict):
    require_admin('notifications', 'edit' if isinstance(data,dict) and data.get('name') else 'create')
    if not isinstance(data,dict): frappe.throw("Data notifikasi tidak valid.")
    title,message = str(data.get("title") or "").strip(),str(data.get("message") or "").strip()
    if not title or not message or len(title)>140 or len(message)>10000:
        frappe.throw("Judul (maksimal 140 karakter) dan pesan (maksimal 10.000 karakter) wajib diisi.")
    payload = {"title":title,"message":message,"link":_target(data.get("link")),"audience":data.get("audience"),"member":data.get("member") or "","course":data.get("course") or "","status":"draft"}
    notification_type=data.get('notification_type') or 'Info'
    if notification_type not in ('Course','Sertifikat','Pembayaran','Event','Promo','Info'):
        frappe.throw('Pilih jenis notifikasi yang valid.')
    payload['notification_type']=notification_type
    if data.get('scheduled_at'):
        payload['scheduled_at'] = str(get_datetime(data['scheduled_at']))
    payload['created_by'] = frappe.session.user
    _recipients(payload)
    if data.get("name"):
        doc,current = _draft(data["name"])
        if current.get("status")=="sent": frappe.throw("Notifikasi yang sudah dikirim tidak dapat diubah; buat draf baru.")
        if not data.get("modified") or data["modified"]!=current["modified"]: frappe.throw("Draf berubah di sesi lain. Muat ulang sebelum menyimpan.")
    else:
        doc = frappe.get_doc({"doctype":RECORD,"record_key":PREFIX+frappe.generate_hash(length=16)})
    doc.payload = json.dumps(payload,ensure_ascii=False)
    doc.save(ignore_permissions=True)
    from lms.lms.access import audit
    audit('notifications', 'edit', doc.record_key)
    return {**payload,"name":doc.record_key,"modified":str(doc.modified)}


@frappe.whitelist()
def preview_notification(name: str):
    require_admin('notifications', 'view')
    _,data = _draft(name)
    recipients = _recipients(data)
    return {"count":len(recipients),"examples":[row.full_name for row in recipients[:5]],"token":digest({"modified":data["modified"],"recipients":sorted(row.name for row in recipients)})}


@frappe.whitelist(methods=["POST"])
def send_notification(name: str, preview_token: str):
    require_admin('notifications', 'publish')
    doc,_ = _draft(name)
    frappe.db.sql("select name from `tabLMS Admin Panel Record` where name=%s for update",doc.name)
    doc,data = _draft(name)
    require_admin('notifications', 'publish', name, owner=doc.owner, course=data.get('course'), member=data.get('member'))
    if data.get("status")=="sent": return {"count":data.get("sent_count",0),"status":"sent"}
    preview = preview_notification(name)
    if preview_token!=preview["token"]: frappe.throw("Draf atau penerima berubah. Preview ulang sebelum mengirim.")
    recipients = _recipients(data)
    if not recipients: frappe.throw("Tidak ada peserta yang cocok dengan sasaran ini.")
    data['sent_logs']=[]
    for recipient in recipients:
        log=frappe.get_doc({"doctype":"Notification Log","for_user":recipient.name,"from_user":frappe.session.user,"type":"Alert","subject":escape_html(data["title"]),"email_content":"<p>"+escape_html(data["message"]).replace("\n","<br>")+"</p>","link":data["link"]}).insert(ignore_permissions=True)
        data['sent_logs'].append(log.name)
    data.update({"status":"sent","sent_count":len(recipients),"sent_at":str(now_datetime())})
    data.pop("name",None);data.pop("modified",None)
    doc.payload=json.dumps(data,ensure_ascii=False)
    doc.save(ignore_permissions=True)
    from lms.lms.access import audit
    audit('notifications', 'send', name, {'count':len(recipients)})
    return {"count":len(recipients),"status":"sent"}


@frappe.whitelist(methods=['POST'])
def schedule_notification(name: str, preview_token: str):
    require_admin('notifications', 'publish')
    doc, data = _draft(name)
    if data.get('status') == 'sent' or not data.get('scheduled_at') or get_datetime(data['scheduled_at']) <= now_datetime():
        frappe.throw('Pilih waktu pengiriman di masa mendatang.')
    if preview_notification(name)['token'] != preview_token:
        frappe.throw('Preview ulang sebelum menjadwalkan.')
    data['status'] = 'scheduled'
    data.pop('name', None); data.pop('modified', None)
    doc.payload = frappe.as_json(data)
    doc.save(ignore_permissions=True)
    return {'status': 'scheduled'}


def deliver_scheduled():
    original = frappe.session.user
    try:
        for row in frappe.get_all(RECORD, {'record_key': ['like', PREFIX+'%'], 'archived':0}, ['record_key','payload']):
            data = unpack(row.payload,{})
            if data.get('status') != 'scheduled' or get_datetime(data['scheduled_at']) > now_datetime():
                continue
            frappe.set_user(data.get('created_by') or 'Administrator')
            try:
                frappe.db.savepoint('scheduled_notification')
                preview = preview_notification(row.record_key)
                send_notification(row.record_key, preview['token'])
            except Exception:
                frappe.db.rollback(save_point='scheduled_notification')
                frappe.log_error(title='Scheduled LMS notification failed')
    finally:
        frappe.set_user(original)
