"""Game quiz integration checks. Fixture writes are rolled back."""
import frappe


def run_checks():
    from lms.lms.doctype.lms_quiz.lms_quiz import submit_quiz
    from lms.lms.learning_experience import game_feedback, quiz_presentation
    previous = frappe.session.user
    try:
        frappe.set_user('Administrator')
        from lms.lms.admin_panel import RECORD
        quiz = frappe.get_doc({
            'doctype': 'LMS Quiz', 'title': 'Temporary game check ' + frappe.generate_hash(length=6),
            'show_answers': 1, 'max_attempts': 1, 'passing_percentage': 50,
        })
        for index in range(2):
            question = frappe.get_doc({
                'doctype': 'LMS Question', 'type': 'Choices', 'question': f'Game fixture {index}?',
                'option_1': 'Correct', 'is_correct_1': 1, 'explanation_1': 'Native explanation.',
                'option_2': 'Wrong',
            }).insert(ignore_permissions=True)
            quiz.append('questions', {'question': question.name, 'marks': 100, 'type': 'Choices', 'question_detail': question.question})
        quiz.insert(ignore_permissions=True)
        frappe.get_doc({'doctype': RECORD, 'record_key': 'quizzes/game-test-'+quiz.name,
                        'payload': frappe.as_json({'presentation': 'game'}),
                        'native_refs': frappe.as_json({'name': quiz.name})}).insert(ignore_permissions=True)
        assert quiz_presentation(quiz.name)['mode'] == 'game'
        first = quiz.questions[0].question
        feedback = game_feedback(quiz.name, first, '["Correct"]')
        assert feedback['correct'] and feedback['correct_options'] == ['Correct']
        assert 'Native explanation.' in feedback['explanation']
        assert not game_feedback(quiz.name, first, '["Wrong"]')['correct']
        assert not game_feedback(quiz.name, first, '[]')['correct']
        answers = [{'question_name': row.question, 'answer': ['Correct' if i == 0 else 'Wrong']}
                   for i, row in enumerate(quiz.questions)]
        result = submit_quiz(quiz.name, frappe.as_json(answers))
        assert result['score'] == 1 and result['score_out_of'] == 2 and result['percentage'] == 50, result
        # Passing a quiz must not exhaust attempts: repeat beyond max_attempts=1.
        for _ in range(3):
            repeated = submit_quiz(quiz.name, frappe.as_json(answers))
            assert repeated['score'] == 1 and repeated['pass']
        from lms.lms.admin_panel import write_record
        rich = '<p>Amati gambar ini:</p><img src="/assets/lms/quiz-experience/trami-quiz.png"><table><tbody><tr><td>Fakta</td></tr></tbody></table>'
        write_record('quizzes/game-test-'+quiz.name, {'title':quiz.title, 'presentation':'game', 'durationMinutes':2,
                     'questions':[{'_native_name':row.question, 'q':rich, 'options':['Correct','Wrong'],
                                   'correct':0,'points':1,'time':37,'explanation':'<p>Pembahasan benar dan salah.</p>'}
                                  for row in quiz.questions]}, mode='update')
        question = frappe.get_doc('LMS Question', first)
        assert '<img ' in question.question and '<table' in question.question
        assert 'Pembahasan' in question.explanation_1 and 'Pembahasan' in question.explanation_2
        timing = quiz_presentation(quiz.name)
        assert timing['duration_seconds'] == 120 and timing['seconds'][first] == 37
        from lms.lms.admin_panel_data import project_quiz
        assert project_quiz(frappe.get_doc('LMS Quiz', quiz.name), {}, quiz.name)['durationMinutes'] == 2
        try:
            write_record('quizzes/game-test-'+quiz.name, {'durationMinutes':-1}, mode='update')
        except frappe.ValidationError:
            pass
        else:
            raise AssertionError('Negative quiz duration was accepted')
        try:
            submit_quiz(quiz.name, frappe.as_json([answers[0], answers[0]]))
        except frappe.ValidationError:
            pass
        else:
            raise AssertionError('Duplicate answer inflated points')
        quiz.reload()
        quiz.show_answers = 0
        quiz.save(ignore_permissions=True)
        frappe.set_user('Guest')
        try:
            game_feedback(quiz.name, first, '["Correct"]')
        except frappe.PermissionError:
            pass
        else:
            raise AssertionError('Guest could reveal answers')
        return {'passed': ['native correct/wrong/timeout feedback', 'one point per correct question',
                           'unlimited retries after passing', 'rich question images/tables and explanations persist',
                           'duplicate answers rejected', 'guest denied'], 'writes': 'rolled back'}
    finally:
        frappe.db.rollback()
        frappe.set_user(previous)
