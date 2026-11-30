"""Native LMS projections and writes for the admin studio."""
import copy
import json
from datetime import datetime

import frappe
from frappe.utils import cint, flt, strip_html, escape_html, getdate

from lms.lms.admin_panel import milliseconds, native_id, reverse_ids, record_data, unpack


def project_quiz(quiz, panel, identifier):
	result = {**panel,"id":identifier,"_native_name":quiz.name,"title":quiz.title,"courseId":quiz.course or "","passing":quiz.passing_percentage,"createdAt":milliseconds(quiz.creation),"updatedAt":milliseconds(quiz.modified),"questions":[]}
	result['durationMinutes'] = flt(quiz.duration) if quiz.duration else 0
	result['maxAttempts'] = cint(quiz.max_attempts)
	result['shuffle'] = cint(quiz.shuffle_questions)
	result['showAnswers'] = cint(quiz.show_answers)
	old = {item.get("_native_name",item.get("id")):item for item in panel.get("questions",[])}
	for row in quiz.questions:
		question = frappe.get_doc("LMS Question",row.question)
		if question.type != "Choices":
			result.setdefault("_advanced_questions",[]).append(row.as_dict()); continue
		item = {**old.get(question.name,{}),"id":old.get(question.name,{}).get("id",question.name),"_native_name":question.name,"q":question.question,"options":[question.get("option_"+str(i)) or "" for i in range(1,5)],"correct":next((i-1 for i in range(1,5) if question.get("is_correct_"+str(i))),0),"time":old.get(question.name,{}).get("time",20),"points":row.marks or 1}
		item['explanation'] = question.get('explanation_'+str(item['correct']+1)) or old.get(question.name,{}).get('explanation','')
		result["questions"].append(item)
	return result


def sync_quiz(data, refs, rows):
	name = refs.get("name") or data.get("_native_name")
	quiz = frappe.get_doc("LMS Quiz",name) if name and frappe.db.exists("LMS Quiz",name) else frappe.new_doc("LMS Quiz")
	quiz.title = data.get("title") or "Kuis baru"
	course = native_id("courses",data.get("courseId") or "",rows)
	quiz.course = course if frappe.db.exists("LMS Course",course) else None
	if data.get('lessonId') and quiz.course:
		from lms.lms.admin_panel import project_course
		identifier=data.get('courseId')
		model=project_course(frappe.get_doc('LMS Course',course),record_data(rows.get('courses/'+identifier)),identifier)
		lesson=next((l for m in model.get('modules',[]) if not data.get('moduleId') or m.get('id')==data['moduleId'] for l in m.get('lessons',[]) if l.get('id')==data['lessonId']),None)
		if not lesson:
			frappe.throw('Lesson kuis tidak sesuai course dan modul yang dipilih.')
		quiz.lesson=lesson.get('_native_name')
	quiz.passing_percentage = max(0,min(100,flt(data.get("passing",70))))
	if 'durationMinutes' in data:
		import math
		try:
			duration = float(data['durationMinutes'] or 0)
		except (TypeError, ValueError):
			frappe.throw('Durasi kuis harus berupa angka menit.')
		if not math.isfinite(duration) or duration < 0 or duration > 1440 or not duration.is_integer():
			frappe.throw('Durasi kuis harus berupa menit bulat antara 0 dan 1440.')
		quiz.duration = str(duration) if duration else None
		data['durationMinutes'] = duration
	if 'showAnswers' in data: quiz.show_answers = cint(data['showAnswers'])
	if 'maxAttempts' in data: quiz.max_attempts = max(0,min(99,cint(data['maxAttempts'])))
	if 'shuffle' in data: quiz.shuffle_questions = cint(data['shuffle'])
	questions = []
	for item in data.get("questions",[]):
		if not str(item.get("q") or "").strip(): continue
		if 'time' in item and not 5 <= flt(item['time']) <= 3600:
			frappe.throw('Waktu per soal harus antara 5 dan 3600 detik.')
		name = item.get("_native_name")
		question = frappe.get_doc("LMS Question",name) if name and frappe.db.exists("LMS Question",name) else frappe.new_doc("LMS Question")
		from frappe.utils.html_utils import sanitize_html
		question.question, question.type = sanitize_html(item["q"], always_sanitize=True), "Choices"
		options = list(item.get("options") or [])[:4]
		if sum(bool(str(value).strip()) for value in options)<2: frappe.throw("Soal pilihan ganda membutuhkan minimal dua pilihan jawaban.")
		correct = cint(item.get("correct"))
		if correct>=len(options) or not options[correct]: frappe.throw("Pilih jawaban benar yang tidak kosong.")
		for i in range(4):
			question.set("option_"+str(i+1),options[i] if i<len(options) else "")
			question.set("is_correct_"+str(i+1),cint(i==correct))
			if 'explanation' in item:
				question.set('explanation_'+str(i+1),sanitize_html(item.get('explanation') or '', always_sanitize=True))
		question.save(ignore_permissions=True)
		item["_native_name"] = question.name
		questions.append({"question":question.name,"marks":1 if data.get('presentation')=='game' else max(1,cint(item.get("points")) or 1)})
	for row in data.get("_advanced_questions",[]):
		if frappe.db.exists("LMS Question",row.get("question")): questions.append({"question":row["question"],"marks":row.get("marks") or 1})
	quiz.set("questions",questions)
	quiz.save(ignore_permissions=True)
	refs["name"] = quiz.name
	data["_native_name"] = quiz.name
	return data


