/* Pesanan & Transaksi — admin sales console over lms.lms.admin_sales. */
(()=>{
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const num=(v,d=0)=>v==null||!Number.isFinite(Number(v))?'—':Number(v).toLocaleString('id-ID',{minimumFractionDigits:d,maximumFractionDigits:d});
 const MONTHS=['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
 let host,S,serial=0,dirty=false,data=null,detail=null,demo=false;
 const filters={search:'',method:'',course:'',days:30,status:'',start:0};
 let selected=null;
 const can=(m,a='view')=>demo?false:!!S?.permissions?.[m]?.actions?.includes(a);

 async function api(method,body={}){
  const auth=await window.tramaverse.access('session_access');
  const r=await fetch('/api/method/lms.lms.admin_sales.'+method,{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json','X-Frappe-CSRF-Token':auth.csrf},body:JSON.stringify(body)});
  const j=await r.json();
  if(!r.ok){let text='Permintaan tidak berhasil.';try{text=JSON.parse(JSON.parse(j._server_messages)[0]).message}catch{}throw Error(text)}
  return j.message;
 }

 /* ---------- formatting ---------- */
 const money=(v,c='IDR')=>v==null?'—':(c==='IDR'?'Rp ':esc(c)+' ')+num(v);
 const compact=(v,c='IDR')=>{if(v==null)return '—';const n=Number(v)||0;if(c==='IDR'&&Math.abs(n)>=1e6)return 'Rp '+num(n/1e6,1)+' jt';return money(n,c)};
 // Backend sends ISO strings already converted to Asia/Jakarta; read the wall-clock parts directly.
 const parts=v=>{const m=String(v||'').match(/(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/);return m?{y:+m[1],mo:+m[2]-1,d:+m[3],h:m[4],mi:m[5]}:null};
 const shortTime=v=>{const p=parts(v);return p?`${p.d} ${MONTHS[p.mo]}, ${p.h}:${p.mi}`:'—'};
 const shortDate=v=>{const m=String(v||'').match(/(\d{4})-(\d{2})-(\d{2})/);return m?`${+m[3]} ${MONTHS[+m[2]-1]}`:''};
 const ageDays=v=>{const t=new Date(String(v||'').replace(' ','T')).getTime();return Number.isFinite(t)?Math.max(0,Math.floor((Date.now()-t)/864e5)):0};
 const methodLabel=r=>{
  const ch=String(r.payment_channel||'').toUpperCase().replace(/[\s-]+/g,'_');
  if(r.method==='va'){const bank=ch.replace(/VIRTUAL_?ACCOUNT|^VA_?|_?VA$/g,'').split('_').filter(Boolean).map(w=>w.length<=4?w:w.charAt(0)+w.slice(1).toLowerCase()).join(' ');return esc(('VA '+bank).trim())}
  if(r.method==='wallet')return /QRIS/.test(ch)?'QRIS':'E-wallet';
  if(r.method==='card')return 'Kartu kredit';
  if(r.method==='bank')return 'Transfer bank';
  return r.payment_channel?esc(r.payment_channel):'Lainnya';
 };
 const STATUS={pending:['Menunggu verifikasi','amber'],paid:['Dibayar','green'],failed:['Gagal / kedaluwarsa','red'],refund:['Refund','gray']};
 const statusOf=r=>{const g=String(r.gateway_status||'').toUpperCase();if(r.status==='refund')return g==='REFUNDED'?['Refund selesai','gray']:['Refund diminta','amber'];return STATUS[r.status]||STATUS.pending};
 const badge=([t,tone])=>`<span class="sl-badge ${tone}">${esc(t)}</span>`;
 const up=(v,txt)=>v==null?'':`<span class="${v>=0?'sl-up':'sl-down'}">${v>=0?'▲':'▼'} ${txt}</span>`;

 /* ---------- render pieces ---------- */
 function header(){
  return `<nav class="sl-crumb"><a href="#dashboard">Dashboard</a> / Penjualan</nav>
  <header class="sl-head"><div><div class="sl-title"><h1>Pesanan &amp; Transaksi</h1>${demo?'<span class="sl-demo">Data ilustrasi</span>':''}</div><p>Verifikasi pembayaran, kelola refund, voucher, dan rekonsiliasi dengan payment gateway.</p></div>
  <div class="sl-actions">${can('sales','export')||demo?`<button class="sl-btn" data-sl-export>Ekspor CSV</button>`:''}${can('sales','manage')||demo?`<button class="sl-btn sl-soft" data-sl-reconcile>Rekonsiliasi gateway</button>`:''}${can('sales','create')||demo?`<button class="sl-btn sl-primary" data-sl-invoice>+ Buat invoice manual</button>`:''}</div></header>`;
 }
 function kpis(d){
  const s=d.stats,c=d.currency,oldest=s.pending_oldest?ageDays(s.pending_oldest):null;
  const tiles=[
   ['Pendapatan terverifikasi',compact(s.revenue,c),`<span class="sl-up">${d.days||filters.days} hari</span>${s.revenue_change==null?'':' · '+up(s.revenue_change,num(Math.abs(s.revenue_change))+'%')}`],
   ['Pesanan dibayar',num(s.paid),s.conversion==null?'konversi checkout —':`konversi checkout ${num(s.conversion)}%`],
   ['Menunggu verifikasi',num(s.pending),s.pending?`<span class="sl-warn">${money(s.pending_amount,c)}${oldest!=null?` · terlama ${oldest?oldest+' hari':'hari ini'}`:''}</span>`:'tidak ada antrean'],
   ['Gagal / kedaluwarsa',num(s.failed),`potensi ${compact(s.failed_amount,c)}`],
   ['Refund',num(s.refund),`${compact(s.refund_amount,c)} · ${num(s.refund_pending)} menunggu`],
   ['Rata-rata nilai pesanan',s.average==null?'—':money(Math.round(s.average),c),s.average_change==null?'&nbsp;':up(s.average_change,money(Math.round(Math.abs(s.average_change)),c))]
  ];
  return `<div class="sl-kpis">${tiles.map(([l,v,n])=>`<section class="sl-kpi"><span>${l}</span><strong>${v}</strong><small>${n}</small></section>`).join('')}</div>`;
 }
 function alertBar(d){
  const m=d.manual_pending;if(!m||!Number(m.total))return '';
  const age=m.oldest?ageDays(m.oldest):0;
  return `<div class="sl-alert" role="status"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 3 2 20h20L12 3z"/><path d="M12 10v4M12 17h.01"/></svg><p><b>${num(m.total)} pembayaran transfer manual</b> menunggu verifikasi (${money(m.amount,d.currency)}). ${age?`Yang terlama sudah ${age} hari`:'Masuk hari ini'} — peserta belum bisa mengakses kursus.</p><button data-sl-review>Tinjau sekarang</button></div>`;
 }
 function tabs(d){
  const c=d.counts||{},t=[['','Semua',c.all],['pending','Menunggu verifikasi',c.pending],['paid','Dibayar',c.paid],['failed','Gagal / kedaluwarsa',c.failed],['refund','Refund',c.refund]];
  return `<nav class="sl-tabs" role="tablist">${t.map(([k,l,n])=>`<button role="tab" aria-selected="${filters.status===k}" class="${filters.status===k?'on':''}" data-sl-tab="${k}">${l} <span class="${k==='pending'&&n?'hot':''}">${num(n||0)}</span></button>`).join('')}</nav>`;
 }
 function table(d){
  const courses=(S.courses||[]);
  const opt=(v,l,cur)=>`<option value="${esc(v)}" ${String(cur)===String(v)?'selected':''}>${esc(l)}</option>`;
  const rows=d.items.map(r=>{
   const voucher=r.coupon_code?`<em>Voucher ${esc(r.coupon_code)}</em>`:'';
   return `<tr data-sl-row="${esc(r.name)}" class="${r.name===selected?'on':''}" tabindex="0"><td class="sl-inv">${esc(r.invoice).replace(/-/g,'-<wbr>')}</td><td class="sl-nowrap">${shortTime(r.display_time)}</td><td><b>${esc(r.member_name)}</b><small>${esc(r.member)}</small></td><td>${esc(r.title)}${voucher}</td><td class="sl-total">${money(r.total,r.currency)}</td><td>${methodLabel(r)}</td></tr>`;
  }).join('');
  const from=d.items.length;
  return `<section class="sl-card sl-list"><form class="sl-filters" data-sl-filter>
   <label class="sl-search"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input name="search" value="${esc(filters.search)}" placeholder="Cari no. invoice, nama, atau email" aria-label="Cari pesanan"></label>
   <select name="method" aria-label="Metode pembayaran">${opt('','Semua metode',filters.method)}${opt('bank','Transfer bank',filters.method)}${opt('va','Virtual account',filters.method)}${opt('wallet','QRIS / E-wallet',filters.method)}${opt('card','Kartu kredit',filters.method)}${opt('other','Lainnya',filters.method)}</select>
   <div class="sl-filter-row"><select name="course" aria-label="Produk">${opt('','Semua produk',filters.course)}${courses.map(c=>opt(c._native_name||c.id,c.title,filters.course)).join('')}</select>
   <select name="days" aria-label="Periode">${opt(7,'7 hari terakhir',filters.days)}${opt(30,'30 hari terakhir',filters.days)}${opt(90,'90 hari terakhir',filters.days)}</select></div></form>
   <div class="sl-table"><table><thead><tr><th>No. invoice</th><th>Waktu</th><th>Peserta</th><th>Produk</th><th class="sl-total">Total</th><th>Metode</th></tr></thead><tbody>${rows||'<tr><td colspan="6" class="sl-empty">Tidak ada pesanan sesuai filter.</td></tr>'}</tbody></table></div>
   <footer class="sl-pager"><span>Menampilkan ${num(from)} dari ${num(d.total)} pesanan</span><div><button class="sl-btn" data-sl-page="-1" ${filters.start<=0?'disabled':''}>Sebelumnya</button><button class="sl-btn" data-sl-page="1" ${filters.start+d.page_size>=d.total?'disabled':''}>Berikutnya</button></div></footer>
  </section>`;
 }
 function history(o){
  const created=parts(o.display_time);
  return o.history.map((h,i)=>{
   let when=h.time?shortTime(h.time):'';
   if(h.time&&i>0&&created){const a=new Date(o.display_time).getTime(),b=new Date(h.time).getTime(),mins=Math.round((b-a)/6e4);if(mins>=0&&mins<60*24&&shortDate(h.time)===shortDate(o.display_time))when=`${shortDate(h.time)}, +${mins<60?mins+' mnt':Math.round(mins/60)+' jam'}`}
   if(!h.time)when=h.tone==='wait'?'Sekarang':h.tone==='idle'?(o.status==='pending'?'Setelah diverifikasi':'—'):'';
   return `<li class="${esc(h.tone||'done')}"><b>${esc(h.label)}</b>${when?`<small>${esc(when)}</small>`:''}</li>`;
  }).join('');
 }
 function detailPanel(){
  const o=detail;
  if(!o)return `<aside class="sl-card sl-detail" id="sl-detail"><p class="sl-muted">${data&&data.items.length?'Memuat detail…':'Pilih pesanan untuk melihat detail.'}</p></aside>`;
  const c=o.currency,p=parts(o.display_time),code=Number(o.unique_code)||0,base=o.original_amount!=null&&Number(o.original_amount)?Number(o.original_amount):Number(o.total)-code+Number(o.discount_amount||0);
  const ref=o.gateway_external_id||o.payment_id||(String(o.payment_gateway||'').toUpperCase()==='MANUAL'||!o.payment_gateway?'Manual':'—');
  const proof=o.proof?.file_url;
  const isImg=proof&&/\.(png|jpe?g|gif|webp|avif)(\?|$)/i.test(proof);
  const gs=String(o.gateway_status||'').toUpperCase();
  let actions='';
  if(o.status==='pending'&&(can('sales','approve')||demo))actions=`<button class="sl-btn sl-primary sl-block" data-sl-verify>Verifikasi &amp; aktifkan akses</button><button class="sl-btn sl-danger sl-block" data-sl-reject>Tolak pembayaran...</button>`;
  else if(o.status==='paid'&&can('refunds','create'))actions=`<button class="sl-btn sl-block" data-sl-request-refund>Catat permintaan refund...</button>`;
  else if(o.status==='refund'&&gs!=='REFUNDED'&&can('refunds','approve'))actions=`<button class="sl-btn sl-primary sl-block" data-sl-refund>Tandai refund selesai...</button>`;
  return `<aside class="sl-card sl-detail" id="sl-detail" aria-live="polite">
   <div class="sl-detail-top"><span>Detail pesanan</span>${badge(statusOf(o))}</div>
   <h2 class="sl-mono">${esc(o.invoice)}</h2><p class="sl-muted">${p?`${p.d} ${MONTHS[p.mo]}, ${p.h}:${p.mi} ${p.y} WIB`:''}</p>
   <div class="sl-person"><b>${esc(o.member_name)}</b><span>${esc(o.member)}</span><a href="#peserta" data-sl-profile="${esc(o.member)}">Lihat profil peserta →</a></div>
   <h3>Rincian</h3>
   <dl class="sl-lines"><div><dt>${esc(o.title)}</dt><dd>${money(base,c)}</dd></div>${Number(o.discount_amount)?`<div><dt>Diskon${o.coupon_code?' '+esc(o.coupon_code):''}</dt><dd>− ${money(o.discount_amount,c)}</dd></div>`:''}${code?`<div><dt>Kode unik transfer</dt><dd>+ ${money(code,c)}</dd></div>`:''}</dl>
   <dl class="sl-lines sl-sum"><div class="sl-grand"><dt>Total dibayar</dt><dd>${money(o.total,c)}</dd></div><div><dt>Metode</dt><dd>${methodLabel(o)}</dd></div><div><dt>Ref. gateway</dt><dd class="sl-mono">${esc(ref)}</dd></div></dl>
   ${o.method==='bank'?`<h3>Bukti transfer</h3><div class="sl-proof">${proof?(isImg?`<a href="${esc(proof)}" target="_blank" rel="noopener"><img src="${esc(proof)}" alt="Bukti transfer ${esc(o.invoice)}"></a>`:`<a href="${esc(proof)}" target="_blank" rel="noopener">Buka bukti transfer</a>`):`<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 16 5-5 4 4 3-3 6 6"/></svg><span>${demo?'[Pratinjau bukti transfer]':'Belum ada bukti transfer'}</span>`}</div><p class="sl-hint">Cocokkan nominal (termasuk kode unik), nama pengirim, dan tanggal dengan mutasi rekening.</p>`:''}
   <h3 class="sl-sep">Riwayat status</h3><ol class="sl-timeline">${history(o)}</ol>
   ${actions?`<div class="sl-detail-actions">${actions}</div>`:''}<p class="sl-msg" id="sl-detail-msg" role="status"></p>
  </aside>`;
 }
 function refundsPanel(d){
  const pol=d.refund_policy||{};
  const policy=pol.max_days!=null&&pol.max_progress!=null?`Kebijakan: maks. ${num(pol.max_days)} hari &amp; progres &lt;${num(pol.max_progress)}%`:'Kebijakan refund belum diatur';
  const items=(d.refunds||[]).map(r=>{
   const why=r.eligible==null?'':r.eligible?`<p class="sl-ok">✓ Memenuhi syarat: ${num(r.age_days)} hari, progres ${num(r.progress)}%</p>`:`<p class="sl-bad">✕ Di luar kebijakan: ${num(r.age_days)} hari, progres ${num(r.progress)}%</p>`;
   return `<button class="sl-refund" data-sl-open="${esc(r.name)}"><div><b>${esc(r.member_name)}</b><b>${money(r.total,r.currency)}</b></div><p>${esc(r.title)} · dibayar ${shortDate(r.display_time)}${r.reason?` · alasan: "${esc(r.reason)}"`:''}</p>${why}</button>`;
  }).join('');
  return `<section class="sl-card sl-panel"><h2>Permintaan refund</h2><p class="sl-muted">${policy}</p>${items||'<p class="sl-empty-box">Tidak ada permintaan refund yang menunggu.</p>'}</section>`;
 }
 function vouchersPanel(d){
  const v=(d.vouchers||[]).map(x=>{
   const pct=Number(x.percentage_discount),limit=Number(x.usage_limit)||0,used=Number(x.redemption_count)||0,ratio=limit?Math.min(100,used/limit*100):Math.min(100,used?8+used:0);
   const kind=x.discount_type==='Percentage'?(pct>=100?'Gratis 100%':`Diskon ${num(pct)}%`):`Potongan ${money(x.fixed_amount_discount,d.currency)}`;
   const until=x.expires_on?`berlaku s.d. ${shortDate(x.expires_on)}`:'tanpa batas waktu';
   const scheduled=!Number(x.enabled);
   const hot=limit&&ratio>=80;
   const note=scheduled?(x.expires_on?`Nonaktif · ${until}`:'Nonaktif'):hot?`Hampir habis · ${until}`:`Total diskon ${compact(x.period_uses?.discount||0,d.currency)} · ${until}`;
   return `<div class="sl-voucher"><div><span><b class="sl-mono">${esc(x.code||x.name)}</b> · ${esc(x._kind||kind)}</span><span>${scheduled?(x._label||'Nonaktif'):`${num(used)} / ${limit?num(limit):'∞'}`}</span></div><div class="sl-bar"><i class="${hot?'hot':''}" style="width:${scheduled?0:ratio}%"></i></div><small>${esc(x._note||note)}</small></div>`;
  }).join('');
  return `<section class="sl-card sl-panel"><h2>Voucher &amp; promo</h2><div class="sl-panel-sub"><span class="sl-muted">Pemakaian ${num(d.days||filters.days)} hari terakhir</span>${demo||S?.permissions?.pricing?.actions?.includes('create')?`<button class="sl-link" data-sl-voucher>+ Buat voucher</button>`:''}</div>${v||'<p class="sl-empty-box">Belum ada voucher.</p>'}</section>`;
 }
 function reconPanel(d){
  const r=d.reconciliation||{},c=d.currency;
  const checked=r.checked_at?(()=>{const p=parts(String(r.checked_at));const today=new Date();return p?`${p.d===today.getDate()&&p.mo===today.getMonth()?'hari ini':p.d+' '+MONTHS[p.mo]} ${p.h}:${p.mi}`:'—'})():'belum pernah';
  const rows=[['Diterima gateway ('+num(d.days||filters.days)+' hari)',compact(r.gateway_received,c),''],['Transfer manual terverifikasi',compact(r.manual_verified,c),''],['Biaya gateway',r.fees==null?'—':'− '+compact(r.fees,c),r.fees==null?'':'neg'],['Menunggu pencairan',r.pending_payout==null?'—':compact(r.pending_payout,c),r.pending_payout==null?'':'warn'],['Sudah dicairkan ke rekening',r.paid_out==null?'—':compact(r.paid_out,c),r.paid_out==null?'':'pos']];
  const mm=r.mismatches||[],n=Number(r.mismatch_count)||0;
  const first=mm[0],state=first?(Number(first.payment_received)?['gagal di gateway','"Dibayar"']:['dibayar di gateway','"Menunggu pembayaran"']):null;
  return `<section class="sl-card sl-panel"><h2>Rekonsiliasi &amp; pencairan</h2><p class="sl-muted">Sinkron terakhir dengan gateway: ${checked}</p><dl class="sl-recon">${rows.map(([l,v,t])=>`<div><dt>${l}</dt><dd class="${t}">${v}</dd></div>`).join('')}</dl>${n?`<div class="sl-mismatch"><b>${num(n)} selisih ditemukan:</b> <button class="sl-inline" data-sl-open="${esc(first.name)}">${esc(first.order_id||first.name)}</button> tercatat ${state[0]}, tapi masih ${state[1]} di LMS.</div>`:''}</section>`;
 }

 function paint(){
  const d=data;
  host.innerHTML=`<div class="sl">${header()}${kpis(d)}${alertBar(d)}${tabs(d)}<div class="sl-layout">${table(d)}${detailPanel()}</div><div class="sl-bottom">${refundsPanel(d)}${vouchersPanel(d)}${reconPanel(d)}</div><p class="sl-msg" id="sl-msg" role="status"></p><div id="sl-dialog"></div></div>`;
  bind();
 }
 function repaintDetail(){const el=host.querySelector('#sl-detail');if(el){el.outerHTML=detailPanel();bindDetail()}host.querySelectorAll('[data-sl-row]').forEach(r=>r.classList.toggle('on',r.dataset.slRow===selected))}
 function msg(t,id='sl-msg'){const p=host.querySelector('#'+id);if(p)p.textContent=t}

 /* ---------- data flow ---------- */
 async function load(keepSelection=true){
  const turn=++serial;
  try{
   let d=await api('get_orders',{search:filters.search,course:filters.course,status:filters.status,method:filters.method,days:filters.days,start:filters.start});
   if(turn!==serial)return;
   const untouched=!filters.search&&!filters.course&&!filters.method&&!filters.status&&!filters.start;
   demo=untouched&&!(d.counts?.all)&&!(d.stats?.total);
   if(demo)d=DEMO();
   d.days=Number(filters.days);
   data=d;
   if(!keepSelection||!d.items.some(r=>r.name===selected))selected=d.items[0]?.name||null;
   detail=null;paint();
   if(selected)await openOrder(selected);
  }catch(error){if(turn===serial)host.innerHTML=`<p role="alert" class="sl-msg">${esc(error.message)}</p>`}
 }
 async function openOrder(name){
  selected=name;detail=null;repaintDetail();
  try{
   const o=demo?DEMO_DETAIL(name):await api('get_order',{name});
   if(selected!==name)return;detail=o;repaintDetail();
  }catch(error){if(selected===name){const el=host.querySelector('#sl-detail');if(el)el.innerHTML=`<p role="alert">${esc(error.message)}</p>`}}
 }

 /* ---------- interactions ---------- */
 function bind(){
  const form=host.querySelector('[data-sl-filter]');
  const apply=()=>{const f=Object.fromEntries(new FormData(form));Object.assign(filters,f,{days:Number(f.days)||30,start:0});load(false)};
  form.onsubmit=e=>{e.preventDefault();apply()};
  form.querySelectorAll('select').forEach(s=>s.onchange=apply);
  let timer;const input=form.querySelector('[name=search]');
  input.oninput=()=>{clearTimeout(timer);timer=setTimeout(async()=>{const pos=input.selectionStart;apply();const wait=serial;await new Promise(r=>setTimeout(r,0));const next=host.querySelector('[name=search]');if(next&&wait===serial){next.focus();next.setSelectionRange(pos,pos)}},450)};
  host.querySelectorAll('[data-sl-tab]').forEach(b=>b.onclick=()=>{filters.status=b.dataset.slTab;filters.start=0;load(false)});
  host.querySelector('[data-sl-review]')?.addEventListener('click',()=>{Object.assign(filters,{status:'pending',method:'bank',start:0});load(false)});
  host.querySelectorAll('[data-sl-page]').forEach(b=>b.onclick=()=>{filters.start=Math.max(0,filters.start+Number(b.dataset.slPage)*data.page_size);load(false)});
  host.querySelectorAll('[data-sl-row]').forEach(r=>{r.onclick=()=>openOrder(r.dataset.slRow);r.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openOrder(r.dataset.slRow)}}});
  host.querySelectorAll('[data-sl-open]').forEach(b=>b.onclick=()=>{openOrder(b.dataset.slOpen);host.querySelector('#sl-detail')?.scrollIntoView({behavior:'smooth',block:'start'})});
  host.querySelector('[data-sl-export]')?.addEventListener('click',async()=>{if(demo){const rows=DEMO_ROWS.map(demoRow);const q=v=>{v=String(v??'');if(/^[=+\-@]/.test(v))v="'"+v;return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};const text='# DATA ILUSTRASI - bukan pesanan sungguhan\r\n'+[['Invoice','Waktu','Nama','Email','Produk','Mata uang','Total','Metode','Status'],...rows.map(r=>[r.invoice,r.creation,r.member_name,r.member,r.title,r.currency,r.total,r.payment_channel||r.method,r.status])].map(r=>r.map(q).join(',')).join('\r\n')+'\r\n';download('pesanan-transaksi-ilustrasi.csv',text);return msg(`pesanan-transaksi-ilustrasi.csv diunduh (${rows.length} baris, data ilustrasi).`)}try{const r=await api('export_orders',{days:filters.days,search:filters.search,course:filters.course,status:filters.status,method:filters.method});download(r.filename,r.csv);const n=Math.max(0,r.csv.trim().split('\n').length-1);msg(n?`${r.filename} diunduh (${n} pesanan).`:`${r.filename} diunduh — tidak ada pesanan pada filter ini, file hanya berisi judul kolom.`)}catch(e){msg(e.message)}});
  host.querySelector('[data-sl-reconcile]')?.addEventListener('click',async e=>{const b=e.currentTarget;if(demo){b.disabled=true;try{const r=await api('check_reconciliation',{days:filters.days});msg(`Rekonsiliasi dijalankan pada data asli (${filters.days} hari): ${Number(r.mismatch_count)?r.mismatch_count+' selisih status gateway ditemukan':'tidak ada selisih'}. Panel di atas masih data ilustrasi.`)}catch(err){msg(err.message)}b.disabled=false;return}b.disabled=true;try{data.reconciliation=await api('check_reconciliation',{days:filters.days});const panel=host.querySelectorAll('.sl-bottom>.sl-panel')[2];if(panel)panel.outerHTML=reconPanel(data);host.querySelectorAll('[data-sl-open]').forEach(x=>x.onclick=()=>openOrder(x.dataset.slOpen));msg('Rekonsiliasi selesai.')}catch(err){msg(err.message)}b.disabled=false});
  host.querySelector('[data-sl-invoice]')?.addEventListener('click',invoiceDialog);
  host.querySelector('[data-sl-voucher]')?.addEventListener('click',voucherDialog);
  bindDetail();
 }
 function bindDetail(){
  const area=host.querySelector('#sl-detail');if(!area||!detail)return;const o=detail;
  const guard=()=>{if(demo){msg('Ini data ilustrasi — tindakan tidak disimpan.','sl-detail-msg');return true}};
  area.querySelector('[data-sl-verify]')?.addEventListener('click',async e=>{if(guard())return;if(!confirm(`Verifikasi pembayaran ${o.invoice} sebesar ${money(o.total,o.currency)} dan aktifkan akses kursus?`))return;e.currentTarget.disabled=true;try{await api('verify_payment',{name:o.name,expected:String(o.modified)});await load();msg('Pembayaran diverifikasi. Akses kursus aktif.')}catch(err){msg(err.message,'sl-detail-msg');e.target.disabled=false}});
  area.querySelector('[data-sl-reject]')?.addEventListener('click',()=>{if(guard())return;modal('Tolak pembayaran',`<p class="sl-hint">${esc(o.invoice)} · ${esc(o.member_name)} · ${money(o.total,o.currency)}</p><label>Alasan penolakan<textarea name="reason" required maxlength="500" placeholder="Contoh: nominal tidak sesuai mutasi rekening"></textarea></label>`,'Tolak pembayaran',async f=>{await api('reject_payment',{name:o.name,expected:String(o.modified),reason:f.get('reason')});await load();msg('Pembayaran ditolak.')},true)});
  area.querySelector('[data-sl-request-refund]')?.addEventListener('click',()=>modal('Catat permintaan refund',`<label>Alasan peserta<textarea name="reason" required maxlength="1000"></textarea></label>`,'Simpan',async f=>{await api('request_refund',{name:o.name,expected:String(o.modified),reason:f.get('reason')});await load();msg('Permintaan refund dicatat.')}));
  area.querySelector('[data-sl-refund]')?.addEventListener('click',()=>modal('Tandai refund selesai',`<p class="sl-hint">Lakukan setelah dana benar-benar dikembalikan ke peserta. Akses kursus akan dicabut.</p><label>Catatan refund<textarea name="reason" required maxlength="500"></textarea></label><label>Ketik REFUND untuk melanjutkan<input name="confirmation" required pattern="REFUND"></label>`,'Tandai selesai',async f=>{await api('record_refund',{name:o.name,expected:String(o.modified),confirmation:f.get('confirmation'),reason:f.get('reason')});await load();msg('Refund dicatat selesai.')},true));
 }
 function modal(title,body,label,save,danger=false){
  const area=host.querySelector('#sl-dialog');dirty=true;
  area.innerHTML=`<div class="sl-modal" role="dialog" aria-modal="true" aria-label="${esc(title)}"><form><h2>${esc(title)}</h2>${body}<p class="sl-msg" role="status"></p><div class="sl-modal-actions"><button type="button" class="sl-btn" data-sl-cancel>Batal</button><button type="submit" class="sl-btn ${danger?'sl-danger-solid':'sl-primary'}">${esc(label)}</button></div></form></div>`;
  const close=()=>{dirty=false;area.innerHTML=''};
  area.querySelector('[data-sl-cancel]').onclick=close;
  area.querySelector('.sl-modal').onclick=e=>{if(e.target.classList.contains('sl-modal'))close()};
  area.querySelector('form').onkeydown=e=>{if(e.key==='Escape')close()};
  area.querySelector('form').onsubmit=async e=>{e.preventDefault();const form=e.target,b=form.querySelector('[type=submit]');b.disabled=true;try{await save(new FormData(form));close()}catch(err){form.querySelector('[role=status]').textContent=err.message;b.disabled=false}};
  area.querySelector('input,textarea,select')?.focus();
 }
 function courseOptions(){return (S.courses||[]).map(c=>`<option value="${esc(c._native_name||c.id)}">${esc(c.title)}</option>`).join('')}
 function invoiceDialog(){
  if(demo&&!S?.permissions?.sales?.actions?.includes('create'))return msg('Akun Anda tidak memiliki izin membuat invoice.');
  modal('Buat invoice manual',`<label>Email peserta<input name="member" type="email" required placeholder="email akun peserta"></label><label>Kursus<select name="course" required>${courseOptions()}</select></label><div class="sl-grid2"><label>Harga (Rp)<input name="amount" type="number" min="1" step="1" required></label><label>Kode unik transfer<input name="unique_code" type="number" min="0" max="999" value="${Math.floor(Math.random()*900)+100}"></label></div><p class="sl-hint">Kode unik ditambahkan ke total agar transfer mudah dicocokkan dengan mutasi rekening. Alamat diperlukan hanya jika peserta belum punya alamat penagihan.</p><div class="sl-grid2"><label>Alamat penagihan<input name="address_line" maxlength="200"></label><label>Kota<input name="city" maxlength="100"></label></div>`,'Buat invoice',async f=>{const r=await api('create_invoice',{member:f.get('member').trim(),course:f.get('course'),amount:Number(f.get('amount')),unique_code:Number(f.get('unique_code'))||0,address_line:f.get('address_line'),city:f.get('city'),currency:'IDR'});Object.assign(filters,{status:'',search:'',start:0});selected=r.name;await load();msg(`Invoice ${r.invoice} dibuat. Menunggu pembayaran.`)});
 }
 function voucherDialog(){
  if(demo&&!S?.permissions?.pricing?.actions?.includes('create'))return msg('Akun Anda tidak memiliki izin membuat voucher.');
  modal('Buat voucher',`<label>Kode voucher<input name="code" required maxlength="140" style="text-transform:uppercase" placeholder="SIBER20"></label><label>Berlaku untuk kursus<select name="course" required>${courseOptions()}</select></label><div class="sl-grid2"><label>Jenis diskon<select name="discount_type"><option value="Percentage">Persentase (%)</option><option value="Fixed Amount">Potongan nominal (Rp)</option></select></label><label>Nilai<input name="value" type="number" min="1" step="any" required></label></div><div class="sl-grid2"><label>Batas pemakaian<input name="usage_limit" type="number" min="0" value="0"><small class="sl-hint">0 = tanpa batas</small></label><label>Berlaku sampai<input name="expires_on" type="date"></label></div>`,'Buat voucher',async f=>{await api('create_voucher',{code:f.get('code'),course:f.get('course'),discount_type:f.get('discount_type'),value:Number(f.get('value')),usage_limit:Number(f.get('usage_limit'))||0,expires_on:f.get('expires_on')});await load();msg('Voucher dibuat.')});
 }
 function download(name,text){const url=URL.createObjectURL(new Blob(['﻿'+text],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}

 /* ---------- illustration data (shown only while the LMS has no orders at all) ---------- */
 const DEMO_ROWS=[
  ['INV-2611-0418','2026-11-20T18:42','Raka Aditya','raka.aditya@example.com','Cyber Security Fundamentals',249412,'bank','pending','',249000,412],
  ['INV-2611-0417','2026-11-20T16:05','Sari Wulandari','sari.w@example.com','SOC Analyst Foundation',299000,'va','paid','','',0,'VA_BCA'],
  ['INV-2611-0416','2026-11-20T11:20','Dimas Arya','dimas.arya@example.com','Incident Response & DFIR',319200,'wallet','paid','SIBER20',399000,0,'QRIS'],
  ['INV-2611-0415','2026-11-19T21:47','Teguh Santoso','teguh.s@example.com','Cyber Security Fundamentals',249187,'bank','pending','',249000,187],
  ['INV-2611-0414','2026-11-19T20:13','Putri Ayu','putri.ayu@example.com','SOC Analyst Foundation',299000,'va','paid','','',0,'VA_MANDIRI'],
  ['INV-2611-0413','2026-11-19T15:02','Ilham Maulana','ilham.m@example.com','Bundle Blue Team (SOC + DFIR)',599000,'card','paid','','',0,'CREDIT_CARD'],
  ['INV-2611-0412','2026-11-19T09:30','Nadia Rahma','nadia.rahma@example.com','Web Application Pentesting',349000,'wallet','paid','','',0,'OVO'],
  ['INV-2611-0411','2026-11-18T22:10','Wahyu Nugroho','wahyu.n@example.com','Cyber Security Fundamentals',249305,'bank','pending','',249000,305],
  ['INV-2611-0410','2026-11-18T14:44','Anisa Putri','anisa.putri@example.com','Incident Response & DFIR',399000,'va','refund','','',0,'VA_BNI'],
  ['INV-2611-0409','2026-11-18T10:01','Hendra Wijaya','hendra.w@example.com','SOC Analyst Foundation',299000,'wallet','paid','','',0,'QRIS']
 ];
 const demoRow=r=>({name:r[0],invoice:r[0],order_id:r[0],display_time:r[1]+':00+07:00',creation:r[1].replace('T',' '),member_name:r[2],member:r[3],title:r[4],total:r[5],currency:'IDR',method:r[6],status:r[7],coupon_code:r[8],original_amount:r[9]||r[5],unique_code:r[10],payment_channel:r[11]||(r[6]==='bank'?'BANK_TRANSFER':''),payment_gateway:r[6]==='bank'?'Manual':'Xendit',gateway_status:r[7]==='refund'?'REFUND_REQUESTED':r[7]==='paid'?'PAID':'PENDING',discount_amount:r[8]?79800:0});
 function DEMO(){
  const ago=d=>new Date(Date.now()-d*864e5).toISOString().slice(0,16).replace('T',' ');
  return {demo:true,currency:'IDR',page_size:10,total:376,items:DEMO_ROWS.map(demoRow),
   counts:{all:376,pending:3,paid:341,failed:22,refund:8},
   stats:{total:376,paid:341,pending:3,failed:22,refund:8,revenue:74900000,pending_amount:747904,failed_amount:6900000,refund_amount:2600000,refund_pending:1,pending_oldest:ago(2),average:219600,revenue_change:8,average_change:12400,conversion:61},
   manual_pending:{total:3,amount:747904,oldest:ago(2)},
   refund_policy:{max_days:7,max_progress:20},
   refunds:[{name:'INV-2611-0410',member_name:'Anisa Putri',total:399000,currency:'IDR',title:'Incident Response & DFIR',display_time:'2026-11-18T14:44:00+07:00',reason:'materi terlalu sulit',eligible:true,age_days:2,progress:12},{name:'INV-2611-0391',member_name:'Galih Ramadhan',total:249000,currency:'IDR',title:'Cyber Security Fundamentals',display_time:'2026-11-02T10:00:00+07:00',reason:'salah beli',eligible:false,age_days:18,progress:41}],
   vouchers:[{code:'SIBER20',enabled:1,discount_type:'Percentage',percentage_discount:20,usage_limit:200,redemption_count:86,expires_on:'2026-12-31',period_uses:{discount:6100000}},{code:'KAMPUS100',enabled:1,discount_type:'Percentage',percentage_discount:100,usage_limit:50,redemption_count:48,expires_on:'2026-11-30',period_uses:{discount:0},_note:'Hampir habis · berlaku s.d. 30 Nov',_kind:'Gratis 100% (mitra kampus)'},{code:'BUNDLEBT',enabled:1,discount_type:'Fixed Amount',fixed_amount_discount:100000,usage_limit:0,redemption_count:17,expires_on:null,period_uses:{discount:1700000}},{code:'HARBOLNAS',enabled:0,discount_type:'Percentage',percentage_discount:30,usage_limit:0,redemption_count:0,expires_on:'2026-12-12',_label:'Terjadwal',_note:'Aktif 10–12 Des'}],
   reconciliation:{gateway_received:71800000,manual_verified:3100000,fees:1400000,pending_payout:8200000,paid_out:62200000,mismatch_count:1,mismatches:[{name:'INV-2611-0402',order_id:'INV-2611-0402',payment_received:0,gateway_status:'PAID'}],checked_at:new Date().toISOString().slice(0,10)+' 18:30:00'}};
 }
 function DEMO_DETAIL(name){
  const extra=[['INV-2611-0391','2026-11-02T10:00','Galih Ramadhan','galih.r@example.com','Cyber Security Fundamentals',249000,'va','refund','','',0,'VA_BRI']];
  const r=[...DEMO_ROWS,...extra].map(demoRow).find(x=>x.name===name)||demoRow(DEMO_ROWS[0]);
  const t=r.display_time,plus=m=>new Date(new Date(t).getTime()+m*6e4+7*36e5).toISOString().slice(0,16)+':00+07:00';
  const history=r.status==='pending'?[{label:'Pesanan dibuat',time:t,tone:'done'},{label:'Bukti transfer diunggah',time:plus(12),tone:'done'},{label:'Menunggu verifikasi admin',time:null,tone:'wait'},{label:'Akses kursus aktif',time:null,tone:'idle'}]
   :r.status==='refund'?[{label:'Pesanan dibuat',time:t,tone:'done'},{label:'Pembayaran diterima gateway',time:plus(3),tone:'done'},{label:'Permintaan refund dicatat',time:null,tone:'wait'},{label:'Akses kursus aktif',time:plus(3),tone:'done'}]
   :[{label:'Pesanan dibuat',time:t,tone:'done'},{label:'Pembayaran diterima gateway',time:plus(2),tone:'done'},{label:'Akses kursus aktif',time:plus(2),tone:'done'}];
  return {...r,gateway_external_id:r.method==='bank'?'':'xnd_'+r.name.slice(-4)+'a9f2',proof:null,history,modified:''};
 }
 async function mount(el,state){
  host=el;S=state;dirty=false;el.className='sl-host';
  if(!data)el.innerHTML='<p role="status" class="sl-msg">Memuat pesanan…</p>';else paint();
  await load();
 }
 window.TramaSales={mount,isEditing:()=>dirty||!!host?.contains(document.activeElement)&&document.activeElement?.matches?.('input,textarea,select')};
})();
