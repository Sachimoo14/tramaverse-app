# Arsitektur modular TRAMAVERSE

Implementasi memakai Frappe/Vue existing. Website publik, CMS, Admin LMS dan peserta berbagi autentikasi native, tetapi mempunyai route, menu, izin, dan pembaca data berbeda.

## Area dan sumber data

| Area | Route lokal | Tanggung jawab | Sumber utama |
|---|---|---|---|
| Website | `/lms/courses` | Home, katalog, Roadmap, Blog, auth | Reader publik native + versi CMS terbit |
| CMS | `/cms` | Presentasi, teks, section, media, navbar/footer, branding, SEO, redirect, revisi | `LMS Admin Panel Record`: namespace `cms/` |
| Admin LMS | `/lms/user/administrator` | Pembelajaran, publikasi, peserta, transaksi, penilaian, admin | DocType native + adapter existing |
| Peserta | `/student` → `/lms/dashboard` | Pembelajaran dan data akun sendiri | Enrollment/progres/tugas/transaksi native, session-bound |
| Preview | `/student-preview` | Tampilan peserta hanya baca | Reader preview; identitas pratinjau, tidak membuat enrollment |

Login admin: `/admin-login`. Login CMS: `/admin-login?next=/cms`. Login peserta melalui tombol Login website atau `/login?redirect-to=/student`. Akun dengan dua role dapat mengakses dua area sesuai izin; bukan dua database akun.

## Aliran dependensi

```text
User + Has Role + metadata assignment
  -> access.policy/can/require (module, action, scope)
    -> CMS API -> draft/revision/published -> public presentation
    -> Studio API -> native LMS documents -> public/participant readers
    -> participant API -> current-session membership and progress
Privileged mutation -> native validation + action gate + audit
Preview -> blocked mutation API + read-only database transaction
```

CMS tidak menyimpan harga, progres, posting atau enrollment duplikat. Home recommendation menyimpan pilihan course, sementara judul, harga dan tujuan tombol dibaca kembali dari course native. Roadmap menyimpan hubungan dan urutan course di LMS; copy/gambar statis halaman berada di CMS. Content Hub memakai satu `LMS News Event` untuk lima kategori.

## Modul dan folder

| Lokasi | Isi |
|---|---|
| `lms/lms/access.py` | RBAC, assignment, admin/invitation, audit, native guards, enrollment/pricing/export |
| `lms/lms/cms.py` | Draft/publish/revision, media, SEO dan redirect |
| `lms/lms/admin_panel.py`, `admin_panel_data.py` | Adapter Studio ke dokumen native dan snapshot terfilter |
| `admin_content.py`, `admin_management.py` | Content Hub, rekomendasi, sertifikat, notifikasi terjadwal |
| `news.py`, `roadmap.py`, `participant_dashboard.py` | Reader publik/peserta dan hubungan roadmap |
| `lms/public/admin-panel/` | UI Studio existing, bridge, editor dan modul governance |
| `lms/public/cms/` | UI CMS terpisah dan adapter presentasi publik |
| `frontend/src/pages/Home/` | Dashboard, Progres Belajar, sertifikat dan catatan peserta |
| `frontend/src/utils/cmsPresentation.js` | Terapkan konfigurasi presentasi tanpa mengganti data native |
| `lms/www/` | Entry route, alias, login/preview, metadata dan sitemap |
| `lms/patches/v2_0/initialize_modular_admin.py` | Inisialisasi additive |

## Route compatibility

| Lama / entry | Hasil |
|---|---|
| `/admin-studio` | Redirect ke `/lms/user/administrator`; section/course/lesson dipertahankan |
| `/lms/admin`, `/lms/admin/<section>` | Alias Studio |
| Editor native course lama, untuk staff | Studio editor dengan course/lesson terkait |
| `/lms/courses?catalog=1` | Tetap katalog; guest navbar, peserta navigasi peserta |
| `/lms/news-events`, `/lms/news-events/:slug` | Tetap Blog/Content Hub; slug existing tetap |
| `/lms/news-events/category/:category` | Lima kategori Content Hub |
| `/lms/ruang-belajar` | Kelas Saya, URL existing tetap |
| `/lms/sertifikat` | Sertifikat Saya, URL existing tetap |
| `/lms/progres-belajar` | Grafik Total Performance dan ringkasan progres |
| `/lms/riwayat-pembelian`, `/lms/diskusi-kelas` | Transaksi/diskusi akun peserta |
| `/sitemap.xml` | Halaman publik terbit; halaman admin/CMS tidak disertakan |

## Menu yang digabung, dipindah, disembunyikan

- Kursus dan Editor menjadi Manajemen Kursus, dengan tab modul/lesson, info/gambar, harga/pendaftaran, pengaturan. Lab tetap di lesson editor.
- Peserta dan enrollment menjadi satu kelompok dengan data, enrollment/akses dan aktivitas. Akun staff dikelola di Manajemen Admin.
- Blog/Artikel/News/Event/Promo/Video memakai Content Hub; UI publik tetap Blog.
- Harga/voucher/diskon satu kelompok, transaksi satu kelompok. Harga native course tetap sumber tunggal.
- Branding, navbar/footer, SEO, login/signup appearance pindah ke CMS. Setting integrasi, payment gateway, aturan belajar dan sertifikat tetap LMS.
- Sidebar peserta dikelompokkan; pencarian dan notifikasi di header. Grafik besar dipindah ke Progres Belajar.
- Pekerjaan disembunyikan dari menu peserta. Batches tampil ketika data angkatan aktif tersedia. Data dan route native tidak dihapus.
- Mobile peserta: empat pintasan utama, sisanya lewat menu lainnya; tidak memadatkan seluruh ikon ke satu baris.

## Draft dan preview

Save Draft tidak memengaruhi publik. Preview membaca draft dengan izin CMS. Publish mengubah versi terbit; restore membuat draft, tidak langsung publish. Version check menolak editor yang sudah tertinggal. Pada Home, section existing dibungkus ulang untuk visibility/order; gambar dan branding default dipertahankan. Konfigurasi section dibatasi renderer halaman yang mendukungnya, bukan pembuat layout bebas.