def project_people(rows, courses):
	course_ids = {course["_native_name"]:course["id"] for course in courses}
	people, grants, submissions, profiles = {}, {}, {}, {}
	def person(uid):
		if uid not in people:
			user = frappe.db.get_value("User",uid,["full_name","email","creation","last_active","enabled"],as_dict=True)
			if not user: return None
			roles = frappe.get_roles(uid)
			people[uid] = {**record_data(rows.get("members/"+uid)),"id":uid,"name":user.full_name,"email":user.email,"joinedAt":milliseconds(user.creation),"lastSeen":max(milliseconds(user.last_active),record_data(rows.get("members/"+uid)).get("lastSeen",0)),"roles":{"moderator":"Moderator" in roles,"course_creator":"Course Creator" in roles,"batch_evaluator":"Batch Evaluator" in roles,"lms_student":"LMS Student" in roles},"orders":{}}
			profiles[uid] = {"name":user.full_name,"email":user.email}
		return people[uid]
	student_ids = frappe.get_all("User",filters={"name":["!=","Guest"]},pluck="name") if "System Manager" in frappe.get_roles() else frappe.get_all("Has Role",filters={"role":"LMS Student","parenttype":"User"},pluck="parent")
	for uid in set(student_ids+[frappe.session.user]): person(uid)
	for enrollment in frappe.get_all("LMS Enrollment",fields=["name","member","course","progress","creation","access_status","access_until"]):
		if not person(enrollment.member): continue
		cid = course_ids.get(enrollment.course,enrollment.course)
		grants.setdefault(enrollment.member,{"id":enrollment.member,"courses":{}})["courses"][cid] = {"at":milliseconds(enrollment.creation),"source":"lms","revoked":enrollment.access_status=='Revoked' or bool(enrollment.access_until and frappe.utils.getdate(enrollment.access_until)<frappe.utils.getdate()),"access_until":enrollment.access_until}
	for payment in frappe.get_all("LMS Payment",fields=["name","member","payment_for_document_type","payment_for_document","amount","currency","payment_received","creation","modified","gateway_status","payment_gateway"]):
		if payment.payment_for_document_type != "LMS Course" or not person(payment.member): continue
		currency = (record_data(rows.get("settings/app")) or {}).get("currency") or "IDR"
		if payment.currency and payment.currency != currency: continue
		status = "paid" if payment.payment_received else "refunded" if payment.gateway_status=="REFUNDED" else "rejected" if payment.gateway_status in ("FAILED","EXPIRED","CANCELLED") else "pending"
		meta=next((value for value in record_data(rows.get("members/"+payment.member)).get("orders",{}).values() if value.get("_native_payment")==payment.name),{})
		people[payment.member]["orders"][payment.name] = {**meta,"courseId":course_ids.get(payment.payment_for_document,payment.payment_for_document),"price":payment.amount,"final":payment.amount,"status":status,"kind":meta.get("kind","buy"),"at":milliseconds(payment.creation),"paidAt":milliseconds(payment.modified) if payment.payment_received else 0,"_native_payment":payment.name,"currency":payment.currency}
	for uid, data in people.items():
		merge_orders = (record_data(rows.get("members/"+uid)) or {}).get("orders",{})
		for key,value in merge_orders.items():
			if key not in data["orders"] and not value.get("_native_payment"): data["orders"][key]=value
		for cid, grant in grants.get(uid,{}).get("courses",{}).items():
			if not any(order.get("courseId")==cid for order in data["orders"].values()): data["orders"]["enroll-"+cid]={"courseId":cid,"kind":"free","status":"free","final":0,"price":0,"at":grant["at"]}
	lesson_map = {}
	assignment_map = {}
	for course in courses:
		for module in course.get("modules",[]):
			for lesson in module.get("lessons",[]):
				lesson_map[lesson.get("_native_name")] = (course["id"],lesson["id"])
				for block in lesson.get("blocks",[]):
					assignment = block.get("content",{}).get("_assignment")
					if assignment: assignment_map[assignment] = (course["id"],lesson["id"],block["id"],block["type"],block.get("content",{}).get("points",100))
	for uid in people:
		submissions[uid] = {"id":uid,"answers":{},"completed":{},"attempts":[]}
	for completed in frappe.get_all("LMS Course Progress",filters={"status":"Complete"},fields=["member","lesson","modified"]):
		if completed.member in submissions and completed.lesson in lesson_map:
			cid,lid=lesson_map[completed.lesson]
			submissions[completed.member]["completed"][cid+"__"+lid] = milliseconds(completed.modified)
	for answer in frappe.get_all("LMS Assignment Submission",fields=["name","assignment","member","lesson","answer","assignment_attachment","status","comments","creation"]):
		if answer.member not in submissions or answer.assignment not in assignment_map: continue
		cid,lid,bid,kind,points=assignment_map[answer.assignment]
		key=cid+"__"+lid+"__"+bid
		stored = (record_data(rows.get("submissions/"+answer.member)).get("answers") or {}).get(key,{})
		submissions[answer.member]["answers"][key]={**stored,"courseId":cid,"lessonId":lid,"blockId":bid,"type":kind,"answer":answer.answer or "","fileUrl":answer.assignment_attachment or "","at":milliseconds(answer.creation),"status":"submitted" if answer.status in ("Not Graded","Not Applicable") else "graded","score":stored.get("score") if answer.status=="Not Graded" else stored.get("score",points if answer.status=="Pass" else 0),"feedback":answer.comments or "","_native_submission":answer.name,"_max_points":points}
	for attempt in frappe.get_all("LMS Quiz Submission",fields=["name","member","quiz","course","percentage","score","score_out_of","creation"]):
		if attempt.member in submissions:
			submissions[attempt.member]["attempts"].append({"id":attempt.name,"quizId":reverse_ids("quizzes",rows).get(attempt.quiz,attempt.quiz),"courseId":course_ids.get(attempt.course,attempt.course),"score":attempt.score,"correct":round(attempt.percentage),"total":100,"at":milliseconds(attempt.creation),"live":False})
	return list(people.values()),list(grants.values()),list(submissions.values()),profiles,lesson_map


