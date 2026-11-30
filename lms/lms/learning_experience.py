"""Safe learner presentation metadata; native assessment documents remain authoritative."""
import frappe
from frappe.utils import cint


def quiz_presentation(quiz):
    from lms.lms.admin_panel import RECORD, unpack
    rows=frappe.get_all(RECORD,filters={'record_key':['like','quizzes/%'],'archived':0},fields=['payload','native_refs'])
    for row in rows:
        refs=unpack(row.native_refs,{})
        data=unpack(row.payload,{})
        if (refs.get('name') or data.get('_native_name'))!=quiz:continue
        from frappe.utils import flt
        duration = flt(frappe.db.get_value('LMS Quiz', quiz, 'duration'))
        return {'mode':data.get('presentation','standard'),'objective':str(data.get('description') or 'Uji pemahaman materi yang baru Anda pelajari.'),'sound':data.get('sound',True),
                'duration_seconds': max(0, min(86400, round(duration * 60))),
                'seconds':{q.get('_native_name'):max(5,min(3600,cint(q.get('time')) or 90)) for q in data.get('questions',[]) if q.get('_native_name')}}
    return {'mode':'standard'}


@frappe.whitelist()
def game_feedback(quiz: str, question: str, answers: str | None = None):
    """Return safe live feedback using native quiz authorization and grading."""
    from lms.lms.permissions import can_access_quiz
    from lms.lms.doctype.lms_quiz.lms_quiz import verify_answer

    if not can_access_quiz(quiz):
        frappe.throw('Selesaikan tahap sebelumnya sebelum mengerjakan kuis.', frappe.PermissionError)
    if not frappe.db.get_value('LMS Quiz', quiz, 'show_answers'):
        frappe.throw('Pembahasan jawaban tidak diaktifkan untuk kuis ini.', frappe.PermissionError)
    if not frappe.db.exists('LMS Quiz Question', {'parent': quiz, 'question': question}):
        frappe.throw('Pertanyaan tidak ditemukan dalam kuis ini.', frappe.PermissionError)

    try:
        selected = frappe.parse_json(answers or '[]')
    except (TypeError, ValueError):
        frappe.throw('Format jawaban tidak valid.', frappe.ValidationError)
    if not isinstance(selected, list):
        frappe.throw('Format jawaban tidak valid.', frappe.ValidationError)

    doc = frappe.get_doc('LMS Question', question)
    correct = bool(selected) and verify_answer(question, selected)
    options = [doc.get(f'option_{i}') for i in range(1, 11) if doc.get(f'is_correct_{i}')]
    explanations = [doc.get(f'explanation_{i}') for i in range(1, 11)
                    if doc.get(f'explanation_{i}') and (doc.get(f'is_correct_{i}') or doc.get(f'option_{i}') in selected)]
    return {'correct': correct, 'correct_options': options, 'explanation': '\n'.join(dict.fromkeys(explanations))}


@frappe.whitelist()
def get_lab(assignment: str):
    from lms.lms.learning_path import require_reference
    require_reference('task',assignment)
    from lms.lms.permissions import can_access_lesson
    from lms.lms.admin_panel import RECORD,unpack
    task=frappe.get_doc('LMS Assignment',assignment)
    if not task.course:frappe.throw('Lab tidak tersedia.',frappe.PermissionError)
    allowed=False
    for lesson in frappe.get_all('Course Lesson',{'course':task.course},['name','content']):
        try:blocks=frappe.parse_json(lesson.content or '{}').get('blocks',[])
        except (TypeError,ValueError):continue
        if any(b.get('type')=='assignment' and b.get('data',{}).get('assignment')==assignment for b in blocks) and can_access_lesson(lesson.name):
            allowed=True;break
    if not allowed:frappe.throw('Anda tidak memiliki akses lab.',frappe.PermissionError)
    for row in frappe.get_all(RECORD,{'record_key':['like','courses/%'],'archived':0},['payload','native_refs']):
        data=unpack(row.payload,{})
        if (unpack(row.native_refs,{}).get('name') or data.get('_native_name'))!=task.course:continue
        for module in data.get('modules',[]):
            for lesson in module.get('lessons',[]):
                for b in lesson.get('blocks',[]):
                    content=b.get('content',{})
                    if b.get('type')!='tasklab' or content.get('_assignment')!=assignment:continue
                    lab=unpack(frappe.db.get_value(RECORD,{'record_key':'labs/'+str(content.get('labId')),'archived':0},'payload'),{})
                    if not lab:return None
                    # Never expose remote credentials, answer keys or grading flags.
                    remote=lab.get('remote') or {}
                    url=str(remote.get('url') or '')
                    return {'title':lab.get('title'),'os':lab.get('os','Kali Linux'),'mode':lab.get('mode','sim'),'intro':lab.get('intro') or lab.get('desc') or lab.get('motd') or '',
                            'module_title':module.get('title') or '',
                            # Labs with authored tasks open in the full Lab Practice room.
                            'room':any(isinstance(t,dict) and t.get('title') for t in lab.get('tasks') or []),
                            'duration_minutes':max(1,min(480,frappe.utils.cint(lab.get('duration_minutes') or 30))),
                            'difficulty':str(lab.get('difficulty') or 'Menengah')[:60],
                            'objectives':str(lab.get('objectives') or '').splitlines()[:20],
                            'cover':str(lab.get('cover') or '') if str(lab.get('cover') or '').startswith(('/files/','/assets/','https://')) else '',
                            'cwd':lab.get('cwd','/home/student'),'user':lab.get('user','student'),'hostname':lab.get('hostname','lab'),
                            'files':[{k:f.get(k,'') for k in ('path','content')} for f in lab.get('files',[])],
                            'commands':[{k:c.get(k,'') for k in ('cmd','output')} for c in lab.get('commands',[])],
                            'url':url if url.startswith(('https://','http://')) else ''}
    return None
