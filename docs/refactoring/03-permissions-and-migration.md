# Hak akses dan migrasi

## Matriks role bawaan

V = view. E = view/create/edit/delete/publish/unpublish. A = seluruh action termasuk approve/export/manage. Assignment tetap diperiksa pada resource, bukan hanya menu.

| Role | Modul dan action | Scope default |
|---|---|---|
| Super Admin LMS | Seluruh modul LMS: A | Semua |
| Content Admin | Dashboard V; Content Hub dan notifikasi E | Semua |
| Course Manager | Dashboard/peserta V; course/lesson/quiz/roadmap/pricing E; course manage | Semua |
| Instructor | Dashboard V; course/lesson/quiz/diskusi E; grading V/edit/approve | Ditugaskan |
| Evaluator | Dashboard/grading V/edit/approve | Ditugaskan |
| Enrollment Admin | Dashboard/course V; peserta/enrollment V/create/edit/manage/export | Semua |
| Sales & Finance Admin | Dashboard/peserta V; sales/pricing A | Semua |
| Support Admin | Dashboard/peserta/enrollment V; diskusi/notifikasi V/create/edit | Semua |
| Custom Admin | Tidak ada izin sampai diberikan secara eksplisit | Sesuai konfigurasi |
| Super Admin CMS | Seluruh modul CMS: A | Semua |
| Website Editor | Dashboard/audit CMS V; pages/media/navbar/footer/branding/SEO V/create/edit | Semua |

Content Admin tidak menyetujui kontennya sendiri secara otomatis. Approval memerlukan action approve yang diberikan Super Admin; Website Editor tidak memiliki publish. Role dapat digabung. Override per pengguna dapat mengurangi/menambah action dalam batas izin pemberi. Scope yang didukung: `all`, `assigned`, `own`.

`Administrator`/System Manager tetap memiliki administrasi native. Moderator, Course Creator dan Batch Evaluator existing dipetakan ke kemampuan Course Manager, Instructor, Evaluator; tidak dipromosikan menjadi System Manager.

## Enforcement

- `access.can/require` dipakai pada API, snapshot, CRUD, enrollment, pricing, finance, CMS dan native document hooks/query conditions.
- Dokumen existing diperiksa memakai owner/course/member tersimpan agar payload tidak dapat memalsukan scope.
- Data transaksi/revenue tidak disertakan bagi role tanpa izin sales/pricing; revenue dipisah berdasarkan mata uang.
- Manajemen admin terpisah dari daftar peserta. Undangan menghasilkan link reset native, tanpa mengirim email otomatis.
- Perubahan role/status mencabut sesi target. Administrator/System Manager dilindungi; pemeriksaan Super Admin terakhir diserialisasi dengan row lock.
- API mutasi menggunakan POST, session + CSRF Frappe; endpoint simpan admin diberi rate limit. Upload menggunakan validasi adapter existing.
- Audit menyimpan aktor, modul/action/resource/waktu, dengan detail sensitif disaring. Audit CMS dan LMS terpisah.
- Preview menolak API mutasi dan memakai transaksi database read-only, termasuk jika endpoint legacy berawalan `get_` mencoba menulis.
- Cabut akses mengubah status enrollment, tidak menghapus row atau progres.

## Schema/migrasi additive

1. Role native baru dibuat hanya jika belum ada, `desk_access=0`.
2. `LMS News Event`: workflow_state, approved_by/at, tags, seo_title/description. Post terbit existing dipertahankan dan diberi state sesuai status/tanggal; tidak dimasukkan ulang sebagai konten duplikat.
3. `LMS Enrollment`: access_status dan access_until. Enrollment existing tanpa status khusus tetap aktif; Revoked/masa akses lewat ditolak oleh membership reader.
4. CMS pages/revisions/media metadata, role templates, user overrides/assignment dan audit memakai namespace di `LMS Admin Panel Record` existing. Tidak membuat tabel peserta/course/payment kedua.
5. Bootstrap CMS mengambil presentasi existing jika halaman belum ada. Tidak menimpa draft/published yang telah diedit.

Patch: `lms.patches.v2_0.initialize_modular_admin`. Hooks `after_migrate` memastikan role/CMS bootstrap. Jadwal notifikasi setiap lima menit memakai scheduler Frappe dan actor policy saat pengiriman.

## Menjalankan lokal

```powershell
docker compose -f compose.local.yaml up -d
docker compose -f compose.local.yaml exec -T app bash /workspace/lms/docker/refactor-sync.local.sh
docker compose -f compose.local.yaml exec -T -u frappe -w /home/frappe/storage/frappe-bench app bench --site localhost migrate
docker compose -f compose.local.yaml exec -T -u frappe -e NODE_OPTIONS=--max-old-space-size=4096 -w /home/frappe/storage/frappe-bench/apps/lms/frontend app yarn build
```

Tidak perlu XAMPP untuk stack ini. Script sinkronisasi hanya workspace → runtime Docker lokal. Perubahan `railway-start.sh` menyiapkan kesetaraan source pada startup berikutnya; tidak menjalankan deploy.

Sebelum pemakaian produksi, gunakan backup database/files dan staging, tinjau matriks role operasional, serta ganti credential demo lokal. Pemulihan versi aplikasi tidak memerlukan penghapusan kolom/record baru; simpan data additive agar riwayat tidak hilang.
