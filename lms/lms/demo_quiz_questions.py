"""Explicit localhost demo upgrade: 15 questions in each existing demo module."""
import frappe
from lms.lms import admin_panel
from lms.lms.demo_learning import IDENTIFIER, MODULES

# Each item contains a question, the correct choice, distractors, and a discussion.
EXTRA = [
 [
  ('Apa yang termasuk aset digital?', 'Dokumen kerja dan akun', ['Hanya meja kerja', 'Hanya warna layar', 'Hanya kemasan laptop'], 'Aset digital mencakup data, akun, perangkat dan layanan yang perlu dilindungi.'),
  ('Integritas data berarti...', 'Data tetap akurat dan tidak diubah tanpa izin', ['Data selalu publik', 'Data tidak perlu dicadangkan', 'Semua orang boleh mengubah data'], 'Integritas berfokus pada keakuratan serta perubahan yang sah, bukan keterbukaan data.'),
  ('Layanan tidak bisa dipakai ketika dibutuhkan berdampak pada...', 'Ketersediaan', ['Warna antarmuka', 'Ukuran ikon', 'Nama pengguna'], 'Ketersediaan berarti layanan atau data dapat diakses saat diperlukan.'),
  ('Ancaman terhadap dokumen rahasia adalah...', 'Akses oleh pihak yang tidak berhak', ['Pemberian hak akses minimum', 'Pembuatan cadangan', 'Penguncian layar'], 'Akses tidak sah adalah ancaman; penguncian layar, cadangan dan pembatasan akses adalah kontrol.'),
  ('Risiko dinilai dengan mempertimbangkan...', 'Kemungkinan kejadian dan dampaknya', ['Hanya jumlah ikon', 'Hanya merek perangkat', 'Hanya nama aplikasi'], 'Risiko mempertimbangkan kemungkinan ancaman terjadi dan konsekuensinya pada aset.'),
  ('Mengunci layar saat meninggalkan laptop membantu...', 'Mencegah akses fisik tanpa izin', ['Menonaktifkan semua log', 'Menghapus semua data', 'Membagikan sesi pengguna'], 'Layar terkunci membantu mencegah orang lain memakai sesi pengguna yang masih terbuka.'),
  ('Kontrol yang sesuai untuk risiko file terhapus adalah...', 'Membuat cadangan yang dapat dipulihkan', ['Membagikan password', 'Menghapus log', 'Menonaktifkan pemulihan'], 'Cadangan perlu tersedia dan diuji agar data dapat dipulihkan setelah terhapus.'),
  ('File rahasia dibagikan ke publik terutama melanggar...', 'Kerahasiaan', ['Ukuran penyimpanan', 'Warna folder', 'Kecepatan kipas'], 'Kerahasiaan terganggu ketika informasi diakses pihak yang tidak berhak.'),
  ('Contoh fakta dalam kasus laptop hilang adalah...', 'Laptop tidak berada di lokasi penyimpanannya', ['Semua data pasti dicuri', 'Pelaku pasti orang tertentu', 'Seluruh jaringan pasti rusak'], 'Fakta adalah pengamatan yang dapat diperiksa. Pencurian data atau identitas pelaku memerlukan bukti tambahan.'),
  ('Sebelum memilih kontrol keamanan, kita perlu...', 'Mengidentifikasi aset dan risikonya', ['Menghapus daftar aset', 'Memakai kontrol secara acak', 'Mengabaikan kebutuhan pengguna'], 'Kontrol dipilih berdasarkan aset, risiko dan konteks penggunaan.'),
  ('Hak akses minimum diterapkan dengan...', 'Memberi akses sesuai kebutuhan tugas', ['Menjadikan semua akun administrator', 'Berbagi satu akun untuk semua', 'Membuka semua folder'], 'Akses dibatasi pada kebutuhan sah pengguna untuk mengurangi paparan data.'),
  ('Mengubah angka laporan tanpa izin merupakan masalah...', 'Integritas', ['Resolusi layar', 'Ukuran keyboard', 'Nama folder'], 'Perubahan data yang tidak sah mengganggu integritas, meskipun file masih dapat dibuka.'),
  ('Latihan kelas demo sebaiknya menggunakan...', 'Data simulasi atau data milik sendiri yang aman', ['Password orang lain', 'Dokumen rahasia pihak lain', 'Data pelanggan tanpa izin'], 'Latihan menggunakan data simulasi agar tidak mengekspos data pribadi atau rahasia.'),
 ],
 [
  ('Password yang baik untuk beberapa akun sebaiknya...', 'Berbeda untuk setiap akun', ['Sama untuk semua akun', 'Dibagikan di grup', 'Ditulis pada profil publik'], 'Password unik membatasi dampak jika satu layanan mengalami kebocoran.'),
  ('Contoh dua faktor autentikasi adalah...', 'Password dan aplikasi autentikator', ['Dua password yang sama', 'Nama depan dan nama belakang', 'Dua alamat email publik'], 'MFA menggunakan faktor berbeda, misalnya sesuatu yang diketahui dan sesuatu yang dimiliki.'),
  ('Akun administrator sebaiknya dipakai untuk...', 'Tugas administrasi yang memang membutuhkan hak tinggi', ['Semua aktivitas harian tanpa kebutuhan', 'Berbagi akses dengan semua peserta', 'Menghindari pencatatan aktivitas'], 'Pisahkan aktivitas harian dari administrasi agar hak tinggi tidak dipakai tanpa kebutuhan.'),
  ('Permintaan OTP mendesak lewat pesan perlu...', 'Diverifikasi melalui kanal resmi', ['Langsung dipenuhi', 'Diteruskan ke grup umum', 'Diposting di media sosial'], 'Urgensi bukan bukti keaslian. OTP tidak boleh dibagikan kepada pihak yang meminta melalui pesan.'),
  ('Password manager membantu...', 'Menyimpan dan membuat password unik', ['Menonaktifkan MFA otomatis', 'Membuat akun menjadi publik', 'Menghapus semua kebutuhan verifikasi'], 'Password manager membantu pengelolaan password, tetapi tidak menggantikan seluruh kontrol autentikasi.'),
  ('Ketika rekan berpindah tugas, hak aksesnya perlu...', 'Ditinjau sesuai tugas barunya', ['Selalu ditambah tanpa tinjauan', 'Dibagikan kepada seluruh tim', 'Dibiarkan selamanya'], 'Hak akses harus ditinjau mengikuti kebutuhan dan perubahan tanggung jawab.'),
  ('Identitas pengguna pada terminal Linux dapat dilihat dengan...', 'whoami', ['Menghapus log', 'Mematikan layar', 'Mengganti wallpaper'], 'whoami menampilkan identitas pengguna yang sedang menjalankan sesi terminal.'),
  ('Perintah pwd menampilkan...', 'Direktori kerja saat ini', ['Password pengguna', 'Seluruh OTP', 'Daftar semua kerentanan'], 'pwd berarti print working directory dan tidak menampilkan password.'),
  ('Satu akun bersama untuk banyak orang membuat...', 'Penelusuran tindakan pengguna lebih sulit', ['Identitas pelaku tindakan selalu pasti', 'Password tidak diperlukan', 'Semua tindakan otomatis aman'], 'Akun bersama mengurangi keterlacakan siapa yang melakukan suatu tindakan.'),
  ('Saat mencurigai password bocor, langkah yang sesuai adalah...', 'Ganti password lewat layanan resmi dan tinjau sesi', ['Sebarkan password lama', 'Matikan semua verifikasi', 'Abaikan semua notifikasi'], 'Gunakan kanal resmi, ganti kredensial, dan tinjau sesi atau akses sesuai prosedur.'),
  ('Kode pemulihan MFA sebaiknya...', 'Disimpan aman dan tidak dibagikan', ['Dipasang di profil publik', 'Dikirim ke grup terbuka', 'Digunakan sebagai nama pengguna'], 'Kode pemulihan memberikan akses sensitif sehingga harus dilindungi.'),
  ('Permintaan akses baru perlu memuat...', 'Kebutuhan tugas dan persetujuan yang sesuai', ['Hanya warna favorit', 'Hanya nama aplikasi tanpa tujuan', 'Password rekan kerja'], 'Kebutuhan dan persetujuan membantu memastikan akses diberikan secara tepat.'),
  ('MFA berarti akun...', 'Memiliki lapisan verifikasi tambahan', ['Mustahil diserang', 'Tidak perlu pemantauan', 'Boleh membagikan password'], 'MFA mengurangi risiko, tetapi tidak menjamin akun mustahil diserang.'),
 ],
 [
  ('Tujuan utama mencatat sumber log adalah...', 'Mengetahui asal kejadian', ['Mengganti warna tabel', 'Menghapus bukti', 'Menyembunyikan waktu'], 'Sumber log memberi konteks perangkat, aplikasi atau layanan yang mencatat kejadian.'),
  ('Urutan simulasi login yang benar adalah...', '09:00 gagal, 09:02 gagal, 09:05 berhasil', ['09:05 berhasil, 09:00 gagal, 09:02 gagal', 'Semua kejadian bersamaan', 'Urutkan berdasarkan warna ikon'], 'Timeline disusun berdasarkan waktu kejadian, bukan urutan tampilan atau warna.'),
  ('Beberapa login gagal dapat disebabkan oleh...', 'Kesalahan pengguna atau kejadian lain yang perlu diperiksa', ['Pasti serangan terkonfirmasi', 'Pasti kehilangan seluruh data', 'Pasti kerusakan semua perangkat'], 'Login gagal adalah fakta. Penyebabnya harus diperiksa sebelum menyimpulkan serangan.'),
  ('Alat Windows untuk mengamati log adalah...', 'Event Viewer', ['Wallpaper picker', 'Calculator saja', 'Pengaturan warna'], 'Event Viewer menampilkan berbagai log Windows. Amati tanpa menghapus atau mengubah bukti.'),
  ('Saat membaca log latihan, tindakan yang sesuai adalah...', 'Mencatat informasi relevan tanpa mengubah log', ['Menghapus log setelah membaca', 'Mengubah waktu log agar cocok', 'Membagikan seluruh data pribadi'], 'Analisis sebaiknya mempertahankan log asli dan hanya mencatat informasi yang relevan.'),
  ('Perbedaan zona waktu log perlu...', 'Dicatat saat menggabungkan timeline', ['Diabaikan selalu', 'Dijadikan bukti serangan tunggal', 'Dihapus dari laporan'], 'Zona waktu dapat membuat urutan lintas sumber tampak berbeda sehingga perlu dinormalisasi atau dijelaskan.'),
  ('Pernyataan yang berupa dugaan adalah...', 'Login gagal mungkin disebabkan password lama', ['Log mencatat 09:00', 'Sumber log adalah WIN-DEMO', 'Ada baris login berhasil'], 'Kata mungkin menunjukkan hipotesis yang masih memerlukan konfirmasi.'),
  ('Nama event membantu menjelaskan...', 'Jenis kejadian yang dicatat', ['Merek meja', 'Warna kabel', 'Ukuran jendela'], 'Nama atau jenis event memberi petunjuk tentang aktivitas yang terjadi.'),
  ('Ketika informasi log belum cukup, kita sebaiknya...', 'Mencatat pertanyaan lanjutan', ['Mengarang bukti', 'Menghapus sumber', 'Menetapkan pelaku tanpa bukti'], 'Ketidakpastian dicatat agar pemeriksaan berikutnya terarah dan tidak mengarang kesimpulan.'),
  ('Laporan log kelas perlu menghindari...', 'Informasi pribadi dan rahasia yang tidak diperlukan', ['Waktu simulasi', 'Sumber simulasi', 'Pemisahan fakta dan dugaan'], 'Minimalkan data sensitif; data simulasi sudah cukup untuk latihan ini.'),
  ('Kejadian login berhasil setelah gagal berarti...', 'Ada login berhasil yang perlu dilihat dalam konteks', ['Akun pasti aman sepenuhnya', 'Serangan pasti selesai', 'Semua data pasti hilang'], 'Login berhasil tidak sendirinya membuktikan keamanan atau kompromi; periksa konteks lain.'),
  ('Timeline yang dapat ditinjau sebaiknya menyertakan...', 'Waktu, sumber, kejadian dan catatan', ['Hanya opini', 'Hanya kesimpulan tanpa sumber', 'Password akun'], 'Elemen tersebut membantu orang lain menelusuri dasar analisis.'),
  ('Untuk latihan tanpa Windows, peserta dapat...', 'Menganalisis tabel log simulasi', ['Mengakses komputer orang lain tanpa izin', 'Mengarang log pribadi', 'Melewati seluruh pengamatan'], 'Data simulasi mendukung latihan yang sama tanpa perlu perangkat atau sistem pihak lain.'),
 ],
 [
  ('Komponen yang perlu diamati dalam log Linux adalah...', 'Waktu, host, proses dan pesan', ['Hanya warna terminal', 'Hanya wallpaper', 'Hanya jenis monitor'], 'Keempat komponen memberikan konteks kejadian dan sumber pencatatan.'),
  ('Pada baris linux-demo auth-demo: login failed, prosesnya adalah...', 'auth-demo', ['linux-demo', 'failed', 'Tidak ada proses'], 'linux-demo adalah host, sedangkan auth-demo adalah nama proses pada contoh tersebut.'),
  ('Perintah date digunakan untuk...', 'Mengamati waktu sistem', ['Menghapus log autentikasi', 'Mengubah semua izin file', 'Membuka semua password'], 'Tanpa argumen pengubahan, date menampilkan waktu sistem.'),
  ('Kejadian pertama pada contoh log Linux adalah...', 'Service started pada 10:00', ['Login berhasil pada 10:04', 'Login gagal pada 10:03', 'File dihapus pada 11:00'], 'Urutan awal contoh adalah service started, kemudian login gagal, lalu login berhasil.'),
  ('Mengelompokkan log berdasarkan proses membantu...', 'Membandingkan kejadian dari sumber proses yang sama', ['Mengubah isi bukti', 'Menghapus baris tidak disukai', 'Menetapkan pelaku otomatis'], 'Pengelompokan membantu analisis tanpa mengubah sumber bukti.'),
  ('Login gagal pada 10:03 diikuti berhasil pada...', '10:04', ['09:00', '12:00', 'Tidak pernah ada login berhasil'], 'Contoh mencatat keberhasilan satu menit setelah kegagalan login.'),
  ('Nama host pada log contoh adalah...', 'linux-demo', ['auth-demo', 'student-demo', 'service started'], 'Host menunjukkan perangkat sumber, berbeda dari proses dan identitas pengguna.'),
  ('Akun yang disebut dalam log autentikasi contoh adalah...', 'student-demo', ['root pasti', 'Administrator pasti', 'Tidak ada pengguna'], 'Pesan contoh menyebut student-demo. Jangan menggantinya dengan asumsi pengguna lain.'),
  ('Catatan analisis yang dapat dipertanggungjawabkan memuat...', 'Fakta, sumber dan pertanyaan yang belum terjawab', ['Hanya dugaan', 'Hanya judul tanpa isi', 'Password sistem'], 'Pisahkan apa yang terlihat dari hal yang masih perlu dikonfirmasi.'),
  ('Saat memeriksa log asli, peserta tidak boleh...', 'Mengubah atau menghapusnya untuk menyesuaikan kesimpulan', ['Membaca waktunya', 'Mencatat nama proses', 'Menyusun timeline'], 'Perubahan log dapat merusak keandalan bukti dan analisis.'),
  ('Beda format waktu lokal dan log sebaiknya...', 'Dicatat sebelum membandingkan kejadian', ['Selalu dianggap serangan', 'Diabaikan tanpa pemeriksaan', 'Disamakan dengan menghapus log'], 'Format dan zona waktu perlu dipahami agar perbandingan tidak menyesatkan.'),
  ('Menjalankan latihan log memerlukan...', 'Data simulasi atau terminal milik sendiri yang diizinkan', ['Selalu akses root', 'Password server pihak lain', 'Mematikan semua kontrol'], 'Tujuan latihan dapat dicapai tanpa hak root maupun akses ke sistem orang lain.'),
  ('Pertanyaan lanjutan yang relevan untuk login gagal adalah...', 'Apakah pengguna baru mengganti password?', ['Apa warna wallpaper?', 'Apa merek kursi?', 'Berapa ukuran meja?'], 'Perubahan password dapat menjelaskan konteks kegagalan login dan perlu dikonfirmasi.'),
 ],
 [
  ('Langkah awal respons adalah...', 'Mengidentifikasi kejadian dan aset terkait', ['Langsung menghapus semua file', 'Mengumumkan pelaku tanpa bukti', 'Mengabaikan konteks'], 'Identifikasi membantu menentukan apa yang terjadi sebelum memilih tindakan.'),
  ('Triage membantu...', 'Menentukan prioritas berdasarkan konteks dan dampak', ['Mengubah semua bukti', 'Menjamin tidak ada insiden', 'Mengganti nama perangkat'], 'Triage adalah penilaian awal untuk menentukan prioritas dan langkah berikutnya.'),
  ('Timeline insiden disusun berdasarkan...', 'Fakta dan waktu yang tercatat', ['Urutan dugaan paling menarik', 'Warna event', 'Nama yang paling singkat'], 'Timeline harus bisa ditelusuri ke fakta serta sumber waktunya.'),
  ('Eskalasi dilakukan kepada...', 'Penanggung jawab sesuai prosedur organisasi', ['Grup publik tanpa izin', 'Pihak acak', 'Semua media sosial'], 'Eskalasi yang terarah menjaga koordinasi dan kerahasiaan penanganan.'),
  ('Bagian dampak dalam laporan menjelaskan...', 'Aset atau layanan yang terpengaruh', ['Hanya warna sistem', 'Hanya nama penulis', 'Password seluruh akun'], 'Dampak menjelaskan konsekuensi pada aset, data, layanan atau operasi.'),
  ('Tindakan yang baru diusulkan harus...', 'Dibedakan dari tindakan yang sudah dilakukan', ['Ditulis seolah sudah selesai', 'Dihapus dari laporan', 'Selalu dijalankan tanpa izin'], 'Pemisahan status tindakan mencegah salah pemahaman saat peninjauan.'),
  ('Decision log mencatat...', 'Keputusan, waktu, alasan dan pengambil keputusan', ['Hanya warna dashboard', 'Hanya jumlah kursi', 'Password setiap pengguna'], 'Decision log mendukung penelusuran alasan dan tanggung jawab tindakan.'),
  ('Bukti dalam respons insiden dapat berupa...', 'Log dan artefak yang membantu merekonstruksi kejadian', ['Hanya opini tanpa sumber', 'Hanya nama tim', 'Hanya tampilan dekoratif'], 'Bukti relevan digunakan untuk memahami kejadian dan mendukung keputusan.'),
  ('Label laporan latihan ini adalah...', 'SIMULASI KELAS DUMMY', ['Insiden nyata terkonfirmasi', 'Rahasia perusahaan lain', 'Bukti penegakan hukum'], 'Label simulasi memperjelas bahwa laporan dibuat untuk latihan, bukan insiden nyata.'),
  ('Ketika penyebab belum diketahui, laporan sebaiknya...', 'Menyatakan ketidakpastian dan langkah pemeriksaan', ['Mengarang penyebab pasti', 'Menyalahkan seseorang', 'Menghapus semua pertanyaan'], 'Laporan harus jujur tentang keterbatasan bukti dan kebutuhan tindak lanjut.'),
  ('Sebelum tindakan yang mengganggu layanan, perlu...', 'Peninjauan dan persetujuan sesuai kewenangan', ['Mengabaikan dampaknya', 'Menonaktifkan semua sistem acak', 'Menyebarkan kredensial'], 'Tindakan berdampak memerlukan koordinasi dan otorisasi agar tidak menambah kerugian.'),
  ('Ringkasan laporan yang baik adalah...', 'Singkat, faktual dan relevan', ['Panjang tanpa sumber', 'Hanya dugaan pribadi', 'Berisi password pengguna'], 'Ringkasan memudahkan pembaca memahami temuan utama tanpa membuka informasi rahasia.'),
  ('Pelajaran setelah insiden berguna untuk...', 'Memperbaiki kontrol dan prosedur berikutnya', ['Menghapus seluruh dokumentasi', 'Menghindari evaluasi', 'Menetapkan semua akun publik'], 'Evaluasi pasca-insiden membantu meningkatkan kesiapan, kontrol dan proses.'),
 ],
]


