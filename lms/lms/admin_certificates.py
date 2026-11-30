"""Certificate design overlays and course/category rules; native awards remain authoritative."""
import base64
import hashlib
import hmac
import io
import json
import math
from urllib.parse import urlencode

import frappe
from frappe.utils import add_years,cint,escape_html,flt,getdate,now_datetime
from lms.lms.access import audit,can,native_query,policy,record,require,store

PREFIX='certificate-design/'
REQUIRED={'name','course','date','number','qr'}
FIELDS={'name':('Nama peserta','nama_peserta',50,44,26),'course':('Nama kursus','nama_kursus',50,59,18),'grade':('Predikat & nilai','predikat_nilai',50,65,14),'date':('Tanggal terbit','tanggal_terbit',25,77,13),'expiry':('Masa berlaku','tanggal_kedaluwarsa',25,83,12),'number':('Nomor sertifikat','nomor_sertifikat',50,88,12),'signature':('Tanda tangan','tanda_tangan',75,77,15),'qr':('QR verifikasi','qr_verifikasi',87,85,12),'partner':('Logo mitra (B2B)','logo_mitra',50,16,18)}


def defaults():
    return {key:{'enabled':key in ('name','course'),'x':x,'y':y,'size':size,'align':'center'} for key,(_,_,x,y,size) in FIELDS.items()}


def initialize_templates():
    """Install usable starter designs once, without creating awards or changing course rules."""
    require('certificates','manage')
    from PIL import Image,ImageDraw,ImageFont
    from frappe.utils.file_manager import save_file
    installed=[]
    for identifier,title,heading,color in [('standard','Standar Tramaverse','SERTIFIKAT KELULUSAN','#3047b5'),('professional','Professional Track','SERTIFIKAT KOMPETENSI','#8b703c'),('cobranding','Co-branding B2B','SERTIFIKAT KELULUSAN','#197647'),('cloud','Cloud Series','CERTIFICATE OF COMPLETION','#a55d18')]:
        identifier='starter-'+identifier
        if record(PREFIX+identifier)[0]:continue
        image=Image.new('RGB',(1600,1131),'#fffdfa')
        draw=ImageDraw.Draw(image)
        for margin in (12,22):draw.rectangle((margin,margin,1599-margin,1130-margin),outline=color,width=2)
        try:font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf',34)
        except OSError:font=ImageFont.load_default(size=34)
        draw.text((800,320),heading,fill=color,font=font,anchor='mm')
        draw.text((800,185),'Tramaverse',fill=color,font=font,anchor='mm')
        draw.text((800,410),'Diberikan kepada',fill='#687082',font=ImageFont.load_default(size=20),anchor='mm')
        stream=io.BytesIO();image.save(stream,format='PNG')
        fields=defaults()
        if identifier!='starter-cloud':
            for key in REQUIRED:fields[key]['enabled']=True
        payload={'title':title,'filename':identifier+'.png','fields':fields,'format':'Tramaverse '+title,'ready':False}
        doc=store(PREFIX+identifier,payload)
        file=save_file(identifier+'.png',stream.getvalue(),'LMS Admin Panel Record',doc.name,is_private=1)
        payload.update({'original_file':file.name,'preview_file':file.name})
        doc=store(PREFIX+identifier,payload)
        save_template(identifier,{'title':title,'fields':fields},str(doc.modified))
        installed.append(identifier)
    return installed


def design(name,action='view',expected=None):
    doc,data=record(PREFIX+name)
    if not doc:frappe.throw('Template tidak ditemukan.')
    require('certificates',action,owner=doc.owner)
    if expected is not None and str(doc.modified)!=str(expected):frappe.throw('Template berubah di sesi lain. Muat ulang sebelum menyimpan.')
    return doc,data


def ready(data):
    return all((data.get('fields') or {}).get(key,{}).get('enabled') for key in REQUIRED)


