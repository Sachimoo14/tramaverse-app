"""Laporan Keuangan: monthly finance report over native LMS Payment records.

Amounts are computed in Python (not SQL date functions) so the report works on
both MariaDB and SQLite sites. Figures that the LMS cannot know by itself
(gateway settlement, bank mutation, payouts, B2B invoices, tax setup, gateway
fee tariffs) are recorded by finance admins in LMS Admin Panel Record entries.
"""
import calendar
import csv
import io
import math
import re
from datetime import date, datetime

import frappe
from frappe.utils import add_days, add_months, cint, flt, get_datetime, getdate, now_datetime
from lms.lms.access import audit, native_query, record, require, store

MONTHS = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']
DEFAULT_FEES = {'va': {'flat': 4000, 'pct': 0}, 'wallet': {'flat': 0, 'pct': 0.7}, 'card': {'flat': 2000, 'pct': 2.9}, 'bank': {'flat': 0, 'pct': 0}, 'other': {'flat': 0, 'pct': 0}}
REFUND_DONE = 'REFUNDED'
REFUND_OPEN = ('REFUND_REQUESTED', 'REFUND_PENDING')
FAILED = ('FAILED', 'EXPIRED', 'CANCELLED', 'CANCELED')


def month_key(value):
	value = str(value or '')
	if not re.fullmatch(r'\d{4}-\d{2}', value):
		today = getdate()
		return f'{today.year:04d}-{today.month:02d}'
	year, month = map(int, value.split('-'))
	if not 1 <= month <= 12 or not 2000 <= year <= 2100:
		frappe.throw('Periode tidak valid.')
	return value


def month_bounds(key):
	year, month = map(int, key.split('-'))
	start = date(year, month, 1)
	return start, getdate(add_months(start, 1))


def month_label(key):
	year, month = map(int, key.split('-'))
	return f'{MONTHS[month - 1]} {year}'


def method_of(row):
	channel = str(row.get('payment_channel') or '').upper().replace(' ', '_')
	if channel.startswith('VA') or 'VIRTUAL' in channel:
		return 'va'
	if re.search('QRIS|WALLET|OVO|DANA|GOPAY|SHOPEE', channel):
		return 'wallet'
	if re.search('CARD|CREDIT|VISA|MASTERCARD', channel):
		return 'card'
	if re.search('BANK|TRANSFER|MANUAL', channel) or str(row.get('payment_gateway') or '').upper() == 'MANUAL':
		return 'bank'
	return 'other'


def is_manual(row):
	return str(row.get('payment_gateway') or '').upper() in ('', 'MANUAL')


def state_of(row):
	status = str(row.get('gateway_status') or '').upper()
	if status == REFUND_DONE:
		return 'refunded'
	if status in REFUND_OPEN:
		return 'refund_open'
	if status in FAILED:
		return 'failed'
	return 'paid' if cint(row.get('payment_received')) else 'pending'


def history_time(meta, prefix):
	for event in reversed(meta.get('history') or []):
		if str(event.get('label') or '').startswith(prefix) and event.get('time'):
			return get_datetime(event['time'])
	return None


def load_payments():
	where = native_query('LMS Payment') or '1=1'
	rows = frappe.db.sql(
		'select name,order_id,member,billing_name,payment_for_document_type,payment_for_document,currency,amount,'
		'amount_with_gst,original_amount,discount_amount,payment_received,gateway_status,gateway_external_id,payment_channel,'
		'payment_gateway,coupon_code,creation,modified from `tabLMS Payment` where ' + where + ' order by creation',
		as_dict=True,
	)
	titles = {}
	for row in rows:
		_, meta = record('sales/payment/' + row.name)
		row.meta = meta
		row.state = state_of(row)
		row.method = method_of(row)
		row.total = flt(row.amount_with_gst or row.amount)
		row.discount = flt(row.discount_amount)
		row.gross = flt(row.original_amount) or row.total + row.discount
		row.net = row.gross - row.discount
		paid_at = history_time(meta, 'Pembayaran diverifikasi')
		if not paid_at:
			paid_at = get_datetime(row.creation) if row.state in ('refunded', 'refund_open') else get_datetime(row.modified)
		row.paid_at = paid_at
		row.refund_at = history_time(meta, 'Refund dicatat selesai') or get_datetime(row.modified) if row.state == 'refunded' else None
		key = (row.payment_for_document_type, row.payment_for_document)
		if key not in titles:
			titles[key] = (frappe.db.get_value(row.payment_for_document_type, row.payment_for_document, 'title') if row.payment_for_document_type in ('LMS Course', 'LMS Batch') else None) or row.payment_for_document or '—'
		row.title = titles[key]
	return [r for r in rows if (r.currency or 'IDR') == 'IDR']


