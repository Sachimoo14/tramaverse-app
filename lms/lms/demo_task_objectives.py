"""Local presentation update; keep question IDs, answers and completion history."""
import frappe


def run():
    from lms.lms import admin_panel
    from lms.lms.demo_learning import IDENTIFIER
    if frappe.local.site != 'localhost':
        frappe.throw('Hanya untuk localhost.')
    previous = frappe.session.user
    try:
        frappe.set_user('Administrator')
        row = frappe.db.get_value(admin_panel.RECORD, {'record_key':'courses/'+IDENTIFIER}, ['name','payload'], as_dict=True)
        model = admin_panel.unpack(row.payload,{})
        updated = 0
        for module in model['modules']:
            for lesson in module['lessons']:
                native = frappe.get_doc('Course Lesson',lesson.get('_native_name') or lesson['id'])
                doc = frappe.parse_json(native.content or '{}')
                for block in list(lesson['blocks']):
                    if block.get('type') != 'minitask' or not block.get('content',{}).get('checks'): continue
                    title = block.get('title','').split(':',1)[-1].strip()
                    block['title'] = title
                    assignment = block['content'].get('_assignment')
                    if assignment: frappe.db.set_value('LMS Assignment',assignment,'title',title)
                    if block['id'].endswith('-standard-v2'):
                        table_id = block['id']+'-reading'
                        if not any(b.get('id') == table_id for b in lesson['blocks']):
                            reading = {'id':table_id,'type':'materi','title':'Penerapan '+title,
                                'content':{'body':'## Penerapan '+title+'\n\nGunakan materi berikut sebagai panduan sebelum mengerjakan latihan berikutnya.\n\n| Tahap | Yang perlu diperhatikan |\n| --- | --- |\n| Kenali konteks | Baca situasi dan identifikasi aset atau kejadian yang dibahas. |\n| Periksa fakta | Gunakan konsep, catatan waktu, atau bukti dari materi modul. |\n| Tentukan tindakan | Pilih kontrol atau respons yang sesuai dengan situasinya. |'}}
                            lesson['blocks'].insert(lesson['blocks'].index(block),reading)
                            compiled = admin_panel.compile_blocks([reading],native.course)['blocks'][0]
                            pos = next(i for i,b in enumerate(doc['blocks']) if b.get('id')==block['id'])
                            doc['blocks'].insert(pos,compiled)
                            updated += 1
                native.content=frappe.as_json(doc)
                native.save(ignore_permissions=True)
                lesson['_native_modified']=str(native.modified)
                lesson['_source_blocks']=admin_panel.digest(lesson['blocks'])
        frappe.db.set_value(admin_panel.RECORD,row.name,'payload',frappe.as_json(model))
        frappe.db.commit()
        return {'material_tables_added':updated,'answers_preserved':True}
    except Exception:
        frappe.db.rollback()
        raise
    finally:
        frappe.set_user(previous)
