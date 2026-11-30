"""Paginated operational readers. Native User, Enrollment and Payment remain authoritative."""
import frappe
from frappe.utils import cint
from lms.lms.access import require, policy, native_query, ROLE_DEFAULTS, audit

def member_condition(alias='u'):
    roles=list(ROLE_DEFAULTS)+['System Manager','Moderator','Course Creator','Batch Evaluator']
    where=f"{alias}.name not in ('Guest','Administrator') and exists(select 1 from `tabHas Role` s where s.parent={alias}.name and s.role='LMS Student') and not exists(select 1 from `tabHas Role` r where r.parent={alias}.name and r.role in ("+','.join(frappe.db.escape(r) for r in roles)+'))'
    if policy().get('participants',{}).get('scope')!='all':
        from lms.lms.access import record
        _,extra=record('access/user/'+frappe.session.user)
        assigned=extra.get('assignments') or {}
        names=set(assigned.get('members',[]))
        if assigned.get('courses'):
            names.update(frappe.get_all('LMS Enrollment',{'course':['in',assigned['courses']]},pluck='member'))
        where+=' and ('+alias+'.owner='+frappe.db.escape(frappe.session.user)
        if names:
            where+=' or '+alias+'.name in ('+','.join(frappe.db.escape(n) for n in names)+')'
        where+=')'
    return where

@frappe.whitelist()
def participants(search: str='', course: str='', status: str='', start: int=0):
    require('participants')
    where=member_condition()
    values=[]
    if search.strip():
        where+=' and (u.full_name like %s or u.email like %s)'
        values += ['%'+search.strip()[:150]+'%']*2
    if status in ('0','1'):
        where+=' and u.enabled=%s';values.append(cint(status))
    if course:
        where+=' and exists(select 1 from `tabLMS Enrollment` e where e.member=u.name and e.course=%s)';values.append(course)
    total=frappe.db.sql('select count(*) from tabUser u where '+where,values)[0][0]
    rows=frappe.db.sql('select u.name,u.full_name,u.email,u.enabled,u.creation,(select count(*) from `tabLMS Enrollment` e where e.member=u.name) as course_count from tabUser u where '+where+' order by u.full_name limit 50 offset %s',values+[max(0,cint(start))],as_dict=True)
    return {'items':rows,'total':total,'page_size':50}

@frappe.whitelist(methods=['POST'])
def update_participant(member: str, name: str, enabled: int=1):
    require('participants','edit',member=member)
    if not frappe.db.sql('select u.name from tabUser u where '+member_condition()+' and u.name=%s',[member]):
        frappe.throw('Peserta tidak ditemukan.',frappe.PermissionError)
    if not name.strip():frappe.throw('Nama wajib diisi.')
    user=frappe.get_doc('User',member)
    user.first_name,user.middle_name,user.last_name=name.strip()[:140],'',''
    user.enabled=cint(enabled)
    user.save(ignore_permissions=True)
    if not user.enabled:
        from frappe.sessions import clear_sessions
        clear_sessions(user=member)
    audit('participants','edit',member)
    return {'saved':True}

@frappe.whitelist()
def orders(search: str='', course: str='', status: str='', start: int=0):
    require('sales')
    where=native_query('LMS Payment') or '1=1'
    values=[]
    if search.strip():
        where+=' and (member like %s or billing_name like %s or name like %s)';values+=['%'+search.strip()[:150]+'%']*3
    if course:where+=' and payment_for_document=%s';values.append(course)
    if status in ('paid','pending'):where+=' and payment_received=%s';values.append(1 if status=='paid' else 0)
    total=frappe.db.sql('select count(*) from `tabLMS Payment` where '+where,values)[0][0]
    rows=frappe.db.sql('select name,member,billing_name,payment_for_document,amount,currency,payment_received,creation from `tabLMS Payment` where '+where+' order by creation desc limit 50 offset %s',values+[max(0,cint(start))],as_dict=True)
    return {'items':rows,'total':total,'page_size':50}

@frappe.whitelist()
def enrollments(search: str='', course: str='', start: int=0):
    require('enrollment')
    where=native_query('LMS Enrollment') or '1=1'
    values=[]
    if search.strip():
        where+=' and (member like %s or member_name like %s)';values+=['%'+search.strip()[:150]+'%']*2
    if course:where+=' and course=%s';values.append(course)
    total=frappe.db.sql('select count(*) from `tabLMS Enrollment` where '+where,values)[0][0]
    rows=frappe.db.sql('select name,member,member_name,course,progress,access_status,access_until,creation from `tabLMS Enrollment` where '+where+' order by modified desc limit 50 offset %s',values+[max(0,cint(start))],as_dict=True)
    return {'items':rows,'total':total,'page_size':50}

@frappe.whitelist(methods=['POST'])
def confirm_payment(name: str):
    payment=frappe.get_doc('LMS Payment',name)
    require('sales','approve',name,course=payment.payment_for_document if payment.payment_for_document_type=='LMS Course' else None,member=payment.member,owner=payment.owner)
    payment.payment_received=1
    payment.gateway_status='PAID'
    payment.save(ignore_permissions=True)
    if payment.payment_for_document_type=='LMS Course':
        enrollment=frappe.db.exists('LMS Enrollment',{'course':payment.payment_for_document,'member':payment.member})
        if not enrollment:
            frappe.get_doc({'doctype':'LMS Enrollment','course':payment.payment_for_document,'member':payment.member,'access_status':'Active'}).insert(ignore_permissions=True)
    audit('sales','approve',name)
    return {'saved':True}
