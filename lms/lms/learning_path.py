"""Ordered learner steps, derived from native lessons, submissions and progress."""
import re
import frappe
from frappe.utils import strip_html


def course_path(course, user=None):
    from lms.lms.utils import get_outline_chapter,get_outline_lessons,get_editorjs_blocks,can_modify_course
    user=user or frappe.session.user
    if user!=frappe.session.user:
        previous=frappe.session.user
        try:
            frappe.session.user=user
            return course_path(course,user)
        finally:frappe.session.user=previous
    chapters=get_outline_chapter(course)
    if not chapters:return []
    rows=get_outline_lessons([c.name for c in chapters])
    by_chapter={c.name:[] for c in chapters}
    for row in rows:by_chapter[row.chapter_name].append(row)
    done=set(frappe.get_all('LMS Course Progress',{'course':course,'member':user,'status':'Complete'},pluck='lesson'))
    read=set(frappe.get_all('DefaultValue',{'parent':user,'defkey':['like','lms_read_lesson:%'],'defvalue':'1'},pluck='defkey'))
    nodes=[]
    for chapter in chapters:
        for lesson in by_chapter[chapter.name]:
            activities=[]
            for block in get_editorjs_blocks(lesson.content):
                data=block.get('data') or {}
                if block.get('type')=='quiz' and data.get('quiz'):
                    activities.append({'kind':'quiz','reference':data['quiz'],'block_id':block.get('id')})
                if block.get('type')=='assignment' and data.get('assignment'):
                    activities.append({'kind':'lab' if data.get('task_type')=='Lab Task' else 'task','reference':data['assignment'],'block_id':block.get('id')})
            if lesson.quiz_id and not any(a['kind']=='quiz' and a['reference']==lesson.quiz_id for a in activities):
                activities.append({'kind':'quiz','reference':lesson.quiz_id,'block_id':None})
            base={'lesson':lesson.name,'number':f'{chapter.idx}-{lesson.lesson_idx}','chapter':chapter.name,'chapter_idx':chapter.idx,'title':lesson.title}
            quiz_only=bool(re.search('quiz|kuis',lesson.title,re.I) and any(a['kind']=='quiz' for a in activities))
            if not quiz_only:nodes.append({**base,'kind':'material','reference':lesson.name,'block_id':None,'complete':lesson.name in done or 'lms_read_lesson:'+lesson.name in read})
            nodes.extend({**base,**activity} for activity in activities)
    quiz_ids=list({n['reference'] for n in nodes if n['kind']=='quiz'})
    task_ids=list({n['reference'] for n in nodes if n['kind'] in ('task','lab')})
    quizzes={q.name:q for q in frappe.get_all('LMS Quiz',{'name':['in',quiz_ids or ['']]},['name','title','passing_percentage'])}
    tasks={a.name:a.title for a in frappe.get_all('LMS Assignment',{'name':['in',task_ids or ['']]},['name','title'])}
    scores=frappe.get_all('LMS Quiz Submission',{'member':user,'quiz':['in',quiz_ids or ['']]},['quiz','percentage'])
    submissions={}
    for submission in frappe.get_all('LMS Assignment Submission',{'member':user,'assignment':['in',task_ids or ['']]},['assignment','status','answer','assignment_attachment']):
        submissions.setdefault(submission.assignment,[]).append(submission)
    author=can_modify_course(course)
    frontier=True
    blocked_by=''
    for node in nodes:
        node['lesson_title']=node['title']
        if node['kind']=='quiz':
            quiz=quizzes.get(node['reference'])
            node['complete']=bool(quiz and any(s.quiz==quiz.name and (s.percentage or 0)>=(quiz.passing_percentage or 0) for s in scores))
        elif node['kind'] in ('task','lab'):
            node['title']=tasks.get(node['reference']) or node['title']
            attempts=submissions.get(node['reference'],[])
            submission=next((a for a in attempts if a.status=='Pass'),None) or next((a for a in attempts if a.status!='Fail' and (a.assignment_attachment or strip_html(a.answer or '').strip() or '<img ' in (a.answer or ''))),None)
            node['complete']=bool(submission)
            node['status']=submission.status if submission else None
        node['locked']=not author and not node['complete'] and not frontier
        node['blocked_by']=blocked_by if node['locked'] else ''
        if not node['complete']:
            if frontier:blocked_by=node['title']
            frontier=False
    return nodes


def lesson_allowed(lesson,course=None):
    course=course or frappe.db.get_value('Course Lesson',lesson,'course')
    nodes=[n for n in course_path(course) if n['lesson']==lesson]
    return not nodes or any(not n['locked'] for n in nodes)


