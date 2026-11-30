"""Scoped sales console over native payments, enrollment and coupons."""
import csv
import io
import math

import frappe
from frappe.utils import add_days, cint, flt, get_datetime, getdate, now_datetime
from lms.lms.access import audit, can, native_query, record, require, store


TWO_PERSON_REFUND=1_000_000


def timestamp(value):
    from zoneinfo import ZoneInfo
    from frappe.utils import get_system_timezone
    when=get_datetime(value)
    if when.tzinfo is None:when=when.replace(tzinfo=ZoneInfo(get_system_timezone()))
    return when.astimezone(ZoneInfo('Asia/Jakarta')).isoformat()


def scope():
    return native_query('LMS Payment') or '1=1'


def status_sql():
    return "case when upper(ifnull(gateway_status,'')) in ('REFUNDED','REFUND_REQUESTED','REFUND_PENDING') then 'refund' when upper(ifnull(gateway_status,'')) in ('FAILED','EXPIRED','CANCELLED','CANCELED') then 'failed' when payment_received=1 then 'paid' else 'pending' end"


def method_sql():
    channel="upper(replace(ifnull(payment_channel,''),' ','_'))"
    # Always executed with bound values, so literal % must be escaped as %%.
    return "case when "+channel+" like 'VA%%' or "+channel+" like '%%VIRTUAL%%' then 'va' when "+channel+" regexp 'QRIS|WALLET|OVO|DANA|GOPAY|SHOPEE' then 'wallet' when "+channel+" regexp 'CARD|CREDIT|VISA|MASTERCARD' then 'card' when "+channel+" regexp 'BANK|TRANSFER|MANUAL' or upper(ifnull(payment_gateway,''))='MANUAL' then 'bank' else 'other' end"


def amount_sql():
    return 'coalesce(nullif(amount_with_gst,0),amount,0)'


def checked_payment(name,action='view',expected=''):
    if not frappe.db.exists('LMS Payment',name):frappe.throw('Pesanan tidak ditemukan.')
    if action!='view':frappe.db.sql('select name from `tabLMS Payment` where name=%s for update',[name])
    doc=frappe.get_doc('LMS Payment',name)
    require('sales',action,name,course=doc.payment_for_document if doc.payment_for_document_type=='LMS Course' else None,member=doc.member,owner=doc.owner)
    if expected and str(doc.modified)!=expected:frappe.throw('Pesanan sudah berubah. Muat ulang detail sebelum melanjutkan.')
    return doc


@frappe.whitelist()
def download_invoice(name: str):
    """Same invoice template as participant download; preserve existing sales scope."""
    from lms.lms.participant_orders import payment_detail, snapshot
    from lms.lms.invoice_template import pdf, invoice_number
    doc = checked_payment(name)
    group = snapshot(name)
    # A grouped invoice must not reveal courses outside this admin's scope.
    for payment in (group or {}).get('payments', []):
        checked_payment(payment)
    data = payment_detail(doc)
    frappe.local.response.filecontent = pdf(data)
    frappe.local.response.filename = invoice_number(frappe.get_doc('LMS Payment',data['name'])) + '.pdf'
    frappe.local.response.type = 'pdf'
    frappe.db.commit()


def payment_state(doc):
    status=(doc.gateway_status or '').upper()
    return 'refund' if status in ('REFUNDED','REFUND_REQUESTED','REFUND_PENDING') else 'failed' if status in ('FAILED','EXPIRED','CANCELLED','CANCELED') else 'paid' if doc.payment_received else 'pending'


def payment_title(doctype,name):
    return (frappe.db.get_value(doctype,name,'title') if doctype in ('LMS Course','LMS Batch') else None) or name or '—'


def decorate(rows):
    for row in rows:
        row['invoice']=row.get('order_id') or row.name
        row['title']=payment_title(row.payment_for_document_type,row.payment_for_document)
        row['member_name']=frappe.db.get_value('User',row.member,'full_name') or row.billing_name or row.member
        row['display_time']=timestamp(row.creation)
    return rows


