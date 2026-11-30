#!/usr/bin/env bash
set -Eeuo pipefail
export NODE_OPTIONS="${NODE_OPTIONS:---max-old-space-size=4096}"

STORAGE_DIR="/home/frappe/storage"
BENCH_DIR="${STORAGE_DIR}/frappe-bench"
SITE_NAME="${SITE_NAME:-frontend}"

if [ "$(id -u)" -eq 0 ]; then
	# Frappe's Chromium PDF renderer needs ATK bridge for certificate downloads.
	if ! ldconfig -p 2>/dev/null | grep 'libatk-bridge-2.0.so.0' >/dev/null; then
		apt-get update -qq
		apt-get install -y --no-install-recommends libatk-bridge2.0-0
	fi
	mkdir -p "${STORAGE_DIR}"
	chown -R frappe:frappe "${STORAGE_DIR}"
	exec su frappe -s /bin/bash -c /workspace/lms/docker/railway-start.sh
fi

: "${MYSQLHOST:?MYSQLHOST is required}"
: "${MYSQLPORT:=3306}"
: "${MYSQLUSER:=root}"
: "${MYSQL_ROOT_PASSWORD:?MYSQL_ROOT_PASSWORD is required}"
: "${REDIS_URL:?REDIS_URL is required}"
: "${ADMIN_PASSWORD:?ADMIN_PASSWORD is required}"

echo "Waiting for MySQL at ${MYSQLHOST}:${MYSQLPORT}..."
until python -c "import socket; socket.create_connection(('${MYSQLHOST}', int('${MYSQLPORT}')), 5).close()" 2>/dev/null; do
	sleep 3
done

if [ ! -f "${BENCH_DIR}/.tramaverse-ready" ]; then
	echo "Preparing the Frappe bench..."
	rm -rf "${BENCH_DIR}"
	mkdir -p "${STORAGE_DIR}"
	cd "${STORAGE_DIR}"
	bench init --skip-redis-config-generation frappe-bench

	cd "${BENCH_DIR}"
	bench get-app payments
	cp -a /workspace/lms "${BENCH_DIR}/apps/lms"
	"${BENCH_DIR}/env/bin/pip" install --editable "${BENCH_DIR}/apps/lms"
	if ! grep -qx "lms" "${BENCH_DIR}/sites/apps.txt"; then
		printf "\nlms\n" >> "${BENCH_DIR}/sites/apps.txt"
	fi
	bench build --app lms
	touch "${BENCH_DIR}/.tramaverse-ready"
fi

cd "${BENCH_DIR}"

# Railway's base image can move to a newer Python release while this bench is
# kept on the persistent volume. Rebuild only the isolated virtualenv when it
# no longer imports Frappe; sites, uploads, apps, and database data stay intact.
if [ ! -x "${BENCH_DIR}/env/bin/python" ] ||
	! "${BENCH_DIR}/env/bin/python" -c "import frappe" 2>/dev/null; then
	echo "Rebuilding the persisted bench Python virtual environment..."
	python -m venv --clear "${BENCH_DIR}/env"
	"${BENCH_DIR}/env/bin/python" -m pip install --upgrade pip
	"${BENCH_DIR}/env/bin/python" -m pip install --editable \
		"${BENCH_DIR}/apps/frappe"
	"${BENCH_DIR}/env/bin/python" -m pip install --editable \
		"${BENCH_DIR}/apps/payments"
	# LMS still pins the older Razorpay SDK while the current Payments app pins
	# v2. Install LMS itself without re-resolving that unrelated optional SDK.
	"${BENCH_DIR}/env/bin/python" -m pip install --no-deps --editable \
		"${BENCH_DIR}/apps/lms"
	"${BENCH_DIR}/env/bin/python" -m pip install \
		"websocket_client~=1.6.4" \
		"markdown~=3.5.1" \
		"beautifulsoup4>=4.12,<4.14" \
		"lxml~=6.0.2" \
		"cairocffi==1.5.1" \
		"fuzzywuzzy~=0.18.0"
fi