def resolve_course(course):
    from lms.lms.doctype.lms_certificate.lms_certificate import get_default_certificate_template
    category=frappe.db.get_value('LMS Course',course,'category') or ''
    _,rule=record('certificate-rule/'+course)
    _,category_default=record('certificate-default/'+category)
    template=rule.get('template') or category_default.get('template') or get_default_certificate_template()
    if not frappe.db.exists('Print Format',{'name':template or '', 'doc_type':'LMS Certificate','disabled':0}):template=None
    return {**rule,'template':template,'source':'course' if rule.get('template') else 'category' if category_default.get('template') else 'lms','quiz_min':rule.get('quiz_min'),'lab_min':cint(rule.get('lab_min')),'expiry_years':cint(rule.get('expiry_years'))}


def meets_rules(course,member,rule):
    if rule.get('quiz_min') is not None:
        # Every quiz referenced by a lesson must have a passing native submission.
        quizzes=set(frappe.get_all('LMS Quiz',{'course':course},pluck='name'))
        for lesson in frappe.get_all('Course Lesson',{'course':course},['quiz_id','content']):
            if lesson.quiz_id:quizzes.add(lesson.quiz_id)
            try:
                for block in (frappe.parse_json(lesson.content) or {}).get('blocks',[]):
                    if block.get('type')=='quiz' and (block.get('data') or {}).get('quiz'):quizzes.add(block['data']['quiz'])
            except (ValueError,TypeError,AttributeError):continue
        if not quizzes:return False
        for quiz in quizzes:
            if not frappe.db.exists('LMS Quiz Submission',{'quiz':quiz,'member':member,'percentage':['>=',flt(rule['quiz_min'])]}):return False
    if cint(rule.get('lab_min')):
        labs=set()
        for lesson in frappe.get_all('Course Lesson',{'course':course},['content']):
            try:
                for block in (frappe.parse_json(lesson.content) or {}).get('blocks',[]):
                    data=block.get('data') or {}
                    if block.get('type')=='assignment' and data.get('task_type')=='Lab Task' and data.get('assignment'):labs.add(data['assignment'])
            except (ValueError,TypeError,AttributeError):continue
        passed=set(frappe.get_all('LMS Assignment Submission',{'course':course,'member':member,'status':'Pass','assignment':['in',list(labs) or ['']]},pluck='assignment'))
        if len(passed)<cint(rule['lab_min']):return False
    return True


@frappe.whitelist()
def get_dashboard():
    require('certificates')
    formats=frappe.get_all('Print Format',{'doc_type':'LMS Certificate','disabled':0},['name'],order_by='name')
    designs=[]
    for row in frappe.get_all('LMS Admin Panel Record',{'record_key':['like',PREFIX+'%'],'archived':0},['name','record_key','payload','owner','creation','modified'],order_by='creation'):
        if not can('certificates',owner=row.owner):continue
        data=frappe.parse_json(row.payload) or {}
        identifier=row.record_key[len(PREFIX):]
        designs.append({**data,'id':identifier,'version':str(row.modified),'owner':row.owner,'uploaded_at':str(row.creation),'preview_url':'/api/method/lms.lms.admin_certificates.get_template_image?'+urlencode({'name':identifier}),'ready':ready(data)})
    courses=frappe.db.sql('select name,title,category,published,enable_certification from `tabLMS Course` where '+(native_query('LMS Course') or '1=1'),as_dict=True) if can('courses') else frappe.get_all('LMS Course',fields=['name','title','category','published','enable_certification'])
    courses=[c for c in courses if can('certificates',course=c.name)]
    for c in courses:
        c['rule']=resolve_course(c.name)
        c['participants']=frappe.db.count('LMS Enrollment',{'course':c.name}) if can('enrollment',course=c.name) else None
    return {'courses':courses,'templates':designs,'formats':[r.name for r in formats],'categories':sorted({c.category for c in courses if c.category}),'field_definitions':{key:{'label':value[0],'placeholder':value[1],'required':key in REQUIRED} for key,value in FIELDS.items()},'can_category_default':policy().get('certificates',{}).get('scope')=='all'}


