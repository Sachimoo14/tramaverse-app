/* Laporan Keuangan — admin finance report over lms.lms.admin_finance. */
(()=>{
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const num=(v,d=0)=>v==null||!Number.isFinite(Number(v))?'—':Number(v).toLocaleString('id-ID',{minimumFractionDigits:d,maximumFractionDigits:d});
 const rp=v=>v==null?'—':'Rp '+num(Math.round(Number(v)));
 const neg=v=>v==null?'—':Number(v)?'– Rp '+num(Math.round(Math.abs(Number(v)))):'Rp 0';
 const jt=v=>num(Number(v)/1e6,1)+' jt';
 const pct=(a,b)=>b?num(a/b*100,1)+'%':'—';
 const MONTHS=['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
 const SHORT=MONTHS.map(m=>m.slice(0,3));
 const dmy=v=>{const m=String(v||'').match(/(\d{4})-(\d{2})-(\d{2})/);return m?`${+m[3]} ${SHORT[+m[2]-1]} ${m[1]}`:''};
 const dm=v=>{const m=String(v||'').match(/(\d{4})-(\d{2})-(\d{2})/);return m?`${+m[3]} ${SHORT[+m[2]-1]}`:''};
 let host,S,serial=0,dirty=false,data=null,demo=false,month='';
 const can=a=>!demo&&!!S?.permissions?.finance?.actions?.includes(a);

 async function api(method,body={}){
  const auth=await window.tramaverse.access('session_access');
  const r=await fetch('/api/method/lms.lms.admin_finance.'+method,{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json','X-Frappe-CSRF-Token':auth.csrf},body:JSON.stringify(body)});
  const j=await r.json();
  if(!r.ok){let text='Permintaan tidak berhasil.';try{text=JSON.parse(JSON.parse(j._server_messages)[0]).message}catch{}throw Error(text)}
  return j.message;
 }

 /* ---------- header & KPI ---------- */
 function periodOptions(d){
  const [y,m]=d.current.split('-').map(Number),out=[];
  for(let i=0;i<12;i++){const dt=new Date(y,m-1-i,1),k=`${dt.getFullYear()}-${String(dt.getMonth()+1).padStart(2,'0')}`;out.push(`<option value="${k}" ${k===d.month?'selected':''}>${MONTHS[dt.getMonth()]} ${dt.getFullYear()}${i===0?' (berjalan)':''}</option>`)}
  return out.join('');
 }
 function header(d){
  const closed=d.summary.closed;
  return `<nav class="sl-crumb"><a href="#dashboard">Dashboard</a> / Penjualan &amp; Keuangan</nav>
  <header class="sl-head fn-head"><div><div class="sl-title"><h1>Laporan Keuangan</h1><span class="fn-tag ${closed?'green':''}">${closed?'Periode ditutup':'Periode terbuka'}</span>${demo?'<span class="sl-demo">Data ilustrasi</span>':''}</div><p>Dihitung berdasarkan <b>tanggal pembayaran diterima</b>, bukan tanggal pesanan dibuat. Semua nilai dalam Rupiah.</p></div>
  <div class="fn-period"><label for="fn-month">Periode</label><select id="fn-month" data-fn-month>${periodOptions(d)}</select><button class="sl-btn fn-export" data-fn-export="detail"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 4v11m0 0-4-4m4 4 4-4M5 20h14"/></svg>Ekspor</button></div></header>`;
 }
 function kpis(d){
  const s=d.summary,r=d.receivable,openRefunds=(d.refunds||[]).filter(x=>x.status==='Ditinjau').length;
  const tiles=[
   ['blue','Pendapatan kotor',rp(s.gross),'','harga normal × transaksi dibayar'],
   ['','Diskon voucher',neg(s.discount),'red',`${pct(s.discount,s.gross)} dari kotor`],
   ['','Refund',neg(s.refund),'red',openRefunds?`${num(openRefunds)} permintaan masih ditinjau`:'tidak ada permintaan terbuka'],
   ['blue','Pendapatan bersih',rp(s.net),'','dasar laporan laba rugi'],
   ['','Biaya payment gateway',neg(s.fees),'red',`${pct(s.fees,s.net)} dari bersih`],
   ['green','Dana diterima',rp(s.received),'green','masuk / akan masuk ke rekening'],
   ['orange','Piutang &amp; pending',rp(r.pending+r.b2b_amount),'amber',`${num(r.manual.count)} transfer + ${num(r.b2b.length)} invoice B2B`]
  ];
  return `<div class="fn-kpis">${tiles.map(([top,l,v,tone,n])=>`<section class="fn-kpi ${top}"><span>${l}</span><strong class="${tone}">${v}</strong><small>${n}</small></section>`).join('')}</div>`;
 }

 /* ---------- waterfall + close books ---------- */
 function waterfall(d){
  const s=d.summary,max=Math.max(s.gross,1),H=200;
  const steps=[['Kotor',s.gross,0,'blue'],['Diskon',s.discount,s.gross-s.discount,'red'],['Refund',s.refund,s.gross-s.discount-s.refund,'red'],['Bersih',s.net,0,'blue'],['Biaya gateway',s.fees,s.net-s.fees,'red'],['Diterima',s.received,0,'green']];
  const cols=steps.map(([label,value,base,tone])=>{const h=Math.max(tone==='red'?2:0,value/max*H),b=Math.max(0,base/max*H);return `<div class="fn-wf-col"><div class="fn-wf-plot" style="height:${H+24}px"><div class="fn-wf-bar ${tone}" style="height:${h}px;bottom:${b}px"><em class="${tone==='red'?'red':''}">${tone==='red'?'– ':''}${jt(value)}</em></div></div><span>${label}</span></div>`}).join('');
  const label=`${d.label}${d.running?` (s.d. ${d.as_of.replace(/ \d{4}$/,'')})`:''}`;
  return `<section class="sl-card fn-wf"><h2>Dari pendapatan kotor ke dana diterima</h2><p class="sl-muted">${esc(label)} · setiap batang merah mengurangi angka sebelumnya</p><div class="fn-wf-chart" role="img" aria-label="Kotor ${rp(s.gross)}, diskon ${rp(s.discount)}, refund ${rp(s.refund)}, bersih ${rp(s.net)}, biaya gateway ${rp(s.fees)}, diterima ${rp(s.received)}">${cols}</div></section>`;
 }
 function closeBooks(d){
  const name=d.label.split(' ')[0],closed=d.summary.closed,ready=d.checklist.every(c=>c.ok);
  const items=d.checklist.map(c=>`<li class="${c.ok?'ok':c.wait?'wait':'bad'}"><i aria-hidden="true">${c.ok?'✓':c.wait?'…':'!'}</i><div><b>${esc(c.label)}</b><small>${esc(c.note)}</small></div></li>`).join('');
  const button=closed?`<button class="sl-btn sl-block" disabled>Buku ${esc(name)} sudah ditutup</button><p class="fn-foot">Ditutup ${esc(dmy(d.summary.closed_at))}${d.summary.closed_by?' oleh '+esc(d.summary.closed_by):''}${d.can_reopen&&!demo?' · <button class="sl-link" data-fn-reopen>Buka kembali</button>':''}</p>`
   :`<button class="sl-btn sl-block ${ready&&can('manage')?'sl-primary':'fn-locked'}" data-fn-close ${ready&&can('manage')?'':'disabled'}>Tutup buku ${esc(name)}</button><p class="fn-foot">${ready?'Semua poin selesai. Tutup buku akan mengunci periode ini.':'Bisa ditutup setelah semua poin di atas selesai &amp; bulan berakhir'}</p>`;
  return `<section class="sl-card fn-close"><h2>Tutup buku ${esc(name)}</h2><p class="sl-muted">Setelah ditutup, transaksi periode ini terkunci. Koreksi dicatat di periode berjalan.</p><ul class="fn-check">${items}</ul>${button}<p class="sl-msg" id="fn-close-msg" role="status"></p></section>`;
 }

 /* ---------- tables ---------- */
 function monthly(d){
  const rows=d.months.map(m=>`<tr class="${m.month===d.month?'on':''}" data-fn-goto="${m.month}" tabindex="0"><td class="fn-month-name">${esc(m.label)}</td><td>${rp(m.gross)}</td><td class="red">${neg(m.discount)}</td><td class="red">${neg(m.refund)}</td><td><b>${rp(m.net)}</b></td><td class="red">${neg(m.fees)}</td><td class="green"><b>${rp(m.received)}</b></td><td><span class="fn-tag ${m.closed?'green':''}">${m.closed?'Ditutup':'Terbuka'}</span></td></tr>`).join('');
  return `<section class="sl-card fn-monthly"><div class="fn-card-head"><div><h2>Ringkasan per bulan</h2><p class="sl-muted">6 bulan terakhir · klik bulan untuk melihat rinciannya</p></div>${can('export')||demo?'<button class="sl-btn" data-fn-export="monthly">Unduh Excel</button>':''}</div><div class="fn-table"><table><thead><tr><th>Bulan</th><th>Pendapatan kotor</th><th>Diskon voucher</th><th>Refund</th><th>Pendapatan bersih</th><th>Biaya gateway</th><th>Dana diterima</th><th class="fn-left">Status</th></tr></thead><tbody>${rows}</tbody></table></div></section>`;
 }
 function products(d){
  const items=d.products,max=Math.max(...items.map(p=>p.gross),1),t=items.reduce((a,p)=>({tx:a.tx+p.transactions,g:a.g+p.gross,d:a.d+p.deductions,n:a.n+p.net}),{tx:0,g:0,d:0,n:0});
  const rows=items.map(p=>`<tr><td><b>${esc(p.title)}</b></td><td>${num(p.transactions)}</td><td>${rp(p.gross)}</td><td class="red">${neg(p.deductions)}</td><td><b>${rp(p.net)}</b></td><td><div class="sl-bar fn-share" title="${pct(p.gross,t.g)} dari kotor"><i style="width:${p.gross/max*100}%"></i></div></td></tr>`).join('');
  return `<section class="sl-card fn-products"><h2>Pendapatan per produk</h2><p class="sl-muted">${esc(d.label)}${d.running?' (s.d. '+esc(d.as_of.replace(/ \d{4}$/,''))+')':''}</p><div class="fn-table fn-scroll"><table><thead><tr><th class="fn-left">Produk</th><th>Transaksi</th><th>Kotor</th><th>Diskon +<br>refund</th><th>Bersih</th><th class="fn-left">Kontribusi</th></tr></thead><tbody>${rows||'<tr><td colspan="6" class="sl-empty">Belum ada pembayaran pada periode ini.</td></tr>'}</tbody>${items.length?`<tfoot><tr><td><b>Total</b></td><td><b>${num(t.tx)}</b></td><td><b>${rp(t.g)}</b></td><td class="red"><b>${neg(t.d)}</b></td><td><b>${rp(t.n)}</b></td><td></td></tr></tfoot>`:''}</table></div></section>`;
 }
 const METHOD={va:'Virtual Account',wallet:'E-wallet / QRIS',bank:'Transfer bank manual',card:'Kartu kredit',other:'Lainnya'};
 function tariff(key,f){
  if(key==='bank')return 'tanpa biaya · perlu verifikasi';
  const p=Number(f?.pct)||0,fl=Number(f?.flat)||0;
  if(p&&fl)return `${num(p,1).replace(/,0$/,'')}% + Rp ${num(fl)}`;
  if(p)return `${num(p,1).replace(/,0$/,'')}% dari nilai`;
  if(fl)return `Rp ${num(fl)} / transaksi`;
  return 'tanpa biaya';
 }
 function methods(d){
  const rows=d.methods.map(m=>`<tr><td><b>${METHOD[m.method]||esc(m.method)}</b><small>${tariff(m.method,d.fees[m.method])}</small></td><td>${num(m.transactions)}</td><td>${rp(m.value)}</td><td class="red">${neg(m.fees)}</td></tr>`).join('');
  return `<section class="sl-card fn-methods"><h2>Per metode pembayaran &amp; biaya</h2><p class="sl-muted">Nilai setelah diskon, sebelum refund</p><div class="fn-table"><table><thead><tr><th class="fn-left">Metode</th><th>Trx</th><th>Nilai</th><th>Biaya</th></tr></thead><tbody>${rows||'<tr><td colspan="4" class="sl-empty">Belum ada pembayaran pada periode ini.</td></tr>'}</tbody></table></div><p class="fn-note">${d.fees_configured?'Tarif biaya sesuai pengaturan kontrak payment gateway.':'Tarif biaya di atas contoh. Isi sesuai kontrak dengan payment gateway Anda.'}${can('manage')?' <button class="sl-link" data-fn-fees>Atur tarif</button>':''}</p></section>`;
 }

 /* ---------- reconciliation / payouts / receivables ---------- */
 function reconBox(title,lmsLabel,otherLabel,lms,other,diff,extra,missing){
  const state=other==null?['Belum dicatat','muted']:diff||extra?.length?[`${num(Math.max(1,extra?.length||0))} selisih`,'red']:['Cocok','green'];
  return `<div class="fn-recon ${state[1]==='red'?'bad':''}"><div class="fn-recon-top"><b>${title}</b><span class="${state[1]}">${state[0]}</span></div><dl><div><dt>${lmsLabel}</dt><dd>${rp(lms)}</dd></div><div><dt>${otherLabel}</dt><dd>${other==null?missing:rp(other)}</dd></div><div class="fn-recon-diff"><dt>Selisih</dt><dd class="${state[1]==='red'?'red':state[1]==='green'?'green':''}">${other==null?'—':rp(Math.abs(diff))}</dd></div></dl>${(extra||[]).map(m=>`<p class="fn-recon-note">${esc(m.invoice)} ${esc(m.text)}</p>`).join('')}</div>`;
 }
 function reconPanel(d){
  const g=d.reconciliation.gateway,b=d.reconciliation.manual;
  return `<section class="sl-card fn-panel"><div class="fn-card-head"><div><h2>Rekonsiliasi</h2><p class="sl-muted">LMS vs laporan gateway vs mutasi bank</p></div>${can('manage')&&!d.summary.closed?'<button class="sl-link" data-fn-settle>Catat angka</button>':''}</div>${reconBox('Payment gateway','Tercatat di LMS','Laporan settlement',g.lms,g.settlement,g.difference,g.mismatches,'belum dicatat')}${reconBox('Transfer bank manual','Tercatat di LMS','Mutasi rekening',b.lms,b.mutation,b.difference,[],'belum dicatat')}<a class="fn-arrow" href="#penjualan">Selesaikan selisih di Pesanan &amp; Transaksi →</a></section>`;
 }
 function payoutsPanel(d){
  const p=d.payouts,items=p.items.map(i=>`<div class="fn-payout"><div><b class="sl-mono">${esc(i.reference)}</b><small>${esc(dmy(i.date))}${i.status==='Dijadwalkan'?' (estimasi)':''} · ${num(i.transactions)} transaksi</small></div><strong>${rp(i.amount)}</strong><span class="fn-tag ${i.status==='Cair'?'green':''}">${esc(i.status)}</span></div>`).join('');
  return `<section class="sl-card fn-panel"><div class="fn-card-head"><div><h2>Pencairan dana (payout)</h2><p class="sl-muted">Dari gateway ke rekening perusahaan${p.account?' · '+esc(p.account):''}</p></div>${can('manage')?'<button class="sl-link" data-fn-payout>+ Catat</button>':''}</div>${items||'<p class="sl-empty-box">Belum ada pencairan yang dicatat.</p>'}</section>`;
 }
 function receivablePanel(d){
  const r=d.receivable;
  const b2b=r.b2b.map(i=>{const late=i.overdue_days>0;return `<div class="sl-refund fn-recv"><div><b>${esc(i.customer)}</b><b>${rp(i.amount)}</b></div><p>${esc(i.invoice)}${i.description?' · '+esc(i.description):''}</p><p class="${late?'sl-bad':'fn-amber'}">${late?`Terlambat ${num(i.overdue_days)} hari (jatuh tempo ${esc(dm(i.due))})`:`Jatuh tempo ${esc(dmy(i.due))}`}</p></div>`}).join('');
  const inv=r.manual.invoices,short=inv.map((x,i)=>i===0?x:x.replace(/^.*(-\d+)$/,'$1')).join(', ');
  const manual=r.manual.count?`<a class="sl-refund fn-recv" href="#penjualan"><div><b>${num(r.manual.count)} transfer manual</b><b>${rp(r.manual.amount)}</b></div><p>${esc(short)}${r.manual.count>inv.length?' …':''} · belum diverifikasi admin</p><p class="fn-amber">Akses kursus belum aktif</p></a>`:'';
  return `<section class="sl-card fn-panel"><div class="fn-card-head"><div><h2>Piutang &amp; belum terverifikasi</h2><p class="sl-muted">Uang yang belum masuk tapi aksesnya sudah atau akan diberikan</p></div>${can('manage')?'<button class="sl-link" data-fn-b2b>+ Invoice B2B</button>':''}</div>${b2b}${manual}${b2b||manual?'':'<p class="sl-empty-box">Tidak ada piutang.</p>'}</section>`;
 }

 /* ---------- tax / recognition / export ---------- */
 function taxPanel(d){
  const t=d.tax,ph=v=>`<span class="fn-ph">${v}</span>`;
  return `<section class="sl-card fn-panel"><div class="fn-card-head"><div><h2>Pajak</h2><p class="sl-muted">Disiapkan untuk kolom pajak di invoice &amp; ekspor</p></div>${can('manage')?'<button class="sl-link" data-fn-tax>Edit</button>':''}</div><div class="fn-taxbox">${t.note?esc(t.note):'[Perlakuan PPN / PPh untuk penjualan kursus online — isi setelah konfirmasi dengan konsultan pajak]'}</div><dl class="fn-taxlines"><div><dt>Harga di katalog</dt><dd>${t.price_includes?esc(t.price_includes):ph('[sudah / belum termasuk pajak]')}</dd></div><div><dt>Tarif</dt><dd>${t.rate?esc(t.rate):ph('[—%]')}</dd></div><div><dt>Nomor faktur pajak</dt><dd>${t.invoice_no?esc(t.invoice_no):ph('[jika berlaku]')}</dd></div></dl></section>`;
 }
 function recognitionPanel(){
  return `<section class="sl-card fn-panel"><h2>Pengakuan pendapatan</h2><p class="sl-muted">Diakui penuh saat pembayaran diterima</p><p class="fn-text">Saat ini pendapatan diakui penuh saat pembayaran diterima. Jika akuntan menyarankan pengakuan bertahap untuk akses 1 tahun / seumur hidup, opsi <b>Pengakuan bertahap</b> dapat ditambahkan pada laporan ini.</p></section>`;
 }
 function exportPanel(){
  const rows=[['detail','Detail transaksi','Satu baris per pembayaran: invoice, tanggal bayar, produk, diskon, biaya, nilai bersih, ID gateway','CSV'],['summary','Ringkasan bulanan','Tabel per bulan, per produk &amp; per metode','Excel'],['journal','Jurnal akuntansi','Format impor software akuntansi (template bisa diatur)','CSV'],['refunds','Laporan refund','Alasan, penyetuju, tanggal dana kembali','Excel']];
  const ok=demo||can('export');
  return `<section class="sl-card fn-panel"><h2>Ekspor untuk pembukuan</h2><p class="sl-muted">Setiap ekspor tercatat di Audit Log</p>${rows.map(([k,t,s,f])=>`<div class="fn-exp"><div><b>${t}</b><small>${s}</small></div><button class="fn-file" data-fn-export="${k}" ${ok?'':'disabled title="Akun Anda tidak memiliki izin ekspor"'}>${f}</button></div>`).join('')}<p class="sl-msg fn-exp-msg" id="fn-exp-msg" role="status"></p></section>`;
 }

 function paint(){
  const d=data;
  host.innerHTML=`<div class="sl fn">${header(d)}${kpis(d)}<div class="fn-row fn-row-a">${waterfall(d)}${closeBooks(d)}</div>${monthly(d)}<div class="fn-row fn-row-b">${products(d)}${methods(d)}</div><div class="fn-row fn-row-c">${reconPanel(d)}${payoutsPanel(d)}${receivablePanel(d)}</div><div class="fn-row fn-row-c">${taxPanel(d)}${recognitionPanel()}${exportPanel()}</div><p class="sl-msg" id="fn-msg" role="status"></p><div id="fn-dialog"></div></div>`;
  bind();
 }
 function msg(t,id='fn-msg'){const p=host.querySelector('#'+id);if(p){p.textContent=t;p.scrollIntoView?.({block:'nearest'})}}

 async function load(){
  const turn=++serial;
  try{
   let d=await api('get_report',{month});
   if(turn!==serial)return;
   demo=!!d.empty;
   if(demo)d=DEMO(d);
   data=d;month=d.month;paint();
  }catch(error){if(turn===serial)host.innerHTML=`<p role="alert" class="sl-msg">${esc(error.message)}</p>`}
 }

 /* ---------- interactions ---------- */
 function bind(){
  host.querySelector('[data-fn-month]').onchange=e=>{month=e.target.value;load()};
  host.querySelectorAll('[data-fn-goto]').forEach(r=>{const go=()=>{if(demo)return;month=r.dataset.fnGoto;load()};r.onclick=go;r.onkeydown=e=>{if(e.key==='Enter')go()}});
  host.querySelectorAll('[data-fn-export]').forEach(b=>b.onclick=()=>exportFile(b.dataset.fnExport,b.classList.contains('fn-file')?b:null));
  host.querySelector('[data-fn-reopen]')?.addEventListener('click',()=>modal(`Buka kembali ${data.label}`,`<p class="sl-hint">Hanya Super Admin. Periode akan terbuka lagi untuk koreksi dan harus ditutup ulang oleh Finance.</p><label>Alasan<textarea name="reason" required maxlength="500"></textarea></label>`,'Buka kembali',async f=>{await api('reopen_month',{month:data.month,reason:f.get('reason')});await load();msg('Periode dibuka kembali.')}));
  host.querySelector('[data-fn-close]')?.addEventListener('click',async e=>{if(!confirm(`Tutup buku ${data.label}? Transaksi periode ini akan terkunci.`))return;e.currentTarget.disabled=true;try{await api('close_month',{month:data.month});await load();msg('Buku ditutup.')}catch(err){msg(err.message,'fn-close-msg');e.target.disabled=false}});
  host.querySelector('[data-fn-settle]')?.addEventListener('click',()=>{const g=data.reconciliation.gateway,b=data.reconciliation.manual;modal('Catat angka rekonsiliasi',`<p class="sl-hint">${esc(data.label)}. Isi dari laporan settlement payment gateway dan mutasi rekening untuk pembayaran transfer manual.</p><label>Total laporan settlement gateway (Rp)<input name="gateway" type="number" min="0" step="1" value="${g.settlement??''}"><small class="sl-hint">Tercatat di LMS: ${rp(g.lms)}</small></label><label>Total mutasi rekening transfer manual (Rp)<input name="bank" type="number" min="0" step="1" value="${b.mutation??''}"><small class="sl-hint">Tercatat di LMS: ${rp(b.lms)}</small></label>`,'Simpan',async f=>{await api('save_settlement',{month:data.month,gateway:f.get('gateway'),bank:f.get('bank')});await load();msg('Angka rekonsiliasi tersimpan.')})});
  host.querySelector('[data-fn-payout]')?.addEventListener('click',()=>modal('Catat pencairan dana',`<div class="sl-grid2"><label>Referensi payout<input name="reference" required maxlength="40" placeholder="PO-2611-05"></label><label>Tanggal<input name="payout_date" type="date" required></label></div><div class="sl-grid2"><label>Nominal (Rp)<input name="amount_value" type="number" min="1" step="1" required></label><label>Jumlah transaksi<input name="transactions" type="number" min="0" value="0"></label></div><div class="sl-grid2"><label>Status<select name="status"><option>Cair</option><option>Dijadwalkan</option></select></label><label>Rekening tujuan<input name="account" maxlength="60" value="${esc(data.payouts.account)}" placeholder="BCA ••• 4821"></label></div>`,'Simpan',async f=>{await api('save_payout',{reference:f.get('reference'),payout_date:f.get('payout_date'),amount_value:Number(f.get('amount_value')),transactions:Number(f.get('transactions'))||0,status:f.get('status'),account:f.get('account')});await load();msg('Pencairan dicatat.')}));
  host.querySelector('[data-fn-b2b]')?.addEventListener('click',()=>modal('Invoice B2B',`<label>Nama pelanggan<input name="customer" required maxlength="140"></label><div class="sl-grid2"><label>No. invoice<input name="invoice" required maxlength="40" placeholder="INV-B2B-2611-01"></label><label>Nominal (Rp)<input name="amount_value" type="number" min="1" step="1" required></label></div><label>Keterangan<input name="description" maxlength="200" placeholder="40 lisensi SOC Analyst Foundation"></label><div class="sl-grid2"><label>Jatuh tempo<input name="due" type="date" required></label><label class="fn-check-label"><span><input type="checkbox" name="paid"> Sudah dibayar</span></label></div><p class="sl-hint">Isi nomor invoice yang sama untuk memperbarui atau menandai lunas.</p>`,'Simpan',async f=>{await api('save_b2b_invoice',{customer:f.get('customer'),invoice:f.get('invoice'),description:f.get('description'),amount_value:Number(f.get('amount_value')),due:f.get('due'),paid:f.has('paid')?1:0});await load();msg('Invoice B2B tersimpan.')}));
  host.querySelector('[data-fn-tax]')?.addEventListener('click',()=>{const t=data.tax;modal('Pengaturan pajak',`<label>Perlakuan pajak<textarea name="note" maxlength="1000" placeholder="Perlakuan PPN / PPh untuk penjualan kursus online">${esc(t.note)}</textarea></label><label>Harga di katalog<select name="price_includes"><option value="">Belum ditentukan</option>${['Sudah termasuk pajak','Belum termasuk pajak'].map(v=>`<option ${t.price_includes===v?'selected':''}>${v}</option>`).join('')}</select></label><div class="sl-grid2"><label>Tarif<input name="rate" maxlength="20" value="${esc(t.rate)}" placeholder="11%"></label><label>Nomor faktur pajak<input name="invoice_no" maxlength="60" value="${esc(t.invoice_no)}"></label></div>`,'Simpan',async f=>{await api('save_tax',Object.fromEntries(f));await load();msg('Pengaturan pajak tersimpan.')})});
  host.querySelector('[data-fn-fees]')?.addEventListener('click',()=>{const fees=data.fees,row=(k,l)=>`<div class="sl-grid2"><label>${l} — persen (%)<input name="${k}_pct" type="number" min="0" max="100" step="0.01" value="${fees[k]?.pct??0}"></label><label>${l} — per transaksi (Rp)<input name="${k}_flat" type="number" min="0" step="1" value="${fees[k]?.flat??0}"></label></div>`;modal('Tarif biaya payment gateway',`<p class="sl-hint">Sesuai kontrak dengan payment gateway. Dipakai untuk menghitung biaya &amp; dana diterima.</p>${row('va','Virtual Account')}${row('wallet','E-wallet / QRIS')}${row('card','Kartu kredit')}${row('other','Lainnya')}`,'Simpan',async f=>{const out={};for(const k of ['va','wallet','card','bank','other'])out[k]={pct:Number(f.get(k+'_pct'))||0,flat:Number(f.get(k+'_flat'))||0};await api('save_fees',{fees:out});await load();msg('Tarif biaya tersimpan.')})});
 }
 function modal(title,body,label,save){
  const area=host.querySelector('#fn-dialog');dirty=true;
  area.innerHTML=`<div class="sl-modal" role="dialog" aria-modal="true" aria-label="${esc(title)}"><form><h2>${esc(title)}</h2>${body}<p class="sl-msg" role="status"></p><div class="sl-modal-actions"><button type="button" class="sl-btn" data-fn-cancel>Batal</button><button type="submit" class="sl-btn sl-primary">${esc(label)}</button></div></form></div>`;
  const close=()=>{dirty=false;area.innerHTML=''};
  area.querySelector('[data-fn-cancel]').onclick=close;
  area.querySelector('.sl-modal').onclick=e=>{if(e.target.classList.contains('sl-modal'))close()};
  area.querySelector('form').onkeydown=e=>{if(e.key==='Escape')close()};
  area.querySelector('form').onsubmit=async e=>{e.preventDefault();const form=e.target,b=form.querySelector('[type=submit]');b.disabled=true;try{await save(new FormData(form));close()}catch(err){form.querySelector('[role=status]').textContent=err.message;b.disabled=false}};
  area.querySelector('input,textarea,select')?.focus();
 }

 /* ---------- exports ---------- */
 function save(name,text,type){const url=URL.createObjectURL(new Blob(['﻿'+text],{type})),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
 const cell=v=>`<td${typeof v==='number'?' style="mso-number-format:\'#,##0\'"':''}>${esc(v)}</td>`;
 const sheet=(title,head,rows)=>`<h3>${esc(title)}</h3><table border="1"><tr>${head.map(h=>`<th>${esc(h)}</th>`).join('')}</tr>${rows.map(r=>`<tr>${r.map(cell).join('')}</tr>`).join('')}</table><br>`;
 const excel=(name,html)=>save(name,`<html xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8"></head><body>${html}</body></html>`,'application/vnd.ms-excel');
 const csv=(head,rows)=>[head,...rows].map(r=>r.map(v=>{v=String(v??'');if(/^[=+\-@]/.test(v))v="'"+v;return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v}).join(',')).join('\r\n')+'\r\n';
 /* sample payments for the illustration month, so the CSV exports show their real layout */
 function demoPayments(d){
  const methods=['va','wallet','bank','card'],out=[];let n=380;
  d.products.forEach((p,i)=>{const price=Math.round(p.gross/p.transactions/1000)*1000;for(let k=0;k<3;k++){const m=methods[(i+k)%4],disc=k===1?Math.round(price*.1):0,f=d.fees[m]||{},fee=Math.round((price-disc)*(f.pct||0)/100+(f.flat||0));n+=3;
   out.push({invoice:`INV-2611-0${n}`,date:`2026-11-${String(2+i*3+k).padStart(2,'0')} 10:${String(10+k*7).padStart(2,'0')}:00`,name:['Budi Santoso','Rina Wulandari','Dimas Pratama'][k],email:['budi','rina','dimas'][k]+'@contoh.id',title:p.title,gross:price,disc,voucher:disc?'HEMAT10':'',fee,net:price-disc-fee,method:m,gw:m==='bank'?'Manual':`GW-${9100+n}`})}});
  return out;
 }
 async function exportFile(kind,btn){
  const out=t=>msg(t,'fn-exp-msg');
  if(!demo&&!can('export'))return out('Akun Anda tidak memiliki izin ekspor.');
  const d=data,tag=demo?'-ilustrasi':'',label=btn?.textContent;
  if(btn){btn.disabled=true;btn.textContent='…'}
  try{
   if(kind==='detail'||kind==='journal'){
    let name,text,count;
    if(demo){
     const rows=demoPayments(d);count=rows.length;
     if(kind==='journal'){const lines=[];rows.forEach(r=>{const day=r.date.slice(0,10);lines.push([day,r.invoice,r.method==='bank'?'Kas/Bank':'Piutang Payment Gateway',r.net,0,r.title]);if(r.fee)lines.push([day,r.invoice,'Beban Payment Gateway',r.fee,0,r.title]);if(r.disc)lines.push([day,r.invoice,'Diskon Penjualan',r.disc,0,r.voucher]);lines.push([day,r.invoice,'Pendapatan Kursus',0,r.gross,r.title])});text=csv(['Tanggal','Referensi','Akun','Debit','Kredit','Keterangan'],lines);name=`jurnal-${d.month}${tag}.csv`}
     else{text=csv(['Invoice','Tanggal bayar','Nama','Email','Produk','Harga normal','Diskon','Voucher','Biaya gateway','Nilai bersih','Metode','ID gateway'],rows.map(r=>[r.invoice,r.date,r.name,r.email,r.title,r.gross,r.disc,r.voucher,r.fee,r.net,r.method,r.gw]));name=`transaksi-${d.month}${tag}.csv`}
     text='# DATA ILUSTRASI - bukan transaksi sungguhan\r\n'+text;
    }else{
     const r=await api('export_transactions',{month:d.month,journal:kind==='journal'?1:0});name=r.filename;text=r.csv;count=Math.max(0,text.trim().split('\n').length-1);
    }
    save(name,text,'text/csv;charset=utf-8');
    return out(count?`${name} diunduh (${num(count)} baris${demo?', data ilustrasi':''}).`:`${name} diunduh — belum ada pembayaran di ${d.label}, file hanya berisi judul kolom.`);
   }
   const note=demo?'<p><b>DATA ILUSTRASI — bukan angka sungguhan</b></p>':'';
   if(kind==='summary'){
    const html=note+sheet('Ringkasan per bulan',['Bulan','Pendapatan kotor','Diskon voucher','Refund','Pendapatan bersih','Biaya gateway','Dana diterima','Status'],d.months.map(m=>[m.label,m.gross,m.discount,m.refund,m.net,m.fees,m.received,m.closed?'Ditutup':'Terbuka']))
     +sheet('Pendapatan per produk — '+d.label,['Produk','Transaksi','Kotor','Diskon + refund','Bersih'],d.products.map(p=>[p.title,p.transactions,p.gross,p.deductions,p.net]))
     +sheet('Per metode — '+d.label,['Metode','Transaksi','Nilai','Biaya'],d.methods.map(m=>[METHOD[m.method]||m.method,m.transactions,m.value,m.fees]));
    if(!demo)await api('log_export',{month:d.month,kind});
    const name=`ringkasan-keuangan-${d.month}${tag}.xls`;excel(name,html);return out(`${name} diunduh.`);
   }
   if(kind==='refunds'){
    const rows=(d.refunds||[]).map(r=>[r.invoice,r.name,r.member||'',r.title||'',r.amount??'',r.reason||'',r.status,r.approver||'',r.refunded_at?String(r.refunded_at).slice(0,10):'']);
    if(!demo)await api('log_export',{month:d.month,kind});
    const name=`laporan-refund-${d.month}${tag}.xls`;excel(name,note+sheet('Laporan refund — '+d.label,['Invoice','Nama','Email','Produk','Nominal','Alasan','Status','Penyetuju','Tanggal dana kembali'],rows));
    return out(rows.length?`${name} diunduh (${num(rows.length)} refund).`:`${name} diunduh — tidak ada refund di ${d.label}.`);
   }
  }catch(e){out(e.message)}
  finally{if(btn){btn.disabled=false;btn.textContent=label}}
 }

 /* ---------- illustration (only while there is no finance data at all) ---------- */
 function DEMO(base){
  const M=[['2026-11','November 2026',60403000,6300000,1700000,52403000,647500,51755500,0],['2026-10','Oktober 2026',79600000,7900000,1900000,69800000,861000,68939000,1],['2026-09','September 2026',70200000,6800000,2000000,61400000,772000,60628000,1],['2026-08','Agustus 2026',60100000,5900000,1500000,52700000,655000,52045000,1],['2026-07','Juli 2026',51400000,5100000,1200000,45100000,566000,44534000,1],['2026-06','Juni 2026',43600000,4300000,1100000,38200000,482000,37718000,1]].map(m=>({month:m[0],label:m[1],gross:m[2],discount:m[3],refund:m[4],net:m[5],fees:m[6],received:m[7],closed:!!m[8]}));
  const P=[['Cyber Security Fundamentals',82,20418000,2900000],['SOC Analyst Foundation',54,16146000,1900000],['Incident Response & DFIR',31,12369000,1900000],['Web Application Pentesting',26,9074000,1000000],['Bundle Blue Team (SOC + DFIR)',4,2396000,300000]].map(p=>({title:p[0],transactions:p[1],gross:p[2],deductions:p[3],net:p[2]-p[3]}));
  return {...base,month:'2026-11',label:'November 2026',current:base.current,running:true,as_of:'20 Nov 2026',summary:M[0],months:M,products:P,
   methods:[{method:'va',transactions:81,value:21700000,fees:324000},{method:'wallet',transactions:65,value:17200000,fees:120400},{method:'bank',transactions:35,value:9300000,fees:0},{method:'card',transactions:16,value:5900000,fees:203100}],
   fees:{va:{flat:4000,pct:0},wallet:{flat:0,pct:0.7},card:{flat:2000,pct:2.9},bank:{flat:0,pct:0},other:{flat:0,pct:0}},fees_configured:false,
   checklist:[{label:'Semua transfer manual terverifikasi',ok:false,note:'3 masih menunggu (Rp 747.904)'},{label:'Rekonsiliasi gateway cocok',ok:false,note:'1 selisih: INV-2611-0402 (Rp 349.000)'},{label:'Mutasi bank cocok dengan transfer manual',ok:true,note:'Dicek otomatis 20 Nov 18:30'},{label:'Refund bulan ini diputuskan',ok:false,wait:true,note:'1 permintaan (Anisa Putri) ditinjau'},{label:'Bulan sudah berakhir',ok:false,wait:true,note:'Bisa ditutup mulai 1 Des 2026'}],
   reconciliation:{gateway:{lms:44452000,settlement:44801000,difference:349000,mismatches:[{invoice:'INV-2611-0402',text:'sudah dibayar di gateway, status di LMS masih menunggu.'}]},manual:{lms:9300000,mutation:9300000,difference:0}},
   receivable:{pending:747904,pending_count:3,manual:{count:3,amount:747904,invoices:['INV-2611-0418','INV-2611-0415','INV-2611-0411']},b2b:[{customer:'CV Contoh Digital',invoice:'INV-B2B-2610-03',description:'15 lisensi Cyber Security Fundamentals',amount:4500000,due:'2026-11-15',overdue_days:5},{customer:'PT Mitra Contoh Sejahtera',invoice:'INV-B2B-2611-01',description:'40 lisensi SOC Analyst Foundation',amount:12000000,due:'2026-12-05',overdue_days:0}],b2b_amount:16500000},
   payouts:{account:'BCA ••• 4821',items:[{reference:'PO-2611-04',date:'2026-11-25',amount:8214000,transactions:38,status:'Dijadwalkan'},{reference:'PO-2611-03',date:'2026-11-18',amount:14220400,transactions:61,status:'Cair'},{reference:'PO-2611-02',date:'2026-11-11',amount:15871300,transactions:66,status:'Cair'},{reference:'PO-2611-01',date:'2026-11-04',amount:12634900,transactions:54,status:'Cair'}]},
   tax:{note:'',price_includes:'',rate:'',invoice_no:''},
   refunds:[{invoice:'INV-2611-0410',name:'Anisa Putri',member:'anisa@contoh.id',title:'SOC Analyst Foundation',amount:349000,reason:'Salah membeli kelas',status:'Ditinjau',approver:'',refunded_at:''},{invoice:'INV-2611-0233',name:'Rizky Hidayat',member:'rizky@contoh.id',title:'Cyber Security Fundamentals',amount:249000,reason:'Pembayaran ganda',status:'Dikembalikan',approver:'finance@contoh.id',refunded_at:'2026-11-12'}]};
 }

 async function mount(el,state){
  host=el;S=state;dirty=false;el.className='fn-host';
  if(!data)el.innerHTML='<p role="status" class="sl-msg">Memuat laporan keuangan…</p>';else paint();
  await load();
 }
 window.TramaFinance={mount,isEditing:()=>dirty};
})();