def base_filter(days,currency=''):
    days=cint(days)
    if days not in (7,30,90):frappe.throw('Periode tidak valid.')
    since=add_days(getdate(),1-days)
    until=add_days(getdate(),1)
    where=scope()+' and creation>=%s and creation<%s'
    values=[since,until]
    currencies=frappe.db.sql('select distinct currency from `tabLMS Payment` where '+where+' order by currency',values,pluck=True)
    currencies=[v for v in currencies if v] or ['IDR']
    chosen=currency or ('IDR' if 'IDR' in currencies else currencies[0])
    if chosen not in currencies:frappe.throw('Mata uang tidak tersedia pada periode ini.')
    return where+' and currency=%s',values+[chosen],currencies,chosen,days


def summaries(where,values,days):
    state=status_sql()
    amount=amount_sql()
    row=frappe.db.sql("select count(*) total,coalesce(sum(("+state+")='paid'),0) paid,coalesce(sum(("+state+")='pending'),0) pending,coalesce(sum(("+state+")='failed'),0) failed,coalesce(sum(("+state+")='refund'),0) refund,coalesce(sum(case when ("+state+")='paid' then "+amount+" else 0 end),0) revenue,coalesce(sum(case when ("+state+")='pending' then "+amount+" else 0 end),0) pending_amount,coalesce(sum(case when ("+state+")='failed' then "+amount+" else 0 end),0) failed_amount,coalesce(sum(case when ("+state+")='refund' then "+amount+" else 0 end),0) refund_amount,coalesce(sum(upper(ifnull(gateway_status,'')) in ('REFUND_REQUESTED','REFUND_PENDING')),0) refund_pending,min(case when ("+state+")='pending' then creation end) pending_oldest from `tabLMS Payment` where "+where,values,as_dict=True)[0]
    prior_values=[add_days(values[0],-days),values[0],values[2]]
    prior=frappe.db.sql("select sum("+amount+") amount,count(*) total from `tabLMS Payment` where "+where+" and ("+state+")='paid'",prior_values,as_dict=True)[0]
    row['average']=flt(row.revenue)/row.paid if row.paid else None
    row['revenue_change']=(flt(row.revenue)-flt(prior.amount))/flt(prior.amount)*100 if prior.amount else None
    row['average_change']=row.average-flt(prior.amount)/prior.total if row.average is not None and prior.total else None
    row['conversion']=row.paid/row.total*100 if row.total else None
    return row


def reconciliation(where,values):
    amount=amount_sql()
    paid="upper(ifnull(gateway_status,'')) in ('PAID','SUCCESS','SETTLED')"
    mismatch="((payment_received=0 and "+paid+") or (payment_received=1 and upper(ifnull(gateway_status,'')) in ('FAILED','EXPIRED','CANCELLED','CANCELED')))"
    totals=frappe.db.sql("select coalesce(sum(case when "+paid+" and ifnull(payment_gateway,'') not in ('','Manual') then "+amount+" else 0 end),0) gateway_received,coalesce(sum(case when payment_received=1 and ("+method_sql()+")='bank' and upper(ifnull(payment_gateway,'')) in ('','MANUAL') then "+amount+" else 0 end),0) manual_verified,coalesce(sum("+mismatch+"),0) mismatch_count from `tabLMS Payment` where "+where,values,as_dict=True)[0]
    totals['mismatches']=frappe.db.sql('select name,order_id,payment_received,gateway_status from `tabLMS Payment` where '+where+' and '+mismatch+' order by creation limit 3',values,as_dict=True)
    totals.update({'fees':None,'pending_payout':None,'paid_out':None})
    _,last=record('sales/reconciliation/'+frappe.session.user)
    totals['checked_at']=last.get('checked_at')
    return totals


