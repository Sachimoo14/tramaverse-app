"""Explicit local cleanup of obsolete free-response demo forms; retain answer history."""
import re
import frappe


def run():
    if frappe.local.site!='localhost':frappe.throw('Perintah ini hanya untuk demo localhost.')
    from lms.lms import admin_panel
    from lms.lms.demo_learning import IDENTIFIER
    previous=frappe.session.user
    removed=[];model_removed=[]
    try:
        frappe.set_user('Administrator')
        key='courses/'+IDENTIFIER
        record=frappe.db.get_value(admin_panel.RECORD,{'record_key':key},['name','payload','native_refs'],as_dict=True)
        if not record:frappe.throw('Course demo tidak ditemukan.')
        model=admin_panel.unpack(record.payload,{})
        course=admin_panel.unpack(record.native_refs,{}).get('name') or model.get('_native_name')
        for module in model.get('modules',[]):
            for lesson in module.get('lessons',[]):
                keep=[]
                for block in lesson.get('blocks',[]):
                    if re.fullmatch(r'demo-m\d+-mini',block.get('id','')) and block.get('type')=='minitask' and not block.get('content',{}).get('checks'):
                        model_removed.append(block['id'])
                    else:keep.append(block)
                lesson['blocks']=keep
        if model_removed:frappe.db.set_value(admin_panel.RECORD,record.name,'payload',frappe.as_json(model))
        for lesson in frappe.get_all('Course Lesson',{'course':course},['name','content']):
            try:document=frappe.parse_json(lesson.content or '{}')
            except (TypeError,ValueError):continue
            if not isinstance(document,dict):continue
            keep=[]
            for block in document.get('blocks',[]):
                data=block.get('data') or {}
                if re.fullmatch(r'demo-m\d+-mini',block.get('id','')) and block.get('type')=='assignment' and data.get('task_type')!='Lab Task' and not data.get('questions'):
                    removed.append(block['id'])
                else:keep.append(block)
            if len(keep)!=len(document.get('blocks',[])):
                document['blocks']=keep
                frappe.db.set_value('Course Lesson',lesson.name,'content',frappe.as_json(document))
        frappe.db.commit()
        return {'removed_forms':removed,'removed_from_admin':model_removed,'answer_history_retained':True}
    except Exception:
        frappe.db.rollback();raise
    finally:frappe.set_user(previous)
