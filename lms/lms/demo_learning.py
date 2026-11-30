"""Explicit, idempotent localhost-only demo content. Not a public API or migration."""
import frappe

from lms.lms import admin_panel

IDENTIFIER = 'demo-cyber-security-modul-praktik'
TITLE = 'Demo Cyber Security - Modul, Kuis dan Praktik'

# Text and exercises are examples, independent of any existing participant course.
MODULES = [
    {
        'title':'Fondasi Keamanan Digital', 'lesson':'Aset, Ancaman dan Risiko', 'os':'Windows',
        'body':'''## Tujuan pembelajaran
Kenali aset digital, ancaman, dan risiko melalui contoh sederhana. Materi ini adalah kelas dummy untuk mencoba alur belajar.

- Kerahasiaan: informasi hanya diakses oleh pihak yang berhak.
- Integritas: informasi tetap benar dan tidak diubah tanpa izin.
- Ketersediaan: layanan dapat digunakan saat dibutuhkan.

### Contoh kasus
Laptop kerja menyimpan dokumen internal. Kehilangan laptop adalah kejadian; terbukanya dokumen merupakan dampak pada kerahasiaan.

| Aset | Ancaman | Kontrol dasar |
| --- | --- | --- |
| Dokumen | Akses tanpa izin | Hak akses minimum |
| Akun | Password diketahui orang lain | MFA |
| Data | File terhapus | Cadangan data |''',
        'lab':'''<p>Contoh Lab Task Windows: inventaris perangkat milik sendiri. Tidak diperlukan VM atau koneksi ke sistem lain.</p><ol><li>Buka Settings, lalu System dan About.</li><li>Catat versi Windows tanpa menyalin nomor seri atau identitas pribadi.</li><li>Buat daftar tiga aset digital dan kontrol perlindungannya.</li></ol><p>Jika tidak memakai Windows, gunakan contoh aset pada materi dan tulis bahwa jawaban memakai data simulasi.</p>''',
        'questions':[
            ('Kontrol yang membantu menjaga kerahasiaan dokumen adalah...', ['Hak akses minimum','Membagikan password','Menonaktifkan penguncian layar'],0),
            ('Cadangan data terutama membantu memulihkan...', ['Ketersediaan data','Warna tampilan','Nama aplikasi'],0),
        ],
    },
    {
        'title':'Identitas dan Akses', 'lesson':'Password, MFA dan Hak Akses', 'os':'Linux',
        'body':'''## Melindungi identitas digital
Gunakan password unik untuk setiap akun dan aktifkan MFA. Jangan membagikan kode sekali pakai kepada siapa pun.

### Hak akses minimum
Akun hanya memperoleh akses yang diperlukan untuk tugasnya. Pisahkan akun harian dan akun administrasi.

### Catatan kecil
Permintaan mendesak untuk mengirim kode OTP adalah tanda yang perlu diperiksa melalui kanal resmi.

### Latihan singkat
Sebutkan dua hal yang harus diperiksa sebelum menyetujui permintaan akses.''',
        'lab':'''<p>Contoh Lab Task Linux: identifikasi konteks pengguna pada komputer atau VM milik sendiri.</p><ol><li>Buka terminal.</li><li>Jalankan <code>whoami</code> dan <code>pwd</code>.</li><li>Jelaskan perbedaan identitas pengguna dan lokasi direktori kerja.</li></ol><p>Jangan mengubah izin file atau memakai sistem pihak lain. Alternatif simulasi: pengguna <code>student-demo</code>, direktori <code>/home/student-demo</code>.</p>''',
        'questions':[
            ('Fungsi MFA adalah...', ['Menambah faktor verifikasi akun','Menggantikan semua cadangan','Membuat akun menjadi publik'],0),
            ('Saat seseorang meminta kode OTP, tindakan yang sesuai adalah...', ['Verifikasi melalui kanal resmi tanpa membagikan kode','Segera mengirim kode','Meneruskan kode ke grup'],0),
        ],
    },
    {
        'title':'Analisis Log Windows', 'lesson':'Membaca Waktu, Sumber dan Event', 'os':'Windows',
        'body':'''## Mengenal log Windows
Log membantu menyusun urutan kejadian. Catat waktu, sumber, nama event, dan konteks sebelum menarik kesimpulan.

### Data simulasi
| Waktu | Perangkat | Kejadian |
| --- | --- | --- |
| 09:00 | WIN-DEMO | Login gagal |
| 09:02 | WIN-DEMO | Login gagal |
| 09:05 | WIN-DEMO | Login berhasil |

Beberapa login gagal belum cukup untuk menyatakan adanya serangan. Periksa konteks seperti perubahan password atau kesalahan pengguna.

### Notebook admin
Pisahkan fakta yang tercatat dari dugaan dan pertanyaan lanjutan.''',
        'lab':'''<p>Contoh Lab Task Windows: buat timeline dari tabel simulasi pada materi.</p><ol><li>Urutkan ketiga kejadian berdasarkan waktu.</li><li>Tuliskan satu fakta dan satu dugaan secara terpisah.</li><li>Jika tersedia Windows milik sendiri, buka Event Viewer dan amati nama kolom tanpa menghapus atau mengubah log.</li></ol><p>Jawaban dapat sepenuhnya memakai data simulasi, tanpa menyertakan log pribadi.</p>''',
        'questions':[
            ('Sebelum menarik kesimpulan dari login gagal, kita perlu...', ['Memeriksa konteks dan urutan kejadian','Langsung menghapus log','Mengabaikan waktu kejadian'],0),
            ('Informasi utama untuk menyusun timeline adalah...', ['Waktu kejadian','Warna ikon','Ukuran wallpaper'],0),
        ],
    },
    {
        'title':'Analisis Log Linux', 'lesson':'Membaca Log dan Mencatat Temuan', 'os':'Linux',
        'body':'''## Membaca log secara terstruktur
Identifikasi waktu, host, proses, dan pesan. Gunakan data contoh berikut untuk latihan tanpa mengakses sistem lain.

```text
10:00 linux-demo app-demo: service started
10:03 linux-demo auth-demo: login failed for student-demo
10:04 linux-demo auth-demo: login succeeded for student-demo
```

### Format catatan temuan
- Waktu dan sumber log.
- Fakta yang teramati.
- Pertanyaan yang masih perlu dikonfirmasi.
- Langkah pemeriksaan berikutnya.

Jangan menyalin informasi rahasia atau mengubah log asli selama latihan.''',
        'lab':'''<p>Contoh Lab Task Linux: analisis tiga baris log simulasi pada materi.</p><ol><li>Kelompokkan log berdasarkan nama proses.</li><li>Tulis urutan login gagal dan berhasil.</li><li>Buka terminal milik sendiri dan jalankan <code>date</code> untuk mengamati format waktu, jika tersedia.</li><li>Bandingkan format waktu lokal dengan waktu pada log simulasi.</li></ol><p>Tidak diperlukan akses root maupun perubahan konfigurasi.</p>''',
        'questions':[
            ('Fakta yang terlihat dari log simulasi adalah...', ['Login gagal diikuti login berhasil','Semua file pasti hilang','Seluruh jaringan pasti berhenti'],0),
            ('Catatan temuan yang baik memisahkan...', ['Fakta dan dugaan','Nama depan dan warna','Aplikasi dan wallpaper'],0),
        ],
    },
    {
        'title':'Respons Insiden dan Pelaporan', 'lesson':'Triage dan Laporan Temuan', 'os':'Linux',
        'body':'''## Menyusun respons awal
Kumpulkan konteks, nilai dampak, dan dokumentasikan alasan tindakan. Eskalasi dilakukan kepada penanggung jawab sesuai prosedur organisasi.

### Contoh alur
1. Identifikasi kejadian dan aset yang terlibat.
2. Susun timeline berdasarkan fakta.
3. Nilai dampak serta pertanyaan yang belum terjawab.
4. Usulkan langkah berikutnya untuk ditinjau penanggung jawab.

| Bagian laporan | Isi |
| --- | --- |
| Ringkasan | Apa yang teramati |
| Timeline | Urutan fakta dan waktu |
| Dampak | Aset atau layanan terkait |
| Tindak lanjut | Usulan yang masih perlu disetujui |

Materi ini hanya contoh pembelajaran, bukan laporan insiden nyata.''',
        'lab':'''<p>Contoh Lab Task: buat laporan singkat dari log Linux simulasi pada modul sebelumnya.</p><ol><li>Tuliskan ringkasan maksimal tiga kalimat.</li><li>Buat tabel waktu, kejadian, dan catatan.</li><li>Bedakan tindakan yang sudah dilakukan dari usulan tindakan.</li><li>Sertakan label <strong>SIMULASI KELAS DUMMY</strong> pada laporan.</li></ol><p>Cukup kirim jawaban teks. Tidak diperlukan VM, pemindaian jaringan, atau penanganan insiden sungguhan.</p>''',
        'questions':[
            ('Laporan awal sebaiknya berisi...', ['Fakta, timeline dan pertanyaan lanjutan','Hanya dugaan tanpa sumber','Password pengguna'],0),
            ('Sebelum melakukan tindakan berdampak, peserta perlu...', ['Mengikuti prosedur dan meminta peninjauan penanggung jawab','Mengubah sistem pihak lain','Menghapus semua bukti'],0),
        ],
    },
]