def bottom_panels(where,values):
    fields='name,order_id,member,billing_name,payment_for_document_type,payment_for_document,currency,'+amount_sql()+' total,creation,gateway_status'
    refunds=decorate(frappe.db.sql('select '+fields+' from `tabLMS Payment` where '+where+" and upper(ifnull(gateway_status,'')) in ('REFUND_REQUESTED','REFUND_PENDING') order by creation limit 3",values,as_dict=True))
    _,policy=record('sales/refund-policy')
    for row in refunds:
        _,meta=record('sales/payment/'+row.name)
        row['reason']=meta.get('refund_reason') or ''
        row['progress']=frappe.db.get_value('LMS Enrollment',{'member':row.member,'course':row.payment_for_document},'progress') if row.payment_for_document_type=='LMS Course' else None
        row['age_days']=max(0,(getdate()-getdate(row.creation)).days)
        row['eligible']=row.age_days<=cint(policy['max_days']) and flt(row.progress)<flt(policy['max_progress']) if policy.get('max_days') is not None and policy.get('max_progress') is not None and row.progress is not None else None
    vouchers=[]
    if can('pricing'):
        coupons=frappe.db.sql('select name,code,enabled,discount_type,percentage_discount,fixed_amount_discount,usage_limit,redemption_count,expires_on from `tabLMS Coupon` where '+(native_query('LMS Coupon') or '1=1')+' order by enabled desc,modified desc limit 4',as_dict=True)
        for coupon in coupons:
            coupon['period_uses']=frappe.db.sql('select count(*) uses,coalesce(sum(discount_amount),0) discount from `tabLMS Payment` where '+where+" and (coupon=%s or coupon_code=%s) and ("+status_sql()+")='paid'",values+[coupon.name,coupon.code],as_dict=True)[0]
        vouchers=coupons
    return {'refunds':refunds,'refund_policy':{'max_days':policy.get('max_days'),'max_progress':policy.get('max_progress')},'vouchers':vouchers,'reconciliation':reconciliation(where,values)}


@frappe.whitelist()
def get_orders(search: str='',course: str='',status: str='',method: str='',days: int=30,start: int=0,currency: str=''):
    require('sales')
    where,values,currencies,currency,days=base_filter(days,currency)
    stats=summaries(where,values,days)
    manual=frappe.db.sql('select count(*) total,coalesce(sum('+amount_sql()+'),0) amount,min(creation) oldest from `tabLMS Payment` where '+where+" and ("+status_sql()+")='pending' and ("+method_sql()+")='bank' and upper(ifnull(payment_gateway,'')) in ('','MANUAL')",values,as_dict=True)[0]
    bottom=bottom_panels(where,values)
    where,values=table_filter(where,values,search,course,method)
    counts={r.status:r.total for r in frappe.db.sql('select '+status_sql()+' status,count(*) total from `tabLMS Payment` where '+where+' group by status',values,as_dict=True)}
    counts['all']=sum(counts.values())
    if status:
        if status not in ('pending','paid','failed','refund'):frappe.throw('Status tidak valid.')
        where+=' and ('+status_sql()+')=%s';values.append(status)
    total=counts.get(status or 'all',0)
    rows=frappe.db.sql('select name,order_id,creation,modified,member,billing_name,payment_for_document_type,payment_for_document,currency,payment_received,gateway_status,payment_channel,payment_gateway,coupon_code,'+amount_sql()+' total,'+status_sql()+' status,'+method_sql()+' method from `tabLMS Payment` where '+where+' order by creation desc,name desc limit 10 offset %s',values+[max(0,min(cint(start),1000000))],as_dict=True)
    return {'items':decorate(rows),'total':total,'page_size':10,'counts':counts,'stats':stats,'manual_pending':manual,'currency':currency,'currencies':currencies,**bottom}


def table_filter(where,values,search='',course='',method='',status=''):
    values=list(values)
    if search.strip():
        where+=' and (name like %s or order_id like %s or billing_name like %s or member like %s)'
        values+=['%'+search.strip()[:150]+'%']*4
    if course:where+=" and payment_for_document_type='LMS Course' and payment_for_document=%s";values.append(course)
    if method:
        if method not in ('bank','va','wallet','card','other'):frappe.throw('Metode tidak valid.')
        where+=' and ('+method_sql()+')=%s';values.append(method)
    if status:
        if status not in ('pending','paid','failed','refund'):frappe.throw('Status tidak valid.')
        where+=' and ('+status_sql()+')=%s';values.append(status)
    return where,values