@frappe.whitelist(methods=['POST'])
def upload_template():
    require('certificates','create')
    file=frappe.request.files.get('file')
    if not file:frappe.throw('Pilih file desain.')
    content=file.read(10*1024*1024+1)
    if len(content)>10*1024*1024:frappe.throw('Ukuran maksimal desain 10 MB.')
    from PIL import Image,ImageOps
    if content.startswith(b'%PDF'):
        import pypdfium2 as pdfium
        pdf=pdfium.PdfDocument(content)
        if len(pdf)!=1:frappe.throw('Gunakan PDF satu halaman landscape.')
        page=pdf[0]
        page_width,page_height=page.get_size()
        if page_width*page_height*2.25>24_000_000:frappe.throw('Resolusi desain terlalu besar.')
        image=page.render(scale=1.5).to_pil()
        image.load()
        page.close()
        pdf.close()
        extension='.pdf'
    else:
        try:
            image=Image.open(io.BytesIO(content))
            if image.format not in ('PNG','JPEG') and not content.startswith((b'\x89PNG',b'\xff\xd8')):frappe.throw('Gunakan PDF, PNG, atau JPG.')
            if image.width*image.height>24_000_000:frappe.throw('Resolusi maksimal desain 24 megapiksel.')
            image=ImageOps.exif_transpose(image)
            image.load()
        except (OSError,ValueError):frappe.throw('Gambar desain tidak valid.')
        extension='.png' if content.startswith(b'\x89PNG') else '.jpg'
    width,height=image.size
    if width<=height or not 1.25<=width/height<=1.65:frappe.throw('Gunakan desain A4 landscape dengan rasio sekitar 1,414:1.')
    image.thumbnail((2000,1500))
    output=io.BytesIO()
    image.convert('RGB').save(output,format='PNG')
    identifier=frappe.generate_hash(length=16)
    name=str(file.filename or 'sertifikat').replace('\\','/').split('/')[-1][:120]
    data={'title':name.rsplit('.',1)[0],'filename':name,'fields':defaults(),'format':'Tramaverse '+identifier,'ready':False}
    doc=store(PREFIX+identifier,data)
    from frappe.utils.file_manager import save_file
    original=save_file('certificate-'+identifier+extension,content,'LMS Admin Panel Record',doc.name,is_private=1)
    preview=save_file('certificate-preview-'+identifier+'.png',output.getvalue(),'LMS Admin Panel Record',doc.name,is_private=1)
    data.update({'original_file':original.name,'preview_file':preview.name})
    store(PREFIX+identifier,data)
    audit('certificates','upload',identifier)
    return {'id':identifier}


@frappe.whitelist()
def get_template_image(name: str):
    _,data=design(name)
    file=frappe.get_doc('File',data['preview_file'])
    frappe.response.update({'type':'binary','filecontent':file.get_content(),'content_type':'image/png','filename':'template.png','display_content_as':'inline'})


@frappe.whitelist()
def preview_template(name: str):
    _, data = design(name)
    from frappe.utils.pdf import get_pdf
    import qrcode
    qr=io.BytesIO()
    qrcode.make('CONTOH SERTIFIKAT - TIDAK UNTUK VERIFIKASI').save(qr,format='PNG')
    values = {'name':'Nama Peserta Contoh','course':'Nama Kursus Contoh','date':frappe.utils.formatdate(getdate(),'dd MMMM yyyy'),'expiry':'Selamanya','number':'CONTOH — BUKAN SERTIFIKAT TERBIT','grade':'Lulus · Nilai 90','signature':'Penanda tangan','partner':'Logo mitra','qr':''}
    values['qr']='data:image/png;base64,'+base64.b64encode(qr.getvalue()).decode()
    # A sample never creates an award or a valid verification token.
    html = format_html(data).replace('{% set values = certificate_data(doc) %}', '')
    html = frappe.render_template(html, {'values':values})
    return {'pdf':base64.b64encode(get_pdf(html, {'orientation':'Landscape','page-size':'A4','margin-top':'0','margin-bottom':'0','margin-left':'0','margin-right':'0'})).decode()}