if ! cmp -s /workspace/lms/lms/lms/learning_experience.py "${BENCH_DIR}/apps/lms/lms/lms/learning_experience.py" ||
	! cmp -s /workspace/lms/lms/install.py "${BENCH_DIR}/apps/lms/lms/install.py" ||
	! cmp -s /workspace/lms/lms/lms/access.py "${BENCH_DIR}/apps/lms/lms/lms/access.py" ||
	! cmp -s /workspace/lms/lms/lms/cms.py "${BENCH_DIR}/apps/lms/lms/lms/cms.py" ||
	! diff -qr /workspace/lms/lms/public/cms "${BENCH_DIR}/apps/lms/lms/public/cms" >/dev/null 2>&1 ||
	! diff -qr /workspace/lms/frontend/src "${BENCH_DIR}/apps/lms/frontend/src" >/dev/null 2>&1 ||
	! cmp -s /workspace/lms/frontend/index.html "${BENCH_DIR}/apps/lms/frontend/index.html" ||
	! cmp -s /workspace/lms/lms/lms/doctype/lms_assignment_submission/lms_assignment_submission.py "${BENCH_DIR}/apps/lms/lms/lms/doctype/lms_assignment_submission/lms_assignment_submission.py" ||
	! cmp -s /workspace/lms/lms/www/admin-studio.html "${BENCH_DIR}/apps/lms/lms/www/admin-studio.html" ||
	! cmp -s /workspace/lms/lms/www/admin_studio.py "${BENCH_DIR}/apps/lms/lms/www/admin_studio.py" ||
	! cmp -s /workspace/lms/lms/www/admin_login.py "${BENCH_DIR}/apps/lms/lms/www/admin_login.py" ||
	! cmp -s /workspace/lms/lms/www/admin-login.html "${BENCH_DIR}/apps/lms/lms/www/admin-login.html" ||
	! cmp -s /workspace/lms/lms/www/_lms.py "${BENCH_DIR}/apps/lms/lms/www/_lms.py" ||
	! cmp -s /workspace/lms/lms/lms/portals.py "${BENCH_DIR}/apps/lms/lms/lms/portals.py" ||
	! cmp -s /workspace/lms/lms/www/student_preview.py "${BENCH_DIR}/apps/lms/lms/www/student_preview.py" ||
	! cmp -s /workspace/lms/lms/www/student-preview.html "${BENCH_DIR}/apps/lms/lms/www/student-preview.html" ||
	! cmp -s /workspace/lms/lms/www/student.py "${BENCH_DIR}/apps/lms/lms/www/student.py" ||
	! cmp -s /workspace/lms/lms/www/student.html "${BENCH_DIR}/apps/lms/lms/www/student.html" ||
	! cmp -s /workspace/lms/frontend/src/stores/user.js "${BENCH_DIR}/apps/lms/frontend/src/stores/user.js" ||
	! cmp -s /workspace/lms/lms/lms/admin_panel.py "${BENCH_DIR}/apps/lms/lms/lms/admin_panel.py" ||
	! cmp -s /workspace/lms/lms/lms/admin_panel_data.py "${BENCH_DIR}/apps/lms/lms/lms/admin_panel_data.py" ||
	! cmp -s /workspace/lms/lms/lms/admin_content.py "${BENCH_DIR}/apps/lms/lms/lms/admin_content.py" ||
	! cmp -s /workspace/lms/lms/lms/admin_management.py "${BENCH_DIR}/apps/lms/lms/lms/admin_management.py" ||
	! diff -qr /workspace/lms/lms/lms/doctype/lms_admin_panel_record "${BENCH_DIR}/apps/lms/lms/lms/doctype/lms_admin_panel_record" >/dev/null 2>&1 ||
	! diff -qr /workspace/lms/lms/public/admin-panel "${BENCH_DIR}/apps/lms/lms/public/admin-panel" >/dev/null 2>&1 ||
	! cmp -s /workspace/lms/frontend/src/pages/AdminStudio.vue "${BENCH_DIR}/apps/lms/frontend/src/pages/AdminStudio.vue" ||
	! cmp -s /workspace/lms/frontend/src/pages/Courses/CourseDetail.vue "${BENCH_DIR}/apps/lms/frontend/src/pages/Courses/CourseDetail.vue" ||
	! cmp -s /workspace/lms/frontend/src/pages/Courses/CourseOverview.vue "${BENCH_DIR}/apps/lms/frontend/src/pages/Courses/CourseOverview.vue" ||
	! cmp -s /workspace/lms/frontend/src/pages/Courses/EnrolledCourseOverview.vue "${BENCH_DIR}/apps/lms/frontend/src/pages/Courses/EnrolledCourseOverview.vue" ||
	! cmp -s /workspace/lms/frontend/src/pages/Courses/CourseContentList.vue "${BENCH_DIR}/apps/lms/frontend/src/pages/Courses/CourseContentList.vue" ||
	! cmp -s /workspace/lms/frontend/src/pages/Lesson.vue "${BENCH_DIR}/apps/lms/frontend/src/pages/Lesson.vue" ||
	! cmp -s /workspace/lms/frontend/src/pages/Home/LearningSpace.vue "${BENCH_DIR}/apps/lms/frontend/src/pages/Home/LearningSpace.vue" ||
	! cmp -s /workspace/lms/frontend/src/components/CourseLearningSidebar.vue "${BENCH_DIR}/apps/lms/frontend/src/components/CourseLearningSidebar.vue" ||
	! cmp -s /workspace/lms/frontend/src/components/Home/LearningCommunity.vue "${BENCH_DIR}/apps/lms/frontend/src/components/Home/LearningCommunity.vue" ||
	! cmp -s /workspace/lms/frontend/src/components/Discussions.vue "${BENCH_DIR}/apps/lms/frontend/src/components/Discussions.vue" ||
	! cmp -s /workspace/lms/frontend/src/components/LessonYouTubeVideo.vue "${BENCH_DIR}/apps/lms/frontend/src/components/LessonYouTubeVideo.vue" ||
	! cmp -s /workspace/lms/frontend/src/pages/LessonForm.vue "${BENCH_DIR}/apps/lms/frontend/src/pages/LessonForm.vue" ||
	! cmp -s /workspace/lms/frontend/src/utils/assignment.js "${BENCH_DIR}/apps/lms/frontend/src/utils/assignment.js" ||
	! cmp -s /workspace/lms/frontend/src/utils/notebook.js "${BENCH_DIR}/apps/lms/frontend/src/utils/notebook.js" ||
	! cmp -s /workspace/lms/frontend/src/styles/notebook.css "${BENCH_DIR}/apps/lms/frontend/src/styles/notebook.css" ||
	! cmp -s /workspace/lms/frontend/src/utils/upload.js "${BENCH_DIR}/apps/lms/frontend/src/utils/upload.js" ||
	! cmp -s /workspace/lms/frontend/src/components/BlockEditor.vue "${BENCH_DIR}/apps/lms/frontend/src/components/BlockEditor.vue" ||
	! cmp -s /workspace/lms/frontend/src/components/UploadPlugin.vue "${BENCH_DIR}/apps/lms/frontend/src/components/UploadPlugin.vue" ||
	! cmp -s /workspace/lms/frontend/src/components/LessonTaskEditor.vue "${BENCH_DIR}/apps/lms/frontend/src/components/LessonTaskEditor.vue" ||
	! cmp -s /workspace/lms/frontend/src/utils/video.ts "${BENCH_DIR}/apps/lms/frontend/src/utils/video.ts" ||
	! cmp -s /workspace/lms/lms/lms/doctype/course_lesson/course_lesson.json "${BENCH_DIR}/apps/lms/lms/lms/doctype/course_lesson/course_lesson.json" ||
	! cmp -s /workspace/lms/lms/lms/doctype/course_lesson/course_lesson.py "${BENCH_DIR}/apps/lms/lms/lms/doctype/course_lesson/course_lesson.py" ||
	! cmp -s /workspace/lms/frontend/src/pages/Courses/CourseOverviewSection.vue "${BENCH_DIR}/apps/lms/frontend/src/pages/Courses/CourseOverviewSection.vue" ||
	! cmp -s /workspace/lms/lms/lms/doctype/lms_course/lms_course.py "${BENCH_DIR}/apps/lms/lms/lms/doctype/lms_course/lms_course.py" ||
	! cmp -s /workspace/lms/frontend/src/components/CourseCardOverlay.vue "${BENCH_DIR}/apps/lms/frontend/src/components/CourseCardOverlay.vue" ||
	! diff -qr /workspace/lms/lms/public/course-overview "${BENCH_DIR}/apps/lms/lms/public/course-overview" >/dev/null 2>&1 ||
	! diff -qr /workspace/lms/lms/public/course-card "${BENCH_DIR}/apps/lms/lms/public/course-card" >/dev/null 2>&1 ||
	! cmp -s /workspace/lms/frontend/src/App.vue "${BENCH_DIR}/apps/lms/frontend/src/App.vue" ||
	! cmp -s /workspace/lms/lms/lms/doctype/lms_course/lms_course.json "${BENCH_DIR}/apps/lms/lms/lms/doctype/lms_course/lms_course.json" ||
	! cmp -s /workspace/lms/lms/patches.txt "${BENCH_DIR}/apps/lms/lms/patches.txt" ||
	! cmp -s /workspace/lms/lms/lms/utils.py "${BENCH_DIR}/apps/lms/lms/lms/utils.py" ||
	! cmp -s /workspace/lms/frontend/src/components/Home/CatalogCourseCard.vue "${BENCH_DIR}/apps/lms/frontend/src/components/Home/CatalogCourseCard.vue" ||
	! cmp -s /workspace/lms/frontend/src/types/api.ts "${BENCH_DIR}/apps/lms/frontend/src/types/api.ts" ||
	! cmp -s /workspace/lms/lms/public/images/course-threat-detector.png "${BENCH_DIR}/apps/lms/lms/public/images/course-threat-detector.png" ||
	! cmp -s /workspace/lms/lms/lms/news.py "${BENCH_DIR}/apps/lms/lms/lms/news.py" ||
	! cmp -s /workspace/lms/lms/lms/doctype/lms_news_event/lms_news_event.json "${BENCH_DIR}/apps/lms/lms/lms/doctype/lms_news_event/lms_news_event.json" ||
	! cmp -s /workspace/lms/lms/lms/doctype/lms_news_event/lms_news_event.py "${BENCH_DIR}/apps/lms/lms/lms/doctype/lms_news_event/lms_news_event.py" ||
	! diff -qr /workspace/lms/lms/public/news "${BENCH_DIR}/apps/lms/lms/public/news" >/dev/null 2>&1 ||
	! cmp -s /workspace/lms/frontend/src/pages/Roadmap.vue "${BENCH_DIR}/apps/lms/frontend/src/pages/Roadmap.vue" ||
	! cmp -s /workspace/lms/lms/lms/roadmap_defaults.json "${BENCH_DIR}/apps/lms/lms/lms/roadmap_defaults.json" ||
	! cmp -s /workspace/lms/lms/lms/roadmap.py "${BENCH_DIR}/apps/lms/lms/lms/roadmap.py" ||
	! diff -qr /workspace/lms/lms/public/roadmap "${BENCH_DIR}/apps/lms/lms/public/roadmap" >/dev/null 2>&1 ||
	! cmp -s /workspace/lms/frontend/src/pages/BlogCategory.vue "${BENCH_DIR}/apps/lms/frontend/src/pages/BlogCategory.vue" ||
	! cmp -s /workspace/lms/frontend/src/components/Home/BlogPostCard.vue "${BENCH_DIR}/apps/lms/frontend/src/components/Home/BlogPostCard.vue" ||
	! cmp -s /workspace/lms/frontend/src/components/Home/PromoCard.vue "${BENCH_DIR}/apps/lms/frontend/src/components/Home/PromoCard.vue" ||
	! cmp -s /workspace/lms/frontend/src/components/Home/BlogCover.vue "${BENCH_DIR}/apps/lms/frontend/src/components/Home/BlogCover.vue" ||
	! cmp -s /workspace/lms/frontend/src/components/Home/BlogSections.vue "${BENCH_DIR}/apps/lms/frontend/src/components/Home/BlogSections.vue" ||
	! cmp -s /workspace/lms/frontend/src/utils/blog.js "${BENCH_DIR}/apps/lms/frontend/src/utils/blog.js" ||
	! cmp -s /workspace/lms/frontend/src/pages/NewsEvents.vue "${BENCH_DIR}/apps/lms/frontend/src/pages/NewsEvents.vue" ||
	! cmp -s /workspace/lms/frontend/src/pages/NewsEventDetail.vue "${BENCH_DIR}/apps/lms/frontend/src/pages/NewsEventDetail.vue" ||
	! cmp -s /workspace/lms/frontend/src/components/Home/NewsEventCard.vue "${BENCH_DIR}/apps/lms/frontend/src/components/Home/NewsEventCard.vue" ||
	! cmp -s /workspace/lms/frontend/src/components/Home/NewsEventSection.vue "${BENCH_DIR}/apps/lms/frontend/src/components/Home/NewsEventSection.vue" ||
	! cmp -s /workspace/lms/lms/lms/participant_dashboard.py "${BENCH_DIR}/apps/lms/lms/lms/participant_dashboard.py" ||
	! cmp -s /workspace/lms/lms/lms/participant_notifications.py "${BENCH_DIR}/apps/lms/lms/lms/participant_notifications.py" ||
	! cmp -s /workspace/lms/lms/lms/doctype/lms_enrollment/lms_enrollment.py "${BENCH_DIR}/apps/lms/lms/lms/doctype/lms_enrollment/lms_enrollment.py" ||
	! cmp -s /workspace/lms/lms/lms/doctype/lms_certificate/lms_certificate.py "${BENCH_DIR}/apps/lms/lms/lms/doctype/lms_certificate/lms_certificate.py" ||
	! cmp -s /workspace/lms/frontend/src/pages/Home/ParticipantCertificates.vue "${BENCH_DIR}/apps/lms/frontend/src/pages/Home/ParticipantCertificates.vue" ||
	! cmp -s /workspace/lms/frontend/src/components/Notifications/NotificationPanel.vue "${BENCH_DIR}/apps/lms/frontend/src/components/Notifications/NotificationPanel.vue" ||
	! diff -qr /workspace/lms/lms/public/certificates "${BENCH_DIR}/apps/lms/lms/public/certificates" >/dev/null 2>&1 ||
	! cmp -s /workspace/lms/frontend/src/utils/index.js "${BENCH_DIR}/apps/lms/frontend/src/utils/index.js" ||
	! cmp -s /workspace/lms/frontend/src/pages/Home/ParticipantDashboard.vue "${BENCH_DIR}/apps/lms/frontend/src/pages/Home/ParticipantDashboard.vue" ||
	! cmp -s /workspace/lms/frontend/src/components/Home/DashboardFooter.vue "${BENCH_DIR}/apps/lms/frontend/src/components/Home/DashboardFooter.vue" ||
	! cmp -s /workspace/lms/frontend/src/components/Home/DashboardCourseCard.vue "${BENCH_DIR}/apps/lms/frontend/src/components/Home/DashboardCourseCard.vue" ||
	! cmp -s /workspace/lms/frontend/src/utils/dashboardPeriod.js "${BENCH_DIR}/apps/lms/frontend/src/utils/dashboardPeriod.js" ||
	! diff -qr /workspace/lms/lms/public/dashboard "${BENCH_DIR}/apps/lms/lms/public/dashboard" >/dev/null 2>&1 ||
	! cmp -s /workspace/lms/lms/lms/midtrans.py "${BENCH_DIR}/apps/lms/lms/lms/midtrans.py" ||
	! cmp -s /workspace/lms/lms/lms/gdcpay.py "${BENCH_DIR}/apps/lms/lms/lms/gdcpay.py" ||
	! cmp -s /workspace/lms/lms/lms/api.py "${BENCH_DIR}/apps/lms/lms/lms/api.py" ||
	! cmp -s /workspace/lms/lms/lms/payments.py "${BENCH_DIR}/apps/lms/lms/lms/payments.py" ||
	! cmp -s /workspace/lms/lms/lms/doctype/lms_payment/lms_payment.json "${BENCH_DIR}/apps/lms/lms/lms/doctype/lms_payment/lms_payment.json" ||
	! cmp -s /workspace/lms/lms/lms/user.py "${BENCH_DIR}/apps/lms/lms/lms/user.py" ||
	! cmp -s /workspace/lms/frontend/package.json "${BENCH_DIR}/apps/lms/frontend/package.json" ||
	! cmp -s /workspace/lms/frontend/yarn.lock "${BENCH_DIR}/apps/lms/frontend/yarn.lock" ||
	! cmp -s /workspace/lms/frontend/src/router.js "${BENCH_DIR}/apps/lms/frontend/src/router.js" ||
	! cmp -s /workspace/lms/frontend/src/pages/Billing.vue "${BENCH_DIR}/apps/lms/frontend/src/pages/Billing.vue" ||
	! cmp -s /workspace/lms/frontend/src/pages/Courses/Courses.vue "${BENCH_DIR}/apps/lms/frontend/src/pages/Courses/Courses.vue" ||
	! cmp -s /workspace/lms/frontend/src/components/Layouts/DesktopLayout.vue "${BENCH_DIR}/apps/lms/frontend/src/components/Layouts/DesktopLayout.vue" ||
	! cmp -s /workspace/lms/frontend/src/components/Layouts/MobileLayout.vue "${BENCH_DIR}/apps/lms/frontend/src/components/Layouts/MobileLayout.vue" ||
	! cmp -s /workspace/lms/frontend/src/components/Home/HomeTopNav.vue "${BENCH_DIR}/apps/lms/frontend/src/components/Home/HomeTopNav.vue" ||
	! cmp -s /workspace/lms/frontend/src/components/Home/PublicLanding.vue "${BENCH_DIR}/apps/lms/frontend/src/components/Home/PublicLanding.vue" ||
	! cmp -s /workspace/lms/frontend/src/components/Home/ParticipantSignupModal.vue "${BENCH_DIR}/apps/lms/frontend/src/components/Home/ParticipantSignupModal.vue" ||
	! diff -qr /workspace/lms/lms/public/landing "${BENCH_DIR}/apps/lms/lms/public/landing" >/dev/null 2>&1 ||
	! cmp -s /workspace/lms/frontend/src/components/Home/HomeFooter.vue "${BENCH_DIR}/apps/lms/frontend/src/components/Home/HomeFooter.vue" ||
	! cmp -s /workspace/lms/frontend/src/components/Home/HomeFaq.vue "${BENCH_DIR}/apps/lms/frontend/src/components/Home/HomeFaq.vue" ||
	! cmp -s /workspace/lms/frontend/src/index.css "${BENCH_DIR}/apps/lms/frontend/src/index.css" ||
	! cmp -s /workspace/lms/frontend/src/pages/GDCPayCheckout.vue "${BENCH_DIR}/apps/lms/frontend/src/pages/GDCPayCheckout.vue" ||
	! cmp -s /workspace/lms/frontend/src/components/Controls/Uploader.vue "${BENCH_DIR}/apps/lms/frontend/src/components/Controls/Uploader.vue" ||
	! cmp -s /workspace/lms/frontend/src/pages/Courses/CourseThumbnailField.vue "${BENCH_DIR}/apps/lms/frontend/src/pages/Courses/CourseThumbnailField.vue" ||
	! cmp -s /workspace/lms/lms/templates/signup-form.html "${BENCH_DIR}/apps/lms/lms/templates/signup-form.html" ||
	! cmp -s /workspace/lms/lms/www/tramaverse_home.py "${BENCH_DIR}/apps/lms/lms/www/tramaverse_home.py" ||
	! cmp -s /workspace/lms/lms/www/tramaverse_home.html "${BENCH_DIR}/apps/lms/lms/www/tramaverse_home.html" ||
	! cmp -s /workspace/lms/lms/public/css/style.css "${BENCH_DIR}/apps/lms/lms/public/css/style.css" ||
	! cmp -s /workspace/lms/lms/public/images/tramaverse-logo.png "${BENCH_DIR}/apps/lms/lms/public/images/tramaverse-logo.png"; then
	echo "Updating TRAMAVERSE login branding..."
	mkdir -p "${BENCH_DIR}/apps/lms/lms/public/images"
	cp /workspace/lms/lms/lms/learning_experience.py "${BENCH_DIR}/apps/lms/lms/lms/learning_experience.py"
	mkdir -p "${BENCH_DIR}/apps/lms/lms/templates"
	mkdir -p "${BENCH_DIR}/apps/lms/lms/www"
	cp /workspace/lms/lms/install.py "${BENCH_DIR}/apps/lms/lms/install.py"
	cp /workspace/lms/lms/www/admin_studio.py /workspace/lms/lms/www/admin-studio.html "${BENCH_DIR}/apps/lms/lms/www/"
	cp /workspace/lms/lms/www/admin_login.py /workspace/lms/lms/www/admin-login.html "${BENCH_DIR}/apps/lms/lms/www/"
	cp /workspace/lms/lms/www/_lms.py /workspace/lms/lms/www/student.py /workspace/lms/lms/www/student.html /workspace/lms/lms/www/student_preview.py /workspace/lms/lms/www/student-preview.html "${BENCH_DIR}/apps/lms/lms/www/"
	cp /workspace/lms/lms/lms/portals.py "${BENCH_DIR}/apps/lms/lms/lms/portals.py"
	cp /workspace/lms/frontend/src/stores/user.js "${BENCH_DIR}/apps/lms/frontend/src/stores/user.js"
	cp /workspace/lms/lms/lms/admin_panel.py /workspace/lms/lms/lms/admin_panel_data.py "${BENCH_DIR}/apps/lms/lms/lms/"
	cp /workspace/lms/lms/lms/admin_content.py "${BENCH_DIR}/apps/lms/lms/lms/admin_content.py"
	cp /workspace/lms/lms/lms/admin_management.py "${BENCH_DIR}/apps/lms/lms/lms/admin_management.py"
	cp -r /workspace/lms/lms/lms/doctype/lms_admin_panel_record "${BENCH_DIR}/apps/lms/lms/lms/doctype/"
	cp -r /workspace/lms/lms/public/admin-panel "${BENCH_DIR}/apps/lms/lms/public/"
	cp /workspace/lms/frontend/src/pages/AdminStudio.vue "${BENCH_DIR}/apps/lms/frontend/src/pages/"
	cp /workspace/lms/frontend/src/pages/Courses/CourseDetail.vue /workspace/lms/frontend/src/pages/Courses/CourseOverview.vue "${BENCH_DIR}/apps/lms/frontend/src/pages/Courses/"
	cp /workspace/lms/frontend/src/pages/Courses/EnrolledCourseOverview.vue "${BENCH_DIR}/apps/lms/frontend/src/pages/Courses/"
	cp /workspace/lms/frontend/src/pages/Courses/CourseContentList.vue "${BENCH_DIR}/apps/lms/frontend/src/pages/Courses/"
	cp /workspace/lms/frontend/src/pages/Lesson.vue "${BENCH_DIR}/apps/lms/frontend/src/pages/"
	cp /workspace/lms/frontend/src/pages/Home/LearningSpace.vue "${BENCH_DIR}/apps/lms/frontend/src/pages/Home/"
	cp /workspace/lms/frontend/src/components/CourseLearningSidebar.vue "${BENCH_DIR}/apps/lms/frontend/src/components/"
	cp /workspace/lms/frontend/src/components/Home/LearningCommunity.vue "${BENCH_DIR}/apps/lms/frontend/src/components/Home/"
	cp /workspace/lms/frontend/src/components/Discussions.vue "${BENCH_DIR}/apps/lms/frontend/src/components/"
	cp /workspace/lms/frontend/src/components/LessonYouTubeVideo.vue "${BENCH_DIR}/apps/lms/frontend/src/components/"
	cp /workspace/lms/frontend/src/pages/LessonForm.vue "${BENCH_DIR}/apps/lms/frontend/src/pages/"
	cp /workspace/lms/frontend/src/utils/assignment.js /workspace/lms/frontend/src/utils/notebook.js /workspace/lms/frontend/src/utils/upload.js "${BENCH_DIR}/apps/lms/frontend/src/utils/"
	cp /workspace/lms/frontend/src/styles/notebook.css "${BENCH_DIR}/apps/lms/frontend/src/styles/"
	cp /workspace/lms/frontend/src/components/BlockEditor.vue /workspace/lms/frontend/src/components/UploadPlugin.vue /workspace/lms/frontend/src/components/LessonTaskEditor.vue "${BENCH_DIR}/apps/lms/frontend/src/components/"
	cp /workspace/lms/frontend/src/utils/video.ts "${BENCH_DIR}/apps/lms/frontend/src/utils/"
	cp /workspace/lms/lms/lms/doctype/course_lesson/course_lesson.json /workspace/lms/lms/lms/doctype/course_lesson/course_lesson.py "${BENCH_DIR}/apps/lms/lms/lms/doctype/course_lesson/"
	cp /workspace/lms/frontend/src/pages/Courses/CourseOverviewSection.vue "${BENCH_DIR}/apps/lms/frontend/src/pages/Courses/"
	cp /workspace/lms/lms/lms/doctype/lms_course/lms_course.py "${BENCH_DIR}/apps/lms/lms/lms/doctype/lms_course/"
	cp /workspace/lms/frontend/src/components/CourseCardOverlay.vue "${BENCH_DIR}/apps/lms/frontend/src/components/CourseCardOverlay.vue"
	mkdir -p "${BENCH_DIR}/apps/lms/lms/public/course-overview"
	cp -a /workspace/lms/lms/public/course-overview/. "${BENCH_DIR}/apps/lms/lms/public/course-overview/"
	mkdir -p "${BENCH_DIR}/apps/lms/lms/public/course-card"
	cp -a /workspace/lms/lms/public/course-card/. "${BENCH_DIR}/apps/lms/lms/public/course-card/"
	cp /workspace/lms/frontend/src/App.vue "${BENCH_DIR}/apps/lms/frontend/src/App.vue"
	cp /workspace/lms/lms/lms/doctype/lms_course/lms_course.json "${BENCH_DIR}/apps/lms/lms/lms/doctype/lms_course/lms_course.json"
	cp /workspace/lms/lms/patches.txt "${BENCH_DIR}/apps/lms/lms/patches.txt"
	cp /workspace/lms/lms/patches/v2_0/set_reference_course_original_price.py "${BENCH_DIR}/apps/lms/lms/patches/v2_0/set_reference_course_original_price.py"
	cp /workspace/lms/lms/lms/utils.py "${BENCH_DIR}/apps/lms/lms/lms/utils.py"
	mkdir -p "${BENCH_DIR}/apps/lms/frontend/src/components/Home" "${BENCH_DIR}/apps/lms/frontend/src/types"
	cp /workspace/lms/frontend/src/components/Home/CatalogCourseCard.vue "${BENCH_DIR}/apps/lms/frontend/src/components/Home/CatalogCourseCard.vue"
	cp /workspace/lms/frontend/src/types/api.ts "${BENCH_DIR}/apps/lms/frontend/src/types/api.ts"
	cp /workspace/lms/lms/public/images/course-threat-detector.png "${BENCH_DIR}/apps/lms/lms/public/images/course-threat-detector.png"
	cp /workspace/lms/lms/lms/news.py "${BENCH_DIR}/apps/lms/lms/lms/news.py"
	mkdir -p "${BENCH_DIR}/apps/lms/lms/lms/doctype/lms_news_event" "${BENCH_DIR}/apps/lms/lms/public/news" "${BENCH_DIR}/apps/lms/frontend/src/components/Home"
	cp -a /workspace/lms/lms/lms/doctype/lms_news_event/. "${BENCH_DIR}/apps/lms/lms/lms/doctype/lms_news_event/"
	cp -a /workspace/lms/lms/public/news/. "${BENCH_DIR}/apps/lms/lms/public/news/"
	cp /workspace/lms/frontend/src/pages/Roadmap.vue "${BENCH_DIR}/apps/lms/frontend/src/pages/Roadmap.vue"
	cp /workspace/lms/lms/lms/roadmap_defaults.json "${BENCH_DIR}/apps/lms/lms/lms/roadmap_defaults.json"
	cp /workspace/lms/lms/lms/roadmap.py "${BENCH_DIR}/apps/lms/lms/lms/roadmap.py"
	cp -a /workspace/lms/lms/public/roadmap "${BENCH_DIR}/apps/lms/lms/public/"
	cp /workspace/lms/frontend/src/pages/BlogCategory.vue "${BENCH_DIR}/apps/lms/frontend/src/pages/BlogCategory.vue"
	cp /workspace/lms/frontend/src/components/Home/BlogPostCard.vue "${BENCH_DIR}/apps/lms/frontend/src/components/Home/BlogPostCard.vue"
	cp /workspace/lms/frontend/src/components/Home/PromoCard.vue "${BENCH_DIR}/apps/lms/frontend/src/components/Home/PromoCard.vue"
	cp /workspace/lms/frontend/src/components/Home/BlogCover.vue "${BENCH_DIR}/apps/lms/frontend/src/components/Home/BlogCover.vue"
	cp /workspace/lms/frontend/src/components/Home/BlogSections.vue "${BENCH_DIR}/apps/lms/frontend/src/components/Home/BlogSections.vue"
	cp /workspace/lms/frontend/src/utils/blog.js "${BENCH_DIR}/apps/lms/frontend/src/utils/blog.js"
	cp /workspace/lms/frontend/src/pages/NewsEvents.vue "${BENCH_DIR}/apps/lms/frontend/src/pages/NewsEvents.vue"
	cp /workspace/lms/frontend/src/pages/NewsEventDetail.vue "${BENCH_DIR}/apps/lms/frontend/src/pages/NewsEventDetail.vue"
	cp /workspace/lms/frontend/src/components/Home/NewsEventCard.vue "${BENCH_DIR}/apps/lms/frontend/src/components/Home/NewsEventCard.vue"
	cp /workspace/lms/frontend/src/components/Home/NewsEventSection.vue "${BENCH_DIR}/apps/lms/frontend/src/components/Home/NewsEventSection.vue"
	cp /workspace/lms/lms/lms/participant_dashboard.py "${BENCH_DIR}/apps/lms/lms/lms/participant_dashboard.py"
	cp /workspace/lms/lms/lms/participant_notifications.py "${BENCH_DIR}/apps/lms/lms/lms/participant_notifications.py"
	cp /workspace/lms/lms/lms/doctype/lms_enrollment/lms_enrollment.py "${BENCH_DIR}/apps/lms/lms/lms/doctype/lms_enrollment/lms_enrollment.py"
	cp /workspace/lms/lms/lms/doctype/lms_certificate/lms_certificate.py "${BENCH_DIR}/apps/lms/lms/lms/doctype/lms_certificate/lms_certificate.py"
	cp /workspace/lms/frontend/src/pages/Home/ParticipantCertificates.vue "${BENCH_DIR}/apps/lms/frontend/src/pages/Home/ParticipantCertificates.vue"
	cp /workspace/lms/frontend/src/components/Notifications/NotificationPanel.vue "${BENCH_DIR}/apps/lms/frontend/src/components/Notifications/NotificationPanel.vue"
	mkdir -p "${BENCH_DIR}/apps/lms/lms/public/certificates"
	cp -a /workspace/lms/lms/public/certificates/. "${BENCH_DIR}/apps/lms/lms/public/certificates/"
	cp /workspace/lms/frontend/src/utils/index.js "${BENCH_DIR}/apps/lms/frontend/src/utils/index.js"
	mkdir -p "${BENCH_DIR}/apps/lms/frontend/src/pages/Home" "${BENCH_DIR}/apps/lms/frontend/src/components/Home"
	cp /workspace/lms/frontend/src/pages/Home/ParticipantDashboard.vue "${BENCH_DIR}/apps/lms/frontend/src/pages/Home/ParticipantDashboard.vue"
	cp /workspace/lms/frontend/src/components/Home/DashboardFooter.vue "${BENCH_DIR}/apps/lms/frontend/src/components/Home/DashboardFooter.vue"
	cp /workspace/lms/frontend/src/components/Home/DashboardCourseCard.vue "${BENCH_DIR}/apps/lms/frontend/src/components/Home/DashboardCourseCard.vue"
	cp /workspace/lms/frontend/src/utils/dashboardPeriod.js "${BENCH_DIR}/apps/lms/frontend/src/utils/dashboardPeriod.js"
	mkdir -p "${BENCH_DIR}/apps/lms/lms/public/dashboard"
	cp -a /workspace/lms/lms/public/dashboard/. "${BENCH_DIR}/apps/lms/lms/public/dashboard/"
	cp /workspace/lms/lms/lms/midtrans.py "${BENCH_DIR}/apps/lms/lms/lms/midtrans.py"
	cp /workspace/lms/lms/lms/gdcpay.py "${BENCH_DIR}/apps/lms/lms/lms/gdcpay.py"
	cp /workspace/lms/lms/lms/api.py "${BENCH_DIR}/apps/lms/lms/lms/api.py"
	cp /workspace/lms/lms/lms/payments.py "${BENCH_DIR}/apps/lms/lms/lms/payments.py"
	cp /workspace/lms/lms/lms/doctype/lms_payment/lms_payment.json \
		"${BENCH_DIR}/apps/lms/lms/lms/doctype/lms_payment/lms_payment.json"
	cp /workspace/lms/lms/lms/user.py "${BENCH_DIR}/apps/lms/lms/lms/user.py"
	cp /workspace/lms/frontend/package.json "${BENCH_DIR}/apps/lms/frontend/package.json"
	cp /workspace/lms/frontend/yarn.lock "${BENCH_DIR}/apps/lms/frontend/yarn.lock"
	cp /workspace/lms/frontend/src/router.js "${BENCH_DIR}/apps/lms/frontend/src/router.js"
	cp /workspace/lms/frontend/src/pages/Billing.vue \
		"${BENCH_DIR}/apps/lms/frontend/src/pages/Billing.vue"
	mkdir -p "${BENCH_DIR}/apps/lms/frontend/src/components/Controls"
	mkdir -p "${BENCH_DIR}/apps/lms/frontend/src/components/Home"
	mkdir -p "${BENCH_DIR}/apps/lms/frontend/src/components/Layouts"
	mkdir -p "${BENCH_DIR}/apps/lms/frontend/src/pages/Courses"
	cp /workspace/lms/frontend/src/pages/Courses/Courses.vue \
		"${BENCH_DIR}/apps/lms/frontend/src/pages/Courses/Courses.vue"
	cp /workspace/lms/frontend/src/components/Layouts/DesktopLayout.vue \
		"${BENCH_DIR}/apps/lms/frontend/src/components/Layouts/DesktopLayout.vue"
	cp /workspace/lms/frontend/src/components/Layouts/MobileLayout.vue \
		"${BENCH_DIR}/apps/lms/frontend/src/components/Layouts/MobileLayout.vue"
	cp /workspace/lms/frontend/src/components/Home/HomeTopNav.vue \
		"${BENCH_DIR}/apps/lms/frontend/src/components/Home/HomeTopNav.vue"
	cp /workspace/lms/frontend/src/components/Home/PublicLanding.vue \
		"${BENCH_DIR}/apps/lms/frontend/src/components/Home/PublicLanding.vue"
	cp /workspace/lms/frontend/src/components/Home/ParticipantSignupModal.vue \
		"${BENCH_DIR}/apps/lms/frontend/src/components/Home/ParticipantSignupModal.vue"
	mkdir -p "${BENCH_DIR}/apps/lms/lms/public/landing"
	cp -a /workspace/lms/lms/public/landing/. "${BENCH_DIR}/apps/lms/lms/public/landing/"
	cp /workspace/lms/frontend/src/components/Home/HomeFooter.vue \
		"${BENCH_DIR}/apps/lms/frontend/src/components/Home/HomeFooter.vue"
	cp /workspace/lms/frontend/src/components/Home/HomeFaq.vue "${BENCH_DIR}/apps/lms/frontend/src/components/Home/HomeFaq.vue"
	cp /workspace/lms/frontend/src/index.css \
		"${BENCH_DIR}/apps/lms/frontend/src/index.css"
	cp /workspace/lms/frontend/src/pages/GDCPayCheckout.vue \
		"${BENCH_DIR}/apps/lms/frontend/src/pages/GDCPayCheckout.vue"
	cp /workspace/lms/frontend/src/components/Controls/Uploader.vue \
		"${BENCH_DIR}/apps/lms/frontend/src/components/Controls/Uploader.vue"
	cp /workspace/lms/frontend/src/pages/Courses/CourseThumbnailField.vue \
		"${BENCH_DIR}/apps/lms/frontend/src/pages/Courses/CourseThumbnailField.vue"
	cp /workspace/lms/lms/templates/signup-form.html "${BENCH_DIR}/apps/lms/lms/templates/signup-form.html"
	cp /workspace/lms/lms/www/tramaverse_home.py "${BENCH_DIR}/apps/lms/lms/www/tramaverse_home.py"
	cp /workspace/lms/lms/www/tramaverse_home.html "${BENCH_DIR}/apps/lms/lms/www/tramaverse_home.html"
	cp /workspace/lms/lms/public/css/style.css "${BENCH_DIR}/apps/lms/lms/public/css/style.css"
	cp /workspace/lms/lms/public/images/tramaverse-logo.png \
		"${BENCH_DIR}/apps/lms/lms/public/images/tramaverse-logo.png"
	# Modular CMS/Admin source is additive; persistent site data is untouched.
	cp /workspace/lms/lms/www/sitemap.py /workspace/lms/lms/www/sitemap.xml "${BENCH_DIR}/apps/lms/lms/www/"
	cp /workspace/lms/lms/lms/doctype/lms_enrollment/lms_enrollment.json /workspace/lms/lms/lms/doctype/lms_enrollment/lms_enrollment.py "${BENCH_DIR}/apps/lms/lms/lms/doctype/lms_enrollment/"
	cp /workspace/lms/lms/lms/access.py /workspace/lms/lms/lms/cms.py /workspace/lms/lms/lms/admin_directory.py "${BENCH_DIR}/apps/lms/lms/lms/"
	cp /workspace/lms/lms/www/cms.py /workspace/lms/lms/www/cms.html /workspace/lms/lms/www/_lms.py "${BENCH_DIR}/apps/lms/lms/www/"
	cp /workspace/lms/lms/www/cms_login.py /workspace/lms/lms/www/cms-login.html /workspace/lms/lms/www/masuk.py /workspace/lms/lms/www/masuk.html /workspace/lms/lms/www/daftar.py /workspace/lms/lms/www/daftar.html "${BENCH_DIR}/apps/lms/lms/www/"
	cp /workspace/lms/lms/patches/v2_0/initialize_modular_admin.py "${BENCH_DIR}/apps/lms/lms/patches/v2_0/"
	cp -r /workspace/lms/lms/public/cms "${BENCH_DIR}/apps/lms/lms/public/"
	cp -r /workspace/lms/frontend/src/. "${BENCH_DIR}/apps/lms/frontend/src/"
	cp /workspace/lms/frontend/index.html "${BENCH_DIR}/apps/lms/frontend/index.html"
	cp /workspace/lms/lms/lms/doctype/lms_assignment_submission/lms_assignment_submission.py "${BENCH_DIR}/apps/lms/lms/lms/doctype/lms_assignment_submission/"
	(cd "${BENCH_DIR}/apps/lms/frontend" && yarn install --frozen-lockfile)
	bench build --app lms