def fee_config():
	_, saved = record('finance/fees')
	fees = {k: dict(v) for k, v in DEFAULT_FEES.items()}
	for key, value in (saved.get('fees') or {}).items():
		if key in fees and isinstance(value, dict):
			fees[key] = {'flat': flt(value.get('flat')), 'pct': flt(value.get('pct'))}
	return fees, bool(saved.get('fees'))


def fee_of(row, fees):
	tariff = fees.get(row.method) or fees['other']
	if row.method == 'bank' and is_manual(row):
		return 0.0
	return round(row.net * flt(tariff['pct']) / 100 + flt(tariff['flat']), 2)


def in_month(value, start, end):
	return value is not None and start <= getdate(value) < end


def summarize(rows, key, fees):
	start, end = month_bounds(key)
	paid = [r for r in rows if r.state in ('paid', 'refunded', 'refund_open') and in_month(r.paid_at, start, end)]
	refunded = [r for r in rows if r.state == 'refunded' and in_month(r.refund_at, start, end)]
	gross = sum(r.gross for r in paid)
	discount = sum(r.discount for r in paid)
	refund = sum(r.total for r in refunded)
	net = gross - discount - refund
	fee = sum(fee_of(r, fees) for r in paid)
	_, closed = record('finance/close/' + key)
	return {
		'month': key, 'label': month_label(key), 'gross': gross, 'discount': discount, 'refund': refund, 'net': net,
		'fees': fee, 'received': net - fee, 'transactions': len(paid), 'closed': bool(closed.get('closed_at')),
		'closed_at': closed.get('closed_at'), 'closed_by': closed.get('closed_by'),
	}, paid, refunded


def b2b_invoices():
	_, saved = record('finance/b2b')
	return saved.get('items') or []


def checklist(key, rows, paid, recon):
	start, end = month_bounds(key)
	pending_manual = [r for r in rows if r.state == 'pending' and r.method == 'bank' and is_manual(r) and getdate(r.creation) < end]
	open_refunds = [r for r in rows if r.state == 'refund_open' and getdate(r.creation) < end]
	month_over = getdate() >= end
	bank = recon['manual']
	gateway = recon['gateway']
	return [
		{'key': 'manual', 'label': 'Semua transfer manual terverifikasi', 'ok': not pending_manual,
		 'note': f'{len(pending_manual)} masih menunggu (Rp {fmt(sum(r.total for r in pending_manual))})' if pending_manual else 'Tidak ada yang menunggu'},
		{'key': 'gateway', 'label': 'Rekonsiliasi gateway cocok', 'ok': gateway['settlement'] is not None and not gateway['difference'] and not gateway['mismatches'],
		 'note': 'Angka settlement gateway belum dicatat' if gateway['settlement'] is None else (f"{len(gateway['mismatches'])} selisih: {', '.join(m['invoice'] for m in gateway['mismatches'][:2])} (Rp {fmt(abs(gateway['difference']))})" if gateway['difference'] or gateway['mismatches'] else 'Cocok dengan laporan settlement')},
		{'key': 'bank', 'label': 'Mutasi bank cocok dengan transfer manual', 'ok': bank['mutation'] is not None and not bank['difference'],
		 'note': 'Mutasi rekening belum dicatat' if bank['mutation'] is None else (f"Dicek {fmt_time(bank['checked_at'])}" if not bank['difference'] else f"Selisih Rp {fmt(abs(bank['difference']))}")},
		{'key': 'refund', 'label': 'Refund bulan ini diputuskan', 'ok': not open_refunds,
		 'note': f"{len(open_refunds)} permintaan ({', '.join(r.billing_name or r.member for r in open_refunds[:2])}) ditinjau" if open_refunds else 'Tidak ada permintaan terbuka', 'wait': bool(open_refunds)},
		{'key': 'ended', 'label': 'Bulan sudah berakhir', 'ok': month_over, 'wait': not month_over,
		 'note': 'Periode berakhir ' + fmt_date(add_days(end, -1)) if month_over else f'Bisa ditutup mulai {end.day} {MONTHS[end.month - 1][:3]} {end.year}'},
	]