def reference_allowed(kind,reference,user=None):
    from lms.lms.utils import can_modify_course,get_membership
    if user and user!=frappe.session.user:
        previous=frappe.session.user
        try:
            frappe.session.user=user
            return reference_allowed(kind,reference,user)
        finally:frappe.session.user=previous
    doctype='LMS Quiz' if kind=='quiz' else 'LMS Assignment'
    course=frappe.db.get_value(doctype,reference,'course')
    if not course:return True  # Standalone/batch assessments retain their native rules.
    if can_modify_course(course):return True
    if not get_membership(course,user or frappe.session.user):return False
    nodes=[n for n in course_path(course,user) if n['reference']==reference and n['kind']!='material']
    return not nodes or any(not n['locked'] for n in nodes)


def require_reference(kind,reference):
    if not reference_allowed(kind,reference):frappe.throw('Materi terkunci. Selesaikan tahap sebelumnya terlebih dahulu.',frappe.PermissionError)


def annotate_outline(course,outline):
    nodes=course_path(course)
    for chapter in outline:
        chapter_nodes=[n for n in nodes if n['chapter']==chapter.name]
        chapter['learning_steps']=chapter_nodes
        chapter['sequence_locked']=bool(chapter_nodes and all(n['locked'] for n in chapter_nodes))
        for lesson in chapter.lessons:
            own=[n for n in chapter_nodes if n['lesson']==lesson.name]
            lesson['sequence_locked']=bool(own and all(n['locked'] for n in own))
            material=next((n for n in own if n['kind']=='material'),None)
            lesson['material_complete']=bool(material and material['complete'])
            lesson['material_locked']=bool(material and material['locked'])
            for activity in lesson.activities:
                step=next((n for n in own if n['kind']==activity['kind'] and n['reference']==activity.get('reference')),None)
                if step:activity.update({'locked':step['locked'],'is_complete':step['complete'],'status':step.get('status'),'blocked_by':step['blocked_by']})
    return outline


def redact_locked_blocks(lesson):
    from lms.lms.utils import can_modify_course
    if can_modify_course(lesson.course):return
    nodes=course_path(lesson.course)
    locked={n.get('block_id'):n for n in nodes if n['lesson']==lesson.name and n['locked'] and n.get('block_id')}
    has_checks='"questions"' in (lesson.content or '')
    if lesson.content and (locked or has_checks):
        from lms.lms.participant_dashboard import redact_mini_task_block
        content=frappe.parse_json(lesson.content)
        for index,block in enumerate(content.get('blocks',[])):
            if block.get('id') in locked:
                content['blocks'][index]={'id':block['id'],'type':'paragraph','data':{'text':'&#128274; Tahap ini terkunci. Selesaikan materi atau tugas sebelumnya terlebih dahulu.'}}
            elif block.get('type')=='assignment':
                # Answer hashes and hint letters stay on the server (served via get_mini_task).
                redact_mini_task_block(block.get('data'))
        lesson.content=frappe.as_json(content)


@frappe.whitelist()
def next_step(course: str, lesson: str='', block_id: str=''):
    from lms.lms.utils import get_membership,can_modify_course
    if not (get_membership(course) or can_modify_course(course)):frappe.throw('Anda belum terdaftar pada kursus ini.',frappe.PermissionError)
    nodes=course_path(course)
    if lesson:
        index=next((i for i,n in enumerate(nodes) if n['lesson']==lesson and (n.get('block_id') or '')==block_id),None)
        if index is None and not block_id:
            index=next((i for i,n in enumerate(nodes) if n['lesson']==lesson and n['kind']=='quiz'),None)
        if index is None:frappe.throw('Tahap belajar tidak ditemukan.')
        current=nodes[index]
        if current['locked'] or not current['complete']:
            frappe.throw('Selesaikan tahap yang sedang dibuka terlebih dahulu.',frappe.PermissionError)
        following=index+1
        # Checked Mini Tasks are inline content of the current lesson, not
        # separate screens. Do not route back into an already completed form.
        # Labs, quizzes and subsequent lessons still retain their exact order.
        while following<len(nodes):
            candidate=nodes[following]
            if candidate['lesson']!=lesson or candidate['kind']!='task' or not candidate['complete']:
                break
            following+=1
        node=nodes[following] if following<len(nodes) else None
        if node and node['locked']:frappe.throw('Selesaikan tahap sebelumnya terlebih dahulu.',frappe.PermissionError)
    else:
        node=next((n for n in nodes if not n['complete'] and not n['locked']),None)
    return {k:node.get(k) for k in ('lesson','number','kind','block_id')} if node else None
