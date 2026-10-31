#!/usr/bin/env bash
set -Eeuo pipefail

STORAGE_DIR="/home/frappe/storage"
BENCH_DIR="${STORAGE_DIR}/frappe-bench"
SITE_NAME="${SITE_NAME:-frontend}"

if [ "$(id -u)" -eq 0 ]; then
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

if ! cmp -s /workspace/lms/lms/install.py "${BENCH_DIR}/apps/lms/lms/install.py" ||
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
	! cmp -s /workspace/lms/frontend/src/components/Home/HomeFooter.vue "${BENCH_DIR}/apps/lms/frontend/src/components/Home/HomeFooter.vue" ||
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
	mkdir -p "${BENCH_DIR}/apps/lms/lms/templates"
	mkdir -p "${BENCH_DIR}/apps/lms/lms/www"
	cp /workspace/lms/lms/install.py "${BENCH_DIR}/apps/lms/lms/install.py"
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
	cp /workspace/lms/frontend/src/components/Home/HomeFooter.vue \
		"${BENCH_DIR}/apps/lms/frontend/src/components/Home/HomeFooter.vue"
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

exec bench start
