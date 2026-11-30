# Panel admin TRAMAVERSE

URL langsung: http://localhost:8000/admin-studio.
Login admin khusus: http://localhost:8000/admin-login. Jika sesi saat ini adalah
peserta atau tamu, panel mengarahkan ke formulir ini dan menjelaskan akun yang
sedang aktif. Login admin dapat mengganti sesi peserta; izin peserta tidak diubah.
Akun lokal `admin@tramaverse.local` memiliki role Moderator, bukan System Manager.
Jalur Courses/editor untuk Moderator dan Course Creator kini mengarah ke login
panel baru. Tombol Create tidak lagi memasang formulir New Course bawaan.
Editor course: http://localhost:8000/admin-studio?section=editor.
Peserta: http://localhost:8000/student (login peserta).
Preview admin sebagai peserta: http://localhost:8000/student-preview.
URL dalam aplikasi: http://localhost:8000/lms/admin. Login menggunakan akun dengan role
System Manager. Home/Dashboard admin mengarah ke panel ini; peserta tetap memakai
dashboard peserta. Halaman publik dan footer tidak diganti.

Menu Kursus dan tautan edit course lama milik admin kini membuka studio yang
sama. Course yang dipilih langsung terbuka di editor. Sidebar admin pada halaman
LMS lain juga mengarah ke bagian studio sesuai menu. Alamat editor lama, termasuk
`editLesson=1-1`, dialihkan server ke course dan lesson yang sesuai di studio.

Tombol Pratinjau, Lihat sebagai siswa, dan menu Pratinjau siswa membuka URL preview
terpisah setelah penyimpanan editor selesai. Preview memakai komponen peserta
yang sama, tanpa tombol Create, tab Course editor, dan menu pengelolaan admin.
Perubahan tampilan peran hanya berlaku pada jendela preview; izin backend tetap
memerlukan akun System Manager dan tidak melakukan penyamaran akun peserta.

Panel mengikuti HTML/JavaScript referensi pengguna: dashboard, kursus dan editor
modul/lesson, lab, kuis, peserta, penjualan/voucher, diskusi, penilaian, pengaturan.
Perubahan editor disimpan otomatis. Perhatikan indikator penyimpanan sebelum
menutup halaman. Konflik dengan editor lain ditolak dan perlu dimuat ulang.

Pada editor teks, pilihan Paragraf/Judul/Kutipan/Kode mengikuti posisi kursor.
Untuk keluar dari kode, tekan Enter dua kali pada baris terakhir yang kosong,
Ctrl+Enter (Cmd+Enter di Mac), atau tombol `¶ +`. Enter biasa di tengah kode
tetap menambah baris kode. Perubahan mode mempertahankan teks dan tersimpan
melalui autosave lesson yang sama.

Ukuran font dapat diketik sebagai angka positif bebas, termasuk ganjil dan
desimal (misalnya 17 atau 13.5 px), lalu diterapkan dengan Enter atau berpindah
fokus. Tombol Tambah paragraf di akhir dan ruang kosong di bawah isi editor
membuka paragraf biasa setelah materi terakhir, termasuk setelah kode/tabel.
Kotak teks dapat diperbesar dengan menarik sudut kanan bawahnya.

## Tinjauan peserta dan publikasi

- `http://localhost:8000/admin-studio?section=dashboard-peserta` menampilkan
  pilihan peserta, enrollment/progres course dan pembayaran native. Ini tinjauan
  baca saja, bukan login sebagai peserta. Bagian publikasi menampilkan konten
  yang tersedia untuk peserta, bukan klaim peserta sudah mengikuti suatu event.
- `http://localhost:8000/admin-studio?section=konten` mengelola Artikel, Blog,
  News, Event, Promo, Video dan kategori tambahan melalui LMS News Event yang
  sudah dipakai halaman peserta. Isi judul, kategori, ringkasan, sampul, isi
  konten dan tautan. Artikel/Blog menyediakan nama penulis; Event menyediakan
  waktu mulai/selesai dan lokasi/platform.
- Gunakan **Simpan draf** untuk konten privat, atau centang **Terbitkan pada
  tanggal publikasi** lalu **Simpan perubahan**. Tanggal mendatang menjadwalkan
  publikasi. Editor konten editorial memakai simpan eksplisit; editor lesson
  tetap autosave.
- **Preview tersimpan** membuka `/student-preview?news=...` dengan komponen
  detail peserta. Draf/terjadwal hanya dapat dilihat melalui preview admin.
  Pembaca peserta hanya menerima konten terbit yang tanggalnya sudah berlaku.
