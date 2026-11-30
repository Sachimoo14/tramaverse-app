"""Local integration checks; all test writes are rolled back."""
import frappe
from lms.lms import admin_insights as insights


def run_checks():
    previous=frappe.session.user
    checks=[]
    try:
        frappe.set_user('Administrator')
        for days in (7,30,90):
            data=insights.get_dashboard(days)
            assert data['days']==days and 'courses' in data
            assert {a['key'] for a in data['actions']}=={'discussion','pending','reconciliation','refund','review','draft'}
            assert all(a['label']!='Menunggu penilaian' for a in data['actions'])
        checks.append('dashboard periods')
        checks.append('six scoped action queues without grading')
        revenue=insights.revenue_transactions(30)
        assert len(revenue['months'])==6
        assert len({m['month'] for m in revenue['months']})==6
        assert sum(revenue['statuses'].values())==revenue['total']
        assert sum(revenue['methods'].values())==revenue['total']
        assert 1<=revenue['elapsed_days']<=revenue['month_days']
        checks.append('six calendar months and exclusive transaction / payment method totals')
        live=insights.get_dashboard_live(30)
        assert live['days']==30 and live['system_status']['checked_at']
        assert all(0<=r.day<=6 and 0<=r.hour<=23 and r.total>=0 for r in live['heatmap'])
        assert live['system_status']['online']>=0
        assert live['system_status']['lab_sessions'] is None
        assert live['system_status']['vm_percent'] is None
        checks.append('WIB heatmap and live native system counters without fabricated infrastructure data')
        data=insights.get_participants(search='not-a-real-participant-check')
        assert data['total']==0 and not data['items']
        checks.append('participant search')
        email='insights-check-'+frappe.generate_hash(length=8)+'@example.com'
        insights.create_participant(email,'Insights Check','Temporary!1234')
        assert 'LMS Student' in frappe.get_roles(email)
        assert not set(frappe.get_roles(email)) & {'Super Admin LMS','Super Admin CMS','System Manager'}
        checks.append('participant role isolation')
        insights.save_participant_note(email,'Catatan kecil <test>')
        assert insights.get_participant(email)['note']=='Catatan kecil <test>'
        checks.append('private admin notes')
        imported=insights.import_participants('name,email\nInsights Check,'+email)
        assert imported=={'created':0,'skipped':1}
        checks.append('CSV duplicate handling')
        course=frappe.db.get_value('LMS Course',{'published':1},'name')
        if course:
            insights.manage_enrollment([email],course)
            assert frappe.db.exists('LMS Enrollment',{'member':email,'course':course})
            try:insights.reset_course_progress(email,course,'NO')
            except frappe.ValidationError:pass
            else:raise AssertionError('Reset without confirmation')
            insights.reset_course_progress(email,course,'RESET')
            assert frappe.db.get_value('LMS Enrollment',{'member':email,'course':course},'progress')==0
            checks.append('manual enrollment and confirmed progress reset')
            check_directory_features(email,course)
            checks.append('participant source / status filters, enrollment tab, selected export and extension validation')
            before_funnel=insights.get_dashboard(30)['funnel']
            frappe.db.set_value('LMS Enrollment',{'member':email,'course':course},'progress',100)
            cert_name='funnel-check-'+frappe.generate_hash(length=10)
            frappe.db.sql('insert into `tabLMS Certificate` (name,owner,creation,modified,modified_by,docstatus,idx,member,course) values (%s,%s,now(),now(),%s,0,0,%s,%s)',(cert_name,'Administrator','Administrator',email,course))
            after_funnel=insights.get_dashboard(30)['funnel']
            course_data=insights.get_dashboard(30)
            course_row=next(c for c in course_data['courses'] if c.name==course)
            assert course_row['completion_rate']==round(100*course_row['completed']/course_row['participants'],1)
            assert course_row['lesson_count']>=0 and course_row['lab_count']>=0
            assert course_row['rating'] is None or 0<=course_row['rating']<=5
            assert course_data['course_summary']['total']==course_data['course_summary']['published']+course_data['course_summary']['draft']
            checks.append('course completion / lesson and lab counts / rating / publication summary')
            assert after_funnel['registered']==before_funnel['registered']
            assert after_funnel['started']==before_funnel['started']+1
            assert after_funnel['half']==before_funnel['half']+1
            assert after_funnel['completed']==before_funnel['completed']+1
            assert after_funnel['certified']==before_funnel['certified']+1
            assert after_funnel['certified']<=after_funnel['completed']
            insight=insights.funnel_insight({'registered':386,'started':332,'half':235,'completed':162,'certified':142})
            assert insight['from']=='progres ≥50%' and insight['to']=='selesai'
            assert insights.funnel_insight({'registered':0,'started':0,'half':0,'completed':0,'certified':0}) is None
            checks.append('five-stage enrollment cohort / certificates / proportional drop')
            baseline={a['key']:a['count'] for a in insights.dashboard_actions()}
            before_transactions=insights.revenue_transactions(30)
            # Isolated native rows exercise classification without payment callbacks or mail.
            for status in ('PENDING','FAILED','PAID','REFUND_PENDING','REFUNDED'):
                frappe.db.sql('insert into `tabLMS Payment` (name,owner,creation,modified,modified_by,docstatus,idx,member,billing_name,amount,currency,payment_for_document_type,payment_for_document,payment_received,gateway_status) values (%s,%s,now(),now(),%s,0,0,%s,%s,100,\'IDR\',\'LMS Course\',%s,0,%s)',('action-check-'+frappe.generate_hash(length=12),'Administrator','Administrator',email,'Action test',course,status))
            updated={a['key']:a['count'] for a in insights.dashboard_actions()}
            assert updated['pending']==baseline['pending']+1
            assert updated['reconciliation']==baseline['reconciliation']+1
            assert updated['refund']==baseline['refund']+1
            after_transactions=insights.revenue_transactions(30)
            assert after_transactions['statuses']['pending']==before_transactions['statuses']['pending']+2
            assert after_transactions['statuses']['failed']==before_transactions['statuses']['failed']+1
            assert after_transactions['statuses']['refund']==before_transactions['statuses']['refund']+2
            assert after_transactions['total']==before_transactions['total']+5
            assert sum(after_transactions['methods'].values())==after_transactions['total']
            active=[a['oldest'] for a in insights.dashboard_actions() if a['count'] and a['oldest']]
            assert active==sorted(active)
            checks.append('pending, reconciliation and refund classification / oldest first')
        from lms.lms.learning_experience import quiz_presentation
        quiz=frappe.db.get_value('LMS Quiz',{'course':'demo-cyber-security-modul-kuis-dan-praktik'},'name')
        if quiz:
            presentation=quiz_presentation(quiz)
            assert presentation['mode']=='game'
            assert 'correct' not in frappe.as_json(presentation)
            checks.append('quiz presentation excludes answer keys')
        if course:
            check_community_metrics(email,course)
            checks.append('scoped earned points, response median, at-risk course, publication schedule and grouped audit')
            check_assessment_metrics(email,course)
            checks.append('scoped lab attempts, first pass, quiz KKM and question accuracy without answer leakage')
            check_growth_metrics(email,course)
            checks.append('scoped weekly activity, retention, DAU/MAU, conversion and completion time')
        frappe.set_user(email)
        for fn,args in ((insights.get_dashboard,()),(insights.get_dashboard_live,()),(insights.get_participants,()),(insights.get_participant,(email,)),(insights.save_participant_note,(email,'no'))):
            try:fn(*args)
            except frappe.PermissionError:pass
            else:raise AssertionError('Student accessed admin operation '+fn.__name__)
        checks.append('student read/write denied')
        frappe.set_user('Guest')
        try:insights.get_dashboard()
        except frappe.PermissionError:pass
        else:raise AssertionError('Guest accessed dashboard')
        checks.append('guest denied')
        return {'passed':checks,'writes':'rolled back'}
    finally:
        frappe.db.rollback()
        frappe.set_user(previous)