# Module 1 Mini Task: auto-checked risk mapping (questions | accepted answers).
RISK_PROMPT=('<h2>Membuat Risk Mapping Aset dari Data Dummy</h2><h3>Instruksi</h3><p>Baca data dummy aset di bawah ini. Tentukan prinsip CIA yang terdampak dan kontrol dasar yang perlu ditambahkan, lalu jawab setiap pertanyaan di panel Jawaban.</p>'
    '<h3>Data Dummy</h3><table><tr><th>Aset</th><th>Jenis</th><th>Pemilik</th><th>Ancaman</th><th>Kontrol saat ini</th></tr>'
    '<tr><td>Dokumen gaji 2026</td><td>Data</td><td>HR</td><td>Dibuka karyawan lain</td><td>Folder bersama tanpa izin</td></tr>'
    '<tr><td>Akun email direktur</td><td>Akun</td><td>Direktur</td><td>Password bocor</td><td>Password saja</td></tr>'
    '<tr><td>Server file</td><td>Perangkat</td><td>IT</td><td>Ransomware menghapus file</td><td>Belum ada cadangan</td></tr>'
    '<tr><td>Laporan keuangan</td><td>Data</td><td>Finance</td><td>Angka diubah tanpa izin</td><td>Siapa saja bisa edit</td></tr>'
    '<tr><td>Website kelas</td><td>Layanan</td><td>IT</td><td>Server mati</td><td>Satu server</td></tr></table>')
