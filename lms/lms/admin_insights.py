"""Operational admin readers. All figures use native records and current account scope."""
import frappe
from frappe.utils import add_days, cint, flt, getdate, now_datetime
from lms.lms.access import require, can, native_query, record, store, audit, policy
from lms.lms.admin_directory import member_condition


def scoped(doctype):
    return native_query(doctype) or '1=1'


def member_where():
    return 'member in (select u.name from tabUser u where '+member_condition()+')'


def scalar(sql, values=()):
    return frappe.db.sql(sql, values)[0][0] or 0


@frappe.whitelist()
def get_dashboard(days: int=30):
    require('dashboard')
    days = cint(days)
    if days not in (7, 30, 90):
        frappe.throw('Periode tidak valid.')
    since = add_days(getdate(), 1-days)
    result = {'updated': str(now_datetime()), 'days': days, 'stats': {}, 'actions': [], 'courses': [], 'daily': [], 'monthly': [], 'growth': [], 'heatmap': [], 'learning': {}, 'transactions': [], 'currencies': [], 'quiz': [], 'at_risk': [], 'labs': [], 'content': [], 'discussion': {}, 'ratings': []}
    result['period'] = {'start':str(since),'end':str(getdate())}
    s = result['stats']
    if can('participants'):
        w = member_condition()
        s['participants'] = scalar('select count(*) from tabUser u where '+w)
        s['active'] = scalar('select count(distinct member) from `tabLMS Course Progress` where '+member_where()+' and modified>=%s', [since])
        result['growth'] = frappe.db.sql('select date(creation) day,count(*) total from tabUser u where '+w+' and creation>=%s group by date(creation) order by day', [since], as_dict=True)
        result['heatmap'] = learning_heatmap(days)
        result['at_risk'] = frappe.db.sql('select u.name,u.full_name,coalesce(avg(e.progress),0) progress from tabUser u join `tabLMS Enrollment` e on e.member=u.name where '+w+" and u.enabled=1 and e.progress<30 and not exists(select 1 from `tabLMS Course Progress` p where p.member=u.name and p.modified>=date_sub(now(),interval 14 day)) and e.creation<date_sub(now(),interval 14 day) group by u.name,u.full_name order by progress limit 5", as_dict=True)
    if can('enrollment'):
        w = scoped('LMS Enrollment')
        active = w+" and ifnull(access_status,'Active')!='Revoked' and (access_until is null or access_until>=curdate())"
        s['enrollment'] = scalar('select count(*) from `tabLMS Enrollment` where '+w+' and creation>=%s', [since])
        result['learning'] = frappe.db.sql('select count(*) total,coalesce(sum(progress=0),0) unstarted,coalesce(sum(progress>0 and progress<100),0) learning,coalesce(sum(progress>=100),0) completed,coalesce(avg(progress),0) average from `tabLMS Enrollment` where '+active, as_dict=True)[0]
        s['completion'] = round(100*result['learning'].completed/result['learning'].total, 1) if result['learning'].total else 0
        result['funnel'] = frappe.db.sql('select count(*) registered,coalesce(sum(progress>0),0) started,coalesce(sum(progress>=50),0) half,coalesce(sum(progress>=100),0) completed from `tabLMS Enrollment` where '+w+' and creation>=%s', [since], as_dict=True)[0]
        result['funnel']['certified']=None
        if can('certificates'):
            result['funnel']['certified']=scalar('select count(*) from `tabLMS Enrollment` where '+w+' and creation>=%s and progress>=100 and exists(select 1 from `tabLMS Certificate` where `tabLMS Certificate`.member=`tabLMS Enrollment`.member and `tabLMS Certificate`.course=`tabLMS Enrollment`.course and '+scoped('LMS Certificate')+')',[since])
        result['funnel_insight']=funnel_insight(result['funnel'])
        result['daily_enrollments'] = frappe.db.sql('select date(creation) day,count(*) total from `tabLMS Enrollment` where '+w+' and creation>=%s group by date(creation) order by day', [since], as_dict=True)
    if can('sales'):
        w = scoped('LMS Payment')
        result['currencies'] = frappe.db.sql('select currency,sum(amount) amount,count(*) total from `tabLMS Payment` where '+w+' and payment_received=1 and creation>=%s group by currency', [since], as_dict=True)
        result['daily'] = frappe.db.sql('select date(creation) day,currency,sum(amount) amount from `tabLMS Payment` where '+w+' and payment_received=1 and creation>=%s group by date(creation),currency order by day', [since], as_dict=True)
        result['monthly'] = frappe.db.sql("select date_format(creation,'%Y-%m') month,currency,sum(amount) amount from `tabLMS Payment` where "+w+" and payment_received=1 and creation>=date_sub(curdate(),interval 6 month) group by date_format(creation,'%Y-%m'),currency order by month", as_dict=True)
        result['transactions'] = frappe.db.sql('select payment_received,count(*) total from `tabLMS Payment` where '+w+' and creation>=%s group by payment_received', [since], as_dict=True)
    if can('grading'):
        w = scoped('LMS Quiz Submission')
        s['quiz_average'] = round(flt(scalar('select avg(percentage) from `tabLMS Quiz Submission` where '+w+' and creation>=%s', [since])), 1)
        result['quiz'] = frappe.db.sql('select least(9,floor(percentage/10)) bucket,count(*) total from `tabLMS Quiz Submission` where '+w+' and creation>=%s group by bucket order by bucket', [since], as_dict=True)
        lab_ids=set()
        if can('lessons'):
            for lesson in frappe.db.sql("select content from `tabCourse Lesson` where "+scoped('Course Lesson')+" and content like '%Lab Task%'",as_dict=True):
                try:
                    for block in frappe.parse_json(lesson.content).get('blocks',[]):
                        if block.get('type')=='assignment' and block.get('data',{}).get('task_type')=='Lab Task':
                            lab_ids.add(block['data']['assignment'])
                except (ValueError,TypeError,KeyError):
                    continue
        result['labs']=[]
        if lab_ids:
            lab_where=scoped('LMS Assignment Submission')+' and assignment in ('+','.join(frappe.db.escape(i) for i in lab_ids)+')'
            result['labs']=frappe.db.sql("select assignment,assignment_title title,count(*) attempts,sum(status='Pass') passed,sum(status in ('Pass','Fail')) graded from `tabLMS Assignment Submission` where "+lab_where+" and creation>=%s group by assignment,assignment_title order by sum(status='Pass')/nullif(sum(status in ('Pass','Fail')),0) limit 8",[since],as_dict=True)
            aggregate=frappe.db.sql("select sum(status='Pass') passed,sum(status in ('Pass','Fail')) graded from `tabLMS Assignment Submission` where "+lab_where+' and creation>=%s',[since],as_dict=True)[0]
            s['labs']=round(100*aggregate.passed/aggregate.graded,1) if aggregate.graded else None
    if can('certificates'):
        s['certificates'] = scalar('select count(*) from `tabLMS Certificate` where '+scoped('LMS Certificate')+' and creation>=%s', [since])
    result['actions'] = dashboard_actions()
    if can('courses'):
        ranking="published desc,"+("(select count(*) from `tabLMS Enrollment` where course=`tabLMS Course`.name and "+scoped('LMS Enrollment')+") desc," if can('enrollment') else '')+'title'
        courses = frappe.db.sql('select name,title,category,published from `tabLMS Course` where '+scoped('LMS Course')+' order by '+ranking+' limit 30', as_dict=True)
        result['course_summary']=frappe.db.sql('select count(*) total,coalesce(sum(published=1),0) published,coalesce(sum(ifnull(published,0)=0),0) draft from `tabLMS Course` where '+scoped('LMS Course'),as_dict=True)[0]
        for course in courses:
            if can('enrollment'):
                course.update(frappe.db.sql('select count(*) participants,coalesce(avg(progress),0) progress,coalesce(sum(progress>=100),0) completed from `tabLMS Enrollment` where '+scoped('LMS Enrollment')+' and course=%s',[course.name],as_dict=True)[0])
                course['completion_rate']=round(100*course.completed/course.participants,1) if course.participants else None
            course['lesson_count']=None
            course['lab_count']=None
            course_labs=set()
            if can('lessons'):
                lessons=frappe.db.sql('select content from `tabCourse Lesson` where '+scoped('Course Lesson')+' and course=%s',[course.name],as_dict=True)
                course['lesson_count']=len(lessons)
                for lesson in lessons:
                    try:
                        content=frappe.parse_json(lesson.content) or {}
                        for block in content.get('blocks',[]):
                            data=block.get('data') or {}
                            if block.get('type')=='assignment' and data.get('task_type')=='Lab Task' and data.get('assignment'):
                                course_labs.add(data['assignment'])
                    except (ValueError,TypeError,AttributeError):
                        continue
                course['lab_count']=len(course_labs)
            course['lab_pass_rate']=None
            if can('grading') and course_labs:
                lab_where=scoped('LMS Assignment Submission')+' and assignment in ('+','.join(frappe.db.escape(v) for v in course_labs)+')'
                lab=frappe.db.sql("select avg(status='Pass')*100 rate from `tabLMS Assignment Submission` where "+lab_where+" and status in ('Pass','Fail')",as_dict=True)[0]
                course['lab_pass_rate']=round(flt(lab.rate),1) if lab.rate is not None else None
            reviews=frappe.db.sql('select avg(rating)*5 rating from `tabLMS Course Review` where course=%s',[course.name],as_dict=True)[0]
            course['rating']=round(flt(reviews.rating),1) if reviews.rating is not None else None
        result['courses'] = courses
        for course in courses:
            if can('grading'):
                course['quiz_average']=frappe.db.sql('select avg(percentage) value from `tabLMS Quiz Submission` where '+scoped('LMS Quiz Submission')+' and course=%s',[course.name],as_dict=True)[0].value
            if can('sales'):
                course['revenue']=frappe.db.sql("select currency,sum(amount) amount from `tabLMS Payment` where "+scoped('LMS Payment')+" and payment_received=1 and payment_for_document_type='LMS Course' and payment_for_document=%s group by currency",[course.name],as_dict=True)
        names=[c.name for c in courses]
        if names:
            result['ratings']=frappe.db.sql('select rating,count(*) total from `tabLMS Course Review` where course in ('+','.join(frappe.db.escape(c) for c in names)+') group by rating order by rating desc',as_dict=True)
    if can('content'):
        result['content']=frappe.db.sql('select name,title,category,published,published_on,workflow_state from `tabLMS News Event` where '+scoped('LMS News Event')+' order by published_on desc,modified desc limit 5',as_dict=True)
    if can('discussion'):
        result['discussion']=frappe.db.sql('select count(*) total from `tabDiscussion Topic` where '+scoped('Discussion Topic')+' and creation>=%s',[since],as_dict=True)[0]
    if can('audit'):
        from lms.lms.access import audit_log
        result['activity'] = audit_log()['items'][:8]
    result['community'] = community_insights(days,lab_ids if can('grading') else set())
    result['assessment'] = assessment_insights(days,lab_ids if can('grading') else set())
    result['system_status'] = system_status()
    result['revenue_transactions'] = revenue_transactions(days)
    result['participant_growth'] = participant_growth(days)
    if can('enrollment'):
        active=scoped('LMS Enrollment')+" and ifnull(access_status,'Active')!='Revoked' and (access_until is null or access_until>=curdate())"
        weeks=frappe.db.sql("select avg(timestampdiff(second,`tabLMS Enrollment`.creation,completion.completed_at)/604800.0) weeks from `tabLMS Enrollment` join (select member,course,max(modified) completed_at from `tabLMS Course Progress` where status='Complete' group by member,course) completion on completion.member=`tabLMS Enrollment`.member and completion.course=`tabLMS Enrollment`.course where "+active+' and progress>=100 and completion.completed_at>=`tabLMS Enrollment`.creation',as_dict=True)[0].weeks
        result['learning']['average_completion_weeks']=round(flt(weeks),1) if weeks is not None else None
    result['kpi_details'] = kpi_details(days, s, result, lab_ids if can('grading') else set())
    return result