def fmt(value):
	return f'{flt(value):,.0f}'.replace(',', '.')


def fmt_date(value):
	value = getdate(value)
	return f'{value.day} {MONTHS[value.month - 1][:3]} {value.year}'


def fmt_time(value):
	if not value:
		return '—'
	value = get_datetime(value)
	return f'{value.day} {MONTHS[value.month - 1][:3]} {value.strftime("%H:%M")}'


def reconciliation(key, paid):
	_, settlement = record('finance/settlement/' + key)
	gateway_rows = [r for r in paid if not is_manual(r)]
	manual_rows = [r for r in paid if is_manual(r) and r.method == 'bank']
	lms_gateway = sum(r.total for r in gateway_rows)
	lms_manual = sum(r.total for r in manual_rows)
	start, end = month_bounds(key)
	mismatches = []
	for row in frappe.db.sql(
		'select name,order_id,payment_received,gateway_status,amount,amount_with_gst,creation from `tabLMS Payment` where '
		+ (native_query('LMS Payment') or '1=1')
		+ " and ((payment_received=0 and upper(ifnull(gateway_status,'')) in ('PAID','SUCCESS','SETTLED')) or (payment_received=1 and upper(ifnull(gateway_status,'')) in ('FAILED','EXPIRED','CANCELLED','CANCELED')))",
		as_dict=True,
	):
		if start <= getdate(row.creation) < end:
			lost = not cint(row.payment_received)
			mismatches.append({'name': row.name, 'invoice': row.order_id or row.name, 'amount': flt(row.amount_with_gst or row.amount),
				'text': 'sudah dibayar di gateway, status di LMS masih menunggu.' if lost else 'gagal di gateway, tapi tercatat dibayar di LMS.'})
	gateway_settlement = settlement.get('gateway')
	bank_mutation = settlement.get('bank')
	return {
		'gateway': {'lms': lms_gateway, 'settlement': None if gateway_settlement is None else flt(gateway_settlement),
			'difference': 0 if gateway_settlement is None else flt(gateway_settlement) - lms_gateway, 'mismatches': mismatches},
		'manual': {'lms': lms_manual, 'mutation': None if bank_mutation is None else flt(bank_mutation),
			'difference': 0 if bank_mutation is None else flt(bank_mutation) - lms_manual, 'checked_at': settlement.get('bank_checked_at')},
	}