def upgrade():
    if frappe.local.site != 'localhost':
        frappe.throw('Pembaruan demo hanya untuk localhost.')
    previous = frappe.session.user
    try:
        frappe.set_user('Administrator')
        rows = admin_panel.records()
        updated = []
        for module_index, module in enumerate(MODULES):
            path = f'quizzes/{IDENTIFIER}-quiz-{module_index+1}'
            if path not in rows:
                frappe.throw('Kuis demo belum tersedia. Tidak ada course lain yang diubah.')
            previous_data = admin_panel.record_data(rows[path])
            old_questions = previous_data.get('questions', [])
            items = []
            initial = [(q, options[correct], [v for i,v in enumerate(options) if i != correct],
                        'Jawaban yang tepat adalah '+options[correct]+'. Prinsip ini diterapkan sesuai materi '+module['title']+'.')
                       for q,options,correct in module['questions']]
            for index,(text,correct,distractors,explanation) in enumerate(initial+EXTRA[module_index]):
                options = list(distractors)
                while len(options) < 3:
                    options.append('Mengabaikan seluruh prosedur keamanan')
                correct_index = (index+module_index) % (len(options)+1)
                options.insert(correct_index, correct)
                old = old_questions[index] if index<len(old_questions) else {}
                items.append({**old, 'id':old.get('id') or f'demo-m{module_index+1}-q{index+1}',
                              'q':text, 'options':options, 'correct':correct_index,
                              'time':90, 'points':1, 'explanation':explanation})
            assert len(items) == 15
            saved = admin_panel.write_record(path, {'questions':items, 'presentation':'game',
                      'showAnswers':True, 'sound':True, 'status':'published'}, mode='update')['data']
            updated.append({'module':module_index+1, 'quiz':saved['_native_name'], 'questions':len(items)})
        frappe.db.commit()
        return {'updated':updated, 'course':'demo-cyber-security-modul-kuis-dan-praktik', 'enrollments_unchanged':True}
    except Exception:
        frappe.db.rollback()
        raise
    finally:
        frappe.set_user(previous)