def project_threads(rows, lesson_map):
	threads = {}
	for topic in frappe.get_all("Discussion Topic",filters={"reference_doctype":["in",["Course Lesson","User"]]},fields=["name","title","owner","creation","reference_docname","reference_doctype"]):
		if topic.reference_doctype == "Course Lesson" and topic.reference_docname not in lesson_map: continue
		cid,lid=lesson_map.get(topic.reference_docname,("",""))
		thread=threads.setdefault(topic.owner,{"id":topic.owner,"posts":{}})
		from lms.lms.participant_discussions import metadata, KINDS
		meta=metadata(topic.name)
		thread["posts"][topic.name]={"courseId":cid,"lessonId":lid,"text":topic.title,"at":milliseconds(topic.creation),"_native_topic":topic.name,"supportCategory":meta.get("kind"),"supportStatus":"closed" if meta.get("closed") else "open"}
		if meta:
			lines = [KINDS.get(meta.get("kind"), "Pertanyaan materi") + " · " + ("Selesai" if meta.get("closed") else "Terbuka")]
			lines.extend(str(meta[key]) for key in ("area", "device", "happened_at", "error_code") if meta.get(key))
			if meta.get("rating"): lines.append("Kepuasan: " + str(meta["rating"]) + "/5")
			thread["posts"][topic.name]["text"] += "\n" + "\n".join(lines)
		for reply in frappe.get_all("Discussion Reply",filters={"topic":topic.name},fields=["name","owner","reply","creation"]):
			target=threads.setdefault(reply.owner,{"id":reply.owner,"posts":{}})
			target["posts"][reply.name]={"courseId":cid,"lessonId":lid,"text":strip_html(reply.reply),"at":milliseconds(reply.creation),"parent":{"uid":topic.owner,"pid":topic.name},"staff":bool(set(frappe.get_roles(reply.owner)) & {"Moderator","System Manager","Course Creator"}),"_native_reply":reply.name}
			from lms.lms.access import can
			target["posts"][reply.name]["staff"] = reply.owner != topic.owner and can("discussion", "edit", course=frappe.db.get_value("Course Lesson", topic.reference_docname, "course") if cid else None, user=reply.owner)
			# Keep the existing admin renderer. Include private attachment paths in its text projection.
			import re
			links = re.findall(r'href="(/private/files/[^"<>]+)"', reply.reply or "")
			if links: target["posts"][reply.name]["text"] += "\nLampiran: " + "\n".join(links)
	for uid,thread in threads.items():
		stored=record_data(rows.get("threads/"+uid)).get("posts",{})
		for pid,post in thread["posts"].items():
			if pid in stored: post["hidden"]=bool(stored[pid].get("hidden"))
	return list(threads.values())