@frappe.whitelist()
def get_report(month: str = ''):
	require('finance')
	key = month_key(month)
	fees, fees_configured = fee_config()
	rows = load_payments()
	current, paid, refunded = summarize(rows, key, fees)
	start, end = month_bounds(key)
	today = getdate()
	months = []
	for offset in range(6):
		k = add_months(start, -offset)
		months.append(summarize(rows, f'{k.year:04d}-{k.month:02d}', fees)[0])

	products = {}
	for row in paid:
		item = products.setdefault(row.title, {'title': row.title, 'transactions': 0, 'gross': 0.0, 'deductions': 0.0})
		item['transactions'] += 1
		item['gross'] += row.gross
		item['deductions'] += row.discount
	for row in refunded:
		item = products.setdefault(row.title, {'title': row.title, 'transactions': 0, 'gross': 0.0, 'deductions': 0.0})
		item['deductions'] += row.total
	for item in products.values():
		item['net'] = item['gross'] - item['deductions']

	methods = {}
	for row in paid:
		group = 'bank' if row.method == 'bank' else row.method
		item = methods.setdefault(group, {'method': group, 'transactions': 0, 'value': 0.0, 'fees': 0.0})
		item['transactions'] += 1
		item['value'] += row.net
		item['fees'] += fee_of(row, fees)

	recon = reconciliation(key, paid)
	pending = [r for r in rows if r.state == 'pending' and getdate(r.creation) < end]
	pending_manual = [r for r in pending if r.method == 'bank' and is_manual(r)]
	b2b = [i for i in b2b_invoices() if not i.get('paid')]
	for invoice in b2b:
		invoice['overdue_days'] = max(0, (today - getdate(invoice['due'])).days) if invoice.get('due') else 0

	_, payouts = record('finance/payouts')
	_, tax = record('finance/tax')
	refund_rows = []
	for row in [r for r in rows if r.state in ('refunded', 'refund_open')]:
		approved = history_time(row.meta, 'Refund dicatat selesai')
		refund_rows.append({'invoice': row.order_id or row.name, 'member': row.member, 'name': row.billing_name or row.member, 'title': row.title,
			'amount': row.total, 'reason': row.meta.get('refund_reason') or '', 'status': 'Selesai' if row.state == 'refunded' else 'Ditinjau',
			'refunded_at': str(approved) if approved else '', 'approver': next((h.get('by') for h in reversed(row.meta.get('history') or []) if h.get('by')), '')})

	empty = not rows and not b2b and not (payouts.get('items'))
	return {
		'month': key, 'label': month_label(key), 'current': f'{today.year:04d}-{today.month:02d}', 'running': start <= today < end,
		'as_of': fmt_date(today if start <= today < end else add_days(end, -1)),
		'summary': current, 'months': months,
		'products': sorted(products.values(), key=lambda i: -i['gross']),
		'methods': sorted(methods.values(), key=lambda i: -i['value']),
		'fees': fees, 'fees_configured': fees_configured,
		'checklist': checklist(key, rows, paid, recon), 'reconciliation': recon,
		'receivable': {'pending': sum(r.total for r in pending), 'pending_count': len(pending),
			'manual': {'count': len(pending_manual), 'amount': sum(r.total for r in pending_manual), 'invoices': [r.order_id or r.name for r in pending_manual[:3]]},
			'b2b': b2b, 'b2b_amount': sum(flt(i.get('amount')) for i in b2b)},
		'payouts': {'account': payouts.get('account') or '', 'items': (payouts.get('items') or [])[:6]},
		'tax': {'note': tax.get('note') or '', 'price_includes': tax.get('price_includes') or '', 'rate': tax.get('rate') or '', 'invoice_no': tax.get('invoice_no') or ''},
		'refunds': refund_rows, 'empty': empty, 'can_reopen': is_super_admin(),
	}


def month_end_passed(key):
	return getdate() >= month_bounds(key)[1]


@frappe.whitelist(methods=['POST'])
def close_month(month: str):
	require('finance', 'manage')
	key = month_key(month)
	report = get_report(key)
	if report['summary']['closed']:
		frappe.throw('Periode ini sudah ditutup.')
	blocking = [item['label'] for item in report['checklist'] if not item['ok']]
	if blocking:
		frappe.throw('Belum bisa tutup buku: ' + '; '.join(blocking) + '.')
	summary = report['summary']
	store('finance/close/' + key, {'closed_at': str(now_datetime()), 'closed_by': frappe.session.user,
		'snapshot': {k: summary[k] for k in ('gross', 'discount', 'refund', 'net', 'fees', 'received', 'transactions')}})
	audit('finance', 'close_books', key)
	return {'saved': True}