fi

bench set-mariadb-host "${MYSQLHOST}"
bench set-config -g db_port "${MYSQLPORT}" -p
bench set-redis-cache-host "${REDIS_URL}"
bench set-redis-queue-host "${REDIS_URL}"
bench set-redis-socketio-host "${REDIS_URL}"
bench set-config -g serve_default_site True -p
bench set-config -g use_redis_auth True -p

sed -i '/redis/d' "${BENCH_DIR}/Procfile"
sed -i '/watch/d' "${BENCH_DIR}/Procfile"

if [ ! -f "${BENCH_DIR}/sites/${SITE_NAME}/.tramaverse-site-ready" ]; then
	echo "Creating site ${SITE_NAME}..."
	rm -rf "${BENCH_DIR}/sites/${SITE_NAME}"
	bench new-site "${SITE_NAME}" \
		--db-host "${MYSQLHOST}" \
		--db-port "${MYSQLPORT}" \
		--db-root-username "${MYSQLUSER}" \
		--db-root-password "${MYSQL_ROOT_PASSWORD}" \
		--admin-password "${ADMIN_PASSWORD}" \
		--mariadb-user-host-login-scope="%" \
		--no-mariadb-socket
	bench --site "${SITE_NAME}" install-app payments
	bench --site "${SITE_NAME}" install-app lms
	bench --site "${SITE_NAME}" set-config developer_mode 0
	touch "${BENCH_DIR}/sites/${SITE_NAME}/.tramaverse-site-ready"