- Tidak ada course, pembelian, enrollment atau progres yang dibuat otomatis.
  Publikasi disimpan dengan izin native, revisi bersamaan ditolak, dan HTML serta
  tautan diperiksa di backend. Pengujian meliputi draf/terbit/penjadwalan, izin,
  konflik revisi, validasi event, unggah/formulir, preview, dan lebar ponsel.

## Penyimpanan

- Course, chapter, lesson, pertanyaan/kuis, assignment, enrollment, pembayaran,
  voucher, dan penilaian memakai dokumen LMS yang sudah ada.
- Blok lesson lama dipertahankan dalam bentuk aslinya selama tidak diedit.
  Notebook merupakan catatan admin yang dibaca peserta, bukan eksekusi Jupyter.
- Metadata tampilan, library lab/simulasi dan fitur tambahan referensi disimpan
  dalam `LMS Admin Panel Record`, bukan localStorage browser.
- Lab simulasi merupakan simulator pada panel, bukan server terminal/container.
  Integrasi layanan eksternal tetap memerlukan konfigurasi provider yang nyata.
- Daftar peserta, transaksi, jawaban, dan progres dibaca dari backend. Tidak ada
  course, pembayaran, atau progres contoh yang ditambahkan saat membuka panel.
- Pembayaran manual baru membutuhkan alamat penagihan peserta yang sudah ada.
  Mengubah status pembayaran tidak memanggil gateway atau mengirim uang.
- Akses dibatasi di server untuk System Manager pada setiap permintaan dan upload.

## Sertifikat penyelesaian

Menu admin **Sertifikat** berada di `/admin-studio?section=sertifikat`.
Daftarnya mencakup seluruh peserta, pencarian/filter peserta dan kategori course,
preview PDF, serta edit tanggal penerbitan, kedaluwarsa, dan template PDF.
Identitas peserta dan course tetap terikat pada sertifikat asal. Penerbitan baru
tetap memeriksa penyelesaian asli dan persyaratan course.

Aktifkan **Sertifikat penyelesaian** pada pengaturan course. Sistem menerbitkan
sertifikat ketika enrollment mencapai 100% dan seluruh lesson course benar-benar
selesai. Sertifikat berbayar tetap memerlukan pembelian sertifikat. Nama berasal
dari profil peserta, kategori dari course, dan tanggal dari penyelesaian materi.
Satu peserta hanya mendapat satu sertifikat per course pada alur penerbitan ini.

Pada **Dashboard peserta** di Admin Studio tersedia daftar sertifikat dan tombol
**Terbitkan untuk course selesai**, untuk memeriksa kembali penyelesaian lama.
Tombol ini tidak menaikkan progres atau mengaktifkan sertifikat pada course.
Peserta melihat hasilnya di `/lms/sertifikat` dan membuka PDF dari sertifikat asli.

Kategori filter tersedia dari katalog/configurasi kategori meskipun peserta belum
memiliki sertifikat, termasuk Cyber Security dan Lainnya. Penerbitan sertifikat
membuat satu notifikasi aplikasi untuk pemiliknya. Klik notifikasi membuka halaman
dan menyorot kartu terkait, termasuk jika kartu berada pada halaman berikutnya.
Tab Baru memakai status notifikasi belum dibaca; membuka PDF menandainya sudah
dilihat. Pencarian, pengurutan, dan paginasi 12 kartu membantu koleksi yang banyak.

## News & Event dan Notifikasi admin

Menu **News & Event** (`/admin-studio?section=konten`) mencakup daftar keseluruhan,
filter kategori/status, tambah, edit, draf, jadwal publikasi, dan preview artikel,
blog, promo, berita, video, serta event. Pilihan kategori memakai kategori konten
yang sudah tersedia.

Menu **Notifikasi** (`/admin-studio?section=notifikasi`) menyediakan draf yang bisa
diedit: judul, pesan, tautan halaman LMS, dan sasaran peserta tertentu, peserta
course, atau seluruh peserta aktif. Simpan/preview tidak mengirim pemberitahuan.
Preview menampilkan pesan dan jumlah penerima; pengiriman membutuhkan klik tombol
kirim tersendiri. Draf atau kelompok penerima yang berubah harus dipreview ulang.
Pesan terkirim memiliki riwayat dan bisa disalin menjadi draf baru. Riwayat aplikasi
juga mencakup notifikasi sertifikat otomatis dan status baca peserta. Pemberitahuan
masuk panel Notifications; email mengikuti preferensi notifikasi bawaan pengguna.