RISK_CHECKS='\n'.join([
    'Dokumen gaji 2026 bisa dibuka karyawan lain. Prinsip CIA apa yang terdampak? | kerahasiaan | confidentiality',
    'Laporan keuangan bisa diubah siapa saja. Prinsip apa yang terancam? | integritas | integrity',
    'Aset mana yang paling berisiko kehilangan data karena belum punya cadangan? | server file | server',
    'Kontrol dasar apa yang perlu ditambahkan pada akun email direktur? | mfa | 2fa | multi factor authentication | autentikasi multifaktor',
    'Website kelas mati karena hanya ada satu server. Prinsip CIA apa yang terdampak? | ketersediaan | availability',
])
# Module 1, lesson 1.1: inline auto-checked Mini Task (pertanyaan | jawaban | ... | petunjuk: ...).
QUICK_CHECKS='\n'.join([
    'Prinsip apa yang memastikan informasi hanya diakses oleh pihak yang berhak? | kerahasiaan | confidentiality | petunjuk: Lihat poin pertama pada Materi Pembelajaran.',
    'Prinsip apa yang menjaga informasi tetap benar dan tidak diubah tanpa izin? | integritas | integrity | petunjuk: Lihat poin kedua pada Materi Pembelajaran.',
    'File laporan terhapus sehingga tim tidak bisa bekerja. Prinsip apa yang terdampak? | ketersediaan | availability | petunjuk: Layanan atau data tidak bisa digunakan saat dibutuhkan.',
    'Lihat tabel Contoh kasus. Kontrol dasar apa yang melindungi akun walau password diketahui orang lain? | mfa | 2fa | multi factor authentication | petunjuk: Singkatan tiga huruf pada baris Akun.',
    'Kontrol dasar apa yang mencegah data hilang saat file terhapus? (2 kata) | cadangan data | backup data | petunjuk: Lihat baris Data pada tabel Contoh kasus.',
])
QUICK_BLOCK={'id':'demo-m1-quick','type':'minitask','title':'Mini Task Modul 1: Cek Konsep CIA',
    'content':{'prompt':'<p>Jawab 5 soal singkat dari materi di atas.</p>','checks':QUICK_CHECKS,'layout':'inline','answerType':'text','points':100}}