def community_insights(days,lab_ids):
    """Scoped operational summaries; XP uses earned native quiz points, never demo values."""
    from statistics import median
    from frappe.utils import get_datetime,strip_html
    from lms.lms.access import ROLE_DEFAULTS
    since=add_days(getdate(),1-days)
    until=add_days(getdate(),1)
    result={'active':[],'satisfaction':{'total':0,'average':None,'nps':None,'stars':[],'complaints':[]},'discussion':{'total':None,'answered_percent':None,'median_hours':None,'unanswered':[]},'risk':[],'risk_total':0,'content':{'published':None,'scheduled':None,'review':None,'items':[]},'activity':[]}
    if can('participants') and can('grading'):
        rows=frappe.db.sql('select member,sum(score) xp from `tabLMS Quiz Submission` where '+scoped('LMS Quiz Submission')+' and '+member_where()+' and creation>=%s and creation<%s group by member having sum(score)>0 order by xp desc,member limit 5',[since,until],as_dict=True)
        for row in rows:
            row['full_name']=frappe.db.get_value('User',row.member,'full_name') or row.member
            row['courses']=scalar('select count(*) from `tabLMS Enrollment` where '+scoped('LMS Enrollment')+' and member=%s',[row.member]) if can('enrollment') else None
            row['labs']=scalar("select count(distinct assignment) from `tabLMS Assignment Submission` where "+scoped('LMS Assignment Submission')+" and member=%s and status='Pass' and creation>=%s and creation<%s and assignment in ("+','.join(frappe.db.escape(v) for v in lab_ids)+')',[row.member,since,until]) if lab_ids else 0
        result['active']=rows
    if can('courses'):
        where='course in (select name from `tabLMS Course` where '+scoped('LMS Course')+')'
        rows=frappe.db.sql('select round(rating*5) stars,count(*) total from `tabLMS Course Review` where '+where+' group by stars',as_dict=True)
        aggregate=frappe.db.sql('select count(*) total,avg(rating)*5 average from `tabLMS Course Review` where '+where,as_dict=True)[0]
        result['satisfaction'].update({'total':aggregate.total,'average':round(flt(aggregate.average),1) if aggregate.average is not None else None,'stars':rows})
        result['satisfaction']['complaints']=frappe.db.sql("select review,count(*) total from `tabLMS Course Review` where "+where+" and rating<=0.6 and ifnull(review,'')!='' group by review order by total desc limit 2",as_dict=True)
        for row in result['satisfaction']['complaints']:row['review']=strip_html(row.review)
    if can('discussion'):
        roles=','.join(frappe.db.escape(v) for v in list(ROLE_DEFAULTS)+['System Manager','Moderator','Course Creator','Batch Evaluator'])
        staff="(r.owner='Administrator' or exists(select 1 from `tabHas Role` h where h.parent=r.owner and h.role in ("+roles+')))'
        where=scoped('Discussion Topic')+" and owner!='Administrator' and not exists(select 1 from `tabHas Role` h where h.parent=`tabDiscussion Topic`.owner and h.role in ("+roles+'))'
        first="(select min(r.creation) from `tabDiscussion Reply` r where r.topic=`tabDiscussion Topic`.name and r.creation>=`tabDiscussion Topic`.creation and "+staff+')'
        rows=frappe.db.sql('select creation,'+first+' first_response from `tabDiscussion Topic` where '+where+' and creation>=%s and creation<%s',[since,until],as_dict=True)
        hours=[(get_datetime(r.first_response)-get_datetime(r.creation)).total_seconds()/3600 for r in rows if r.first_response]
        result['discussion'].update({'total':len(rows),'answered_percent':round(100*len(hours)/len(rows),1) if rows else None,'median_hours':round(median(hours),1) if hours else None})
        unresolved=frappe.db.sql('select name,title,reference_doctype,reference_docname,creation,(select count(*) from `tabDiscussion Reply` r where r.topic=`tabDiscussion Topic`.name and not '+staff+') replies from `tabDiscussion Topic` where '+where+' and '+first+' is null order by creation limit 3',as_dict=True)
        for row in unresolved:
            row['title']=strip_html(row.title or '')
            course=row.reference_docname if row.reference_doctype=='LMS Course' else frappe.db.get_value('Course Lesson',row.reference_docname,'course') if row.reference_doctype=='Course Lesson' else None
            row['course_title']=frappe.db.get_value('LMS Course',course,'title') if course else 'Umum'
        result['discussion']['unanswered']=unresolved
    if can('participants') and can('enrollment'):
        condition=member_condition()+" and u.enabled=1 and e.progress<30 and e.creation<%s and ifnull(e.access_status,'Active')!='Revoked' and (e.access_until is null or e.access_until>=curdate()) and not exists(select 1 from `tabLMS Course Progress` p where p.member=u.name and p.modified>=%s)"
        cutoff=add_days(getdate(),-14)
        enrollment='select member,course,progress,creation,access_status,access_until from `tabLMS Enrollment` where '+scoped('LMS Enrollment')
        source=' from tabUser u join ('+enrollment+') e on e.member=u.name where '+condition
        result['risk_total']=scalar('select count(distinct u.name)'+source,[cutoff,cutoff])
        result['risk']=frappe.db.sql('select member,full_name,progress,course,last_activity from (select u.name member,u.full_name,e.progress,e.course,coalesce((select max(p.modified) from `tabLMS Course Progress` p where p.member=u.name),e.creation) last_activity,row_number() over(partition by u.name order by e.progress,e.creation,e.course) position'+source+') ranked where position=1 order by progress,last_activity limit 4',[cutoff,cutoff],as_dict=True)
        for row in result['risk']:row['course_title']=frappe.db.get_value('LMS Course',row.course,'title') or row.course
    if can('content'):
        where=scoped('LMS News Event')
        result['content'].update(frappe.db.sql("select coalesce(sum(published=1 and published_on<=curdate()),0) published,coalesce(sum((published=1 or workflow_state='Scheduled') and published_on>curdate()),0) scheduled,coalesce(sum(workflow_state='Review'),0) review from `tabLMS News Event` where "+where,as_dict=True)[0])
        result['content']['items']=frappe.db.sql("select name,title,category,published_on,workflow_state,display_slot from `tabLMS News Event` where "+where+" and ((published_on>=curdate() and (published=1 or workflow_state='Scheduled')) or workflow_state='Review') order by published_on is null,published_on,title limit 4",as_dict=True)
    if can('audit'):
        from lms.lms.access import audit_log
        grouped=[]
        for event in audit_log()['items']:
            action={'on_change':'update','after_insert':'create','on_trash':'delete'}.get(event.get('action'),event.get('action'))
            key=(event.get('actor'),event.get('module'),action)
            if grouped and key==grouped[-1]['_key'] and abs((get_datetime(grouped[-1]['time'])-get_datetime(event['time'])).total_seconds())<=300:
                grouped[-1]['count']+=1
            else:grouped.append({**event,'action':action,'count':1,'_key':key})
        result['activity']=[{k:v for k,v in event.items() if k not in ('_key','details')} for event in grouped[:3]]
    return result