## Sinkronisasi Docker

Task Lab tetap memakai isian tujuan, langkah, flag, poin, dan laporan yang sama.
Kelola lab melalui **Editor kursus → Modul & lesson → Lab Task → Lab praktik**,
lalu pilih **Buat lab baru** atau **Edit lab**. Pengaturan dibuka langsung di blok
Task Lab pada lesson tersebut, bukan menu terpisah. Lab yang sudah ada tetap dapat
dipilih dan tidak dihapus. Tautan menu Lab lama diarahkan ke Editor kursus.
Pada pengaturan lab di dalam lesson, Sistem operasi mendukung Kali Linux maupun Windows
(Windows 10/11 dan Windows Server). Pilihan OS tidak menimpa file atau perintah
yang sudah diisi. Preview Windows menyediakan simulasi perintah dasar PowerShell/
CMD; mesin Windows sungguhan harus disediakan admin melalui URL web desktop atau
host RDP pada mode remote. Pengaturan ini tidak membuat VM secara otomatis.

`docker/railway-start.sh` menyinkronkan komponen, aset, adapter dan DocType panel
ke bench. Migrasi memasang DocType baru, lalu frontend dibangun. Seeder katalog
demo melewati database yang sudah berisi course supaya edit admin tidak ditimpa.

## Verifikasi

Integrasi diuji dengan transaksi rollback untuk course/modul/lesson, Mini Task,
question bank, lab, voucher, enrollment, pembayaran, grading, moderasi diskusi,
pengaturan, konflik revisi, serta penolakan akses Guest/peserta. Seluruh menu
panel diperiksa lewat browser dengan data LMS yang ada.

## Kategori Artikel & Event

Halaman /lms/news-events dan editor News & Event memakai lima kategori: Artikel (edukasi), News (kabar Tramaverse), Event (kegiatan bertanggal), Promo (penawaran), dan Video. Label lama Blog, E-Learning, dan Lainnya disatukan menjadi Artikel; Berita menjadi News. Judul, isi, media, tanggal dan status publikasi dipertahankan. Hero digital memakai teks HTML dan ilustrasi lokal hero-digital.mp4; aset tidak bergantung pada tautan unduhan sementara.

## Blog per kategori dan Lihat Semua

Blog menampilkan Artikel, News, Event, Promo, dan Video dalam bagian terpisah. Lihat Semua membuka /lms/news-events/category/Artikel (atau nama jenis lain). Halaman ini memiliki postingan terbaru, filter Topik Course, pencarian judul, serta pagination 8 kartu. Topik bersumber dari LMS Category, bukan daftar contoh pada ZIP.

Admin Studio > Blog menyediakan Topik Course dan Durasi baca. Nilai durasi 0 dihitung dari jumlah kata saat disimpan. Konten draf dan publikasi mendatang tetap disembunyikan dari publik. Helper seed_blog_category_examples hanya memasukkan contoh yang belum ada, tanpa menimpa edit admin atau mengubah harga/enrollment course.

## Filter Blog dan editor

Tampilan Blog tetap berupa bagian Artikel, News, Event, Promo, dan Video dengan susunan sorotan dan kartu sebelumnya. Hanya pemilih kategori dan topik course yang memakai dropdown. Dashboard dan halaman Lihat Semua mempertahankan bentuk kartu sebelumnya.

Isi Blog di editor admin mendukung format teks, ukuran font bebas, gambar/GIF, URL, tabel, serta tombol Video. YouTube dalam isi disimpan sebagai tautan berpenanda; renderer publik hanya membangun iframe dari ID YouTube valid. Simpan draf atau Simpan perubahan tetap diperlukan.

## Promo per bulan dan tahun

Kartu Promo memakai gambar, judul, dan tombol Lihat Promo tanpa chip kategori/topik. Pada halaman Semua Promo, kalender bulan-tahun menggantikan Topik Course. Admin mengisi Periode Promo melalui input bulan; database menyimpannya sebagai tanggal pertama bulan. Jika kosong, filter mengikuti bulan publikasi. Artikel, News, Event, dan Video tetap memakai filter topik sebelumnya.

## Dashboard dan Peserta & Enrollment (revisi 20 November 2026)

Login Admin LMS tetap melalui `/admin-login`. Dashboard berada di `/lms/user/administrator`; direktori peserta di `/lms/user/administrator?section=peserta`, dan tab enrollment di `?section=enrollment`.