def check_directory_features(member,course):
    """Directory actions retain native scope and do not send messages or reset emails."""
    from frappe.utils import add_days,getdate,now_datetime
    source='Directory check '+frappe.generate_hash(length=8)
    frappe.get_doc({'doctype':'LMS Source','source':source}).insert(ignore_permissions=True)
    when=now_datetime()
    frappe.db.sql("insert into `tabLMS Payment` (name,owner,creation,modified,modified_by,docstatus,idx,member,billing_name,amount,currency,payment_for_document_type,payment_for_document,payment_received,source) values (%s,'Administrator',%s,%s,'Administrator',0,0,%s,'Directory check',100,'IDR','LMS Course',%s,1,%s)",('directory-payment-'+frappe.generate_hash(length=10),when,when,member,course,source))
    listed=insights.get_participants(search=member,source=source)
    assert listed['total']==1 and listed['items'][0].name==member
    assert listed['status_counts']['active']==1 and listed['status_counts']['inactive']==0
    assert source in listed['sources'] and listed['items'][0].source==source
    assert insights.get_participants(search=member,source='not-a-real-source')['total']==0
    assert insights.get_participants(search=member,source='__none__')['total']==0
    assert insights.get_participants(search=member,start=10)['items']==[]
    enrolled=insights.get_participants(search=member,source=source,tab='enrollment',course=course)
    assert enrolled['enrollments']['total']==1 and enrolled['enrollments']['items'][0].member==member
    assert insights.get_participants(search=member,source='not-a-real-source',tab='enrollment')['enrollments']['total']==0
    exported=insights.export_selected_participants([member])
    assert member in exported['csv'] and 'Administrator' not in exported['csv']
    try:insights.export_selected_participants(['Administrator'])
    except frappe.PermissionError:pass
    else:raise AssertionError('Export included a staff account')
    user=frappe.db.get_value('User',member,['creation','last_active','enabled'],as_dict=True)
    enrollment=frappe.db.get_value('LMS Enrollment',{'member':member,'course':course},['name','access_until'],as_dict=True)
    try:
        old=add_days(getdate(),-20)
        frappe.db.set_value('User',member,{'creation':old,'last_active':old})
        inactive=insights.get_participants(search=member,status='inactive')
        assert inactive['total']==1 and inactive['status_counts']['active']==0
        frappe.db.set_value('User',member,'enabled',0)
        suspended=insights.get_participants(search=member,status='suspended')
        assert suspended['total']==1 and suspended['status_counts']['inactive']==0
        frappe.db.set_value('User',member,'enabled',1)
        frappe.db.set_value('LMS Enrollment',enrollment.name,'access_until',add_days(getdate(),7))
        insights.manage_enrollment([member],course,str(add_days(getdate(),14)),extend_only=1)
        assert str(frappe.db.get_value('LMS Enrollment',enrollment.name,'access_until'))==str(add_days(getdate(),14))
        try:insights.manage_enrollment([member],course,str(add_days(getdate(),3)),extend_only=1)
        except frappe.ValidationError:pass
        else:raise AssertionError('Extension shortened existing access')
    finally:
        frappe.db.set_value('User',member,dict(user))
        frappe.db.set_value('LMS Enrollment',enrollment.name,'access_until',enrollment.access_until)