def assessment_insights(days,lab_ids):
    """Lab attempts and question accuracy from scoped native submissions, without answer keys."""
    if not can('grading'):return None
    from frappe.utils import strip_html
    since=add_days(getdate(),1-days)
    until=add_days(getdate(),1)
    result={'labs':[],'attempts':0,'average_attempts_to_pass':None,'vm_percent':None,'passing_rate':None,'threshold':None,'difficult_questions':[]}
    if lab_ids:
        where=scoped('LMS Assignment Submission')+' and assignment in ('+','.join(frappe.db.escape(v) for v in lab_ids)+')'
        result['attempts']=scalar('select count(*) from `tabLMS Assignment Submission` where '+where+' and creation>=%s and creation<%s',[since,until])
        result['labs']=frappe.db.sql("select assignment,max(assignment_title) title,course,count(*) attempts,sum(status='Pass') passed,sum(status in ('Pass','Fail')) graded,100*sum(status='Pass')/nullif(sum(status in ('Pass','Fail')),0) pass_rate from `tabLMS Assignment Submission` where "+where+" and creation>=%s and creation<%s group by assignment,course order by sum(status in ('Pass','Fail'))=0,pass_rate,attempts desc limit 5",[since,until],as_dict=True)
        for lab in result['labs']:
            lab['course_title']=frappe.db.get_value('LMS Course',lab.course,'title') if lab.course else None
            lab['duration_minutes']=None
        attempt=frappe.db.sql("select avg(attempts) value from (select member,assignment,min(attempt_number) attempts,min(creation) first_pass from (select member,assignment,status,creation,row_number() over(partition by member,assignment order by creation,name) attempt_number from `tabLMS Assignment Submission` where "+where+" and creation<%s) numbered where status='Pass' group by member,assignment having first_pass>=%s) passed",[until,since],as_dict=True)[0]
        result['average_attempts_to_pass']=round(flt(attempt.value),1) if attempt.value is not None else None
    where=scoped('LMS Quiz Submission')+' and creation>=%s and creation<%s'
    aggregate=frappe.db.sql('select avg(percentage>=passing_percentage)*100 passed,count(distinct passing_percentage) thresholds,min(passing_percentage) threshold from `tabLMS Quiz Submission` where '+where,[since,until],as_dict=True)[0]
    result['passing_rate']=round(flt(aggregate.passed),1) if aggregate.passed is not None else None
    result['threshold']=aggregate.threshold if aggregate.thresholds==1 else None
    rows=frappe.db.sql("select r.question_name,s.quiz,max(r.question) question,max(s.quiz_title) quiz_title,max(s.course) course,count(*) total,sum(r.is_correct=1) correct,avg(r.is_correct=1)*100 accuracy from `tabLMS Quiz Result` r join (select name,quiz,quiz_title,course from `tabLMS Quiz Submission` where "+where+") s on r.parent=s.name where r.parenttype='LMS Quiz Submission' and r.parentfield='result' group by r.question_name,s.quiz having sum(r.is_correct=0)>0 order by accuracy,total desc,r.question_name limit 4",[since,until],as_dict=True)
    for row in rows:
        row['question']=strip_html(row.question or row.question_name or '')
        row['course_title']=frappe.db.get_value('LMS Course',row.course,'title') if row.course else None
    result['difficult_questions']=rows
    return result


