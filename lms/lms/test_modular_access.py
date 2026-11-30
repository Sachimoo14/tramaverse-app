"""Integration checks run in a rolled-back transaction; no demo records persist."""
import copy
import frappe


def run_checks():
	from lms.lms import access, cms, admin_panel, admin_content
	results = []
	frappe.set_user("Administrator")
	frappe.db.savepoint("modular_access_checks")
	try:
		access.ensure_roles()
		course = frappe.db.get_value("LMS Course", {}, "name")
		student = 'modular-check-student@example.invalid'
		if not frappe.db.exists('User', student):
			frappe.get_doc({'doctype':'User','email':student,'first_name':'Integration learner','send_welcome_email':0,'roles':[{'role':'LMS Student'}]}).insert(ignore_permissions=True)
		for index, role in enumerate(access.ROLE_DEFAULTS):
			email = f"modular-check-{index}@example.invalid"
			if not frappe.db.exists("User", email):
				frappe.get_doc({"doctype": "User", "email": email, "first_name": role, "send_welcome_email": 0, "user_type": "Website User", "roles": [{"role": role}]}).insert(ignore_permissions=True)
			frappe.set_user(email)
			p = access.policy()
			assert set(p) == set(access.ROLE_DEFAULTS[role]), (role, "policy")
			if role in ("Super Admin CMS", "Website Editor"):
				assert not access.can("sales") and not access.can("courses")
				try:
					admin_panel.snapshot()
					raise AssertionError("CMS obtained LMS snapshot")
				except frappe.PermissionError:
					pass
			elif role != "Custom Admin":
				snapshot = admin_panel.snapshot()
				if not access.can("sales"):
					assert all(not row.get("orders") for row in snapshot["collections"]["members"]), role
					assert "revenue_by_currency" not in access.overview()["counts"], role
			if role in ("Instructor", "Evaluator") and course:
				module = "courses" if role == "Instructor" else "grading"
				assert not access.can(module, course=course), role
				frappe.set_user("Administrator")
				access.store("access/user/" + email, {"assignments": {"courses": [course]}})
				frappe.set_user(email)
				assert access.can(module, course=course), role
			if role in ("Course Manager", "Instructor"):
				created = admin_panel.write_record("courses/modular-check-"+str(index), {"title":"Modular Integration Course "+str(index),"description":"Integration test","paid":False,"price":0,"salePrice":0,"status":"draft","modules":[]})
				assert created["data"]["title"] == "Modular Integration Course "+str(index), role
			if role == "Content Admin":
				post = admin_content.save_content({"title":"Integration editorial check","slug":"integration-editorial-check","summary":"Rolled back","category":"Artikel","content":"<p>Editorial content</p>","published":0,"workflow_state":"Review"})
				assert post["workflow_state"] == "Review"
				try:
					admin_content.save_content({**post,"workflow_state":"Approved"})
					raise AssertionError("Content author approved own review")
				except frappe.PermissionError:
					pass
			if role=='Course Manager':
				from lms.lms import roadmap
				editor = roadmap.get_editor()
				roadmap.save(editor['data'], editor['version'])
			if role=='Enrollment Admin' and course:
				for row in admin_panel.snapshot()['collections']['courses']:
					assert not row.get('modules'), 'Enrollment staff read private lesson blocks'
				access.set_enrollment(student,course)
				from lms.lms.utils import get_membership
				assert get_membership(course,student)
				frappe.set_user(student)
				from lms.lms.participant_dashboard import get_dashboard
				student_dashboard=get_dashboard()
				assert course in [row.name for row in student_dashboard['courses']]
				assert 'recent_activity' in student_dashboard and 'achievements' in student_dashboard
				frappe.set_user(email)
				access.set_enrollment(student,course,revoked=1)
				assert not get_membership(course,student)
				assert frappe.db.exists('LMS Enrollment',{'member':student,'course':course})
			if role == "Website Editor":
				page = cms.editor("home")
				data = copy.deepcopy(page["data"])
				data["sections"][0]["fields"]["title"] = "Draft integration check"
				cms.save_page(data, page["version"])
				assert cms.get_page("home")["sections"][0]["fields"]["title"] != "Draft integration check"
				assert cms.get_page("home", 1)["sections"][0]["fields"]["title"] == "Draft integration check"
				try:
					cms.save_page(data, cms.editor("home")["version"], 1)
					raise AssertionError("Website Editor published")
				except frappe.PermissionError:
					pass
			results.append({"role": role, "passed": True})
		frappe.set_user("Guest")
		assert not access.policy()
		cms.get_page("home")
		try:
			cms.get_page("home", 1)
			raise AssertionError("Guest read draft")
		except frappe.PermissionError:
			pass
		results.append({"guest_published_only": True})
		frappe.set_user("Administrator")
		page = cms.editor("home")
		original = copy.deepcopy(page['data'])
		changed = copy.deepcopy(original)
		changed['sections'][0]['fields']['title'] = 'Published integration check'
		cms.save_page(changed, page['version'], 1)
		assert cms.get_page('home')['sections'][0]['fields']['title'] == 'Published integration check'
		revision = cms.revisions('home')[0]['name']
		cms.save_page(original, cms.editor('home')['version'])
		cms.restore_revision(revision, cms.editor('home')['version'])
		assert cms.get_page('home', 1)['sections'][0]['fields']['title'] == 'Published integration check'
		# A stale editor must not overwrite a newer revision.
		try:
			cms.save_page(original, page['version'])
			raise AssertionError('Stale CMS write accepted')
		except frappe.TimestampMismatchError:
			pass
		global_page = cms.editor('global')
		global_data = copy.deepcopy(global_page['data'])
		next(s for s in global_data['sections'] if s['id']=='redirects')['fields']['rules'] = [{'source':'/lms/integration-old','target':'/lms/courses'}]
		cms.save_page(global_data, global_page['version'])
		assert cms.fields_for(cms.get_page('global',1),'redirects')['rules'][0]['target']=='/lms/courses'
		results.append({'cms_publish_restore_stale_write_redirect':True})
		# An assigned Website Editor cannot read another page's draft.
		assigned_editor = 'modular-check-10@example.invalid'
		access.store('access/user/'+assigned_editor, {'permissions':{'cms.pages':{'actions':['view','edit'],'scope':'assigned'}},'assignments':{'resources':['cms/page/home']}})
		frappe.set_user(assigned_editor)
		cms.editor('home')
		try:
			cms.editor('courses')
			raise AssertionError('Assigned CMS editor read another draft')
		except frappe.PermissionError:
			pass
		results.append({'cms_assigned_page_scope':True})
		return results
	finally:
		frappe.set_user("Administrator")
		frappe.db.rollback(save_point="modular_access_checks")