def format_html(data):
    image=frappe.get_doc('File',data['preview_file']).get_content()
    encoded=base64.b64encode(image).decode()
    fields=[]
    for key,field in data['fields'].items():
        if not field['enabled']:continue
        value='<img style="width:100%;height:100%" src="{{ values.qr }}">' if key=='qr' else '{{ values.'+key+' | e }}'
        width='85px' if key=='qr' else '70%' if key in ('name','course') else '35%'
        height='height:85px;' if key=='qr' else ''
        fields.append('<div style="position:absolute;left:'+str(field['x'])+'%;top:'+str(field['y'])+'%;width:'+width+';'+height+'font-size:'+str(field['size'])+'px;text-align:'+field['align']+';color:#111827;transform:translate(-50%,-50%);-webkit-transform:translate(-50%,-50%);line-height:1.3;">'+value+'</div>')
    return '{% set values = certificate_data(doc) %}<meta name="pdfkit-orientation" content="Landscape"><meta name="pdfkit-page-size" content="A4"><style>@page{size:A4 landscape;margin:0}.print-format{padding:0!important;margin:0!important;max-width:none!important}.print-format .letter-head,.print-format .print-heading{display:none}html,body{margin:0!important;padding:0!important}.print-format{border:0!important;box-shadow:none!important;min-height:0!important}.page-break{margin:0!important;padding:0!important;page-break-after:auto!important;min-height:0!important}</style><div style="position:relative;width:297mm;height:209mm;overflow:hidden;font-family:Arial,sans-serif;"><img style="position:absolute;inset:0;width:100%;height:100%" src="data:image/png;base64,'+encoded+'">'+''.join(fields)+'</div>'


@frappe.whitelist(methods=['POST'])
def save_template(name: str,data: dict,expected: str):
    doc,current=design(name,'edit',expected)
    fields={}
    for key,(_,_,x,y,size) in FIELDS.items():
        value=(data.get('fields') or {}).get(key,{})
        coords=[flt(value.get('x',x)),flt(value.get('y',y)),flt(value.get('size',size))]
        if not all(math.isfinite(v) for v in coords) or not 0<=coords[0]<=100 or not 0<=coords[1]<=100 or not 8<=coords[2]<=72:frappe.throw('Posisi 0–100% dan ukuran teks 8–72 px.')
        align=value.get('align','center')
        if align not in ('left','center','right'):frappe.throw('Perataan tidak valid.')
        fields[key]={'enabled':bool(value.get('enabled')),'x':coords[0],'y':coords[1],'size':coords[2],'align':align}
    current.update({'title':str(data.get('title') or current['title'])[:120],'fields':fields})
    current['ready']=ready(current)
    exists=frappe.db.exists('Print Format',current['format'])
    pf=frappe.get_doc('Print Format',current['format']) if exists else frappe.get_doc({'doctype':'Print Format','name':current['format'],'doc_type':'LMS Certificate','custom_format':1,'print_format_type':'Jinja','standard':'No'})
    pf.html=format_html(current)
    pf.disabled=0 if current['ready'] else 1
    pf.margin_top=pf.margin_right=pf.margin_bottom=pf.margin_left=0
    if exists:pf.save(ignore_permissions=True)
    else:pf.insert(ignore_permissions=True)
    doc=store(PREFIX+name,current)
    audit('certificates','edit_template',name)
    return {'version':str(doc.modified),'ready':current['ready']}