fi

# Certificate rendering dependencies live in the persisted Python environment.
if ! "${BENCH_DIR}/env/bin/python" -c "import qrcode, pypdfium2, PIL" 2>/dev/null; then
	"${BENCH_DIR}/env/bin/pip" install 'qrcode>=7,<9' 'pypdfium2>=5,<6' 'Pillow>=10,<14'
fi
cp /workspace/lms/lms/lms/admin_certificates.py "${BENCH_DIR}/apps/lms/lms/lms/"
cp /workspace/lms/lms/lms/learning_path.py /workspace/lms/lms/lms/permissions.py "${BENCH_DIR}/apps/lms/lms/lms/"
cp /workspace/lms/lms/lms/learning_experience.py /workspace/lms/lms/lms/demo_quiz_questions.py /workspace/lms/lms/lms/lab_practice.py "${BENCH_DIR}/apps/lms/lms/lms/"
cp -r /workspace/lms/lms/public/quiz-experience "${BENCH_DIR}/apps/lms/lms/public/"
cp -r /workspace/lms/lms/public/lab-practice "${BENCH_DIR}/apps/lms/lms/public/"
cp -r /workspace/lms/lms/public/rank "${BENCH_DIR}/apps/lms/lms/public/"
cp /workspace/lms/lms/lms/participant_rank.py "${BENCH_DIR}/apps/lms/lms/lms/"
cp /workspace/lms/lms/lms/doctype/lms_certificate/lms_certificate.py "${BENCH_DIR}/apps/lms/lms/lms/doctype/lms_certificate/"
cp /workspace/lms/lms/lms/doctype/lms_assignment_submission/lms_assignment_submission.py "${BENCH_DIR}/apps/lms/lms/lms/doctype/lms_assignment_submission/"
cp /workspace/lms/lms/www/verify_certificate.py /workspace/lms/lms/www/verify-certificate.html "${BENCH_DIR}/apps/lms/lms/www/"