def check_community_metrics(member,course):
    """Temporary native operations exercise all six panels, without sending reminders."""
    from frappe.utils import add_days,add_to_date,getdate,now_datetime
    from lms.lms.access import store
    now=now_datetime()
    operator='community-operator-'+frappe.generate_hash(length=8)+'@example.com'
    frappe.get_doc({'doctype':'User','email':operator,'first_name':'Community Operator','user_type':'Website User','send_welcome_email':0,'roles':[{'role':'Custom Admin'}]}).insert(ignore_permissions=True)
    topics=['community-topic-'+frappe.generate_hash(length=10) for _ in range(2)]
    perms={key:{'actions':['view'],'scope':'assigned'} for key in ('participants','enrollment','courses','discussion')}
    perms.update({key:{'actions':['view'],'scope':'own'} for key in ('grading','content')})
    perms['audit']={'actions':['view'],'scope':'all'}
    store('access/user/'+operator,{'permissions':perms,'assignments':{'members':[member],'courses':[course],'resources':topics}})
    def row(doctype,values):
        data={'name':'community-fixture-'+frappe.generate_hash(length=12),'owner':operator,'creation':now,'modified':now,'modified_by':operator,'docstatus':0,'idx':0,**values}
        frappe.db.sql('insert into `tab'+doctype+'` ('+','.join('`'+key+'`' for key in data)+') values ('+','.join(['%s']*len(data))+')',list(data.values()))
    quiz='community-quiz-'+frappe.generate_hash(length=10)
    for score in (30,90):row('LMS Quiz Submission',{'member':member,'course':course,'quiz':quiz,'score':score,'score_out_of':100,'percentage':score,'passing_percentage':70})
    lab='community-lab-'+frappe.generate_hash(length=10)
    row('LMS Assignment Submission',{'member':member,'course':course,'assignment':lab,'assignment_title':'Community Lab','status':'Pass'})
    row('Discussion Topic',{'name':topics[0],'owner':member,'title':'Answered fixture','creation':add_to_date(now,hours=-10),'reference_doctype':'LMS Course','reference_docname':course})
    row('Discussion Topic',{'name':topics[1],'owner':member,'title':'Oldest unanswered fixture','creation':add_to_date(now,hours=-6),'reference_doctype':'LMS Course','reference_docname':course})
    row('Discussion Reply',{'topic':topics[0],'reply':'Staff response','creation':add_to_date(now,hours=-8)})
    row('Discussion Reply',{'topic':topics[1],'owner':member,'reply':'Participant followup','creation':add_to_date(now,hours=-5)})
    row('LMS News Event',{'title':'Scheduled fixture','category':'Artikel','published':1,'published_on':add_days(getdate(),1),'workflow_state':'Scheduled'})
    row('LMS News Event',{'title':'Review fixture','category':'Artikel','published':0,'published_on':getdate(),'workflow_state':'Review'})
    enrollment=frappe.db.get_value('LMS Enrollment',{'member':member,'course':course},['name','progress','creation'],as_dict=True)
    frappe.db.set_value('LMS Enrollment',enrollment.name,{'progress':10,'creation':add_days(getdate(),-16)})
    try:
        frappe.set_user(operator)
        for i in range(3):store('audit/'+frappe.generate_hash(length=24),{'actor':operator,'module':'content','action':'edit','subject':'community-fixture','time':str(now),'details':{}})
        report=insights.community_insights(30,{lab})
        active=next(p for p in report['active'] if p.member==member)
        assert active.xp==120 and active.labs==1
        assert report['discussion']['total']==2 and report['discussion']['answered_percent']==50
        assert report['discussion']['median_hours']==2
        assert len(report['discussion']['unanswered'])==1 and report['discussion']['unanswered'][0].replies==1
        assert report['risk_total']==1 and report['risk'][0].course==course and report['risk'][0].progress==10
        assert report['content']['scheduled']==1 and report['content']['review']==1
        assert len(report['content']['items'])==2
        assert report['activity'][0]['actor']==operator and report['activity'][0]['count']==3
        assert report['satisfaction']['nps'] is None
    finally:
        frappe.set_user('Administrator')
        frappe.db.set_value('LMS Enrollment',enrollment.name,{'progress':enrollment.progress,'creation':enrollment.creation})


