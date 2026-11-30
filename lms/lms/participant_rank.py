"""Participant leaderboard from native completions; retries never multiply points."""
from collections import defaultdict
from datetime import datetime, timedelta
from hashlib import sha256
import frappe
from frappe.utils import getdate, get_datetime, strip_html


def _positions(rows):
    rows.sort(key=lambda r: (-r['points'], r['name'].casefold(), r['member']))
    previous=None
    for index,row in enumerate(rows):
        if row['points']!=previous:rank=index+1
        row['rank']=rank;previous=row['points']
    return rows


def _scores(members, start, end):
    scores=defaultdict(int)
    if not members:return scores
    filters={'member':['in',members],'creation':['<',str(end)]}
    if start:filters['creation']=['between',[str(start),str(end-timedelta(microseconds=1))]]
    # One lesson and one assignment per participant, irrespective of duplicate writes.
    progress=frappe.get_all('LMS Course Progress',{**filters,'status':'Complete'},['member','lesson','creation'])
    seen=set();days=defaultdict(set)
    for row in progress:
        key=(row.member,row.lesson)
        if key not in seen:scores[row.member]+=50;seen.add(key)
        days[row.member].add(getdate(row.creation))
    assignments=frappe.get_all('LMS Assignment Submission',filters,['member','assignment','status','answer','assignment_attachment'])
    seen=set()
    for row in assignments:
        key=(row.member,row.assignment)
        if key not in seen and row.status!='Fail' and (row.status=='Pass' or strip_html(row.answer or '').strip() or row.assignment_attachment):
            scores[row.member]+=120;seen.add(key)
    submissions=frappe.get_all('LMS Quiz Submission',filters,['name','member','quiz'])
    correct=defaultdict(int)
    if submissions:
        for row in frappe.get_all('LMS Quiz Result',{'parent':['in',[s.name for s in submissions]],'is_correct':1},['parent','question']):correct[row.parent]+=1
    best=defaultdict(int)
    for row in submissions:best[(row.member,row.quiz)]=max(best[(row.member,row.quiz)],correct[row.name])
    for (member,quiz),value in best.items():scores[member]+=value
    from lms.lms.lab_practice import lab_points
    for member,value in lab_points(members,start,end).items():scores[member]+=value
    for member,dates in days.items():
        streak=0;previous=None
        for day in sorted(dates):
            streak=streak+1 if previous and day-previous==timedelta(days=1) else 1
            if streak%3==0:scores[member]+=80
            previous=day
    return scores


@frappe.whitelist()
def get_rank(period: str='week', scope: str='cohort'):
    user=frappe.session.user
    if user=='Guest':frappe.throw('Silakan masuk sebagai peserta.',frappe.PermissionError)
    if period not in ('week','month','all') or scope not in ('cohort','all'):frappe.throw('Filter rank tidak valid.')
    # A lazy daily snapshot: the boundary advances at 00.00 in the site's timezone.
    end=datetime.combine(getdate(),datetime.min.time())
    start=end-timedelta(days=end.weekday()) if period=='week' else end.replace(day=1) if period=='month' else None
    enrolled=frappe.get_all('LMS Enrollment',{'member_type':'Student','access_status':['!=','Revoked']},['member','course','progress'])
    members=list({r.member for r in enrolled})
    users=frappe.get_all('User',{'name':['in',members or ['']],'enabled':1},['name','full_name','user_image','creation'])
    from lms.lms.access import ROLE_DEFAULTS
    from lms.lms.admin_roles import catalog_role_names
    staff_roles=list(set(ROLE_DEFAULTS) | set(catalog_role_names()) | {'System Manager','LMS Admin','Course Creator','Moderator'})
    staff=set(frappe.get_all('Has Role',{'parent':['in',members or ['']],'role':['in',staff_roles]},pluck='parent'))
    hidden=set(frappe.get_all('DefaultValue',{'parent':['in',members or ['']],'defkey':'tramaverse_rank_hidden','defvalue':'1'},pluck='parent'))
    own_creation=frappe.db.get_value('User',user,'creation');cohort=getdate(own_creation).strftime('%Y-%m')
    candidates=[r for r in users if r.name not in staff and r.name not in hidden and (scope=='all' or getdate(r.creation).strftime('%Y-%m')==cohort)]
    member_ids=[r.name for r in candidates]
    current=_scores(member_ids,start,end);old=_scores(member_ids,start,end-timedelta(days=1))
    courses={r.name:r for r in frappe.get_all('LMS Course',{},['name','title','category'])}
    best_course={};category_progress=defaultdict(list)
    for row in enrolled:
        if row.member not in member_ids:continue
        if row.member not in best_course or row.progress>best_course[row.member].progress:best_course[row.member]=row
        course=courses.get(row.course)
        if course:category_progress[course.category or 'Umum'].append(float(row.progress or 0))
    previous={r['member']:r['rank'] for r in _positions([{'member':r.name,'name':r.full_name or 'Peserta','points':old[r.name]} for r in candidates])}
    rows=[]
    for r in candidates:
        course=courses.get(best_course[r.name].course) if r.name in best_course else None
        rows.append({'key':sha256(r.name.encode()).hexdigest()[:16],'member':r.name,'name':r.full_name or 'Peserta','image':r.user_image,'points':current[r.name],'course':course.title if course else '', 'skill':course.category if course and course.category else 'Umum','is_me':r.name==user})
    _positions(rows)
    for row in rows:row['change']=previous.get(row['member'],row['rank'])-row['rank']
    me=next((r.copy() for r in rows if r['is_me']),None)
    above=[r for r in rows if me and r['points']>me['points']]
    gap=min((r['points']-me['points']+1 for r in above),default=0) if me else 0
    public=rows[:100]
    if me and not any(r['is_me'] for r in public):public.append(me.copy())
    for row in public:row.pop('member',None)
    if me:me.pop('member',None)
    return {'rows':public,'me':me,'total':len(rows),'gap':gap,'cohort':cohort,'period':period,'scope':scope,'as_of':str(end.date()),'hidden':user in hidden,
            'skills':[{'name':name,'progress':round(sum(values)/len(values))} for name,values in sorted(category_progress.items(),key=lambda p:-sum(p[1])/len(p[1]))[:4]]}


@frappe.whitelist(methods=['POST'])
def set_rank_privacy(hidden: bool=False):
    if frappe.session.user=='Guest':frappe.throw('Silakan masuk.',frappe.PermissionError)
    frappe.defaults.set_user_default('tramaverse_rank_hidden','1' if hidden else '0',user=frappe.session.user)
    return {'hidden':hidden}
