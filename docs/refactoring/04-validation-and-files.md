# Verifikasi implementasi lokal — 19 November 2026

## Hasil pemeriksaan

| Pemeriksaan | Hasil |
|---|---|
| Build Vite/Vue di Docker | Lulus; output dipakai server localhost:8000 |
| Compile Python + sintaks JS/shell | Lulus pada source yang disinkronkan |
| Integrasi 11 role + Guest | Lulus, transaksi di-rollback |
| Isolasi CMS/LMS dan data finansial | Role CMS tidak memperoleh snapshot LMS; role tanpa sales tidak menerima orders/revenue |
| Instructor/Evaluator assigned scope | Course di luar assignment ditolak; assignment yang diberikan diterima |
| Authoring Course Manager/Instructor | Membuat draft course native berhasil dalam transaksi uji |
| Content workflow | Content Admin dapat menyimpan Review, tidak menyetujui tanpa approve |
| Roadmap | Course Manager dapat membaca/menyimpan konfigurasi dengan version check |
| Enrollment | Aktivasi masuk dashboard peserta; pencabutan menutup membership tetapi mempertahankan row/progres |
| CMS lifecycle | Draft tidak mengubah publik; preview membaca draft; publish, restore-as-draft, stale-write rejection dan redirect diuji |
| CMS assigned pages | Editor Home tidak dapat membaca draft Courses |
| Native security: progress IDOR | 3/3 lulus |
| Native security: instructor content | 3/3 lulus |
| Native security: quiz authorization | 6/6 lulus |
| Native security: assignment/self-grading | 4/4 lulus, termasuk evaluator di luar assignment ditolak |
| Browser admin/CMS/preview | Login admin, kedua panel, pembaca preview HTTP 200; write preview HTTP 403; tidak ada error JavaScript |
| Browser guest | Home, Other Courses, Roadmap dan Blog dapat dimuat |
| Browser peserta desktop/ponsel | 1440px/390px: dashboard, progres, kelas, sertifikat, riwayat pembelian, diskusi, katalog; tidak ada horizontal overflow atau error JavaScript |
| Peserta mengakses admin API | HTTP 403; halaman CMS/Studio mengarah ke login staff |
| Sitemap | HTTP 200, berisi halaman dan konten terbit |

Pengujian role adalah pemeriksaan policy/API/snapshot sebagai masing-masing role dalam satu transaksi, bukan klaim bahwa sebelas sesi browser login terpisah telah diuji. Login browser diuji untuk Administrator dan akun peserta demo. Pengujian keamanan native memakai fixture sementara milik test; tidak menghapus data peserta existing. `allow_tests` dikembalikan ke false melalui trap runner.

Regresi yang ditemukan dan diperbaiki selama pemeriksaan:

- Transaksi preview diperbaiki agar read-only tetap bisa membaca melalui Frappe, tanpa menerima mutasi.
- Redirect CMS tidak lagi menimpa variabel payload saat validasi rantai redirect.
- Hook permission mengembalikan izin native peserta dengan benar; `None` pada versi Frappe ini berarti menolak, bukan defer.
- Penilaian tugas memakai scope/approve policy baru, termasuk Evaluator native baru; peserta tidak dapat mengubah grading miliknya.
- Metadata SEO posting diterapkan pada response halaman dan SPA; robot/canonical mengikuti CMS.
- Cache version aset diperbarui agar perubahan UI tidak tertahan file JS lama.
- Menu mobile dibatasi empat pintasan; fitur lain tetap ada di menu tambahan.

## Menjalankan ulang

```powershell
docker compose -f compose.local.yaml exec -T -u frappe -w /home/frappe/storage/frappe-bench app bench --site localhost execute lms.lms.test_modular_access.run_checks
docker compose -f compose.local.yaml exec -T -u frappe app bash /workspace/lms/docker/refactor-security-check.local.sh
```