def sync_member(uid,data,refs,rows,changed=None):
	if not frappe.db.exists("User",uid): frappe.throw("Pengguna tidak ditemukan.")
	user=frappe.get_doc("User",uid)
	if "roles" in (changed or {}):
		frappe.only_for("System Manager")
		mapping={"moderator":"Moderator","course_creator":"Course Creator","lms_student":"LMS Student","batch_evaluator":"Batch Evaluator"}
		for key,role in mapping.items():
			if key in data["roles"] and frappe.db.exists("Role",role):
				if data["roles"][key] and role not in [item.role for item in user.roles]: user.append("roles",{"role":role})
				elif not data["roles"][key]: user.set("roles",[item for item in user.roles if item.role!=role])
		user.save(ignore_permissions=True)
	for oid,order in ((data.get("orders") or {}) if "orders" in (changed or {}) else {}).items():
		if oid.startswith("enroll-"): continue
		name=order.get("_native_payment") or oid
		existing=frappe.db.exists("LMS Payment",name)
		payment=frappe.get_doc("LMS Payment",name) if existing else frappe.new_doc("LMS Payment")
		cid=native_id("courses",order.get("courseId") or "",rows)
		if not frappe.db.exists("LMS Course",cid): continue
		payment.member=uid
		payment.billing_name=user.full_name
		payment.address=payment.address or order.get("address") or frappe.db.get_value("Address",{"email_id":uid},"name")
		if not payment.address: frappe.throw("Peserta belum memiliki alamat penagihan. Lengkapi alamat peserta sebelum mencatat pembayaran baru.")
		if not frappe.db.exists("LMS Source","Admin Studio"):
			frappe.get_doc({"doctype":"LMS Source","source":"Admin Studio"}).insert(ignore_permissions=True)
		payment.source=payment.source or "Admin Studio"
		payment.payment_for_document_type="LMS Course"
		payment.payment_for_document=cid
		payment.currency=order.get("currency") or "IDR"
		payment.amount=max(0,flt(order.get("final",order.get("price"))))
		payment.payment_received=cint(order.get("status") in ("paid","free"))
		payment.gateway_status={"rejected":"FAILED","refunded":"REFUNDED","pending":"PENDING","paid":"PAID","free":"PAID"}.get(order.get("status"),"PENDING")
		payment.save(ignore_permissions=True)
		order["_native_payment"]=payment.name
	return data