def create():
    if frappe.local.site != 'localhost':
        frappe.throw('Demo ini hanya boleh dibuat di localhost.')
    from lms.lms.access import require
    previous=frappe.session.user
    try:
        frappe.set_user('Administrator')
        require('courses','create')
        path='courses/'+IDENTIFIER
        existing=admin_panel.records().get(path)
        if existing:
            course=admin_panel.native_id('courses',IDENTIFIER)
            return describe(course,created=False)
        if frappe.db.exists('LMS Course',{'title':TITLE}):
            frappe.throw('Judul kelas demo sudah dipakai. Tidak ada course yang ditimpa.')
        categories=frappe.get_all('LMS Category',pluck='name',order_by='name')
        category=next((name for name in categories if name.lower().replace(' ','')=='cybersecurity'),None) or (categories[0] if categories else '')
        model={'title':TITLE,'description':'<p><strong>KELAS DUMMY.</strong> Contoh terpisah untuk mencoba modul, catatan pribadi, diskusi, kuis, Mini Task, dan Lab Task Windows/Linux. Semua skenario dan log adalah simulasi. Tidak menyediakan VM otomatis. Materi dapat diedit melalui Admin LMS.</p>',
               'category':category,'status':'published','paid':False,'price':0,'certificate':False,
               'coverUrl':'/assets/lms/images/course-threat-detector.png','modules':[]}
        quiz_ids=[]
        for index,module in enumerate(MODULES,1):
            quiz_id=IDENTIFIER+'-quiz-'+str(index)
            quiz=admin_panel.write_record('quizzes/'+quiz_id,{'title':f'Demo - Kuis Modul {index}: {module["title"]}','passing':70,'status':'draft','questions':[
                {'q':q,'options':options,'correct':correct,'points':1} for q,options,correct in module['questions']
            ]})['data']
            quiz_ids.append(quiz_id)
            prefix=f'demo-m{index}'
            lessons=[
                {'id':prefix+'-materi','title':module['lesson'],'published':True,'preview':index==1,'blocks':[
                    {'id':prefix+'-text','type':'materi','title':'Materi Pembelajaran','content':{'body':module['body']}},
                    {'id':prefix+'-note','type':'materi','title':'Catatan kecil dari admin','content':{'body':'## Pengingat\nGunakan tab My Notes untuk catatan pribadi. Gunakan tab Diskusi untuk bertanya. Materi dan data pada kelas ini adalah contoh.'}},
                ]},
                {'id':prefix+'-praktik','title':f'Praktik {module["os"]} dan Catatan Temuan','published':True,'blocks':[
                    {'id':prefix+'-brief','type':'materi','title':'Panduan Praktik','content':{'body':'## Persiapan\nBaca materi modul terlebih dahulu. Gunakan perangkat sendiri atau data simulasi. Kirim Mini Task dan laporan Lab Task pada kolom masing-masing.'}},
                    {'id':prefix+'-mini','type':'minitask','title':f'Mini Task Modul {index}: Ringkasan Temuan','content':{'prompt':RISK_PROMPT,'checks':RISK_CHECKS,'layout':'panel','answerType':'text','points':100} if index==1 else {'prompt':f'<p>Tuliskan tiga poin yang Anda pelajari tentang <strong>{module["title"]}</strong>. Tambahkan satu pertanyaan yang ingin didiskusikan.</p>','answerType':'text','points':100}},
                    {'id':prefix+'-lab','type':'tasklab','title':f'Lab Task {module["os"]} Modul {index}','content':{'prompt':module['lab'],'answerType':'text','environment':module['os'],'points':100,'steps':[]}},
                ]},
                {'id':prefix+'-kuis','title':f'Kuis Modul {index}: {module["title"]}','published':True,'blocks':[
                    {'id':prefix+'-quiz-guide','type':'materi','title':'Petunjuk Kuis','content':{'body':'## Uji pemahaman\nKerjakan dua soal berdasarkan materi modul. Nilai dan progres berasal dari jawaban Anda sendiri, bukan angka contoh.'}},
                    admin_panel.native_block({'id':prefix+'-quiz','type':'quiz','data':{'quiz':quiz['_native_name']}}),
                ]},
            ]
            if index==1:lessons[0]['blocks'].append(dict(QUICK_BLOCK,content=dict(QUICK_BLOCK['content'])))
            model['modules'].append({'id':prefix,'title':module['title'],'published':True,'lessons':lessons})
        # Only the standard checked Mini Tasks belong in the demo. The old
        # free-response summary forms were explicitly retired from the course.
        for module in model['modules']:
            for item in module['lessons']:
                item['blocks']=[block for block in item['blocks'] if block.get('type')!='minitask' or block.get('content',{}).get('checks')]
        saved=admin_panel.write_record(path,model)['data']
        course=saved['_native_name']
        for index,quiz_id in enumerate(quiz_ids):
            module=saved['modules'][index]
            admin_panel.write_record('quizzes/'+quiz_id,{'courseId':IDENTIFIER,'moduleId':module['id'],'lessonId':module['lessons'][2]['id'],'status':'published'},mode='update')
        result=describe(course,created=True)
        assert result['modules']==5 and result['lessons']==15 and result['quizzes']==5 and result['assignments']==11,result
        frappe.db.commit()
        return result
    except Exception:
        frappe.db.rollback()
        raise
    finally:
        frappe.set_user(previous)