@frappe.whitelist()
def get_order(name: str):
    doc=checked_payment(name)
    data={key:doc.get(key) for key in ('name','order_id','member','billing_name','creation','modified','payment_for_document_type','payment_for_document','amount','amount_with_gst','original_amount','discount_amount','currency','coupon_code','payment_gateway','payment_channel','gateway_status','gateway_external_id','payment_id')}
    data.update({'invoice':doc.order_id or doc.name,'title':payment_title(doc.payment_for_document_type,doc.payment_for_document),'member_name':frappe.db.get_value('User',doc.member,'full_name') or doc.billing_name,'status':payment_state(doc),'total':flt(doc.amount_with_gst or doc.amount),'method':frappe.db.sql('select '+method_sql()+' from `tabLMS Payment` where name=%s',[name])[0][0]})
    _,meta=record('sales/payment/'+name)
    data['unique_code']=flt(meta.get('unique_code'))
    files=frappe.get_all('File',filters={'attached_to_doctype':'LMS Payment','attached_to_name':name,'is_folder':0},fields=['file_url','creation'],order_by='creation desc',limit_page_length=1)
    proof=files[0] if files else None
    if not proof:
        _,legacy=record('members/'+doc.member)
        for key,order in (legacy.get('orders') or {}).items():
            if (key==name or order.get('_native_payment')==name) and order.get('proofUrl'):
                proof={'file_url':order['proofUrl'],'creation':None}
                break
    data['proof']=proof
    data['history']=[{'label':'Pesanan dibuat','time':str(doc.creation),'tone':'done'}]
    if proof:data['history'].append({'label':'Bukti transfer diunggah','time':str(proof['creation']) if proof.get('creation') else None,'tone':'done'})
    data['history']+=meta.get('history') or []
    if not meta.get('history'):data['history'].append({'label':{'pending':'Menunggu verifikasi admin','paid':'Pembayaran terverifikasi','failed':'Pembayaran gagal / kedaluwarsa','refund':'Refund diproses'}.get(data['status']),'time':None,'tone':'wait' if data['status']=='pending' else 'done'})
    enrollment=frappe.db.get_value('LMS Enrollment',{'member':doc.member,'course':doc.payment_for_document},['creation','access_status','access_until'],as_dict=True) if doc.payment_for_document_type=='LMS Course' else None
    active=enrollment and enrollment.access_status!='Revoked' and (not enrollment.access_until or getdate(enrollment.access_until)>=getdate())
    data['history'].append({'label':'Akses kursus aktif' if active else 'Akses kursus belum aktif','time':str(enrollment.creation) if active else None,'tone':'done' if active else 'idle'})
    data['display_time']=timestamp(doc.creation)
    for event in data['history']:
        if event.get('time'):event['time']=timestamp(event['time'])
    return data


def log_payment(doc,label):
    _,meta=record('sales/payment/'+doc.name)
    meta.setdefault('history',[]).append({'label':label,'time':str(now_datetime()),'tone':'done','by':frappe.session.user})
    store('sales/payment/'+doc.name,meta)


@frappe.whitelist(methods=['POST'])
def verify_payment(name: str,expected: str):
    doc=checked_payment(name,'approve',expected)
    if payment_state(doc)=='paid':return {'saved':True}
    if payment_state(doc)!='pending':frappe.throw('Hanya pembayaran menunggu verifikasi yang dapat diverifikasi.')
    doc.payment_received=1
    doc.gateway_status='PAID'
    doc.save(ignore_permissions=True)
    if doc.payment_for_document_type=='LMS Course':
        enrollment=frappe.db.get_value('LMS Enrollment',{'member':doc.member,'course':doc.payment_for_document},'name')
        if not enrollment:frappe.get_doc({'doctype':'LMS Enrollment','member':doc.member,'course':doc.payment_for_document,'access_status':'Active'}).insert(ignore_permissions=True)
        elif frappe.db.get_value('LMS Enrollment',enrollment,'access_status')=='Revoked':frappe.db.set_value('LMS Enrollment',enrollment,'access_status','Active')
    log_payment(doc,'Pembayaran diverifikasi admin')
    audit('sales','approve',name)
    return {'saved':True}


@frappe.whitelist(methods=['POST'])
def reject_payment(name: str,expected: str,reason: str):
    doc=checked_payment(name,'approve',expected)
    if payment_state(doc)!='pending':frappe.throw('Hanya pembayaran menunggu verifikasi yang dapat ditolak.')
    if not str(reason).strip():frappe.throw('Alasan penolakan wajib diisi.')
    doc.payment_received=0
    doc.gateway_status='FAILED'
    doc.save(ignore_permissions=True)
    log_payment(doc,'Pembayaran ditolak: '+str(reason).strip()[:500])
    audit('sales','reject',name)
    return {'saved':True}