def check_assessment_metrics(member,course):
    """Known native results under an isolated grading scope; outer test rolls back."""
    from frappe.utils import add_to_date,now_datetime
    from lms.lms.access import store
    operator='assessment-operator-'+frappe.generate_hash(length=8)+'@example.com'
    frappe.get_doc({'doctype':'User','email':operator,'first_name':'Assessment Operator','user_type':'Website User','send_welcome_email':0,'roles':[{'role':'Custom Admin'}]}).insert(ignore_permissions=True)
    store('access/user/'+operator,{'permissions':{'grading':{'actions':['view'],'scope':'own'}}})
    lab='assessment-lab-'+frappe.generate_hash(length=10)
    quiz='assessment-quiz-'+frappe.generate_hash(length=10)
    question='assessment-question-'+frappe.generate_hash(length=10)
    for i,(status,score) in enumerate(zip(['Fail','Fail','Pass'],[0,70,100],strict=True)):
        when=add_to_date(now_datetime(),minutes=-10+i)
        frappe.db.sql("insert into `tabLMS Assignment Submission` (name,owner,creation,modified,modified_by,docstatus,idx,assignment,assignment_title,member,course,status) values (%s,%s,%s,%s,%s,0,0,%s,'Assessment Lab',%s,%s,%s)",('assessment-sub-'+frappe.generate_hash(length=10),operator,when,when,operator,lab,member,course,status))
        submission='assessment-quiz-sub-'+frappe.generate_hash(length=10)
        frappe.db.sql("insert into `tabLMS Quiz Submission` (name,owner,creation,modified,modified_by,docstatus,idx,quiz,quiz_title,member,course,score,score_out_of,percentage,passing_percentage) values (%s,%s,%s,%s,%s,0,0,%s,'Kuis Modul 1',%s,%s,%s,100,%s,70)",(submission,operator,when,when,operator,quiz,member,course,score,score))
        frappe.db.sql("insert into `tabLMS Quiz Result` (name,owner,creation,modified,modified_by,docstatus,idx,parent,parenttype,parentfield,question_name,question,answer,is_correct,marks,marks_out_of) values (%s,%s,%s,%s,%s,0,1,%s,'LMS Quiz Submission','result',%s,'<b>Question accuracy test</b>','PRIVATE TEST ANSWER',%s,%s,1)",('assessment-result-'+frappe.generate_hash(length=10),operator,when,when,operator,submission,question,int(i==2),int(i==2)))
    try:
        frappe.set_user(operator)
        report=insights.assessment_insights(30,{lab})
        assert report['attempts']==3 and report['average_attempts_to_pass']==3
        assert len(report['labs'])==1 and round(report['labs'][0].pass_rate,1)==33.3
        assert report['passing_rate']==66.7 and report['threshold']==70
        assert len(report['difficult_questions'])==1
        assert round(report['difficult_questions'][0].accuracy,1)==33.3
        assert report['difficult_questions'][0].question=='Question accuracy test'
        assert 'PRIVATE TEST ANSWER' not in frappe.as_json(report)
        assert report['labs'][0].duration_minutes is None and report['vm_percent'] is None
    finally:
        frappe.set_user('Administrator')