def describe(course,created=False):
    outline=frappe.get_doc('LMS Course',course)
    return {'created':created,'course':course,'title':outline.title,'modules':len(outline.chapters),
            'lessons':frappe.db.count('Course Lesson',{'course':course}),
            'quizzes':frappe.db.count('LMS Quiz',{'course':course}),
            'assignments':frappe.db.count('LMS Assignment',{'course':course}),
            'enrollments':frappe.db.count('LMS Enrollment',{'course':course}),
            'url':'/lms/courses/'+course,'admin_url':'/lms/user/administrator?section=editor&course='+IDENTIFIER}


def upgrade_experience():
    """Add only the explicitly requested demo lab/quiz presentation, preserving enrollments."""
    if frappe.local.site!='localhost':frappe.throw('Hanya untuk localhost.')
    from lms.lms.access import record,store
    previous=frappe.session.user
    try:
        frappe.set_user('Administrator')
        _,marker=record('demo-experience/'+IDENTIFIER)
        if marker.get('version')==1:return {'updated':False}
        native=admin_panel.native_id('courses',IDENTIFIER)
        rows=admin_panel.records()
        model=admin_panel.project_course(frappe.get_doc('LMS Course',native),admin_panel.record_data(rows['courses/'+IDENTIFIER]),IDENTIFIER)
        for index,module in enumerate(model['modules'],1):
            win=index in (1,3)
            lab_id=IDENTIFIER+'-lab-'+str(index)
            cwd='C:/Users/student' if win else '/home/student'
            log='09:00 WIN-DEMO login failed\n09:02 WIN-DEMO login failed\n09:05 WIN-DEMO login succeeded' if win else '10:00 kali-demo service started\n10:03 kali-demo login failed for student\n10:04 kali-demo login succeeded for student'
            admin_panel.write_record('labs/'+lab_id,{'title':f'Demo Lab {"Windows" if win else "Kali Linux"} Modul {index}','os':'Windows' if win else 'Kali Linux','mode':'sim','status':'published','courseId':IDENTIFIER,'moduleId':module['id'],'lessonId':module['lessons'][1]['id'],'cwd':cwd,'user':'student','hostname':'win-demo' if win else 'kali-demo','intro':'Baca readme.txt dan events.log. Temukan dua kejadian login gagal, susun timeline, lalu kirim ringkasan pada laporan Lab Task. Seluruh log adalah data simulasi.','files':[{'path':cwd+'/readme.txt','content':'LATIHAN SIMULASI: baca events.log, catat fakta dan satu pertanyaan lanjutan. Jangan sertakan data pribadi.'},{'path':cwd+'/events.log','content':log}],'commands':[{'cmd':'Get-Content events.log','output':log}] if win else []})
            for lesson in module.get('lessons',[]):
                for block in lesson.get('blocks',[]):
                    if block.get('type')=='tasklab':
                        block['content']['labId']=lab_id
                        block['content']['environment']='Windows' if win else 'Kali Linux'
            admin_panel.write_record('quizzes/'+IDENTIFIER+'-quiz-'+str(index),{'presentation':'game','sound':True,'showAnswers':True,'description':'Uji pemahaman '+module['title']+'. Pilih jawaban yang tepat sebelum waktu habis. Hasil disimpan pada kursus Anda.'},mode='update')
        admin_panel.write_record('courses/'+IDENTIFIER,model)
        store('demo-experience/'+IDENTIFIER,{'version':1})
        frappe.db.commit()
        return {'updated':True,'labs':5,'quizzes':5,'enrollments_unchanged':True}
    except Exception:
        frappe.db.rollback();raise
    finally:frappe.set_user(previous)


# --- Lab Practice rooms (tasks + simulated machines) ------------------------
WIN_LOG = '''02:10:44  4624  login berhasil  user=admin  ip=10.0.0.5
02:14:07  4625  login gagal     user=budi   ip=10.0.0.23
02:15:12  4625  login gagal     user=budi   ip=10.0.0.23
02:16:31  4625  login gagal     user=budi   ip=10.0.0.23
02:18:02  4624  login berhasil  user=budi   ip=10.0.0.23'''