def run_workspace_checks():
	from lms.lms import access, admin_directory, admin_content, admin_panel
	from frappe.utils.password import check_password
	frappe.set_user('Administrator')
	frappe.db.savepoint('workspace_checks')
	try:
		staff='workspace-staff@example.invalid'
		student='workspace-student@example.invalid'
		access.save_admin({'email':staff,'name':'Workspace Staff','roles':['Content Admin'],'password':'IntegrationOnly!20A','enabled':1})
		assert check_password(staff,'IntegrationOnly!20A')==staff
		frappe.get_doc({'doctype':'User','email':student,'first_name':'Workspace Learner','send_welcome_email':0,'roles':[{'role':'LMS Student'}]}).insert(ignore_permissions=True)
		rows=admin_directory.participants(search='workspace-')
		assert any(r.name==student for r in rows['items'])
		assert not any(r.name==staff for r in rows['items'])
		admin_directory.update_participant(student,'Workspace Learner Edited',0)
		assert any(r.name==student for r in admin_directory.participants(search='workspace-',status='0')['items'])
		assert isinstance(admin_panel.snapshot(section='dashboard')['profiles'],dict)
		assert admin_directory.orders(search='no-matching-order')['total']==0
		assert admin_directory.enrollments(search='no-matching-enrollment')['total']==0
		course=next(c for c in admin_panel.snapshot(section='kuis')['collections']['courses'] if c.get('modules') and c['modules'][0].get('lessons'))
		module,lesson=course['modules'][0],course['modules'][0]['lessons'][0]
		quiz=admin_panel.write_record('quizzes/workspace-context-check',{'title':'Workspace context quiz','courseId':course['id'],'moduleId':module['id'],'lessonId':lesson['id'],'status':'draft','questions':[{'q':'Integration question?','options':['First','Second'],'correct':0,'points':1}]})['data']
		assert frappe.db.get_value('LMS Quiz',quiz['_native_name'],'lesson')==lesson['_native_name']
		post=admin_content.save_content({'title':'Workspace Video','summary':'Temporary integration video','category':'Video','slug':'workspace-integration-video','published':1,'workflow_state':'Approved','external_url':'https://www.youtube.com/watch?v=qQCz_BEdqpE','content':'<p>Temporary test.</p>'})
		settings=admin_content.get_home_videos()
		admin_content.save_home_videos(video_posts=[post['name']],expected=settings['version'])
		assert admin_content.get_home_feed()['appearance']['video_urls']==['https://www.youtube.com/watch?v=qQCz_BEdqpE']
		frappe.set_user(staff)
		access.update_profile('Workspace Staff Edited',password='IntegrationChanged!20A',current_password='IntegrationOnly!20A')
		assert check_password(staff,'IntegrationChanged!20A')==staff
		return {'admin_password':True,'profile_password':True,'participant_directory':True,'staff_excluded':True,'participant_edit':True,'light_snapshot':True,'sales_enrollment_filters':True,'content_hub_video_selection':True,'quiz_native_lesson_context':True}
	finally:
		frappe.set_user('Administrator')
		frappe.db.rollback(save_point='workspace_checks')
