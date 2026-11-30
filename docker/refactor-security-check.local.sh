set -eu
cd /home/frappe/storage/frappe-bench
bench --site localhost set-config allow_tests true
trap 'bench --site localhost set-config allow_tests false' EXIT
for module in lms.tests.security.test_course_progress_idor lms.tests.security.test_lesson_instructor_content lms.tests.security.test_quiz_authorization lms.tests.security.test_assignment_self_grading; do
  bench --site localhost run-tests --module "$module" --skip-before-tests --lightmode
done