def amount(value, label, allow_zero=True):
	value = flt(value)
	if not math.isfinite(value) or value < 0 or (not allow_zero and value == 0) or value > 1e13:
		frappe.throw(label + ' tidak valid.')
	return value


@frappe.whitelist(methods=['POST'])
def save_settlement(month: str, gateway=None, bank=None):
	require('finance', 'manage')
	key = month_key(month)
	_, closed = record('finance/close/' + key)
	if closed.get('closed_at'):
		frappe.throw('Periode sudah ditutup.')
	_, data = record('finance/settlement/' + key)
	if gateway not in (None, ''):
		data['gateway'] = amount(gateway, 'Nilai settlement')
	if bank not in (None, ''):
		data['bank'] = amount(bank, 'Nilai mutasi')
		data['bank_checked_at'] = str(now_datetime())
	store('finance/settlement/' + key, data)
	audit('sales', 'reconcile', key)
	return {'saved': True}


@frappe.whitelist(methods=['POST'])
def save_payout(reference: str, payout_date: str, amount_value: float, transactions: int = 0, status: str = 'Cair', account: str = ''):
	require('finance', 'manage')
	reference = str(reference).strip()[:40]
	if not reference or status not in ('Cair', 'Dijadwalkan'):
		frappe.throw('Data pencairan tidak valid.')
	_, data = record('finance/payouts')
	items = [i for i in (data.get('items') or []) if i.get('reference') != reference]
	items.insert(0, {'reference': reference, 'date': str(getdate(payout_date)), 'amount': amount(amount_value, 'Nominal', False),
		'transactions': max(0, cint(transactions)), 'status': status})
	data['items'] = sorted(items, key=lambda i: i['date'], reverse=True)[:60]
	if str(account).strip():
		data['account'] = str(account).strip()[:60]
	store('finance/payouts', data)
	audit('sales', 'payout', reference)
	return {'saved': True}


@frappe.whitelist(methods=['POST'])
def save_b2b_invoice(customer: str, invoice: str, description: str, amount_value: float, due: str, paid: int = 0):
	require('finance', 'manage')
	customer, invoice = str(customer).strip()[:140], str(invoice).strip()[:40]
	if not customer or not invoice:
		frappe.throw('Lengkapi nama pelanggan dan nomor invoice.')
	_, data = record('finance/b2b')
	items = [i for i in (data.get('items') or []) if i.get('invoice') != invoice]
	items.append({'customer': customer, 'invoice': invoice, 'description': str(description).strip()[:200],
		'amount': amount(amount_value, 'Nominal', False), 'due': str(getdate(due)), 'paid': 1 if cint(paid) else 0})
	data['items'] = items[-200:]
	store('finance/b2b', data)
	audit('sales', 'b2b_invoice', invoice)
	return {'saved': True}


@frappe.whitelist(methods=['POST'])
def save_tax(note: str = '', price_includes: str = '', rate: str = '', invoice_no: str = ''):
	require('finance', 'manage')
	store('finance/tax', {'note': str(note)[:1000], 'price_includes': str(price_includes)[:60], 'rate': str(rate)[:20], 'invoice_no': str(invoice_no)[:60]})
	audit('sales', 'tax_settings')
	return {'saved': True}


@frappe.whitelist(methods=['POST'])
def save_fees(fees: dict):
	require('finance', 'manage')
	if isinstance(fees, str):
		fees = frappe.parse_json(fees)
	clean = {}
	for key in DEFAULT_FEES:
		value = (fees or {}).get(key) or {}
		pct, flat = flt(value.get('pct')), flt(value.get('flat'))
		if not 0 <= pct <= 100 or not 0 <= flat <= 1e9:
			frappe.throw('Tarif biaya tidak valid.')
		clean[key] = {'pct': pct, 'flat': flat}
	store('finance/fees', {'fees': clean})
	audit('sales', 'fee_settings')
	return {'saved': True}


