"""Give demo question bars concise objectives without changing answer keys."""
import frappe


def heading(question):
    text = question.lower()
    rules = [
        (['hanya diakses', 'dibuka karyawan', 'diakses tanpa'], 'Menjaga Kerahasiaan Informasi'),
        (['tetap benar', 'diubah', 'altered'], 'Menjaga Keutuhan Data'),
        (['terhapus', 'tidak bisa bekerja'], 'Memastikan Layanan Tetap Tersedia'),
        (['password diketahui'], 'Melindungi Akun dengan Kontrol Tambahan'),
        (['file terhapus', 'salinan', 'cadangan'], 'Memulihkan Data dari Cadangan'),
        (['hak akses', 'pindah divisi', 'dokumen internal'], 'Membatasi Izin Sesuai Kebutuhan'),
        (['kode rahasia', 'otp'], 'Mengenali Permintaan Kode Rahasia'),
        (['autentikator', 'emailcontrol', 'email direktur'], 'Menerapkan Autentikasi Berlapis'),
        (['4625', 'login gagal adalah'], 'Mengidentifikasi Event Login Gagal'),
        (['4624', 'login berhasil adalah'], 'Mengidentifikasi Event Login Berhasil'),
        (['informasi waktu', 'kronologis'], 'Menyusun Kronologi Kejadian'),
        (['menampilkan isi'], 'Membaca Berkas Log Linux'),
        (['mencari kata'], 'Menyaring Kejadian dalam Log'),
        (['tebakan password'], 'Mengenali Percobaan Brute Force'),
        (['meneruskan insiden'], 'Melakukan Eskalasi Insiden'),
        (['tangkapan layar'], 'Mengumpulkan Bukti Investigasi'),
        (['ketersediaan', 'website', 'down'], 'Menilai Ketersediaan Layanan'),
        (['integritas', 'laporan'], 'Memeriksa Integritas Laporan'),
        (['kerahasiaan', 'gaji'], 'Melindungi Dokumen Sensitif'),
        (['mfa', 'password'], 'Memperkuat Keamanan Akun'),
        (['backup', 'server'], 'Menyiapkan Pemulihan Aset'),
    ]
    return next((title for keywords, title in rules if any(k in text for k in keywords)), 'Menerapkan Konsep Keamanan Digital')


def run():
    if frappe.local.site != 'localhost': frappe.throw('Hanya untuk localhost.')
    from lms.lms import admin_panel
    from lms.lms.demo_learning import IDENTIFIER
    row = frappe.db.get_value(admin_panel.RECORD, {'record_key':'courses/'+IDENTIFIER}, ['name','payload'], as_dict=True)
    model = admin_panel.unpack(row.payload,{})
    previous = frappe.session.user
    count = 0
    try:
        frappe.set_user('Administrator')
        for module in model['modules']:
            for lesson in module['lessons']:
                native = frappe.get_doc('Course Lesson',lesson.get('_native_name') or lesson['id'])
                document = frappe.parse_json(native.content or '{}')
                for block in lesson['blocks']:
                    if block.get('type') != 'minitask' or not block.get('content',{}).get('checks'): continue
                    match = next((b for b in document.get('blocks',[]) if b.get('id')==block['id']),None)
                    if not match: continue
                    lines = block['content']['checks'].splitlines()
                    used = set()
                    titles = []
                    for index, q in enumerate(match['data'].get('questions',[])):
                        title = heading(q['q'])
                        if title in used: title += ' — Penerapan '+str(index+1)
                        used.add(title)
                        q['title'] = title
                        titles.append(title)
                        count += 1
                    visible = 0
                    for index, line in enumerate(lines):
                        if line.strip().startswith('(sembunyi)') or not line.strip(): continue
                        if visible >= len(titles): break
                        parts = [p.strip() for p in line.split('|') if not p.strip().lower().startswith('judul:')]
                        lines[index] = ' | '.join(parts+['judul: '+titles[visible]])
                        visible += 1
                    block['content']['checks'] = '\n'.join(lines)
                native.content = frappe.as_json(document)
                native.save(ignore_permissions=True)
                lesson['_native_modified'] = str(native.modified)
                lesson['_source_blocks'] = admin_panel.digest(lesson['blocks'])
        frappe.db.set_value(admin_panel.RECORD,row.name,'payload',frappe.as_json(model))
        frappe.db.commit()
        return {'headings_updated':count,'answer_keys_and_progress_unchanged':True}
    except Exception:
        frappe.db.rollback()
        raise
    finally: frappe.set_user(previous)
