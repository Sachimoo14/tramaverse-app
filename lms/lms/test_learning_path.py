"""Sequential player checks; all native fixture writes are rolled back."""
import frappe
from lms.lms import learning_path as path


def run_checks():
    from lms.lms import utils
    from lms.lms.admin_insights import create_participant
    from lms.lms.doctype.course_lesson.course_lesson import save_progress
    from lms.lms.doctype.lms_quiz.lms_quiz import submit_quiz
    from lms.lms.learning_experience import get_lab
    previous=frappe.session.user
    checks=[]
    course='demo-cyber-security-modul-kuis-dan-praktik'
    try:
        frappe.set_user('Administrator')
        email='path-check-'+frappe.generate_hash(length=8)+'@example.com'
        create_participant(email,'Path Check','Temporary!1234')
        frappe.get_doc({'doctype':'LMS Enrollment','member':email,'course':course}).insert(ignore_permissions=True)
        frappe.set_user(email)
        nodes=path.course_path(course)
        assert len(nodes)==25
        assert [n['kind'] for n in nodes[:5]]==['material','material','task','lab','quiz']
        assert not nodes[0]['locked'] and all(n['locked'] for n in nodes[1:])
        outline=utils.get_course_outline(course,True)
        assert outline[1].sequence_locked and len(outline[0].learning_steps)==5
        checks.append('25 ordered steps; first material available, later steps locked')
        blocked=utils.get_lesson(course,2,1)
        assert blocked['no_preview'] and blocked['sequence_locked'] and 'content' not in blocked
        for action,args in [(save_progress,(nodes[5]['lesson'],course)),(get_lab,(nodes[3]['reference'],)),(submit_quiz,(nodes[4]['reference'],'[]'))]:
            try:action(*args)
            except frappe.PermissionError:pass
            else:raise AssertionError('Locked step bypassed through backend')
        checks.append('direct lesson URL, progress API, lab and quiz bypass denied')
        utils.mark_lesson_read(nodes[0]['lesson'])
        assert not path.course_path(course)[1]['locked'] and path.course_path(course)[2]['locked']
        lesson=utils.get_lesson(course,1,2)
        blocks=frappe.parse_json(lesson.content)['blocks']
        assert all(b['type']=='paragraph' for b in blocks if b.get('id') in (nodes[2]['block_id'],nodes[3]['block_id']))
        utils.mark_lesson_read(nodes[1]['lesson'])
        assert path.next_step(course)['kind']=='task'
        lesson=utils.get_lesson(course,1,2)
        blocks=frappe.parse_json(lesson.content)['blocks']
        assert next(b for b in blocks if b.get('id')==nodes[2]['block_id'])['type']=='assignment'
        assert next(b for b in blocks if b.get('id')==nodes[3]['block_id'])['type']=='paragraph'
        checks.append('reading unlocks Mini Task; locked Lab content is withheld')
        try:frappe.get_doc({'doctype':'LMS Assignment Submission','assignment':nodes[3]['reference'],'member':email,'answer':'Trying to skip Mini Task'}).insert(ignore_permissions=True)
        except frappe.PermissionError:pass
        else:raise AssertionError('Locked Lab submission accepted')
        for index in (2,3):
            frappe.get_doc({'doctype':'LMS Assignment Submission','assignment':nodes[index]['reference'],'member':email,'answer':'<p>Completed native task for sequence integration check.</p>'}).insert(ignore_permissions=True)
            updated=path.course_path(course)
            assert updated[index]['complete'] and not updated[index+1]['locked']
        assert path.next_step(course)['kind']=='quiz'
        assert path.course_path(course)[5]['locked']
        checks.append('real submitted Mini/Lab tasks get ticks and unlock the following step')
        # Native quiz submission with answers derived from fixture question documents.
        quiz=frappe.get_doc('LMS Quiz',nodes[4]['reference'])
        results=[]
        for row in quiz.questions:
            question=frappe.get_doc('LMS Question',row.question)
            correct=[question.get('option_'+str(i)) for i in range(1,5) if question.get('is_correct_'+str(i))]
            results.append({'question_name':question.name,'answer':correct})
        failed=submit_quiz(quiz.name,frappe.as_json([{'question_name':r['question_name'],'answer':['not-correct']} for r in results]))
        assert not failed['pass'] and path.course_path(course)[5]['locked']
        passed=submit_quiz(quiz.name,frappe.as_json(results))
        assert passed['pass'] and path.course_path(course)[4]['complete'] and not path.course_path(course)[5]['locked']
        checks.append('failed quiz keeps next module locked; native passing quiz unlocks it')
        frappe.set_user('Administrator')
        assert all(not n['locked'] for n in path.course_path(course))
        checks.append('authorized admin course preview remains available')
        return {'passed':checks,'writes':'rolled back'}
    finally:
        frappe.db.rollback()
        frappe.set_user(previous)