def csv_text(header, rows):
	output = io.StringIO()
	writer = csv.writer(output)
	writer.writerow(header)
	for row in rows:
		writer.writerow(["'" + str(v) if str(v).startswith(('=', '+', '-', '@')) else v for v in row])
	return output.getvalue()


@frappe.whitelist()
def export_transactions(month: str = '', journal: int = 0):
	require('finance', 'export')
	key = month_key(month)
	fees, _ = fee_config()
	rows = load_payments()
	_, paid, refunded = summarize(rows, key, fees)
	audit('sales', 'export_finance', key, {'kind': 'journal' if cint(journal) else 'transactions'})
	if cint(journal):
		lines = []
		for row in paid:
			ref = row.order_id or row.name
			day = str(getdate(row.paid_at))
			fee = fee_of(row, fees)
			lines.append([day, ref, 'Kas/Bank' if is_manual(row) else 'Piutang Payment Gateway', row.net - fee, 0, row.title])
			if fee:
				lines.append([day, ref, 'Beban Payment Gateway', fee, 0, row.title])
			if row.discount:
				lines.append([day, ref, 'Diskon Penjualan', row.discount, 0, row.coupon_code or ''])
			lines.append([day, ref, 'Pendapatan Kursus', 0, row.gross, row.title])
		for row in refunded:
			ref = row.order_id or row.name
			day = str(getdate(row.refund_at))
			lines.append([day, ref, 'Retur/Refund Penjualan', row.total, 0, row.title])
			lines.append([day, ref, 'Kas/Bank', 0, row.total, 'Refund'])
		return {'filename': f'jurnal-{key}.csv', 'csv': csv_text(['Tanggal', 'Referensi', 'Akun', 'Debit', 'Kredit', 'Keterangan'], lines)}
	data = [[row.order_id or row.name, str(row.paid_at)[:19], row.billing_name or row.member, row.member, row.title, row.gross, row.discount,
		row.coupon_code or '', fee_of(row, fees), row.net - fee_of(row, fees), row.method, row.gateway_external_id or ('Manual' if is_manual(row) else '')] for row in paid]
	return {'filename': f'transaksi-{key}.csv', 'csv': csv_text(['Invoice', 'Tanggal bayar', 'Nama', 'Email', 'Produk', 'Harga normal', 'Diskon', 'Voucher', 'Biaya gateway', 'Nilai bersih', 'Metode', 'ID gateway'], data)}


@frappe.whitelist(methods=['POST'])
def log_export(month: str = '', kind: str = ''):
	"""Audit trail for exports that are assembled in the browser (Excel)."""
	require('finance', 'export')
	if kind not in ('summary', 'refunds'):
		frappe.throw('Jenis ekspor tidak dikenal.')
	audit('sales', 'export_finance', month_key(month), {'kind': kind})
	return {'logged': True}


def is_super_admin():
	roles = set(frappe.get_roles())
	return frappe.session.user == 'Administrator' or bool(roles & {'Super Admin LMS', 'System Manager'})


@frappe.whitelist(methods=['POST'])
def reopen_month(month: str, reason: str = ''):
	"""Rule: closing is done by Finance; reopening a closed period needs a Super Admin."""
	require('finance', 'view')
	if not is_super_admin():
		frappe.throw('Membuka kembali periode butuh persetujuan Super Admin.', frappe.PermissionError)
	key = month_key(month)
	_, closed = record('finance/close/' + key)
	if not closed.get('closed_at'):
		frappe.throw('Periode ini belum ditutup.')
	if not str(reason).strip():
		frappe.throw('Alasan membuka kembali wajib diisi.')
	store('finance/close/' + key, {'reopened_at': str(now_datetime()), 'reopened_by': frappe.session.user,
		'reason': str(reason).strip()[:500], 'previous': closed})
	audit('finance', 'reopen_books', key, {'reason': str(reason).strip()[:200]})
	return {'saved': True}