@frappe.whitelist(methods=['POST'])
def record_refund(name: str,expected: str,confirmation: str,reason: str):
    doc=checked_payment(name,'view',expected)
    require('refunds','approve')
    _,meta=record('sales/payment/'+name)
    # Two-person rule: large refunds are requested by one admin and approved by another.
    frappe.db.sql('select name from `tabLMS Payment` where name=%s for update',[name])
    if (flt(doc.get('amount_with_gst')) or flt(doc.amount))>TWO_PERSON_REFUND and (doc.currency or 'IDR')=='IDR' and meta.get('refund_requested_by')==frappe.session.user:
        frappe.throw('Refund di atas Rp 1.000.000 butuh dua orang: permintaan ini Anda ajukan sendiri, jadi harus disetujui admin Finance lain.')
    if confirmation!='REFUND' or not str(reason).strip():frappe.throw('Isi alasan dan ketik REFUND setelah dana benar-benar dikembalikan.')
    if (doc.gateway_status or '').upper() not in ('REFUND_REQUESTED','REFUND_PENDING'):frappe.throw('Pesanan tidak memiliki permintaan refund yang menunggu.')
    doc.payment_received=0
    doc.gateway_status='REFUNDED'
    doc.save(ignore_permissions=True)
    other=frappe.db.exists('LMS Payment',{'member':doc.member,'payment_for_document_type':doc.payment_for_document_type,'payment_for_document':doc.payment_for_document,'payment_received':1,'name':['!=',name],'gateway_status':['not in',['REFUNDED','REFUND_REQUESTED','REFUND_PENDING','FAILED','EXPIRED','CANCELLED']]})
    if not other and doc.payment_for_document_type=='LMS Course':
        enrollment=frappe.db.get_value('LMS Enrollment',{'member':doc.member,'course':doc.payment_for_document},'name')
        if enrollment:frappe.db.set_value('LMS Enrollment',enrollment,'access_status','Revoked')
    log_payment(doc,'Refund dicatat selesai: '+str(reason).strip()[:500])
    audit('sales','refund',name)
    return {'saved':True}


@frappe.whitelist(methods=['POST'])
def request_refund(name: str,expected: str,reason: str):
    doc=checked_payment(name,'view',expected)
    require('refunds','create')
    if payment_state(doc)!='paid' or not str(reason).strip():frappe.throw('Pilih pembayaran terverifikasi dan isi alasan refund.')
    doc.gateway_status='REFUND_REQUESTED'
    doc.save(ignore_permissions=True)
    _,meta=record('sales/payment/'+name)
    meta['refund_reason']=str(reason).strip()[:1000]
    meta['refund_requested_by']=frappe.session.user
    store('sales/payment/'+name,meta)
    log_payment(doc,'Permintaan refund dicatat admin')
    audit('sales','request_refund',name)
    return {'saved':True}


