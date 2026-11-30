# Audit TRAMAVERSE LMS — 19 November 2026

## Baseline dan aturan perubahan
Implementasi bertahap pada repository Frappe Learning existing. Tidak ada reset database, pembuatan ulang proyek, perubahan logo/maskot, deployment, atau pengiriman undangan otomatis. Perubahan belum dikomit sebelumnya dipertahankan. Docker lokal: compose.local.yaml, localhost:8000.

## Stack dan dependensi existing
- Backend Python/Frappe; MariaDB, Redis, bench; role/session/CSRF/doc permissions Frappe.
- Frontend Vue 3 + Pinia + vue-router + frappe-ui + Vite, frontend/src.
- Admin Studio HTML/JS modular existing: lms/public/admin-panel; adapter bridge.js ke admin_panel.py, admin_panel_data.py, admin_content.py, admin_management.py, roadmap.py.
- Home publik: PublicLanding.vue -> iframe landing/index.html -> integration.js/CSS -> get_home_feed dan renderer course-card.
- Public navbar -> get_public_navigation; Roadmap.vue -> roadmap.get_roadmap; Blog -> news.py; footer bersama menyalin markup Home.
- LMS Admin Panel Record menyimpan metadata/adapter; data native tetap authoritative. User dan Has Role merupakan akun/role asli.

## Temuan per area
| Area | Existing dan sumber data | Temuan / tindak lanjut |
|---|---|---|
| Course/lesson | LMS Course, Course Chapter, Course Lesson, referensi modul/lesson; Studio editor | CRUD, rich text, media, mini/lab task, kuis dan preview ada. Kursus dan editor menu terpisah; gabungkan entry point, pertahankan tab editor dan native IDs. |
| Quiz/assessment | LMS Quiz, LMS Quiz Submission, LMS Question; adapter quiz Studio | Native projection sudah ada; jangan membuat quiz engine kedua. Uji live/PIN/timer dan scope native. |
| Lab/mini task | Assignment dan blok lesson; lab-platforms.js | Windows dan Kali/Linux sudah didukung di editor kursus; pertahankan. |
| Blog | LMS News Event + news.py/admin_content.py | Lima jenis native sudah satu sumber. Tambah workflow review/approval/archive/SEO tanpa membuat post kedua. |
| Peserta | User + LMS Enrollment + LMS Course Progress | Data peserta dan staff masih dicampur pada project_people; pisahkan daftar admin, tab enrollment tetap pakai native. |
| Penjualan | LMS Payment + LMS Coupon + metadata member orders | Snapshot menggabungkan semua; cegah role tanpa finance melihat nominal/orders. Harga native LMS Course authoritative. |
| Sertifikat | LMS Certificate + requirements/evaluation | Auto/manual, PDF dan verification existing. Manual issuance sudah memeriksa completion; pertahankan. |
| Notifikasi | Notification Log + admin-notifications metadata | Draft/preview/send ada; notification sistem native tidak digandakan. Scheduled flow perlu disatukan. |
| CMS | Home settings di admin_content, roadmap static copy di roadmap config, landing artwork hardcoded | Perlu /cms, draft/publish/revision, section config, media dan navigasi. CMS mengatur presentasi; post/course/pricing tetap Studio. |
| Peserta UI | ParticipantDashboard.vue + participant_dashboard.py, LearningSpace, Lesson, certificates | Session-bound query sudah ada. Grafik besar masih dashboard, navigasi duplikat; pindahkan grafik ke Progres Belajar dan ringkas dashboard. |
| Auth/RBAC | System Manager gate, Moderator/Course Creator native, sessions Frappe | Belum ada matriks granular CMS/LMS, assigned/own scopes, audit terpusat atau management admin terpisah. Snapshot all-or-nothing berisiko jika gate dilonggarkan tanpa filtering. |
| Preview | /student-preview + query studentPreview | Admin melihat UI peserta dengan session Administrator; perlu read-only explicit demo/preview, hentikan write/progress di mode preview. |
| Mock/editorial | Static artwork/copy Home, native seed contoh Blog yang sebelumnya diminta | Pertahankan konten existing; tidak membuat enrollment/progress/revenue contoh. Bedakan empty state dari angka contoh. |

## Route mapping sebelum modifikasi kode
| Existing | Tujuan canonical | Kompatibilitas |
|---|---|---|
| /admin-studio, /lms/admin/* | /lms/user/administrator | Alias tetap bekerja; section/course/lesson dipertahankan. |
| /admin-studio?section=home-content | /cms (editor Home) | Alihkan konfigurasi statis ke CMS; rekomendasi course tetap Studio/course selection. |
| /admin-studio?section=konten | Admin LMS Content Hub | Post native tetap LMS News Event. |
| /admin-studio?section=kursus atau editor | Kursus & Editor | Daftar -> edit -> tab yang sudah ada. |
| /student, /lms/dashboard | Dashboard peserta | Session/permission tetap; tidak dialihkan menjadi admin yang nyata. |
| /student-preview | Preview read-only | Label Preview Mode + kembali ke admin. |
| /lms/roadmap | Public/learner Roadmap | Static page presentation CMS; course paths Studio. |
| /lms/courses?catalog=1 | Katalog publik/peserta | URL lama tetap, sumber course/harga native. |
| /lms/news-events/* | Blog/Content Hub publik | URL konten lama tidak diganti. |
| /lms/courses/:course/learn/:chapter-:lesson | Lesson existing | Native access checks dipertahankan. |

## Dependency mapping sebelum modifikasi kode
```
User / Has Role / scope assignments
   -> authorization service (module + action + resource)
      -> CMS API -> presentation records/revisions -> public pages/navbar/footer
      -> Studio API -> native Course/Quiz/Enrollment/Payment/Post/Certificate
      -> participant API -> current-session enrollment/progress
CMS section configuration -> dynamic source IDs only -> Studio/native readers
Admin preview -> read-only presentation/session mode -> no participant mutations
Every privileged change -> audit log; server auth remains authoritative
```

## Urutan implementasi dan pemeriksaan
1. Audit ini dan mapping dependency/route.
2. RBAC, scopes, role migration additive, audit, admin management.
3. Canonical route + aliases, role-filtered Studio snapshot/sidebar/dashboard.
4. CMS terpisah dengan draft/preview/publish/revisions/media/static presentation.
5. Penggabungan menu LMS dan data sources, workflow publikasi, enrollment/pricing.
6. Sidebar/dashboard/progress peserta dan read-only preview.
7. Pengujian permission lintas role/scopes, API, CMS publishing, URL compatibility, frontend build dan browser Docker.

## Risiko baseline
- Banyak uncommitted changes sudah ada; tidak boleh reset/stash otomatis.
- Metadata JSON harus diproyeksikan ke native tanpa menghapus field/data lama.
- Pemberian permission UI tanpa backend filtering akan membocorkan data keuangan/peserta.
- Public Home artboard absolut memerlukan compatibility adapter ketika section diatur ulang.
- Preview memakai session admin existing; write guards wajib sebelum memperluas role.
- Notifikasi/email/payment gateways adalah integrasi eksternal: pengujian lokal tidak mengirim pembayaran, undangan, atau notifikasi nyata.