def _intro_task(text):
    return {'title':'Pengantar','body':text,'question':'Saya sudah membaca tujuan lab ini.'}


def _start_task(os_name, extra):
    return {'title':'Menyalakan Mesin','question':'Mesin sudah menyala dan desktop sudah tampil.',
            'body':f'## Mulai mesin\nKlik tombol hijau di bawah untuk menyalakan mesin {os_name}. Desktop akan muncul di sebelah kanan dalam ± 1 menit.\n[[mulai-mesin]]\n'+extra}


NMAP_BANK = 'Nmap scan report for bank-trama.lab (10.10.24.80)\nPORT     STATE SERVICE\n22/tcp   open  ssh\n80/tcp   open  http\n3306/tcp open  mysql\nNmap done: 1 IP address (1 host up) scanned'
LOGIN_HTML = '<form action="/login" method="POST">\n  <input name="username"> <input name="password" type="password">\n</form>\n<!-- dev: query login belum pakai prepared statement -->'
SECRET_HTML = '<h1>Panel Rahasia</h1>\n<p>Halaman ini tidak tertaut dari menu.</p>\n<!-- FLAG: TRAMA{robots-bukan-pengaman} -->'

LAB_ROOMS = {
    1: {'title':'Lab Practice Modul 1: Investigasi Login Gagal','desktop':'windows','os':'Windows','ip':'10.10.24.117','difficulty':'Menengah','duration_minutes':30,
        'intro':'Masuk ke mesin Windows, telusuri log keamanan, dan temukan jejak penyerang yang mencoba menebak password.',
        'objectives':'Nyalakan mesin lab\nKenali berkas di Desktop\nInvestigasi login gagal di events.log\nKirim flag dari flag.txt',
        'user':'student','hostname':'WIN-LAB','cwd':'C:/Users/student/Desktop','commands':[],
        'files':[{'path':'C:/Users/student/Desktop/readme.txt','content':'Misi: investigasi login gagal (Event ID 4625) di events.log.\nCatat akun, IP sumber, dan waktu kejadian.\nSetelah selesai, buka flag.txt.\nSeluruh data di mesin ini adalah simulasi.'},
                 {'path':'C:/Users/student/Desktop/events.log','content':WIN_LOG},
                 {'path':'C:/Users/student/Desktop/flag.txt','content':'TRAMA{4625-budi-10.0.0.23}'}],
        'tasks':[_intro_task('## Selamat datang, analis\nSemalam ada laporan akun **budi** terkunci. Tugas Anda menelusuri log keamanan Windows untuk memastikan apakah ada yang mencoba menebak password.\n\n- Nyalakan mesin lab Windows.\n- Baca log keamanan dengan Command Prompt.\n- Temukan asal serangan dan ambil flag sebagai bukti.'),
                 _start_task('Windows','## Kenali desktop\nDi desktop ada tiga berkas. Klik ikonnya untuk membuka isinya, atau gunakan perintah di Command Prompt.\n[[desktop]]'),
                 {'title':'Membaca Log Keamanan','body':'## Buka Command Prompt\nSemua perintah dijalankan di `Command Prompt`. Ikonnya terlihat seperti ini:\n[[ikon-cmd]]\n## Menyaring login gagal\nWindows mencatat login gagal dengan Event ID `4625`. Gunakan `findstr` untuk menampilkan baris yang mengandung angka itu:\n```\nfindstr 4625 events.log\n```\nSetiap baris yang muncul adalah satu percobaan login gagal. Perhatikan nilai `user=` dan `ip=`.',
                  'question':'Berapa kali login gagal (Event ID 4625) tercatat di events.log?','answers':'3 | tiga','hint':'Hitung baris yang muncul setelah menjalankan findstr 4625 events.log.'},
                 {'title':'Menemukan Penyerang','body':'## Dari mana asalnya?\nSemua percobaan login gagal datang dari alamat yang sama. Lihat kembali kolom `ip=` pada hasil `findstr`.\n\nSetelah tiga kali gagal, ada login **berhasil** dari alamat yang sama. Ini tanda password berhasil ditebak.',
                  'question':'Dari alamat IP mana percobaan login gagal berasal?','answers':'10.0.0.23','hint':'Nilai setelah ip= pada baris 4625.'},
                 {'title':'Ambil Flag','body':'## Buka flag.txt\nFlag adalah bukti bahwa investigasi selesai. Tampilkan isinya:\n```\ntype flag.txt\n```\nSalin seluruh teks flag, termasuk kurung kurawal.',
                  'question':'Apa isi flag.txt?','answers':'TRAMA{4625-budi-10.0.0.23}','hint':'Jalankan type flag.txt lalu salin seluruh isinya.'}]},
    2: {'title':'Lab Practice: Recon Jaringan dengan Nmap','desktop':'linux','os':'Kali Linux','ip':'10.10.24.50','difficulty':'Menengah','duration_minutes':40,
        'intro':'Gunakan mesin Linux bergaya Kali untuk memetakan layanan di server target dan menemukan halaman yang disembunyikan.',
        'objectives':'Nyalakan mesin lab\nKenali target dari catatan\nPindai port dengan nmap\nTemukan halaman tersembunyi',
        'user':'analis','hostname':'kali','cwd':'/home/analis',
        'files':[{'path':'/home/analis/catatan.txt','content':'Target latihan : 10.10.24.50\nTugas          : temukan layanan terbuka dan halaman tersembunyi.'}],
        'commands':[{'cmd':'nmap -sV 10.10.24.50','output':'Starting Nmap 7.94 ( lab TramaVerse )\nNmap scan report for 10.10.24.50\nPORT     STATE SERVICE      VERSION\n22/tcp   open  ssh          OpenSSH 8.2p1 Ubuntu\n80/tcp   open  http         Apache httpd 2.4.41 ((Ubuntu))\n445/tcp  open  microsoft-ds Samba smbd 4.6.2\nNmap done: 1 IP address (1 host up) scanned'},
                    {'cmd':'nmap 10.10.24.50','output':'Starting Nmap 7.94 ( lab TramaVerse )\nNmap scan report for 10.10.24.50\nPORT     STATE SERVICE\n22/tcp   open  ssh\n80/tcp   open  http\n445/tcp  open  microsoft-ds\nNmap done: 1 IP address (1 host up) scanned\nTip: tambahkan -sV untuk melihat versi layanan.'},
                    {'cmd':'curl http://10.10.24.50/robots.txt','output':'User-agent: *\nDisallow: /panel-rahasia/'},
                    {'cmd':'curl http://10.10.24.50/panel-rahasia/','output':SECRET_HTML},
                    {'cmd':'curl http://10.10.24.50/panel-rahasia','output':SECRET_HTML},
                    {'cmd':'curl http://10.10.24.50*','output':'<h1>Selamat datang di server latihan</h1>\n<p>Tidak ada apa-apa di sini.</p>'}],
        'tasks':[_intro_task('## Misi pengintaian\nSebelum menguji keamanan sebuah server, analis memetakan dulu layanan yang terbuka. Di lab ini Anda memakai `nmap` dan `curl` dari mesin Linux bergaya Kali.\n\n- Baca catatan misi.\n- Pindai port dan versi layanan.\n- Temukan halaman yang sengaja disembunyikan.'),
                 _start_task('Linux','## Kenali desktop\nDi sebelah kanan ada terminal, folder Home, dan berkas catatan. Klik ikon catatan untuk membacanya.'),
                 {'title':'Kenali Target','body':'## Buka Terminal\nSemua perintah dijalankan di terminal. Ikonnya terlihat seperti ini:\n[[ikon-terminal]]\n[[buka-terminal]]\nBaca catatan misi:\n```\ncat catatan.txt\n```',
                  'question':'Berapa alamat IP server target?','answers':'10.10.24.50','hint':'Lihat baris "Target latihan" di catatan.txt.'},
                 {'title':'Memindai Port','body':'## Jalankan Nmap\n`nmap` memeriksa port yang terbuka di sebuah mesin. Tambahkan opsi `-sV` untuk melihat versi layanannya.\n```\nnmap -sV 10.10.24.50\n```\nBaris dengan status `open` adalah layanan yang bisa diakses dari jaringan.',
                  'question':'Versi Apache berapa yang berjalan di port 80?','answers':'2.4.41 | apache 2.4.41 | apache httpd 2.4.41','hint':'Lihat kolom VERSION pada baris 80/tcp.'},
                 {'title':'Menemukan Halaman Tersembunyi','body':'## Baca robots.txt\nBanyak situs mendaftar halaman yang tidak ingin diindeks mesin pencari di `robots.txt`.\n```\ncurl http://10.10.24.50/robots.txt\n```\nBuka folder yang tertulis di baris `Disallow` dengan `curl`, lalu cari flag di dalamnya.',
                  'question':'Apa flag yang tersimpan di halaman tersembunyi?','answers':'TRAMA{robots-bukan-pengaman}','hint':'Buka folder di baris Disallow dengan curl, lalu baca komentar HTML.'}]},
    4: {'title':'Lab Practice: Bank Trama — SQL Injection Dasar','desktop':'web','os':'Kali Linux','ip':'10.10.24.80','target':{'host':'bank-trama.lab','name':'Bank Trama'},
        'difficulty':'Menengah','duration_minutes':45,
        'intro':'Kenali tanda celah SQL injection pada form login situs bank fiktif, lalu pelajari cara mencegahnya.',
        'objectives':'Nyalakan AttackBox Kali\nIntai layanan server target\nAmati query di balik form login\nPahami cara mencegah SQL injection',
        'user':'analis','hostname':'kali','cwd':'/home/analis','files':[],
        'commands':[{'cmd':'nmap 10.10.24.80','output':NMAP_BANK},{'cmd':'nmap bank-trama.lab','output':NMAP_BANK},
                    {'cmd':'curl http://10.10.24.80/login','output':LOGIN_HTML},{'cmd':'curl http://bank-trama.lab/login','output':LOGIN_HTML},
                    {'cmd':'curl http://10.10.24.80/robots.txt','output':'User-agent: *\nDisallow:'}],
        'tasks':[_intro_task('## Situs bank fiktif\nBank Trama adalah situs latihan di dalam lab. Anda akan melihat bagaimana input pengguna yang langsung disisipkan ke query SQL membuka celah, lalu belajar cara menutupnya.\n\n- Situs dan datanya fiktif, hanya ada di mesin lab.\n- Jangan mencoba teknik ini pada situs sungguhan.'),
                 _start_task('AttackBox Kali','## Kenali AttackBox\nDi panel atas ada dua aplikasi: **Terminal** untuk perintah dan **Firefox** untuk membuka situs target.'),
                 {'title':'Mengintai Target','body':'## Buka Terminal\nSebelum menguji aplikasi, cari tahu layanan apa yang berjalan di server target. Buka terminal dari panel atas:\n[[ikon-terminal]]\n[[buka-terminal]]\n```\nnmap 10.10.24.80\n```\nPerhatikan layanan database yang ikut terbuka ke jaringan.',
                  'question':'Port database apa yang terbuka di server target?','answers':'3306 | 3306/tcp','hint':'Cari baris dengan layanan mysql.'},
                 {'title':'Mengamati Form Login','body':'## Lihat query di balik form\nDi bawah form login ada panel latihan yang menampilkan query SQL yang dijalankan server. Ketik nama apa pun di kolom `Username` dan perhatikan bagaimana teks Anda langsung masuk ke dalam query.\n[[buka-firefox]]\n## Tanda awal celah\nMasukkan satu tanda kutip di kolom username lalu klik Masuk. Jika aplikasi menampilkan pesan error database, berarti input pengguna disisipkan langsung ke query tanpa pengamanan.',
                  'question':'Kata pertama pada pesan error yang muncul?','answers':'You','hint':"Isi username dengan satu tanda kutip (') lalu klik Masuk."},
                 {'title':'Mencegah Celah','body':"## Masuk tanpa password\nCoba username `' OR 1=1 --` dengan password apa pun. Kondisi `1=1` selalu benar dan `--` membuat sisa query diabaikan, sehingga server mengira login berhasil.\n## Cara mencegahnya\nJangan menyambung input pengguna ke dalam teks query. Gunakan query berparameter agar input selalu diperlakukan sebagai data, bukan perintah SQL. Petunjuknya ada di komentar HTML halaman login.",
                  'question':'Teknik apa yang mencegah SQL injection pada query login? (dua kata, bahasa Inggris)','answers':'prepared statement | prepared statements | parameterized query | parameterized queries','hint':'Jalankan curl http://10.10.24.80/login dan baca komentar dev.'}]},
}


def upgrade_lab_practice():
    """Fill demo labs 1, 2 and 4 with Lab Practice rooms. Localhost only; participant answers stay intact."""
    if frappe.local.site!='localhost':frappe.throw('Hanya untuk localhost.')
    previous=frappe.session.user
    try:
        frappe.set_user('Administrator')
        updated=[]
        for index,room in LAB_ROOMS.items():
            path='labs/'+IDENTIFIER+'-lab-'+str(index)
            if not frappe.db.exists(admin_panel.RECORD,{'record_key':path,'archived':0}):continue
            admin_panel.write_record(path,{**room,'mode':'sim','motd':''},mode='update')
            updated.append(path)
        frappe.db.commit()
        return {'updated':updated}
    except Exception:
        frappe.db.rollback();raise
    finally:frappe.set_user(previous)