def check_growth_metrics(member,course):
    """Known dated activity, restricted to two test participants; outer test rolls back."""
    from frappe.utils import add_days,getdate,now_datetime
    from lms.lms.access import store
    today=getdate()
    lessons=frappe.get_all('Course Lesson',{'course':course},pluck='name',limit_page_length=2)
    assert len(lessons)==2,'Growth fixture requires two native lessons'
    frappe.db.set_value('User',member,'creation',add_days(today,-60))
    frappe.db.set_value('LMS Enrollment',{'member':member,'course':course},{'creation':add_days(today,-60),'progress':100})
    for lesson,when in zip(lessons,[add_days(today,-32),add_days(today,-2)],strict=True):
        frappe.db.sql('insert into `tabLMS Course Progress` (name,owner,creation,modified,modified_by,docstatus,idx,member,course,lesson,status) values (%s,%s,%s,%s,%s,0,0,%s,%s,%s,\'Complete\')',('growth-check-'+frappe.generate_hash(length=10),member,when,when,member,member,course,lesson))
    purchaser='growth-buyer-'+frappe.generate_hash(length=8)+'@example.com'
    insights.create_participant(purchaser,'Growth Buyer','Temporary!1234')
    insights.manage_enrollment([purchaser],course)
    paid_at=now_datetime()
    frappe.db.sql('insert into `tabLMS Payment` (name,owner,creation,modified,modified_by,docstatus,idx,member,billing_name,amount,currency,payment_for_document_type,payment_for_document,payment_received,gateway_status) values (%s,%s,%s,%s,%s,0,0,%s,%s,100,\'IDR\',\'LMS Course\',%s,1,\'PAID\')',('growth-payment-'+frappe.generate_hash(length=10),'Administrator',paid_at,paid_at,'Administrator',purchaser,'Growth Buyer',course))
    operator='growth-operator-'+frappe.generate_hash(length=8)+'@example.com'
    frappe.get_doc({'doctype':'User','email':operator,'first_name':'Growth Operator','user_type':'Website User','send_welcome_email':0,'roles':[{'role':'Custom Admin'}]}).insert(ignore_permissions=True)
    store('access/user/'+operator,{'permissions':{key:{'actions':['view'],'scope':'assigned'} for key in ('dashboard','participants','enrollment','sales')},'assignments':{'members':[member,purchaser]}})
    try:
        frappe.set_user(operator)
        report=insights.get_dashboard(30)
        growth=report['participant_growth']
        assert len(growth['weeks'])==4
        assert sum(w['active'] for w in growth['weeks'])==1
        assert sum(w['new'] for w in growth['weeks'])==growth['new_participants']==1
        assert growth['retention']==100
        assert growth['stickiness']==0.03
        assert growth['conversion']==100
        assert report['learning']['total']==2
        assert report['learning']['completed']==1 and report['learning']['unstarted']==1
        assert report['learning']['average']==50
        assert report['learning']['average_completion_weeks']==round(58/7,1)
    finally:
        frappe.set_user('Administrator')
