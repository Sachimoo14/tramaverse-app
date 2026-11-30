"""Explicit, idempotent local demo questions using the existing checked task UI."""
import frappe


QUESTIONS = [
    ('Menentukan kontrol aset', [
        'Salinan dokumen kerja hilang karena perangkat rusak. Kontrol apa yang membantu memulihkannya? | cadangan data | backup | pencadangan | petunjuk: Simpan salinan di lokasi terpisah.',
        'Data nilai diubah tanpa izin. Prinsip CIA apa yang terganggu? | integritas | integrity | petunjuk: Prinsip ini menjaga ketepatan data.',
        'Dokumen internal hanya boleh dibuka sesuai tugas pengguna. Prinsip akses apa yang digunakan? | hak akses minimum | least privilege | petunjuk: Berikan izin sesedikit yang diperlukan.'
    ]),
    ('Memilih pengamanan akses', [
        'Selain password, login meminta kode dari aplikasi autentikator. Pengamanan ini disebut apa? | mfa | 2fa | autentikasi multifaktor | petunjuk: Menggunakan lebih dari satu faktor.',
        'Seseorang meminta kode rahasia login melalui pesan mendesak. Kode apa yang tidak boleh dibagikan? | otp | petunjuk: Singkatan kode sekali pakai.',
        'Akun staf pindah divisi tetapi masih punya akses lama. Apa yang perlu ditinjau? | hak akses | izin akses | permission | petunjuk: Sesuaikan izin dengan tugas sekarang.'
    ]),
    ('Membaca log Windows', [
        'Event ID Windows untuk login gagal adalah berapa? | 4625 | petunjuk: Cari ID kegagalan autentikasi.',
        'Event ID Windows untuk login berhasil adalah berapa? | 4624 | petunjuk: Angkanya satu sebelum ID login gagal.',
        'Untuk menyusun urutan kejadian dari log, informasi waktu disebut apa? | timestamp | cap waktu | waktu | petunjuk: Tanggal dan jam pada setiap baris log.'
    ]),
    ('Menelusuri log Linux', [
        'Perintah Linux untuk menampilkan isi berkas events.log adalah apa? | cat events.log | petunjuk: Gunakan cat diikuti nama berkas.',
        'Perintah untuk mencari kata failed dalam events.log adalah apa? | grep failed events.log | petunjuk: Gunakan grep, kata pencarian, lalu nama berkas.',
        'Banyak kegagalan login berulang dapat mengindikasikan tebakan password. Teknik ini disebut apa? | brute force | bruteforce | petunjuk: Penyerang mencoba banyak kombinasi.'
    ]),
    ('Menyusun respons insiden', [
        'Catatan kronologis kejadian dalam laporan disebut apa? | timeline | lini masa | kronologi | petunjuk: Susun fakta berdasarkan waktu.',
        'Meneruskan insiden ke penanggung jawab sesuai prosedur disebut apa? | eskalasi | escalation | petunjuk: Libatkan pihak yang berwenang.',
        'Log dan tangkapan layar yang mendukung investigasi disebut apa? | bukti | evidence | petunjuk: Digunakan untuk mendukung fakta, bukan dugaan.'
    ])
]


def verify():
    """Read-only check of native questions, answer keys, and the editable model."""
    if frappe.local.site != 'localhost':
        frappe.throw('Hanya untuk localhost.')
    from lms.lms import admin_panel
    from lms.lms.demo_learning import IDENTIFIER
    from lms.lms.participant_dashboard import _answer_hash
    payload = frappe.db.get_value(admin_panel.RECORD,
                                 {'record_key': 'courses/' + IDENTIFIER}, 'payload')
    model = admin_panel.unpack(payload, {})
    checked = 0
    for index, (_, lines) in enumerate(QUESTIONS, 1):
        module = next(m for m in model['modules'] if m['id'] == f'demo-m{index}')
        lesson = next(l for l in module['lessons'] if l['id'] == f'demo-m{index}-materi')
        block_id = f'demo-m{index}-standard-v2'
        assert sum(b.get('id') == block_id for b in lesson['blocks']) == 1
        content = frappe.parse_json(frappe.db.get_value(
            'Course Lesson', lesson.get('_native_name') or lesson['id'], 'content'))
        blocks = [b for b in content['blocks'] if b.get('id') == block_id]
        assert len(blocks) == 1
        data = blocks[0]['data']
        assert data['layout'] == 'inline' and len(data['questions']) == 3
        for question, line in zip(data['questions'], lines):
            assert _answer_hash(data['assignment'], line.split('|')[1].strip()) in question['hash']
            assert _answer_hash(data['assignment'], 'jawaban keliru untuk pengujian') not in question['hash']
            assert question['hint']
            checked += 1
    return {'verified_questions': checked, 'standard_inline_layout': True,
            'correct_and_incorrect_keys_verified': True, 'admin_synced': True}


def run():
    if frappe.local.site != 'localhost':
        frappe.throw('Perintah ini hanya untuk demo localhost.')
    from lms.lms import admin_panel
    from lms.lms.demo_learning import IDENTIFIER
    previous = frappe.session.user
    added = []
    try:
        frappe.set_user('Administrator')
        row = frappe.db.get_value(admin_panel.RECORD, {'record_key': 'courses/' + IDENTIFIER},
                                  ['name', 'payload', 'native_refs'], as_dict=True)
        if not row:
            frappe.throw('Course demo belum tersedia.')
        model = admin_panel.unpack(row.payload, {})
        course = admin_panel.unpack(row.native_refs, {}).get('name') or model.get('_native_name')
        for index, (title, questions) in enumerate(QUESTIONS, 1):
            module = next(m for m in model['modules'] if m['id'] == f'demo-m{index}')
            lesson = next(l for l in module['lessons'] if l['id'] == f'demo-m{index}-materi')
            block_id = f'demo-m{index}-standard-v2'
            if any(b.get('id') == block_id for b in lesson['blocks']):
                continue
            native_name = lesson.get('_native_name') or lesson['id']
            native = frappe.get_doc('Course Lesson', native_name)
            if native.course != course:
                frappe.throw('Lesson bukan milik course demo.')
            document = frappe.parse_json(native.content or '{}')
            if any(b.get('id') == block_id for b in document.get('blocks', [])):
                frappe.throw('Data Mini Task tidak sinkron; tidak ada materi yang ditimpa.')
            block = {'id': block_id, 'type': 'minitask',
                     'title': f'Mini Task Baru Modul {index}: {title}',
                     'content': {'prompt': '<p>Jawab tiga pertanyaan singkat berdasarkan materi modul. Gunakan petunjuk bila diperlukan.</p>',
                                 'checks': '\n'.join(questions), 'layout': 'inline', 'answerType': 'text'}}
            compiled = admin_panel.compile_blocks([block], course)['blocks']
            assert len(compiled[0]['data']['questions']) == 3
            document.setdefault('blocks', []).extend(compiled)
            native.content = frappe.as_json(document)
            native.save(ignore_permissions=True)
            lesson['blocks'].append(block)
            lesson['_native_modified'] = str(native.modified)
            lesson['_source_blocks'] = admin_panel.digest(lesson['blocks'])
            added.append(block_id)
        if added:
            frappe.db.set_value(admin_panel.RECORD, row.name, 'payload', frappe.as_json(model))
        frappe.db.commit()
        return {'added': added, 'questions_added': len(added) * 3, 'existing_answers_retained': True}
    except Exception:
        frappe.db.rollback()
        raise
    finally:
        frappe.set_user(previous)
