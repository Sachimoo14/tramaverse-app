import frappe


def admin_menu_access():
    if frappe.local.site != 'localhost': frappe.throw('Local only')
    from lms.lms.access import policy
    names=frappe.get_all('Has Role',{'role':['in',['Super Admin LMS','Course Manager','Moderator','System Manager']]},pluck='parent')
    return [{'user':name,'roles':frappe.get_roles(name),
             'menus':[key for key,value in policy(name).items() if 'view' in value.get('actions',[])]}
            for name in sorted(set(names)) if frappe.db.exists('User',name) and frappe.db.get_value('User',name,'enabled')]


def inspect():
    if frappe.local.site != 'localhost': frappe.throw('Local only')
    from lms.lms.learning_path import course_path
    previous=frappe.session.user
    try:
        frappe.set_user('peserta.demo@example.com')
        course='demo-cyber-security-modul-kuis-dan-praktik'
        return {'steps':[{k:n.get(k) for k in ('number','kind','block_id','reference','complete','locked')} for n in course_path(course)],
                'scores':frappe.get_all('LMS Quiz Submission',{'member':frappe.session.user},['quiz','percentage'])}
    finally: frappe.set_user(previous)