Dashboard memakai `lms.lms.admin_insights.get_dashboard`: periode 7/30/90 hari, delapan indikator, tindakan admin, pendapatan/enrollment, progres, pertumbuhan, nilai kuis, laporan lab, ulasan, publikasi, dan audit. Data mengikuti scope akun dan dokumen native. Nilai yang belum tersedia ditampilkan sebagai kondisi kosong atau tanda —, bukan angka ilustrasi. Infrastruktur VM/payment gateway tidak diberi status atau kapasitas contoh.

Direktori peserta memiliki pencarian, filter kursus/status/tanggal daftar, pagination, panel detail, catatan privat admin, impor CSV `name,email`, ekspor, pembuatan akun peserta, enrollment/perpanjangan akses, pengingat dalam aplikasi, reset password melalui email native, serta reset progres dengan konfirmasi `RESET`. Reset progres mempertahankan riwayat kuis, tugas dan sertifikat. Pengiriman email memakai konfigurasi email Frappe yang sudah ada. Tidak ada migrasi atau duplikasi tabel peserta.

Pemeriksaan: `docs/refactoring/admin-insights-check.cjs` untuk browser dan `lms.lms.test_admin_insights.run_checks` untuk integrasi backend; seluruh penulisan pada pemeriksaan backend di-rollback.

## Halaman Roadmap

Menu Roadmap mengarah ke /lms/roadmap, untuk pengunjung maupun peserta. Halaman menggunakan aset lokal dari referensi, tiga tahap fondasi, lima jalur spesialisasi, banner maskot, serta DashboardFooter yang sama dengan Home. Konten dibatasi maksimal 1160 px dengan padding responsif. Program LMS yang sudah ada tetap tersedia pada rute /lms/programs.

Endpoint lms.lms.roadmap.get_courses hanya mengembalikan nama dan judul course terbit. Node yang judulnya cocok membuka course tersebut; node yang belum memiliki course membuka katalog, tanpa membuat course/enrollment contoh.

Roadmap dikelola melalui /admin-studio?section=roadmap. Admin mengatur teks, gambar publik, fondasi, jalur, urutan tahap, level, ikon, warna, dan course tujuan. Simpan draf tidak mengubah versi peserta; Preview draf hanya untuk System Manager; Terbitkan menyalin draf ke versi publik. Data tersimpan pada LMS Admin Panel Record dengan record_key roadmap/public. Penyimpanan memakai pemeriksaan versi agar perubahan sesi lain tidak tertimpa. Course yang belum terbit tidak ditautkan untuk publik.

## Konten Home

Buka /admin-studio?section=home-content untuk mengatur rekomendasi pada section Temukan Course di Home. Mode otomatis memakai course terbit; mode pilihan menyimpan maksimal tiga course berbeda sesuai urutan posisi kartu. Tombol Edit course membuka editor course yang sudah ada untuk mengubah judul, gambar, harga, dan materi. Katalog dan rekomendasi dashboard peserta tetap memakai alur sebelumnya. Konfigurasi disimpan di LMS Admin Panel Record dengan key home/recommendations; penyimpanan memeriksa versi untuk menghindari perubahan sesi lain tertimpa. Course belum terbit disaring dari feed publik.

Section update Home mengambil satu posting terbaru dari masing-masing kategori Artikel, News, Event, Video, dan Promo yang sudah terbit dan tanggal publikasinya tidak di masa depan, melalui lms.lms.admin_content.get_home_feed. Judul, gambar, tanggal, dan tautan detail berasal dari LMS News Event yang juga dikelola di menu Blog. Tidak ada konten contoh baru yang dibuat.

Pengaturan Konten Home juga menyediakan nama/URL menu publik, URL logo, label Login/Sign Up, headline/subheadline Home, ukuran subheadline bersama, dan tiga URL YouTube (utama serta dua terbaru). Video utama mendukung player YouTube di halaman; ketiga thumbnail dan tautan Buka di YouTube membuka sumber YouTube. Menu Jelajahi Video Lainnya membuka kategori Video di Blog. Menu publik memakai endpoint get_public_navigation; pengunjung/peserta tidak dapat menyimpan pengaturan admin.

Akses admin: /admin-login lalu /admin-studio. Editor Home: /admin-studio?section=home-content. Akses peserta: /student; admin yang membuka tautan ini diarahkan ke pratinjau siswa, bukan mengubah role akun. Semua tampilan menggunakan backend LMS yang sama dengan pemeriksaan izin di server.