Browser scripts memakai Playwright dan Chrome lokal. Set `TV_ADMIN_EMAIL`/`TV_ADMIN_PASSWORD` untuk `browser-check.cjs`; `TV_LEARNER_EMAIL`/`TV_LEARNER_PASSWORD` untuk `learner-check.cjs`. Credential tidak ditulis dalam script. Screenshot/log pemeriksaan disimpan di direktori temp Windows.

## File implementasi utama

Daftar ini membedakan area refactor dari perubahan desain/fitur yang sudah ada di working tree sebelumnya. Repository tidak di-reset atau di-commit.

- Backend: `access.py`, `cms.py`, `admin_panel.py`, `admin_panel_data.py`, `admin_content.py`, `admin_management.py`, `participant_dashboard.py`, `news.py`, `roadmap.py`, `api.py`, `utils.py`, `portals.py` di `lms/lms/`.
- Hooks/migrasi: `lms/hooks.py`, `lms/patches.txt`, `lms/patches/v2_0/initialize_modular_admin.py`.
- Native schema/controller: LMS News Event, LMS Enrollment; Course Lesson progress access; LMS Assignment Submission grading policy.
- Route/SEO: `lms/www/admin_studio.py`, `admin_login.py`, `student.py`, `student_preview.py`, `cms.py`, HTML terkait, `_lms.py`, `sitemap.py/xml`, `frontend/index.html`.
- CMS UI: `lms/public/cms/studio.js`, `studio.css`, `public.js`.
- Studio UI: `lms/public/admin-panel/bridge.js`, `studio.js`, `access-admin.js`, `governance.js`, `admin-extras.js`, `admin-management.js`, `home-admin.js`, `roadmap-admin.js`, `index.html`.
- Presentasi Home: `lms/public/landing/integration.js`, `index.html`; aset/logo/maskot tidak diganti oleh refactor.
- Frontend: `router.js`, `main.js`, `App.vue`, `stores/user.js`, `utils/index.js`, `utils/cmsPresentation.js`; halaman Courses/Roadmap/NewsEvents/NewsEventDetail; ParticipantDashboard/Progress/Records; HomeTopNav/FAQ/Footer/Signup/PublicLanding/DashboardCourseCard; Desktop/Mobile layout, LearnerHeader, SidebarLink, AppSidebar.
- QA: `lms/lms/test_modular_access.py`, `lms/tests/security/test_assignment_self_grading.py`, dua script browser di folder dokumen ini.
- Docker: `docker/refactor-sync.local.sh`, `refactor-security-check.local.sh`, `railway-start.sh`. Tidak ada deployment yang dijalankan.

## Batas pemeriksaan dan risiko tersisa

- Pembayaran provider, email undangan, Zoom/Meet, unduhan sertifikat PDF lintas template dan pengiriman scheduler pada waktu nyata belum diuji end-to-end terhadap layanan eksternal. Konfigurasi/native handler dipertahankan, bukan diganti simulasi sukses.
- UI upload/replacement media tersedia, memakai validasi gambar/ukuran dan penghapusan ber-referensi; pengujian upload lintas seluruh kombinasi file/perangkat belum menyeluruh.
- Preset section CMS mengikuti renderer existing. Ini bukan page builder HTML/CSS bebas; beberapa artwork CTA existing mempunyai teks tertanam sehingga override copy menggunakan lapisan editorial.
- Thumbnail YouTube bergantung jaringan luar. Beberapa node artwork SVG lama yang tersembunyi di artboard Home masih menunjuk aset baseline yang tidak tersedia; bukan gambar baru dari CMS.
- Build memberi warning chunk besar, PWA precache, Browserslist lama, serta `eval` pada ProfileRoles legacy. Refactor tidak mengklaim audit penetrasi menyeluruh atau peningkatan seluruh dependensi.
- Policy role bawaan perlu disesuaikan penanggung jawab operasional sebelum produksi. Akun lokal demo bukan credential produksi.
- Penyimpanan snapshot/metadata adapter lama dipertahankan untuk kompatibilitas. Data native tetap sumber utama; migrasi ini tidak membersihkan atau menghapus arsip existing.