# Admin panel (Pesanan, Keuangan, Manajemen Admin & Hak Akses) always follows the
# workspace, including modules that are not part of the change detection above.
cp /workspace/lms/lms/hooks.py "${BENCH_DIR}/apps/lms/lms/hooks.py"
cp /workspace/lms/lms/lms/access.py /workspace/lms/lms/lms/admin_panel.py 	/workspace/lms/lms/lms/admin_sales.py /workspace/lms/lms/lms/admin_finance.py 	/workspace/lms/lms/lms/admin_roles.py /workspace/lms/lms/lms/admin_grading.py /workspace/lms/lms/lms/utils.py "${BENCH_DIR}/apps/lms/lms/lms/"
cp /workspace/lms/lms/lms/doctype/lms_quiz_submission/lms_quiz_submission.py "${BENCH_DIR}/apps/lms/lms/lms/doctype/lms_quiz_submission/"
cp -r /workspace/lms/lms/public/admin-panel "${BENCH_DIR}/apps/lms/lms/public/"
# Participant fixes: progress on "Selanjutnya", Indonesian UI, manual bank transfer checkout.
cp /workspace/lms/lms/lms/api.py /workspace/lms/lms/lms/payments.py /workspace/lms/lms/lms/manual_payment.py 	/workspace/lms/lms/lms/participant_dashboard.py /workspace/lms/lms/lms/participant_notifications.py "${BENCH_DIR}/apps/lms/lms/lms/"
cp /workspace/lms/lms/www/pembayaran_manual.py /workspace/lms/lms/www/pembayaran-manual.html "${BENCH_DIR}/apps/lms/lms/www/"
if ! cmp -s /workspace/lms/lms/locale/id.po "${BENCH_DIR}/apps/lms/lms/locale/id.po"; then
	cp /workspace/lms/lms/locale/id.po "${BENCH_DIR}/apps/lms/lms/locale/id.po"
	"${BENCH_DIR}/env/bin/python" -c "import frappe; from frappe.gettext.translate import compile_translations; compile_translations('lms', 'id', force=True, verbose=False)"
fi

bench --site "${SITE_NAME}" migrate
bench --site "${SITE_NAME}" execute lms.install.set_tramaverse_login_branding
bench --site "${SITE_NAME}" execute lms.install.configure_public_homepage
bench --site "${SITE_NAME}" execute lms.install.configure_indonesian_language
bench --site "${SITE_NAME}" execute lms.install.configure_indonesian_currency
bench --site "${SITE_NAME}" execute lms.install.configure_midtrans_gateway
bench --site "${SITE_NAME}" execute lms.install.configure_gdcpay_gateway
bench --site "${SITE_NAME}" execute lms.install.publish_course_thumbnails
bench --site "${SITE_NAME}" execute lms.install.seed_demo_content
bench --site "${SITE_NAME}" execute lms.install.complete_initial_setup
bench --site "${SITE_NAME}" clear-cache
bench use "${SITE_NAME}"

# Bind inside Docker; published ports are restricted to localhost by Compose.
sed -i 's/^web:.*/web: bench serve --host 0.0.0.0 --port 8000/' "${BENCH_DIR}/Procfile"
exec bench start