def learning_heatmap(days):
    """Native progress events grouped in WIB, independent of the server timezone."""
    if not can('participants'):return []
    from zoneinfo import ZoneInfo
    from datetime import datetime
    from frappe.utils import get_system_timezone
    zone=ZoneInfo(get_system_timezone())
    offset=datetime.now(zone).strftime('%z')
    offset=offset[:3]+':'+offset[3:]
    stamp="convert_tz(modified,"+frappe.db.escape(offset)+",'+07:00')"
    today=datetime.now(ZoneInfo('Asia/Jakarta')).date()
    return frappe.db.sql('select weekday('+stamp+') day,hour('+stamp+') hour,count(*) total from `tabLMS Course Progress` where '+member_where()+' and '+stamp+'>=%s and '+stamp+'<%s group by day,hour',[add_days(today,1-days),add_days(today,1)],as_dict=True)


def system_status():
    """Only report measured native data; absent infrastructure monitors stay unknown."""
    from frappe.utils import add_to_date
    recent=add_to_date(now_datetime(),minutes=-15)
    result={'checked_at':str(now_datetime()),'online':None,'lab_sessions':None,'lab':None,'gateway':None,'pending_messages':None,'vm_percent':None,'media_bytes':None,'media_capacity_bytes':None}
    if can('participants'):
        result['online']=scalar("select count(distinct user) from tabSessions where status='Active' and lastupdate>=%s and user in (select u.name from tabUser u where "+member_condition()+')',[recent])
    # Global infrastructure statistics are restricted to full settings administrators.
    if can('settings') and policy().get('settings',{}).get('scope')=='all':
        from lms.lms.gdcpay import is_configured
        result['gateway']='Terkonfigurasi' if is_configured() else 'Belum dikonfigurasi'
        result['pending_messages']=frappe.db.count('Email Queue',{'status':['in',['Not Sent','Sending','Error']]})
        result['media_bytes']=flt(scalar('select sum(file_size) from tabFile where is_folder=0'))
        capacity=flt(frappe.conf.get('max_file_storage_gb'))
        result['media_capacity_bytes']=capacity*1024**3 if capacity>0 else None
    return result


@frappe.whitelist()
def get_dashboard_live(days: int=30):
    require('dashboard')
    days=cint(days)
    if days not in (7,30,90):frappe.throw('Periode tidak valid.')
    return {'days':days,'heatmap':learning_heatmap(days),'system_status':system_status()}


def revenue_transactions(days):
    """Six calendar months and mutually exclusive native payment statuses."""
    import calendar
    from frappe.utils import add_months
    if not can('sales'):
        return None
    today=getdate()
    month_start=today.replace(day=1)
    start=add_months(month_start,-5)
    until=add_days(today,1)
    where=scoped('LMS Payment')
    rows=frappe.db.sql("select date_format(creation,'%%Y-%%m') month,currency,sum(amount) amount from `tabLMS Payment` where "+where+" and payment_for_document_type='LMS Course' and payment_received=1 and creation>=%s and creation<%s group by month,currency order by month",[start,until],as_dict=True)
    payments=frappe.db.sql("select payment_received,gateway_status,payment_channel,payment_gateway,count(*) total from `tabLMS Payment` where "+where+' and creation>=%s and creation<%s group by payment_received,gateway_status,payment_channel,payment_gateway',[add_days(today,1-days),until],as_dict=True)
    statuses={'success':0,'pending':0,'failed':0,'refund':0}
    methods={'va':0,'wallet':0,'bank':0,'card':0,'other':0}
    for p in payments:
        status=(p.gateway_status or '').upper()
        key='refund' if status in ('REFUNDED','REFUND_REQUESTED','REFUND_PENDING') else 'failed' if status in ('FAILED','EXPIRED','CANCELLED','CANCELED') else 'success' if p.payment_received else 'pending'
        statuses[key]+=p.total
        channel=(p.payment_channel or '').upper().replace('-','_').replace(' ','_')
        method='va' if channel=='VA' or 'VIRTUAL' in channel else 'wallet' if any(v in channel for v in ('QRIS','WALLET','OVO','DANA','GOPAY','SHOPEE')) else 'card' if any(v in channel for v in ('CARD','CREDIT','VISA','MASTERCARD')) else 'bank' if any(v in channel for v in ('BANK','TRANSFER','MANUAL')) else 'other'
        methods[method]+=p.total
    totals={}
    for row in rows:totals[row.currency]=totals.get(row.currency,0)+flt(row.amount)
    currencies=sorted(totals,key=lambda c:(c!='IDR',-totals[c])) or ['IDR']
    series=[]
    for i in range(6):
        month=add_months(start,i).strftime('%Y-%m')
        series.append({'month':month,'amounts':{c:sum(flt(r.amount) for r in rows if r.month==month and r.currency==c) for c in currencies}})
    top=frappe.db.sql("select payment_for_document course,currency,sum(amount) amount from `tabLMS Payment` where "+where+" and payment_received=1 and payment_for_document_type='LMS Course' and creation>=%s and creation<%s group by payment_for_document,currency order by amount desc",[month_start,until],as_dict=True)
    for row in top:row['title']=frappe.db.get_value('LMS Course',row.course,'title') or row.course
    return {'months':series,'currencies':currencies,'statuses':statuses,'methods':methods,'total':sum(statuses.values()),'elapsed_days':today.day,'month_days':calendar.monthrange(today.year,today.month)[1],'top_courses':top,'target':None}