@frappe.whitelist(methods=['POST'])
def create_invoice(member: str,course: str,amount: float,currency: str='IDR',unique_code: int=0,address_line: str='',city: str='',country: str='Indonesia'):
    require('sales','create',course=course,member=member)
    if not frappe.db.exists('User',{'name':member,'enabled':1}) or 'LMS Student' not in frappe.get_roles(member):frappe.throw('Pilih akun peserta yang aktif.')
    if not frappe.db.exists('LMS Course',course):frappe.throw('Kursus tidak ditemukan.')
    price=flt(amount,2)
    code=cint(unique_code)
    if not math.isfinite(price) or not 0<price<=1e12 or not 0<=code<=999:frappe.throw('Nominal atau kode unik tidak valid.')
    if currency!='IDR' and code:frappe.throw('Kode unik hanya tersedia untuk IDR.')
    if not frappe.db.exists('Currency',currency):frappe.throw('Mata uang tidak valid.')
    address=frappe.db.get_value('Address',{'email_id':member},'name')
    if not address:
        if not str(address_line).strip() or not str(city).strip():frappe.throw('Lengkapi alamat penagihan dan kota peserta.')
        address=frappe.get_doc({'doctype':'Address','address_title':frappe.db.get_value('User',member,'full_name'),'address_type':'Billing','address_line1':str(address_line)[:200],'city':str(city)[:100],'country':country,'email_id':member}).insert(ignore_permissions=True).name
    if not frappe.db.exists('LMS Source','Admin Studio'):frappe.get_doc({'doctype':'LMS Source','source':'Admin Studio'}).insert(ignore_permissions=True)
    invoice='INV-'+now_datetime().strftime('%y%m')+'-'+frappe.generate_hash(length=6).upper()
    doc=frappe.get_doc({'doctype':'LMS Payment','member':member,'billing_name':frappe.db.get_value('User',member,'full_name'),'source':'Admin Studio','address':address,'payment_for_document_type':'LMS Course','payment_for_document':course,'currency':currency,'original_amount':price,'discount_amount':0,'amount':price+code,'amount_with_gst':price+code,'payment_received':0,'payment_gateway':'Manual','payment_channel':'BANK_TRANSFER','gateway_status':'PENDING','order_id':invoice}).insert(ignore_permissions=True)
    store('sales/payment/'+doc.name,{'unique_code':code,'history':[]})
    audit('sales','create',doc.name)
    return {'name':doc.name,'invoice':invoice}


@frappe.whitelist(methods=['POST'])
def check_reconciliation(days: int=30,currency: str=''):
    require('sales','manage')
    where,values,_,_,_=base_filter(days,currency)
    store('sales/reconciliation/'+frappe.session.user,{'checked_at':str(now_datetime())})
    audit('sales','reconcile',details={'source':'stored gateway payment statuses'})
    return reconciliation(where,values)


@frappe.whitelist(methods=['POST'])
def create_voucher(code: str,course: str,discount_type: str,value: float,usage_limit: int=0,expires_on: str=''):
    require('pricing','create',course=course)
    if not frappe.db.exists('LMS Course',course):frappe.throw('Kursus tidak ditemukan.')
    code=str(code).strip().upper()[:140]
    value=flt(value)
    if not code or discount_type not in ('Percentage','Fixed Amount') or not math.isfinite(value) or value<=0 or (discount_type=='Percentage' and value>100) or cint(usage_limit)<0:frappe.throw('Data voucher tidak valid.')
    doc=frappe.get_doc({'doctype':'LMS Coupon','code':code,'discount_type':discount_type,'percentage_discount':value if discount_type=='Percentage' else 0,'fixed_amount_discount':value if discount_type=='Fixed Amount' else 0,'usage_limit':cint(usage_limit),'expires_on':expires_on or None,'enabled':1,'applicable_items':[{'reference_doctype':'LMS Course','reference_name':course}]}).insert(ignore_permissions=True)
    audit('pricing','create',doc.name)
    return {'name':doc.name}


@frappe.whitelist()
def export_orders(days: int=30,currency: str='',search: str='',course: str='',status: str='',method: str=''):
    require('sales','export')
    where,values,_,_,_=base_filter(days,currency)
    where,values=table_filter(where,values,search,course,method,status)
    rows=frappe.db.sql('select name,order_id,creation,member,billing_name,payment_for_document_type,payment_for_document,currency,payment_channel,'+amount_sql()+' total,'+status_sql()+' status,'+method_sql()+' method from `tabLMS Payment` where '+where+' order by creation desc,name desc limit 5001',values,as_dict=True)
    if len(rows)>5000:frappe.throw('Persempit filter untuk mengekspor maksimal 5.000 pesanan.')
    decorate(rows)
    output=io.StringIO()
    writer=csv.writer(output)
    writer.writerow(['Invoice','Waktu','Nama','Email','Produk','Mata uang','Total','Metode','Status'])
    for row in rows:
        values=[row.invoice,str(row.creation),row.member_name,row.member,row.title,row.currency,row.total,row.payment_channel or row.method,row.status]
        writer.writerow(["'"+str(v) if str(v).startswith(('=','+','-','@')) else v for v in values])
    audit('sales','export',details={'rows':len(rows),'source':'orders'})
    return {'filename':'pesanan-transaksi.csv','csv':output.getvalue()}