@frappe.whitelist(methods=['POST'])
def save_rule(course: str,data: dict):
    require('certificates','edit',course=course)
    if not frappe.db.exists('LMS Course',course):frappe.throw('Kursus tidak ditemukan.')
    template=str(data.get('template') or '')
    if template and not frappe.db.exists('Print Format',{'name':template,'doc_type':'LMS Certificate','disabled':0}):frappe.throw('Pilih template siap dipakai.')
    minimum=None if data.get('quiz_min') in (None,'') else flt(data['quiz_min'])
    if minimum is not None and (not math.isfinite(minimum) or not 0<=minimum<=100):frappe.throw('Nilai ujian 0–100.')
    if not 0<=cint(data.get('lab_min'))<=1000 or not 0<=cint(data.get('expiry_years'))<=50:frappe.throw('Jumlah lab atau masa berlaku tidak valid.')
    store('certificate-rule/'+course,{'template':template,'quiz_min':minimum,'lab_min':cint(data.get('lab_min')),'expiry_years':cint(data.get('expiry_years'))})
    if 'enabled' in data:frappe.db.set_value('LMS Course',course,'enable_certification',cint(data['enabled']))
    audit('certificates','edit_rule',course)
    return {'saved':True}


@frappe.whitelist(methods=['POST'])
def save_category_default(category: str,template: str):
    require('certificates','manage')
    if policy().get('certificates',{}).get('scope')!='all':frappe.throw('Default kategori memerlukan admin sertifikat dengan scope penuh.',frappe.PermissionError)
    if not frappe.db.exists('LMS Category',category) or not frappe.db.exists('Print Format',{'name':template,'doc_type':'LMS Certificate','disabled':0}):frappe.throw('Pilih kategori dan template yang aktif.')
    store('certificate-default/'+category,{'template':template})
    audit('certificates','category_default',category)
    return {'saved':True}


def verification_token(name):
    key=frappe.local.conf.get('encryption_key') or frappe.local.conf.get('db_password')
    return hmac.new(str(key).encode(),str(name).encode(),hashlib.sha256).hexdigest()[:32]


def certificate_data(doc):
    import qrcode
    url=frappe.utils.get_url('/verify-certificate?'+urlencode({'name':doc.name,'token':verification_token(doc.name)}))
    image=qrcode.make(url)
    stream=io.BytesIO()
    image.save(stream,format='PNG')
    score=frappe.db.sql('select avg(percentage) value from `tabLMS Quiz Submission` where member=%s and course=%s',[doc.member,doc.course],as_dict=True)[0].value
    return {'name':doc.member_name or frappe.db.get_value('User',doc.member,'full_name'),'course':doc.course_title or frappe.db.get_value('LMS Course',doc.course,'title'),'date':frappe.utils.formatdate(doc.issue_date,'dd MMMM yyyy'),'expiry':frappe.utils.formatdate(doc.expiry_date,'dd MMMM yyyy') if doc.expiry_date else 'Selamanya','number':doc.name,'grade':('Nilai '+str(round(flt(score),1))) if score is not None else 'Lulus','signature':doc.get('evaluator_name') or '', 'partner':'','qr':'data:image/png;base64,'+base64.b64encode(stream.getvalue()).decode()}


def verification(name,token):
    if not hmac.compare_digest(str(token or ''),verification_token(name)) or not frappe.db.exists('LMS Certificate',name):return None
    doc=frappe.get_doc('LMS Certificate',name)
    return {'number':doc.name,'member':doc.member_name,'course':doc.course_title or doc.batch_title,'issued':str(doc.issue_date),'expiry':str(doc.expiry_date) if doc.expiry_date else None,'valid':not doc.expiry_date or getdate(doc.expiry_date)>=getdate()}


@frappe.whitelist()
def export_certificates():
    require('certificates','export')
    rows=frappe.db.sql('select name,member_name,course_title,issue_date,expiry_date from `tabLMS Certificate` where '+(native_query('LMS Certificate') or '1=1')+' order by creation desc limit 5001',as_dict=True)
    if len(rows)>5000:frappe.throw('Gunakan filter ekspor native untuk lebih dari 5.000 sertifikat.')
    out=io.StringIO()
    import csv
    writer=csv.writer(out)
    writer.writerow(['Nomor','Nama peserta','Kursus','Terbit','Kedaluwarsa'])
    for row in rows:writer.writerow(["'"+str(v) if str(v or '').startswith(('=','+','-','@')) else str(v or '') for v in row.values()])
    return {'filename':'sertifikat.csv','csv':out.getvalue()}