def participant_growth(days):
    """Aggregated native lesson activity and registrations, within participant scope."""
    result={'weeks':[],'new_participants':None,'retention':None,'stickiness':None,'conversion':None}
    if not can('participants'):return result
    today=getdate()
    start=add_days(today,1-days)
    until=add_days(today,1)
    previous=add_days(start,-days)
    monthly=add_days(today,-29)
    earliest=min(previous,monthly)
    members=member_where()
    # Native progress keeps creation and last update, not an invented session log.
    # UNION deduplicates each participant/day across lessons and both timestamps.
    events='(select member,date(creation) day from `tabLMS Course Progress` where '+members+' and creation>=%s and creation<%s union select member,date(modified) day from `tabLMS Course Progress` where '+members+' and modified>=%s and modified<%s)'
    values=[earliest,until,earliest,until]
    buckets=max(1,round(days/7))
    for index in range(buckets):
        left=add_days(start,index*days//buckets)
        right=add_days(start,(index+1)*days//buckets)
        active=scalar('select count(distinct member) from '+events+' activity where day>=%s and day<%s',values+[left,right])
        new=scalar('select count(*) from tabUser u where '+member_condition()+' and u.creation>=%s and u.creation<%s',[left,right])
        result['weeks'].append({'label':'Mg '+str(index+1),'start':str(left),'end':str(add_days(right,-1)),'active':active,'new':new})
    result['new_participants']=scalar('select count(*) from tabUser u where '+member_condition()+' and u.creation>=%s and u.creation<%s',[start,until])
    prior_active=scalar('select count(distinct member) from '+events+' activity where day>=%s and day<%s',values+[previous,start])
    if prior_active:
        retained=scalar('select count(distinct current_period.member) from '+events+' current_period join '+events+' previous_period on current_period.member=previous_period.member where current_period.day>=%s and previous_period.day>=%s and previous_period.day<%s',values+values+[start,previous,start])
        result['retention']=round(retained/prior_active*100,1)
    activity=frappe.db.sql('select count(*) user_days,count(distinct member) monthly_active from '+events+' activity where day>=%s',values+[monthly],as_dict=True)[0]
    if activity.monthly_active:
        result['stickiness']=round(activity.user_days/30/activity.monthly_active,2)
    if can('sales') and result['new_participants']:
        converted=scalar('select count(*) from tabUser u where '+member_condition()+" and u.creation>=%s and u.creation<%s and exists(select 1 from `tabLMS Payment` where member=u.name and payment_received=1 and amount>0 and creation>=u.creation and creation<%s and "+scoped('LMS Payment')+')',[start,until,until])
        result['conversion']=round(converted/result['new_participants']*100,1)
    return result


def funnel_insight(funnel):
    """Largest proportional loss between adjacent stages of the same enrollment cohort."""
    stages=[('registered','mendaftar'),('started','mulai belajar'),('half','progres ≥50%'),('completed','selesai'),('certified','mendapat sertifikat')]
    biggest=None
    for index in range(len(stages)-1):
        key,label=stages[index]
        next_key,next_label=stages[index+1]
        before,after=funnel.get(key),funnel.get(next_key)
        if not before or after is None:continue
        loss=max(0,(before-after)/before)
        if loss and (biggest is None or loss>biggest['rate']):
            biggest={'from':label,'to':next_label,'rate':loss,'suggestion':'Periksa syarat penyelesaian dan penerbitan sertifikat.' if next_key=='certified' else 'Pertimbangkan pengingat otomatis agar peserta mulai belajar.' if key=='registered' else 'Pertimbangkan pengingat otomatis & kuis pendek di pertengahan kursus.'}
    return biggest


def dashboard_actions():
    """Scoped action queues, oldest active queue first. No grading tile on this dashboard."""
    from lms.lms.access import ROLE_DEFAULTS
    actions=[]

    def add(key,label,route,button,tag,tone,rows,description):
        actions.append({'key':key,'label':label,'route':route,'button':button,'tag':tag,'tone':tone,
                        'count':cint(rows.get('count')),'oldest':str(rows.oldest) if rows.get('oldest') else None,'description':description})

    def aggregate(doctype,where):
        return frappe.db.sql('select count(*) count,min(creation) oldest from `tab'+doctype+'` where '+where,as_dict=True)[0]

    if can('discussion'):
        staff_roles=list(ROLE_DEFAULTS)+['System Manager','Moderator','Course Creator','Batch Evaluator']
        role_list=','.join(frappe.db.escape(role) for role in staff_roles)
        where=scoped('Discussion Topic')+" and owner!='Administrator' and not exists(select 1 from `tabHas Role` author_role where author_role.parent=`tabDiscussion Topic`.owner and author_role.role in ("+role_list+'))'
        where+=" and not exists(select 1 from `tabDiscussion Reply` reply where reply.topic=`tabDiscussion Topic`.name and (reply.owner='Administrator' or exists(select 1 from `tabHas Role` staff_role where staff_role.parent=reply.owner and staff_role.role in ("+role_list+'))))'
        rows=aggregate('Discussion Topic',where)
        late=scalar('select count(*) from `tabDiscussion Topic` where '+where+' and creation<date_sub(now(),interval 24 hour)')
        add('discussion','Diskusi belum dijawab','diskusi','Jawab','>24 jam' if late else 'Diskusi','red' if late else 'neutral',rows,str(late)+' sudah lebih dari 24 jam' if rows['count'] else 'Semua diskusi sudah ditanggapi')
    if can('sales'):
        w=scoped('LMS Payment')
        pending=w+" and payment_received=0 and upper(ifnull(gateway_status,'')) not in ('PAID','SUCCESS','SETTLED','FAILED','EXPIRED','CANCELLED','REFUNDED','REFUND_REQUESTED','REFUND_PENDING')"
        rows=aggregate('LMS Payment',pending)
        totals=frappe.db.sql('select currency,sum(amount) amount from `tabLMS Payment` where '+pending+' group by currency',as_dict=True)
        amounts=' · '.join(('Rp' if r.currency=='IDR' else r.currency or '')+' '+frappe.format_value(r.amount,{'fieldtype':'Float','precision':0}) for r in totals)
        add('pending','Pembayaran pending','penjualan','Verifikasi','Hari ini','amber',rows,'Menunggu verifikasi'+(' · '+amounts if amounts else ''))
        discrepancy=w+" and ((payment_received=0 and upper(ifnull(gateway_status,'')) in ('PAID','SUCCESS','SETTLED')) or (payment_received=1 and upper(ifnull(gateway_status,'')) in ('FAILED','EXPIRED','CANCELLED')))"
        rows=aggregate('LMS Payment',discrepancy)
        add('reconciliation','Selisih rekonsiliasi','penjualan','Buka laporan','Cek','red',rows,'Status pembayaran berbeda dengan gateway' if rows['count'] else 'Tidak ada selisih status pembayaran')
        rows=aggregate('LMS Payment',w+" and upper(ifnull(gateway_status,'')) in ('REFUND_REQUESTED','REFUND_PENDING')")
        add('refund','Permintaan refund','penjualan','Tinjau','Ditinjau','amber',rows,'Permintaan pengembalian dana menunggu' if rows['count'] else 'Belum ada permintaan pengembalian dana')
    if can('content'):
        w=scoped('LMS News Event')+" and workflow_state='Review'"
        rows=aggregate('LMS News Event',w)
        categories=frappe.db.sql('select category,count(*) count from `tabLMS News Event` where '+w+' group by category order by category',as_dict=True)
        add('review','Konten perlu review','konten','Review','Review','amber',rows,'Content Hub · '+', '.join(str(r['count'])+' '+str(r.category or 'konten').lower() for r in categories) if categories else 'Content Hub · tidak ada konten menunggu')
    if can('courses'):
        rows=aggregate('LMS Course',scoped('LMS Course')+' and published=0')
        add('draft','Kursus masih draf','kursus','Lihat draf','Draf','neutral',rows,'Periksa materi sebelum diterbitkan' if rows['count'] else 'Semua kursus sudah terbit')
    # Empty queues remain visible, after queues that actually need attention.
    return sorted(actions,key=lambda item:(not bool(item['count']),item['oldest'] or '9999'))


def kpi_details(days, stats, dashboard, lab_ids):
    """Trends come from dated native events, never decorative sample numbers."""
    today=getdate()
    start=add_days(today,1-days)
    previous_start=add_days(start,-days)
    details={key:{'previous':None,'series':[]} for key in ('participants','active','enrollment','revenue','completion','quiz_average','labs','certificates')}

    def events(doctype, expression, where):
        return frappe.db.sql('select date(creation) day,'+expression+' value from `tab'+doctype+'` where '+where+' and creation>=%s group by date(creation) order by day',[previous_start],as_dict=True)

    def summarize(key, rows, average=False):
        prior=[r for r in rows if getdate(r.day)<start]
        details[key]['previous']=(sum(flt(r.value)*cint(r.weight) for r in prior)/sum(cint(r.weight) for r in prior) if sum(cint(r.weight) for r in prior) else None) if average else sum(flt(r.value) for r in prior)
        series=[]
        for index in range(8):
            left=add_days(start,index*days//8)
            right=add_days(start,(index+1)*days//8)
            bucket=[r for r in rows if left<=getdate(r.day)<right]
            if average:
                weight=sum(cint(r.weight) for r in bucket)
                series.append(sum(flt(r.value)*cint(r.weight) for r in bucket)/weight if weight else None)
            else:series.append(sum(flt(r.value) for r in bucket))
        details[key]['series']=series

    if can('participants'):
        w=member_condition()
        details['participants']['previous']=scalar('select count(*) from tabUser u where '+w+' and creation<%s',[start])
        rows=frappe.db.sql('select date(creation) day,count(*) value from tabUser u where '+w+' and creation>=%s group by date(creation)',[start],as_dict=True)
        details['participants']['series']=[details['participants']['previous']+sum(cint(r.value) for r in rows if getdate(r.day)<add_days(start,(i+1)*days//8)) for i in range(8)]
        details['active']['previous']=scalar('select count(distinct member) from `tabLMS Course Progress` where '+member_where()+' and modified>=%s and modified<%s',[previous_start,start])
        details['active']['series']=[scalar('select count(distinct member) from `tabLMS Course Progress` where '+member_where()+' and modified>=%s and modified<%s',[add_days(start,i*days//8),add_days(start,(i+1)*days//8)]) for i in range(8)]
    if can('enrollment'):
        summarize('enrollment',events('LMS Enrollment','count(*)',scoped('LMS Enrollment')))
    if can('sales'):
        currency=(dashboard['currencies'][0]['currency'] if dashboard['currencies'] else 'IDR')
        summarize('revenue',events('LMS Payment','sum(amount)',scoped('LMS Payment')+' and payment_received=1 and currency='+frappe.db.escape(currency)))
        details['revenue']['currency']=currency
        details['revenue']['current']=sum(flt(r.amount) for r in dashboard['currencies'] if r.currency==currency)
    if can('grading'):
        rows=frappe.db.sql('select date(creation) day,avg(percentage) value,count(*) weight from `tabLMS Quiz Submission` where '+scoped('LMS Quiz Submission')+' and creation>=%s group by date(creation)',[previous_start],as_dict=True)
        summarize('quiz_average',rows,True)
        if lab_ids:
            where=scoped('LMS Assignment Submission')+' and assignment in ('+','.join(frappe.db.escape(i) for i in lab_ids)+") and status in ('Pass','Fail')"
            rows=frappe.db.sql("select date(creation) day,100*avg(status='Pass') value,count(*) weight from `tabLMS Assignment Submission` where "+where+' and creation>=%s group by date(creation)',[previous_start],as_dict=True)
            summarize('labs',rows,True)
    if can('certificates'):
        summarize('certificates',events('LMS Certificate','count(*)',scoped('LMS Certificate')))
    # Enrollment.progress is mutable: no historical completion rate exists to compare.
    # Keep this unavailable instead of inventing a previous percentage or trend.
    return details


@frappe.whitelist()
def get_participants(search: str='', course: str='', status: str='', joined: str='', start: int=0, tab: str='participants', source: str=''):
    require('participants' if tab=='participants' else 'enrollment')
    # Enrollment-only operators use the existing scoped enrollment reader.
    if not can('participants'):
        from lms.lms.admin_directory import enrollments
        return {'enrollments':enrollments(search,course,start), 'items':[], 'stats':{}}
    w = member_condition()
    values = []
    stats = frappe.db.sql('select count(*) total,coalesce(sum(enabled=0),0) suspended from tabUser u where '+w,as_dict=True)[0]
    stats['active'] = scalar('select count(distinct member) from `tabLMS Course Progress` where '+member_where()+' and modified>=date_sub(now(),interval 30 day)')
    stats['unenrolled'] = scalar('select count(*) from tabUser u where '+w+' and not exists(select 1 from `tabLMS Enrollment` e where e.member=u.name)')
    stats['at_risk'] = scalar('select count(distinct u.name) from tabUser u join `tabLMS Enrollment` e on e.member=u.name where '+w+" and u.enabled=1 and e.progress<30 and e.creation<date_sub(now(),interval 14 day) and not exists(select 1 from `tabLMS Course Progress` p where p.member=u.name and p.modified>=date_sub(now(),interval 14 day))")
    stats['enrollment'] = scalar('select count(*) from `tabLMS Enrollment` where '+scoped('LMS Enrollment')+' and '+member_where()+" and ifnull(access_status,'Active')!='Revoked' and (access_until is null or access_until>=curdate())") if can('enrollment') else None
    stats['completed'] = scalar('select count(*) from `tabLMS Enrollment` where '+scoped('LMS Enrollment')+' and '+member_where()+' and progress>=100') if can('enrollment') else None
    stats['expiring'] = scalar('select count(*) from `tabLMS Enrollment` where '+scoped('LMS Enrollment')+' and '+member_where()+" and ifnull(access_status,'Active')!='Revoked' and access_until between curdate() and date_add(curdate(),interval 30 day)") if can('enrollment') else None
    stats['new_month']=scalar('select count(*) from tabUser u where '+w+' and u.creation>=%s',[getdate().replace(day=1)])
    last_activity='greatest(coalesce(u.last_active,u.creation),coalesce((select max(p.modified) from `tabLMS Course Progress` p where p.member=u.name),u.creation))'
    stats['inactive']=scalar('select count(*) from tabUser u where '+w+' and u.enabled=1 and '+last_activity+"<date_sub(now(),interval 14 day) and exists(select 1 from `tabLMS Enrollment` where "+scoped('LMS Enrollment')+' and member=u.name)') if can('enrollment') else None
    stats['enrollment_total']=scalar('select count(*) from `tabLMS Enrollment` where '+scoped('LMS Enrollment')+' and '+member_where()) if can('enrollment') else None
    stats['active_courses']=scalar('select count(distinct course) from `tabLMS Enrollment` where '+scoped('LMS Enrollment')+' and '+member_where()+" and ifnull(access_status,'Active')!='Revoked' and (access_until is null or access_until>=curdate()) and exists(select 1 from `tabLMS Course` c where c.name=`tabLMS Enrollment`.course and c.published=1)") if can('enrollment') else None
    stats['completed_recent']=scalar('select count(*) from `tabLMS Enrollment` where '+scoped('LMS Enrollment')+' and '+member_where()+" and progress>=100 and exists(select 1 from `tabLMS Course Progress` p where p.member=`tabLMS Enrollment`.member and p.course=`tabLMS Enrollment`.course and p.status='Complete' and p.modified>=%s)",[add_days(getdate(),-29)]) if can('enrollment') else None
    source_where=scoped('LMS Payment')
    sources=frappe.db.sql("select distinct source from `tabLMS Payment` where "+source_where+" and ifnull(source,'')!='' order by source",pluck=True) if can('sales') else []
    if search.strip():
        w+=' and (u.full_name like %s or u.email like %s)';values+=['%'+search.strip()[:150]+'%']*2
    if course:
        require('enrollment',course=course)
        w+=' and exists(select 1 from `tabLMS Enrollment` e where e.member=u.name and e.course=%s)';values.append(course)
    if joined in ('7','30','90'):
        w+=' and u.creation>=%s';values.append(add_days(getdate(),-cint(joined)))
    if source:
        require('sales')
        exists='exists(select 1 from `tabLMS Payment` where '+source_where+" and member=u.name and ifnull(source,'')!=''"
        if source=='__none__':w+=' and not '+exists+')'
        else:w+=' and '+exists+' and source=%s)';values.append(str(source)[:140])
    enrollment_where=scoped('LMS Enrollment')
    count_courses='(select count(*) from `tabLMS Enrollment` where '+enrollment_where+' and member=u.name)' if can('enrollment') else 'null'
    avg_progress='(select coalesce(avg(progress),0) from `tabLMS Enrollment` where '+enrollment_where+' and member=u.name)' if can('enrollment') else 'null'
    participant_source="(select group_concat(distinct source order by source separator ', ') from `tabLMS Payment` where "+source_where+" and member=u.name and ifnull(source,'')!='')" if can('sales') else 'null'
    base='select u.name,u.full_name,u.email,u.enabled,u.creation,'+last_activity+' last_activity,'+count_courses+' course_count,'+avg_progress+' progress,'+participant_source+' source from tabUser u where '+w
    conditions={'suspended':'enabled=0','unenrolled':'enabled=1 and course_count=0','active':'enabled=1 and course_count>0 and last_activity>=date_sub(now(),interval 14 day)','inactive':'enabled=1 and course_count>0 and (last_activity is null or last_activity<date_sub(now(),interval 14 day))'}
    counts={'':scalar('select count(*) from ('+base+') directory',values)}
    for key,condition in conditions.items():counts[key]=scalar('select count(*) from ('+base+') directory where '+condition,values)
    condition=conditions.get(status,'1=1')
    filtered='select * from ('+base+') directory where '+condition
    total=counts.get(status,counts[''])
    offset=max(0,min(cint(start),1000000))
    enrollments=None
    if tab=='enrollment' and can('enrollment'):
        ew=enrollment_where+' and member in (select name from ('+filtered+') people)'
        if course:ew+=' and course='+frappe.db.escape(course)
        enrollment_total=scalar('select count(*) from `tabLMS Enrollment` where '+ew,values)
        enrollment_rows=frappe.db.sql('select name,member,member_name,course,progress,access_status,access_until,creation from `tabLMS Enrollment` where '+ew+' order by modified desc,name limit 10 offset %s',values+[offset],as_dict=True)
        for row in enrollment_rows:row['title']=frappe.db.get_value('LMS Course',row.course,'title') or row.course
        enrollments={'items':enrollment_rows,'total':enrollment_total,'page_size':10}
        names=list(dict.fromkeys(row.member for row in enrollment_rows))
        rows=frappe.db.sql(filtered+' and name in ('+','.join(frappe.db.escape(n) for n in names)+') order by full_name,name',values,as_dict=True) if names else []
    else:rows=frappe.db.sql(filtered+' order by full_name,name limit 10 offset %s',values+[offset],as_dict=True)
    return {'items':rows,'total':total,'stats':stats,'status_counts':counts,'sources':sources,'enrollments':enrollments,'page_size':10}


def check_member(member,action='view'):
    require('participants',action,member=member)
    if not scalar('select count(*) from tabUser u where '+member_condition()+' and u.name=%s',[member]):
        frappe.throw('Peserta tidak ditemukan.',frappe.PermissionError)


@frappe.whitelist()
def get_participant(member: str):
    check_member(member)
    data=frappe.db.get_value('User',member,['name','full_name','email','enabled','creation'],as_dict=True)
    data['last_activity']=scalar('select greatest(coalesce(u.last_active,u.creation),coalesce((select max(modified) from `tabLMS Course Progress` where member=u.name),u.creation)) from tabUser u where u.name=%s',[member]) or None
    data['enrollments']=frappe.db.sql('select name,course,progress,access_status,access_until,creation from `tabLMS Enrollment` where '+scoped('LMS Enrollment')+' and member=%s order by modified desc',[member],as_dict=True) if can('enrollment') else []
    for e in data['enrollments']:
        e['title']=frappe.db.get_value('LMS Course',e.course,'title')
        e['quiz_average']=frappe.db.sql('select avg(percentage) value from `tabLMS Quiz Submission` where '+scoped('LMS Quiz Submission')+' and member=%s and course=%s',[member,e.course],as_dict=True)[0].value if can('grading') else None
        e['lab_total']=None
        e['lab_completed']=None
        if can('lessons'):
            labs=set()
            for lesson in frappe.db.sql('select content from `tabCourse Lesson` where '+scoped('Course Lesson')+' and course=%s',[e.course],as_dict=True):
                try:
                    for block in (frappe.parse_json(lesson.content) or {}).get('blocks',[]):
                        item=block.get('data') or {}
                        if block.get('type')=='assignment' and item.get('task_type')=='Lab Task' and item.get('assignment'):labs.add(item['assignment'])
                except (ValueError,TypeError,AttributeError):continue
            e['lab_total']=len(labs)
            if can('grading'):
                e['lab_completed']=scalar("select count(distinct assignment) from `tabLMS Assignment Submission` where "+scoped('LMS Assignment Submission')+" and member=%s and course=%s and status='Pass' and assignment in ("+','.join(frappe.db.escape(v) for v in labs)+')',[member,e.course]) if labs else 0
    data['spending']=frappe.db.sql('select currency,sum(amount) amount from `tabLMS Payment` where '+scoped('LMS Payment')+' and member=%s and payment_received=1 group by currency',[member],as_dict=True) if can('sales') else []
    _,notes=record('participant-note/'+member)
    data['note']=notes.get('text','')
    data['history']=frappe.db.sql('select course,lesson,modified from `tabLMS Course Progress` where member=%s order by modified desc limit 5',[member],as_dict=True)
    data['xp']=scalar('select sum(score) from `tabLMS Quiz Submission` where '+scoped('LMS Quiz Submission')+' and member=%s',[member]) if can('grading') else None
    data['certificate_count']=scalar('select count(*) from `tabLMS Certificate` where '+scoped('LMS Certificate')+' and member=%s',[member]) if can('certificates') else None
    events=[{'time':r.modified,'text':'Belajar '+(frappe.db.get_value('LMS Course',r.course,'title') or r.course)} for r in data['history']]
    if can('sales'):
        for r in frappe.db.sql('select creation,payment_for_document,payment_for_document_type,payment_received from `tabLMS Payment` where '+scoped('LMS Payment')+' and member=%s order by creation desc limit 5',[member],as_dict=True):
            title=frappe.db.get_value('LMS Course',r.payment_for_document,'title') if r.payment_for_document_type=='LMS Course' else r.payment_for_document
            events.append({'time':r.creation,'text':('Membeli ' if r.payment_received else 'Membuat pesanan ')+(title or r.payment_for_document or 'kursus')})
    if can('certificates'):
        for r in frappe.db.sql('select creation,course from `tabLMS Certificate` where '+scoped('LMS Certificate')+' and member=%s order by creation desc limit 5',[member],as_dict=True):
            events.append({'time':r.creation,'text':'Mendapat sertifikat '+(frappe.db.get_value('LMS Course',r.course,'title') or r.course)})
    data['recent_events']=sorted(events,key=lambda r:str(r['time']),reverse=True)[:5]
    return data


@frappe.whitelist(methods=['POST'])
def save_participant_note(member: str,text: str=''):
    check_member(member,'edit')
    store('participant-note/'+member,{'text':str(text)[:10000]})
    audit('participants','note',member)
    return {'saved':True}


@frappe.whitelist(methods=['POST'])
def create_participant(email: str, name: str, password: str=''):
    require('participants','create')
    email=str(email).strip().lower()
    frappe.utils.validate_email_address(email,throw=True)
    if not str(name).strip():frappe.throw('Nama wajib diisi.')
    if frappe.db.exists('User',email):frappe.throw('Email sudah terdaftar.')
    if password and len(password)<8:frappe.throw('Password minimal 8 karakter.')
    user=frappe.get_doc({'doctype':'User','email':email,'first_name':str(name).strip()[:140],'user_type':'Website User','send_welcome_email':0,'roles':[{'role':'LMS Student'}]})
    if password:user.new_password=password
    user.insert(ignore_permissions=True)
    audit('participants','create',email)
    return {'name':user.name}


@frappe.whitelist(methods=['POST'])
def import_participants(csv_text: str):
    import csv,io
    require('participants','create')
    if len(csv_text)>500000:frappe.throw('CSV terlalu besar. Maksimal 500 KB.')
    rows=list(csv.DictReader(io.StringIO(csv_text.lstrip('\ufeff'))))
    if not rows or len(rows)>500:frappe.throw('Isi CSV 1–500 peserta, kolom name,email. Akun duplikat tidak diubah.')
    created=skipped=0
    for row in rows:
        email=str(row.get('email','')).strip().lower()
        frappe.utils.validate_email_address(email,throw=True)
        if frappe.db.exists('User',email):skipped+=1;continue
        create_participant(email,row.get('name',''))
        created+=1
    return {'created':created,'skipped':skipped}


@frappe.whitelist(methods=['POST'])
def remind_participants(members: list, message: str='Lanjutkan perjalanan belajar Anda di TramaVerse.'):
    require('notifications','create')
    members=frappe.parse_json(members) if isinstance(members,str) else members
    if not isinstance(members,list) or not 1<=len(members)<=50:frappe.throw('Pilih 1–50 peserta.')
    for member in members:
        check_member(member)
        require('notifications','create',member=member)
    for member in members:
        frappe.get_doc({'doctype':'Notification Log','for_user':member,'type':'Alert','subject':'Pengingat belajar TramaVerse','email_content':frappe.utils.escape_html(str(message)[:2000]),'from_user':frappe.session.user}).insert(ignore_permissions=True)
    audit('notifications','create',details={'recipients':len(members)})
    return {'sent':len(members)}


@frappe.whitelist(methods=['POST'])
def send_participant_reset(member: str):
    check_member(member,'manage')
    frappe.get_doc('User',member)._reset_password(send_email=True)
    audit('participants','reset',member)
    return {'sent':True}


@frappe.whitelist(methods=['POST'])
def manage_enrollment(members: list, course: str, until: str='', extend_only: int=0):
    from lms.lms.access import set_enrollment
    require('enrollment','manage',course=course)
    if not 1<=len(members)<=50:frappe.throw('Pilih 1–50 peserta.')
    for member in members:
        check_member(member)
        require('enrollment','manage',course=course,member=member)
        if cint(extend_only):
            existing=frappe.db.get_value('LMS Enrollment',{'member':member,'course':course},['name','access_until'],as_dict=True)
            if not existing:frappe.throw('Peserta belum terdaftar pada kursus ini.')
            if not until or getdate(until)<getdate():frappe.throw('Pilih tanggal akses baru hari ini atau setelahnya.')
            if not existing.access_until:frappe.throw('Akses peserta sudah selamanya; tidak perlu diperpanjang.')
            if getdate(until)<=getdate(existing.access_until):frappe.throw('Tanggal baru harus setelah masa akses sebelumnya.')
    for member in set(members):set_enrollment(member,course,until)
    return {'saved':len(set(members))}


@frappe.whitelist()
def export_selected_participants(members: list):
    import csv,io
    require('participants','export')
    members=frappe.parse_json(members) if isinstance(members,str) else members
    if not isinstance(members,list) or not 1<=len(members)<=500:frappe.throw('Pilih 1–500 peserta.')
    rows=[]
    for member in dict.fromkeys(members):
        check_member(member)
        rows.append(frappe.db.get_value('User',member,['full_name','email','enabled'],as_dict=True))
    out=io.StringIO()
    writer=csv.writer(out)
    writer.writerow(['Nama','Email','Status'])
    for row in rows:
        values=[row.full_name,row.email,'Aktif' if row.enabled else 'Ditangguhkan']
        writer.writerow(["'"+str(v) if str(v).startswith(('=','+','-','@')) else v for v in values])
    return {'filename':'peserta-terpilih.csv','csv':out.getvalue()}


@frappe.whitelist(methods=['POST'])
def reset_course_progress(member: str, course: str, confirmation: str):
    check_member(member,'manage')
    require('enrollment','manage',course=course,member=member)
    if confirmation!='RESET':frappe.throw('Ketik RESET untuk mengonfirmasi.')
    enrollment=frappe.db.get_value('LMS Enrollment',{'member':member,'course':course},'name')
    if not enrollment:frappe.throw('Enrollment tidak ditemukan.')
    frappe.db.delete('LMS Course Progress',{'member':member,'course':course})
    frappe.db.set_value('LMS Enrollment',enrollment,{'progress':0,'current_lesson':None})
    audit('enrollment','reset_progress',enrollment,{'course':course,'member':member})
    return {'saved':True}