def sync_grants(uid,data,rows):
	if not frappe.db.exists("User",uid): frappe.throw("Peserta tidak ditemukan.")
	for cid,grant in data.get("courses",{}).items():
		course=native_id("courses",cid,rows)
		if not frappe.db.exists("LMS Course",course): continue
		name=frappe.db.exists("LMS Enrollment",{"course":course,"member":uid})
		if grant.get("revoked"):
			if name:
				doc = frappe.get_doc("LMS Enrollment", name)
				doc.access_status = "Revoked"
				doc.save(ignore_permissions=True)
		elif not name:
			frappe.get_doc({"doctype":"LMS Enrollment","course":course,"member":uid,"access_status":"Active","access_until":grant.get("access_until")}).insert(ignore_permissions=True)
		else:
			doc = frappe.get_doc("LMS Enrollment", name)
			doc.access_status, doc.access_until = "Active", grant.get("access_until")
			doc.save(ignore_permissions=True)


def sync_grades(uid,data):
	for answer in data.get("answers",{}).values():
		name=answer.get("_native_submission")
		if name and answer.get("status")=="graded" and frappe.db.exists("LMS Assignment Submission",name):
			doc=frappe.get_doc("LMS Assignment Submission",name)
			if doc.member!=uid: frappe.throw("Pengumpulan tugas bukan milik peserta ini.")
			doc.status="Pass" if flt(answer.get("score"))>=flt(answer.get("_max_points",100))*0.7 else "Fail"
			doc.comments=answer.get("feedback") or ""
			doc.evaluator=frappe.session.user
			doc.save(ignore_permissions=True)


def sync_threads(uid,data,rows):
	for pid,post in data.get("posts",{}).items():
		if post.get("_native_reply") or post.get("_native_topic"): continue
		parent=post.get("parent")
		if parent:
			root=(record_data(rows.get("threads/"+parent["uid"])).get("posts") or {}).get(parent["pid"],{})
			topic=root.get("_native_topic") or parent["pid"]
			if not frappe.db.exists("Discussion Topic",topic): frappe.throw("Diskusi tidak ditemukan.")
			reply=frappe.get_doc({"doctype":"Discussion Reply","topic":topic,"reply":"<p>"+escape_html(post.get("text") or "").replace("\n","<br>")+"</p>"}).insert(ignore_permissions=True)
			post["_native_reply"]=reply.name
		else:
			course=record_data(rows.get("courses/"+post.get("courseId","")))
			lesson=next((l for m in course.get("modules",[]) for l in m.get("lessons",[]) if l.get("id")==post.get("lessonId")),None)
			lesson_name=(lesson or {}).get("_native_name") or post.get("lessonId")
			if not frappe.db.exists("Course Lesson",lesson_name): frappe.throw("Lesson diskusi tidak ditemukan.")
			topic=frappe.get_doc({"doctype":"Discussion Topic","reference_doctype":"Course Lesson","reference_docname":lesson_name,"title":strip_html(post.get("text", ""))[:140]}).insert(ignore_permissions=True)
			post["_native_topic"]=topic.name
	return data


def sync_voucher(data,refs,rows):
	code=str(data.get("code") or "").strip().upper()
	if not code: frappe.throw("Kode voucher wajib diisi.")
	name=refs.get("name") or frappe.db.exists("LMS Coupon",{"code":code})
	doc=frappe.get_doc("LMS Coupon",name) if name else frappe.new_doc("LMS Coupon")
	doc.code=code;doc.enabled=cint(data.get("active",True));doc.usage_limit=max(0,cint(data.get("maxUses")))
	doc.discount_type="Fixed Amount" if data.get("type")=="fixed" else "Percentage"
	doc.percentage_discount=100 if data.get("type")=="free" else max(0,min(100,cint(data.get("value"))))
	doc.fixed_amount_discount=max(0,cint(data.get("value")))
	doc.expires_on=datetime.fromtimestamp(data["expiresAt"]/1000).date() if isinstance(data.get("expiresAt"),(int,float)) and data["expiresAt"] else data.get("expiresAt") or None
	course_id=native_id("courses",data.get("courseId") or "",rows)
	available=[course_id] if frappe.db.exists("LMS Course",course_id) else frappe.get_all("LMS Course",pluck="name")
	if not available: frappe.throw("Tambahkan course sebelum membuat voucher.")
	doc.set("applicable_items",[{"reference_doctype":"LMS Course","reference_name":name} for name in available])
	doc.save(ignore_permissions=True);refs["name"]=doc.name
	return data
