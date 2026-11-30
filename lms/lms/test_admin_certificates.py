"""Local certificate integration checks. Database writes are rolled back."""
import base64
import io
import unicodedata
from unittest.mock import patch

import frappe
from frappe.utils import add_years,getdate
from lms.lms import admin_certificates as certificates
from lms.lms.access import record,store


def run_checks():
    previous=frappe.session.user
    checks=[]
    try:
        frappe.set_user('Administrator')
        data=certificates.get_dashboard()
        assert data['courses'] and len(data['templates'])>=4
        checks.append('native courses and persisted starter designs')
        # Multipart upload uses real File records; its uniquely named files are removed afterwards.
        from PIL import Image,ImageDraw
        from werkzeug.wrappers import Request
        image=Image.new('RGB',(1200,849),'white')
        ImageDraw.Draw(image).text((20,20),frappe.generate_hash(length=20),fill='black')
        stream=io.BytesIO();image.save(stream,format='PNG');stream.seek(0)
        request=getattr(frappe.local,'request',None)
        paths=set()
        try:
            frappe.local.request=Request.from_values(method='POST',data={'file':(stream,'certificate-check.png')})
            uploaded=certificates.upload_template()
            _,upload=certificates.design(uploaded['id'])
            for key in ('original_file','preview_file'):
                file=frappe.get_doc('File',upload[key]);paths.add(file.get_full_path())
                assert file.is_private and file.attached_to_doctype=='LMS Admin Panel Record'
            certificates.get_template_image(uploaded['id'])
            assert frappe.response.filecontent.startswith(b'\x89PNG')
            assert not certificates.ready(upload)
        finally:
            if request is None:del frappe.local.request
            else:frappe.local.request=request
            from pathlib import Path
            root=Path(frappe.get_site_path('private','files')).resolve()
            for path in paths:
                path=Path(path).resolve()
                assert path.is_relative_to(root) and path.name.startswith('certificate-')
                path.unlink(missing_ok=True)
        checks.append('private multipart image upload and authenticated preview')
        template=data['templates'][0]
        _,payload=certificates.design(template['id'])
        fields=frappe.parse_json(frappe.as_json(payload['fields']))
        fields['name']['x']=101
        try:certificates.save_template(template['id'],{'fields':fields},template['version'])
        except frappe.ValidationError:pass
        else:raise AssertionError('Out-of-range position accepted')
        try:certificates.save_template(template['id'],{'fields':payload['fields']},'stale-version')
        except frappe.ValidationError:pass
        else:raise AssertionError('Stale template accepted')
        checks.append('coordinates and optimistic version validation')
        fields=frappe.parse_json(frappe.as_json(payload['fields']))
        fields['name'].update({'x':48.5,'size':25.5})
        result=certificates.save_template(template['id'],{'fields':fields},template['version'])
        assert result['ready']
        assert certificates.design(template['id'])[1]['fields']['name']['size']==25.5
        checks.append('fractional font sizes and saved overlay placement')
        pdf=base64.b64decode(certificates.preview_template(template['id'])['pdf'])
        from pypdf import PdfReader
        reader=PdfReader(io.BytesIO(pdf))
        assert len(reader.pages)==1
        assert float(reader.pages[0].mediabox.width)>float(reader.pages[0].mediabox.height)
        assert 'Nama Peserta Contoh' in reader.pages[0].extract_text()
        checks.append('one-page landscape sample PDF without creating awards')
        course=data['courses'][0]
        category=course.category
        if category:
            certificates.save_category_default(category,template['format'])
            assert certificates.resolve_course(course.name)['source']=='category'
        certificates.save_rule(course.name,{'template':template['format'],'quiz_min':80,'lab_min':1,'expiry_years':3})
        rule=certificates.resolve_course(course.name)
        assert rule['source']=='course' and rule['expiry_years']==3
        assert not certificates.meets_rules(course.name,'not-a-member@example.com',rule)
        checks.append('course override, category default and real quiz/lab eligibility')
        from lms.lms.doctype.lms_certificate import lms_certificate as native
        email='certificate-check-'+frappe.generate_hash(length=8)+'@example.com'
        frappe.get_doc({'doctype':'User','email':email,'first_name':'Certificate Check','send_welcome_email':0,'roles':[{'role':'LMS Student'}]}).insert(ignore_permissions=True)
        course_name='keamanan-siber-dasar'
        assert frappe.db.exists('LMS Course',course_name)
        frappe.get_doc({'doctype':'LMS Enrollment','member':email,'course':course_name}).insert(ignore_permissions=True)
        assert native.issue_completion_certificate(course_name,email) is None
        chapters=frappe.get_all('Chapter Reference',{'parent':course_name},pluck='chapter')
        lessons=frappe.get_all('Lesson Reference',{'parent':['in',chapters]},pluck='lesson')
        assert lessons
        for lesson in lessons:
            frappe.get_doc({'doctype':'LMS Course Progress','member':email,'lesson':lesson,'status':'Complete','course':course_name}).insert(ignore_permissions=True)
        frappe.db.set_value('LMS Enrollment',{'member':email,'course':course_name},'progress',100)
        certificates.save_rule(course_name,{'enabled':1,'template':template['format'],'expiry_years':3})
        with patch.object(native.LMSCertificate,'send_certification_email'),patch.object(native,'capture'):
            award=native.issue_completion_certificate(course_name,email)
            assert award and native.issue_completion_certificate(course_name,email)==award
        doc=frappe.get_doc('LMS Certificate',award)
        assert doc.member_name=='Certificate Check' and doc.template==template['format']
        assert getdate(doc.expiry_date)==getdate(add_years(doc.issue_date,3))
        values=certificates.certificate_data(doc)
        assert values['qr'].startswith('data:image/png;base64,')
        verified=certificates.verification(award,certificates.verification_token(award))
        assert verified['member']=='Certificate Check' and verified['valid']
        assert certificates.verification(award,'invalid-token') is None
        request=getattr(frappe.local,'request',None)
        try:
            frappe.local.request=Request.from_values(base_url='http://localhost:8000')
            pdf=frappe.get_print('LMS Certificate',award,print_format=template['format'],as_pdf=True)
        finally:
            if request is None:del frappe.local.request
            else:frappe.local.request=request
        assert pdf.startswith(b'%PDF')
        printed=PdfReader(io.BytesIO(pdf))
        assert 'Certificate Check' in unicodedata.normalize('NFKC','\n'.join(p.extract_text() for p in printed.pages))
        checks.append('real completion issuance, idempotency, expiry and signed QR verification')
        frappe.set_user('peserta.demo@example.com')
        for method,args in [(certificates.get_dashboard,()),(certificates.save_rule,(course_name,{})),(certificates.design,(template['id'],))]:
            try:method(*args)
            except frappe.PermissionError:pass
            else:raise AssertionError('Participant gained certificate admin access')
        checks.append('participant cannot access certificate administration')
        return {'passed':checks}
    finally:
        frappe.db.rollback()
        frappe.set_user(previous)
