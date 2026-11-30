/* Penilaian — ranking peserta (kuis, mini task, lab praktik) over lms.lms.admin_grading. */
(()=>{
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const n1=v=>v==null||!Number.isFinite(Number(v))?'—':Number(v).toLocaleString('id-ID',{minimumFractionDigits:1,maximumFractionDigits:1});
 const n0=v=>v==null?'—':Number(v).toLocaleString('id-ID',{maximumFractionDigits:1});
 const KIND={quiz:['Kuis','quiz'],mini:['Mini task','mini'],lab:['Lab','lab']};
 let host,S,data=null,demo=false,serial=0,dirty=false,mode='total',sort={key:'total',dir:-1},focus='',timer=0,view='board';
 const F={category:'',course:'',cohort:'',type:'',period:'',search:'',kind:''};

 async function api(method,body={}){
  const auth=await window.tramaverse.access('session_access');
  const r=await fetch('/api/method/lms.lms.admin_grading.'+method,{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json','X-Frappe-CSRF-Token':auth.csrf},body:JSON.stringify(body)});
  const j=await r.json().catch(()=>({}));
  if(!r.ok){let text='Permintaan tidak berhasil.';try{text=JSON.parse(JSON.parse(j._server_messages)[0]).message}catch{}throw Error(text)}
  return j.message;
 }
 const cfg=()=>data.settings;
 const sc=v=>v==null?'':v>=cfg().green?'g':v<cfg().red?'r':'';
 const at=v=>v==null?'':v>=3?'r':v>=2?'o':'';
 const msg=(t,id='gr-msg')=>{const p=host.querySelector('#'+id);if(p){p.textContent=t;p.scrollIntoView?.({block:'nearest'})}};

 /* ---------- header & filters ---------- */
 function header(){
  return `<header class="gr-head"><div><p class="gr-eyebrow">Kuis · Mini task · Lab praktik — dinilai otomatis</p><div class="gr-title"><h1>Penilaian</h1>${demo?'<span class="sl-demo">Data ilustrasi</span>':''}</div><p>Ranking peserta dari <b>skor</b>, <b>waktu pengerjaan</b>, dan <b>jumlah percobaan</b>.</p></div>
  <div class="gr-actions"><button class="sl-btn" data-gr-settings ${data.can.settings||demo?'':'disabled title="Akun Anda tidak dapat mengubah bobot"'}>Atur bobot &amp; ranking</button><button class="sl-btn" data-gr-export ${data.can.export||demo?'':'disabled title="Akun Anda tidak dapat mengekspor"'}>Ekspor</button></div></header>`;
 }
 /* Courses that belong to the chip categories (courses with learners). */
 const activeCourses=()=>data.courses.filter(c=>data.chips.some(x=>x.category===c.category));
 const courseOf=name=>data.courses.find(c=>c.name===name);
 function scopeLabel(){
  const c=courseOf(F.course);
  if(c)return `${esc(c.title)} (${esc(c.code)})`;
  if(F.category)return `Semua kursus ${esc(F.category)} (${data.selected_courses} kursus)`;
  return `Semua kursus (${data.selected_courses} kursus)`;
 }
 function courseOptions(){
  const list=activeCourses().filter(c=>!F.category||c.category===F.category);
  const opt=c=>`<option value="${esc(c.name)}" ${F.course===c.name?'selected':''}>${esc(c.title)} (${esc(c.code)})</option>`;
  const first=`<option value="">${F.category?'Semua kursus di '+esc(F.category):'Semua kursus di kategori ini'}</option>`;
  if(F.category)return first+list.map(opt).join('');
  // "Semua kategori": group the courses under their category so the list stays tidy.
  return first+data.chips.map(ch=>{const rows=list.filter(c=>c.category===ch.category);return rows.length?`<optgroup label="${esc(ch.category)}">${rows.map(opt).join('')}</optgroup>`:''}).join('');
 }
 function filters(){
  const total=data.chips.reduce((a,c)=>a+c.count,0);
  const chip=(v,label,count)=>`<button class="gr-chip ${F.category===v?'on':''}" data-gr-cat="${esc(v)}" aria-pressed="${F.category===v}"><b>${esc(label)}</b> · ${count} kursus</button>`;
  const shown=(data.ranked.length+data.unranked.length);
  const scope=scopeLabel();
  return `<section class="sl-card gr-filters"><div class="gr-chips"><span>Kategori kursus</span>${chip('','Semua kategori',total)}${data.chips.map(c=>chip(c.category,c.category,c.count)).join('')}</div>
  <div class="gr-fgrid"><label>Kursus<select data-gr-f="course">${courseOptions()}</select></label>
  <label>Angkatan<select data-gr-f="cohort"><option value="">Semua angkatan</option>${data.cohorts.map(c=>`<option ${F.cohort===c?'selected':''}>${esc(c)}</option>`).join('')}</select></label>
  <label>Tipe peserta<select data-gr-f="type"><option value="">Semua</option><option value="individu" ${F.type==='individu'?'selected':''}>Individu</option><option value="b2b" ${F.type==='b2b'?'selected':''}>B2B</option></select></label>
  <label>Periode<select data-gr-f="period"><option value="">Sepanjang kursus</option><option value="30" ${F.period==='30'?'selected':''}>30 hari terakhir</option><option value="7" ${F.period==='7'?'selected':''}>7 hari terakhir</option></select></label>
  <label>Cari peserta<input type="search" data-gr-f="search" value="${esc(F.search)}" placeholder="Nama peserta"></label></div>
  <button class="sl-link gr-reset" data-gr-reset>Reset filter</button>
  <p class="gr-summary">Menampilkan ${shown} peserta · ${scope}${F.course?'':' — nilai dari semua kursus yang diambil digabung'}</p></section>`;
 }
 function kpis(){
  const k=data.kpis,card=(kind,title)=>{const d=k[kind];return `<section class="sl-card gr-kpi"><div class="gr-kpi-top"><b><i class="gr-sq ${kind}"></i>${title}</b><span>${n0(d.count)} pengerjaan</span></div>
   <div class="gr-stats"><div><span>Skor rata-rata</span><strong>${n1(d.score)}</strong></div><div><span>Waktu rata-rata</span><strong>${d.minutes==null?'—':n0(d.minutes)}${d.minutes==null?'':'<small> mnt</small>'}</strong></div><div><span>Percobaan</span><strong>${n1(d.attempts)}<small>×</small></strong></div></div>
   <p>${d.first_pass==null?'Belum ada pengerjaan':`${d.first_pass}% lulus di percobaan pertama`}${kind==='lab'&&d.hints!=null?` · ${n1(d.hints)} hint rata-rata`:''}</p></section>`};
  return `<div class="gr-kpis">${card('quiz','Kuis')}${card('mini','Mini task')}${card('lab','Lab praktik')}<section class="sl-card gr-kpi gr-auto"><b>Pengulangan otomatis</b><strong>${n0(data.retries)}</strong><p>${cfg().auto_retry!==0?'Peserta yang belum lulus bisa langsung mengulang — dinilai ulang otomatis oleh sistem, tanpa persetujuan admin.':'Ulang otomatis dimatikan — batas percobaan kuis berlaku penuh.'}</p><a href="#penilaian-riwayat">Lihat riwayat →</a></section></div>`;
 }

 /* ---------- ranking ---------- */
 const comp=(p,key)=>key==='total'?p.total:key.includes('.')?p[key.split('.')[0]]?.[key.split('.')[1]]:p[key];
 function sorted(){
  const key=mode==='total'?sort.key:(sort.key==='total'?mode+'.score':sort.key);
  return [...data.ranked].sort((a,b)=>{const x=comp(a,key),y=comp(b,key);if(x==null&&y==null)return 0;if(x==null)return 1;if(y==null)return -1;return (x-y)*sort.dir||(b.total-a.total)});
 }
 const scoreOf=p=>mode==='total'?p.total:p[mode]?.score;
 function podium(){
  const list=[...data.ranked].filter(p=>scoreOf(p)!=null).sort((a,b)=>scoreOf(b)-scoreOf(a)).slice(0,3);
  const label={total:'Gabungan',quiz:'Kuis',mini:'Mini task',lab:'Lab praktik'}[mode];
  const w=cfg().weights;
  return `<div class="gr-podium-head"><h2>Peringkat teratas · ${label} · ${scopeLabel()}</h2><span>Total = ${w.quiz}% kuis + ${w.mini}% mini task + ${w.lab}% lab${cfg().require_all?' · wajib ada nilai di ketiga jenis':''}</span></div>
  <div class="gr-podium">${list.map((p,i)=>`<button class="gr-pod ${p.member===focus?'on':''}" data-gr-person="${esc(p.member)}"><i class="gr-rank r${i+1}">${i+1}</i><div><b>${esc(p.name)}</b><small>Kuis ${n0(Math.round(p.quiz.score??0))} · Mini task ${n0(Math.round(p.mini.score??0))} · Lab ${n0(Math.round(p.lab.score??0))}</small></div><strong>${n1(scoreOf(p))}<small>skor ${mode==='total'?'total':label.toLowerCase()}</small></strong></button>`).join('')||'<p class="sl-muted">Belum ada peserta yang masuk ranking.</p>'}</div>`;
 }
 function trend(t){return t==null?'<em class="gr-tr">• baru</em>':t>0?`<em class="gr-tr up">▲ naik ${t}</em>`:t<0?`<em class="gr-tr down">▼ turun ${-t}</em>`:'<em class="gr-tr">• tetap</em>'}
 function note(p){if(!p.note)return '';const [t,text]=p.note;return `<span class="gr-note ${t}">${esc(text)}</span>`}
 function ranking(){
  const rows=sorted(),th=(key,label,cls='')=>`<th class="${cls} gr-sortable ${sort.key===key?'on':''}" data-gr-sort="${key}" aria-sort="${sort.key===key?(sort.dir<0?'descending':'ascending'):'none'}">${label}${sort.key===key?(sort.dir<0?' ↓':' ↑'):''}</th>`;
  const body=rows.map((p,i)=>`<tr class="${p.member===focus?'on':''}"><td class="gr-num">${i<3?`<i class="gr-rank r${i+1}">${i+1}</i>`:i+1}</td>
   <td class="gr-who"><button class="gr-name" data-gr-person="${esc(p.member)}">${esc(p.name)}</button><small>${esc([...p.codes,p.cohort].join(' · '))}${p.b2b?' · B2B':''}</small>${trend(p.trend)}</td>
   <td class="gr-total ${sc(p.total)}">${n1(p.total)}</td>
   ${['quiz','mini','lab'].map(k=>`<td class="gr-s ${sc(p[k].score)}">${n1(p[k].score)}</td><td class="gr-m">${p[k].minutes==null?'—':n0(p[k].minutes)+"'"}</td><td class="gr-c ${at(p[k].attempts)}">${p[k].attempts==null?'—':n1(p[k].attempts)+'×'}</td>`).join('')}
   <td class="gr-h ${p.lab.hints>=3?'r':''}">${p.lab.hints==null?'—':n0(p.lab.hints)}</td><td class="gr-item">${p.done}/${p.available}</td><td>${note(p)}</td></tr>`).join('');
  const un=data.unranked.map(p=>`<tr class="gr-un"><td class="gr-num">—</td><td class="gr-who"><b>${esc(p.name)}</b></td><td colspan="13">Belum masuk ranking — ${esc(p.reason||'data belum cukup')}</td></tr>`).join('');
  const w=cfg().weights;
  return `<section class="sl-card gr-ranking"><div class="gr-rank-head"><div><h2>Ranking peserta</h2><p class="sl-muted">Klik nama untuk rincian per item. Klik judul kolom untuk mengurutkan.</p></div>
  <div class="gr-seg" role="tablist">${[['total','Gabungan'],['quiz','Kuis'],['mini','Mini task'],['lab','Lab praktik']].map(([k,l])=>`<button role="tab" aria-selected="${mode===k}" class="${mode===k?'on':''}" data-gr-mode="${k}">${l}</button>`).join('')}</div></div>
  <div class="gr-table"><table><thead><tr class="gr-grp"><th colspan="2"></th><th class="t">Total</th><th colspan="3" class="quiz">Kuis</th><th colspan="3" class="mini">Mini task</th><th colspan="4" class="lab">Lab praktik</th><th colspan="2"></th></tr>
  <tr><th class="gr-num">#</th><th>Peserta</th>${th('total','Skor','gr-total')}${th('quiz.score','Skor')}${th('quiz.minutes','Menit')}${th('quiz.attempts','Coba')}${th('mini.score','Skor')}${th('mini.minutes','Menit')}${th('mini.attempts','Coba')}${th('lab.score','Skor')}${th('lab.minutes','Menit')}${th('lab.attempts','Coba')}${th('lab.hints','Hint')}<th>Item</th><th>Catatan sistem</th></tr></thead>
  <tbody>${body}${un}</tbody></table></div>
  <p class="gr-legend"><span><b>Total</b> = ${w.quiz}% kuis + ${w.mini}% mini task + ${w.lab}% lab</span><span><b>Skor lab</b> = nilai pengecekan otomatis – 5/hint – 5/percobaan ulang</span><span><b>Seri</b> → percobaan lebih sedikit, lalu waktu lebih cepat</span></p>
  <p class="gr-legend"><span><b class="g">hijau</b> ≥ ${cfg().green} · <b class="r">merah</b> &lt; ${cfg().red} atau ≥ 3× coba</span></p></section>`;
 }

 /* ---------- detail & highlights ---------- */
 function detail(){
  const d=data.detail;
  if(!d)return `<section class="sl-card gr-detail"><h2>Rincian peserta</h2><p class="sl-muted">Pilih peserta di tabel ranking.</p></section>`;
  const rows=d.rows.map(r=>`<tr><td class="gr-code">${esc(r.code)}</td><td><span class="gr-kind ${r.kind}">${KIND[r.kind][0]}</span></td><td>${esc(r.title)}</td><td class="gr-s ${sc(r.score)}">${n0(r.score)}</td><td>${r.minutes==null?'—':n0(r.minutes)+' mnt'}</td><td class="${at(r.attempts)}">${r.attempts}×</td><td class="gr-vs ${r.vs>0?'g':r.vs<0?'r':''}">${r.vs>0?'+':r.vs<0?'−':''}${n1(Math.abs(r.vs))}</td></tr>`).join('');
  return `<section class="sl-card gr-detail"><div class="gr-card-head"><h2>Rincian ${esc(d.name)}</h2><a class="sl-link" href="#peserta">Profil peserta →</a></div>
  <p class="sl-muted">${d.rank?`Peringkat #${d.rank} (${mode==='total'?'gabungan':KIND[mode][0].toLowerCase()})`:'Belum masuk ranking'} · ${d.count} penilaian${d.minutes!=null?` · total ${n0(d.minutes)} menit`:''}${d.attempts!=null?` · rata-rata ${n1(d.attempts)}× percobaan`:''}</p>
  <div class="gr-dtable"><table><thead><tr><th>Kursus</th><th>Jenis</th><th>Item</th><th>Skor</th><th>Menit</th><th>Coba</th><th>vs rata-rata kelas</th></tr></thead><tbody>${rows||'<tr><td colspan="7" class="sl-muted">Belum ada penilaian.</td></tr>'}</tbody></table></div></section>`;
 }
 function highlights(){
  const hi=data.highlights.map(h=>`<div class="gr-hi ${h.tone}"><div><small>${esc(h.label)}</small><b>${esc(h.member)}</b><span>${esc(h.detail)}</span></div><strong>${esc(h.value)}</strong></div>`).join('')||'<p class="sl-muted">Belum ada data.</p>';
  const people=data.attention.map(a=>`<div class="gr-att"><div class="gr-att-top"><button class="gr-name" data-gr-person="${esc(a.member)}">${esc(a.name)}</button><span>${a.issues} kendala</span></div><ul>${a.bullets.map(b=>`<li>${esc(b)}</li>`).join('')}</ul><p class="gr-advice"><b>Saran:</b> ${esc(a.advice)}</p>
   <div class="gr-btns"><button class="sl-btn gr-sm" data-gr-person="${esc(a.member)}">Lihat rincian nilai</button></div></div>`).join('');
  return `<section class="sl-card gr-side"><h2>Sorotan</h2><h3 class="gr-lab g">Prestasi</h3>${hi}
  <h3 class="gr-lab r">Perlu perhatian</h3><p class="gr-intro">Peserta yang berulang kali gagal, banyak memakai hint, atau nilainya di bawah KKM. Biasanya tanda <b>kesulitan memahami materi</b>, bukan malas — jadi bantu dengan materi tambahan atau sesi mentor.</p>${people||'<p class="sl-muted">Tidak ada peserta yang perlu perhatian.</p>'}</section>`;
 }
 function hard(){
  const rows=data.hard.map(h=>`<tr><td><span class="gr-kind ${h.kind}">${KIND[h.kind][0]}</span> ${esc(h.title)} <small>${esc(h.code)}</small></td><td class="gr-s">${n0(h.score)}</td><td>${h.minutes==null?'—':n0(h.minutes)+' mnt'}</td><td class="${at(h.attempts)}">${n1(h.attempts)}×</td><td><div class="gr-pass"><i><b class="${h.pass<70?'r':'o'}" style="width:${Math.max(2,h.pass)}%"></b></i><span>${h.pass}%</span></div></td></tr>`).join('');
  return `<section class="sl-card gr-hard"><h2>Item paling sulit</h2><p class="sl-muted">Diurutkan dari % lulus terendah — bahan perbaikan materi &amp; soal</p><div class="gr-dtable"><table><thead><tr><th>Item</th><th>Skor</th><th>Menit</th><th>Coba</th><th>% lulus</th></tr></thead><tbody>${rows||'<tr><td colspan="5" class="sl-muted">Belum ada data.</td></tr>'}</tbody></table></div></section>`;
 }
 const SHORT=['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
 const when=v=>{const m=String(v||'').match(/(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/);return m?`${+m[3]} ${SHORT[+m[2]-1]} ${m[1]}, ${m[4]}:${m[5]}`:'—'};
 function result(r){return r.passed==null?'<span class="gr-tag amber">Menunggu hasil</span>':r.passed?'<span class="gr-tag green">Lulus</span>':'<span class="gr-tag red">Belum lulus</span>'}
 function recent(){
  const list=data.recent.map(r=>`<div class="gr-case"><div class="gr-case-top"><span class="gr-kind ${r.kind}">${KIND[r.kind][0]}</span>${result(r)}${r.attempt>1?`<span class="gr-tag blue">Ulang ke-${r.attempt}</span>`:''}</div><b>${esc(r.name)} — ${esc(r.title)}</b><p>${esc(r.code)} · skor ${r.score==null?'—':n0(r.score)} · percobaan ke-${r.attempt} · ${when(r.when)}</p></div>`).join('');
  return `<section class="sl-card gr-cases"><h2>Riwayat penilaian terbaru</h2><p class="sl-muted">Dinilai otomatis oleh sistem — hanya untuk dilihat</p>${list||'<p class="gr-empty">Belum ada pengerjaan.</p>'}<a class="gr-more" href="#penilaian-riwayat">Riwayat penilaian lengkap →</a></section>`;
 }

 function paint(){
  const keep=host.querySelector('.gr-table')?.scrollLeft||0,dlg=host.querySelector('#gr-dialog');
  host.innerHTML=`<div class="sl gr">${header()}${filters()}${kpis()}${podium()}${ranking()}<div class="gr-row">${detail()}${highlights()}</div><div class="gr-row">${hard()}${recent()}</div><p class="sl-msg" id="gr-msg" role="status"></p><div id="gr-dialog"></div></div>`;
  const t=host.querySelector('.gr-table');if(t)t.scrollLeft=keep;
  if(dlg&&dlg.childNodes.length)host.querySelector('#gr-dialog').replaceWith(dlg);
  bind();
 }
 async function load(){
  const turn=++serial;
  try{
   let d=await api('get_board',{category:F.category,course:F.course,cohort:F.cohort,member_type:F.type,period:F.period,search:F.search,member:focus});
   if(turn!==serial)return;
   const untouched=!F.category&&!F.course&&!F.cohort&&!F.type&&!F.period&&!F.search;
   demo=!!d.empty&&untouched||demo&&!!d.empty;
   data=demo?DEMO(d):d;
   if(!focus||!data.ranked.concat(data.unranked).some(p=>p.member===focus))focus=data.detail?.member||'';
   paint();
  }catch(e){if(turn===serial)host.innerHTML=`<p role="alert" class="sl-msg">${esc(e.message)}</p>`}
 }

 /* ---------- interactions ---------- */
 function bind(){
  // Category and course stay consistent: a course always belongs to the selected category.
  host.querySelectorAll('[data-gr-cat]').forEach(b=>b.onclick=()=>{F.category=b.dataset.grCat;if(!F.category||courseOf(F.course)?.category!==F.category)F.course='';refresh()});
  host.querySelectorAll('[data-gr-f]').forEach(el=>{const k=el.dataset.grF;if(k==='search')el.oninput=()=>{F.search=el.value;clearTimeout(timer);timer=setTimeout(()=>{refresh();setTimeout(()=>{const i=host.querySelector('[data-gr-f=search]');if(i){i.focus();i.setSelectionRange(i.value.length,i.value.length)}})},350)};
   else if(k==='course')el.onchange=()=>{F.course=el.value;const c=courseOf(F.course);if(c)F.category=c.category;refresh()};
   else el.onchange=()=>{F[k]=el.value;refresh()}});
  host.querySelector('[data-gr-reset]').onclick=()=>{Object.keys(F).forEach(k=>F[k]='');refresh()};
  host.querySelectorAll('[data-gr-mode]').forEach(b=>b.onclick=()=>{mode=b.dataset.grMode;sort={key:'total',dir:-1};paint()});
  host.querySelectorAll('[data-gr-sort]').forEach(th=>th.onclick=()=>{const k=th.dataset.grSort;sort=sort.key===k?{key:k,dir:-sort.dir}:{key:k,dir:k.endsWith('attempts')||k.endsWith('minutes')||k.endsWith('hints')?1:-1};paint()});
  host.querySelectorAll('[data-gr-person]').forEach(b=>b.onclick=()=>pick(b.dataset.grPerson));
  host.querySelector('[data-gr-settings]').onclick=settingsDialog;
  host.querySelector('[data-gr-export]').onclick=exportCsv;
 }
 function refresh(){if(view==='history')return loadHistory();if(demo&&data?.empty){data=DEMO(data._base);paint();return}load()}
 function pick(member){focus=member;if(demo){data=DEMO(data._base);paint();host.querySelector('.gr-detail')?.scrollIntoView({behavior:'smooth',block:'start'});return}load().then(()=>host.querySelector('.gr-detail')?.scrollIntoView({behavior:'smooth',block:'start'}))}
 function modal(title,body,label,save){
  const area=host.querySelector('#gr-dialog');dirty=true;
  area.innerHTML=`<div class="sl-modal" role="dialog" aria-modal="true" aria-label="${esc(title)}"><form><h2>${esc(title)}</h2>${body}<p class="sl-msg" role="status"></p><div class="sl-modal-actions"><button type="button" class="sl-btn" data-gr-cancel>Batal</button><button type="submit" class="sl-btn sl-primary">${esc(label)}</button></div></form></div>`;
  const close=()=>{dirty=false;area.innerHTML=''};
  area.querySelector('[data-gr-cancel]').onclick=close;
  area.querySelector('.sl-modal').onclick=e=>{if(e.target.classList.contains('sl-modal'))close()};
  const form=area.querySelector('form');form.onkeydown=e=>{if(e.key==='Escape')close()};
  form.onsubmit=async e=>{e.preventDefault();const b=form.querySelector('[type=submit]');b.disabled=true;try{await save(new FormData(form));close()}catch(err){form.querySelector('[role=status]').textContent=err.message;b.disabled=false}};
  form.querySelector('input,textarea,select')?.focus();
 }
 function settingsDialog(){
  const c=cfg();
  modal('Atur bobot & ranking',`<p class="sl-hint">Total bobot harus 100%. Perubahan langsung dipakai untuk ranking semua peserta.</p>
   <div class="gr-g3"><label>Kuis (%)<input name="quiz" type="number" min="0" max="100" value="${c.weights.quiz}" required></label><label>Mini task (%)<input name="mini" type="number" min="0" max="100" value="${c.weights.mini}" required></label><label>Lab praktik (%)<input name="lab" type="number" min="0" max="100" value="${c.weights.lab}" required></label></div>
   <div class="gr-g3"><label>Minimal penilaian<input name="min_items" type="number" min="1" max="50" value="${c.min_items}" required></label><label>Batas hijau (≥)<input name="green" type="number" min="1" max="100" value="${c.green}" required></label><label>Batas merah (&lt;)<input name="red" type="number" min="1" max="100" value="${c.red}" required></label></div>
   <label>KKM (nilai lulus mini task &amp; lab)<input name="kkm" type="number" min="1" max="100" value="${c.kkm}" required></label>
   <label class="gr-check"><input type="checkbox" name="require_all" ${c.require_all?'checked':''}> Wajib ada nilai di ketiga jenis untuk masuk ranking</label>
   <label class="gr-check"><input type="checkbox" name="auto_retry" ${c.auto_retry?'checked':''}> Ulang otomatis — peserta yang belum lulus kuis boleh langsung mengulang (batas percobaan berlaku setelah lulus)</label>`,'Simpan',async f=>{
   const body={weights:{quiz:+f.get('quiz'),mini:+f.get('mini'),lab:+f.get('lab')},min_items:+f.get('min_items'),green:+f.get('green'),red:+f.get('red'),kkm:+f.get('kkm'),require_all:f.get('require_all')?1:0,auto_retry:f.get('auto_retry')?1:0};
   if(body.weights.quiz+body.weights.mini+body.weights.lab!==100)throw Error('Total bobot harus 100%.');
   if(!data.can.settings)throw Error('Akun Anda tidak dapat mengubah bobot.');
   await api('save_settings',{data:body});await load();msg('Bobot & aturan ranking disimpan.');
  });
 }
 async function exportCsv(){
  const q=v=>{v=String(v??'');if(/^[=+\-@]/.test(v))v="'"+v;return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
  const num=v=>v==null?'':String(v).replace('.',',');
  const head=['Peringkat','Nama','Kursus','Angkatan','Skor total','Kuis skor','Kuis menit','Kuis coba','Mini task skor','Mini task menit','Mini task coba','Lab skor','Lab menit','Lab coba','Lab hint','Item','Catatan'];
  const rows=sorted().map((p,i)=>[i+1,p.name,p.codes.join(' '),p.cohort,num(p.total),...['quiz','mini','lab'].flatMap(k=>[num(p[k].score),num(p[k].minutes),num(p[k].attempts)]),num(p.lab.hints),`${p.done}/${p.available}`,p.note?p.note[1]:'']).concat(data.unranked.map(p=>['',p.name,p.codes.join(' '),p.cohort,'','','','','','','','','','','',`${p.done}/${p.available}`,'Belum masuk ranking — '+(p.reason||'')]));
  const text=(demo?'# DATA ILUSTRASI - bukan nilai sungguhan\r\n':'')+[head,...rows].map(r=>r.map(q).join(';')).join('\r\n')+'\r\n';
  const name=`ranking-penilaian${demo?'-ilustrasi':''}.csv`;
  try{if(!demo){if(!data.can.export)return msg('Akun Anda tidak dapat mengekspor.');await api('log_export',{rows:rows.length})}
   const url=URL.createObjectURL(new Blob(['﻿'+text],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
   msg(`${name} diunduh (${rows.length} peserta).`)}catch(e){msg(e.message)}
 }

 /* ---------- illustration (only while no submission exists) ---------- */
 const P=(name,codes,cohort,b2b,trend,total,q,m,l,hint,done,avail,note)=>({member:name.toLowerCase().replace(/\s+/g,'.')+'@contoh.id',name,codes,cohort,b2b,trend,total,quiz:{score:q[0],minutes:q[1],attempts:q[2]},mini:{score:m[0],minutes:m[1],attempts:m[2]},lab:{score:l[0],minutes:l[1],attempts:l[2],hints:hint},done,available:avail,note,ranked:true});
 const DEMO_RANKED=()=>[
  P('Nadia Rahma',['WAP','CSF'],'Sep 2026',0,1,91.2,[89.1,18,1],[91.7,33,1],[93.7,47,1.3],0,15,20,null),
  P('Dimas Arya',['SOC','WAP','CSF'],'Sep 2026',0,1,89.0,[89.6,17,1.2],[87.5,35,1.3],[89.8,61,1.3],1,20,30,null),
  P('Intan Permata',['SOC'],'Okt 2026',1,2,84.2,[85.6,16,1],[88.0,40,1],[78.5,90,1.5],2,9,10,null),
  P('Hendra Wijaya',['SOC'],'Sep 2026',0,0,82.9,[81.3,24,1],[84.0,45,1.5],[84.0,105,1.5],1,10,10,null),
  P('Galih Ramadhan',['WAP'],'Nov 2026',1,2,80.7,[84.0,15,1],[85.0,40,1],[72.0,75,1.5],3,6,10,null),
  P('Raka Aditya',['SOC','CSF'],'Nov 2026',0,3,80.6,[94.3,5,1],[93.0,25,1],[50.0,22,3],2,6,20,null),
  P('Wahyu Nugroho',['CSF'],'Okt 2026',1,0,73.8,[77.3,15,1],[78.0,41,1],[65.0,50,2],2,5,10,null),
  P('Yoga Prasetyo',['SOC'],'Sep 2026',0,-2,73.4,[79.3,17,1.3],[71.0,38,2],[68.0,120,2],1,7,10,null),
  P('Teguh Santoso',['CSF'],'Nov 2026',0,-2,64.2,[66.7,17,2],[70.0,55,1],[55.0,75,3],2,5,10,['help','Butuh bantuan']),
  P('Bagus Santoso',['SOC'],'Okt 2026',0,-1,57.6,[68.3,21,2.3],[71.0,52,1],[30.0,160,4],3,6,10,['help','Butuh bantuan'])];
 const U=(name,codes,cohort,reason)=>({member:name.toLowerCase().replace(/\s+/g,'.')+'@contoh.id',name,codes,cohort,b2b:0,reason,ranked:false,done:0,available:10,quiz:{},mini:{},lab:{}});
 const DEMO_UNRANKED=()=>[U('Sari Wulandari',['SOC'],'Nov 2026','baru 1 penilaian (minimal 3)'),U('Ilham Maulana',['WAP'],'Nov 2026','baru 1 penilaian (minimal 3)'),U('Rizky Pratama',['CSF'],'Nov 2026','belum ada lab'),U('Maya Kartika',['SOC'],'Nov 2026','baru 0 penilaian (minimal 3)'),U('Fajar Hidayat',['CSF'],'Nov 2026','baru 0 penilaian (minimal 3)')];
 const DIMAS=[['SOC','quiz','Kuis L1 · Dasar SOC',95,12,1,9.3],['SOC','quiz','Kuis L2 · MITRE ATT&CK',92,15,2,8.3],['SOC','quiz','Kuis L3 · Log & Telemetri',88,14,1,7.8],['SOC','quiz','Kuis L4 · SIEM',90,16,1,11.8],['SOC','mini','Ringkasan MITRE ATT&CK',90,32,1,5.7],['SOC','lab','Analisis Log SIEM · 0 hint',96,82,1,25.2],
  ['WAP','quiz','Kuis L1 · HTTP & Proxy',93,11,1,7.8],['WAP','quiz','Kuis L2 · XSS',90,13,1,6.5],['WAP','mini','Laporan temuan XSS',88,30,1,3.0],['WAP','lab','SQL Injection di DVWA · 0 hint',92,50,1,3.3],
  ['CSF','quiz','Kuis L1 · Pengantar',92,11,1,6.2],['CSF','quiz','Kuis L2 · Jaringan',90,12,1,5.2],['CSF','quiz','Kuis L3 · Kriptografi',85,18,2,8.5],['CSF','quiz','Kuis L4 · Sistem Operasi',88,15,1,-1.0],['CSF','quiz','Kuis L5 · Web Dasar',84,16,1,-1.0],['CSF','quiz','Ujian Akhir',88,55,1,-0.5],['CSF','mini','Hash & enkripsi',88,36,1,5.5],['CSF','mini','Analisis header HTTP',84,40,2,-3.0],['CSF','lab','Recon dengan Nmap · 0 hint',95,45,1,22.4],['CSF','lab','Capture the Flag · 1 hint',76,65,2,-8.0]];
 function demoDetail(p,rank,allowed){
  const base=DIMAS.filter(r=>p.codes.includes(r[0])&&allowed.includes(r[0]));
  if(p.name==='Dimas Arya'){
   const rows=base.map(r=>({code:r[0],kind:r[1],title:r[2],score:r[3],minutes:r[4],attempts:r[5],vs:r[6]}));
   const all=rows.length===DIMAS.length;
   return {member:p.member,name:p.name,rank,count:rows.length,minutes:all?588:rows.reduce((a,r)=>a+r.minutes,0),attempts:all?1.2:Math.round(rows.reduce((a,r)=>a+r.attempts,0)/rows.length*10)/10,rows};
  }
  if(!p.ranked)return {member:p.member,name:p.name,rank:null,count:0,minutes:0,attempts:null,rows:[]};
  const rows=base.slice(0,p.done).map(r=>{const c=p[r[1]],score=Math.max(0,Math.min(100,Math.round(r[3]+(c.score-{quiz:89.6,mini:87.5,lab:89.8}[r[1]])))),att=Math.max(1,Math.round(c.attempts));return {code:r[0],kind:r[1],title:r[1]==='lab'?r[2].replace(/\d hint/,`${p.lab.hints} hint`):r[2],score,minutes:Math.round(r[4]*c.minutes/({quiz:17,mini:35,lab:61}[r[1]])),attempts:att,vs:Math.round((score-(r[3]-r[6]))*10)/10}});
  return {member:p.member,name:p.name,rank,count:rows.length,minutes:rows.reduce((a,r)=>a+r.minutes,0),attempts:rows.length?Math.round(rows.reduce((a,r)=>a+r.attempts,0)/rows.length*10)/10:null,rows};
 }
 function DEMO(base){
  const courses=[{name:'demo-csf',title:'Cyber Security Fundamentals',category:'Fondasi',code:'CSF'},{name:'demo-soc',title:'SOC Analyst Foundation',category:'Blue Team',code:'SOC'},{name:'demo-wap',title:'Web Application Pentesting',category:'Red Team',code:'WAP'}];
  const allowed=courses.filter(c=>(!F.category||c.category===F.category)&&(!F.course||c.name===F.course)).map(c=>c.code);
  const keep=p=>p.codes.some(c=>allowed.includes(c))&&(!F.cohort||p.cohort===F.cohort)&&(!F.type||(F.type==='b2b')===!!p.b2b)&&(!F.search||p.name.toLowerCase().includes(F.search.toLowerCase()));
  const ranked=DEMO_RANKED().filter(keep),unranked=DEMO_UNRANKED().filter(keep);
  const who=ranked.concat(unranked).find(p=>p.member===focus)||ranked.find(p=>p.name==='Dimas Arya')||ranked[0]||unranked[0];
  if(who)focus=who.member;
  const settings=base?.settings||{weights:{quiz:40,mini:30,lab:30},min_items:3,require_all:1,green:85,red:70,kkm:70,auto_retry:1};
  const names=new Set(ranked.concat(unranked).map(p=>p.name));
  const inScope=x=>allowed.includes(x.code)&&((!x.member&&!x.name)||names.has(x.member)||names.has(x.name));
  const filtered=allowed.length<courses.length||F.cohort||F.type||F.search;
  // Summary cards follow the filter: recompute them from the learners that are shown.
  const kpiOf=(kind,share)=>{const rows=ranked.filter(p=>p[kind].score!=null),avg=f=>rows.length?Math.round(rows.reduce((a,p)=>a+f(p),0)/rows.length*10)/10:null;
   return {count:ranked.reduce((a,p)=>a+Math.round(p.done*share),0),score:avg(p=>p[kind].score),minutes:avg(p=>p[kind].minutes)==null?null:Math.round(avg(p=>p[kind].minutes)),attempts:avg(p=>p[kind].attempts),first_pass:rows.length?Math.round(100*rows.filter(p=>p[kind].attempts<1.25).length/rows.length):null,hints:kind==='lab'?avg(p=>p.lab.hints):undefined}};
  const kpis=filtered?{quiz:kpiOf('quiz',.6),mini:kpiOf('mini',.2),lab:kpiOf('lab',.2)}:{quiz:{count:57,score:83.2,minutes:17,attempts:1.2,first_pass:82},mini:{count:19,score:83.4,minutes:39,attempts:1.2,first_pass:84},lab:{count:18,score:76.5,minutes:75,attempts:1.8,first_pass:44,hints:0.9}};
  const pack=(o)=>{o.hard=o.hard.filter(inScope);o.highlights=o.highlights.filter(inScope);o.attention=o.attention.filter(inScope);o.recent=DEMO_HISTORY().filter(r=>allowed.includes(r.code)&&names.has(r.name)).slice(0,6);o.retries=DEMO_HISTORY().filter(r=>allowed.includes(r.code)&&names.has(r.name)&&r.attempt>1).length;return o};
  return pack({_base:base,empty:true,settings,courses,chips:[{category:'Fondasi',count:1},{category:'Blue Team',count:1},{category:'Red Team',count:1}],selected_courses:allowed.length,cohorts:['Sep 2026','Okt 2026','Nov 2026'],ranked,unranked,
   kpis,
   hard:[{kind:'lab',title:'Privilege Escalation Linux',code:'WAP',score:70,minutes:96,attempts:2.3,pass:52},{kind:'lab',title:'Analisis Log SIEM',code:'SOC',score:74,minutes:118,attempts:2.1,pass:62},{kind:'lab',title:'SQL Injection di DVWA',code:'WAP',score:78,minutes:62,attempts:1.8,pass:63},{kind:'quiz',title:'Kuis L4 · SIEM',code:'SOC',score:71,minutes:22,attempts:1.9,pass:68},{kind:'quiz',title:'Kuis L3 · Kriptografi',code:'CSF',score:72,minutes:18,attempts:1.8,pass:70},{kind:'mini',title:'Playbook phishing',code:'SOC',score:73,minutes:44,attempts:1.6,pass:71}],
   highlights:[{label:'Skor kuis tertinggi',member:'Dimas Arya',code:'SOC',detail:'SOC · Kuis L1 · Dasar SOC — 12 mnt, 1× coba',value:'95',tone:'blue'},{label:'Lab tercepat, lulus sekali coba',member:'Nadia Rahma',code:'CSF',detail:'CSF · Recon dengan Nmap — 0 hint',value:'38 mnt',tone:'green'}],
   attention:[{member:'bagus.santoso@contoh.id',name:'Bagus Santoso',code:'SOC',issues:3,bullets:['Baru lulus SOC · Kuis L3 · Log & Telemetri setelah 3× coba (nilai 70)','Gagal SOC · Kuis L4 · SIEM 3× (nilai terakhir 55)','Lab Analisis Log SIEM (SOC): 4× coba, 3 hint, 160 mnt'],advice:'Ulang materi L4 (SIEM) sebelum mencoba lagi. Peserta dapat mengulang kuis otomatis sampai lulus.'},
    {member:'teguh.santoso@contoh.id',name:'Teguh Santoso',code:'CSF',issues:2,bullets:['Gagal CSF · Kuis L3 · Kriptografi 3× (nilai terakhir 58)','Lab Recon dengan Nmap (CSF): 3× coba, 2 hint, 75 mnt'],advice:'Ulang materi L3 (Kriptografi) sebelum mencoba lagi. Peserta dapat mengulang kuis otomatis sampai lulus.'},
    {member:'yoga.prasetyo@contoh.id',name:'Yoga Prasetyo',code:'SOC',issues:1,bullets:['Mini task Playbook phishing (SOC) nilai 62 — di bawah KKM'],advice:'Mini task dinilai otomatis. Peserta dapat mempelajari ulang materi Playbook phishing lalu mengerjakan ulang — sistem menilai kembali.'}],
   recent:DEMO_HISTORY().slice(0,6),retries:DEMO_HISTORY().filter(r=>r.attempt>1).length,
   detail:who?demoDetail(who,ranked.indexOf(who)+1||null,allowed):null,can:base?.can||{settings:true,export:true}});
 }

 /* ---------- riwayat penilaian lengkap (read-only) ---------- */
 const DEMO_COURSES=[{name:'demo-csf',title:'Cyber Security Fundamentals',category:'Fondasi',code:'CSF'},{name:'demo-soc',title:'SOC Analyst Foundation',category:'Blue Team',code:'SOC'},{name:'demo-wap',title:'Web Application Pentesting',category:'Red Team',code:'WAP'}];
 let DEMO_H=null,hshown=50;
 function DEMO_HISTORY(){
  if(DEMO_H)return DEMO_H;
  const out=[],t0=Date.UTC(2026,10,21,3,0),title={CSF:'Cyber Security Fundamentals',SOC:'SOC Analyst Foundation',WAP:'Web Application Pentesting'};
  DEMO_RANKED().forEach((p,pi)=>DIMAS.filter(r=>p.codes.includes(r[0])).slice(0,p.done).forEach((r,ri)=>{
   const c=p[r[1]],n=Math.max(1,Math.round(c.attempts+((pi+ri)%4===0?0.5:0)));
   const final=Math.max(0,Math.min(100,Math.round(r[3]+(c.score-{quiz:89.6,mini:87.5,lab:89.8}[r[1]]))));
   for(let k=1;k<=n;k++){
    const score=k===n?final:Math.max(20,Math.min(69,final-10*(n-k)-6));
    const at=new Date(t0-((pi*53+ri*17)%420+(n-k)*5)*36e5+k*6e5);
    out.push({when:at.toISOString().slice(0,19).replace('T',' '),member:p.member,name:p.name,code:r[0],course_title:title[r[0]],kind:r[1],title:r[2].replace(/ · \d hint/,''),score,passed:score>=70,attempt:k});
   }
  }));
  return DEMO_H=out.sort((a,b)=>a.when<b.when?1:-1);
 }
 function demoHistory(base){
  const allowed=DEMO_COURSES.filter(c=>(!F.category||c.category===F.category)&&(!F.course||c.name===F.course)).map(c=>c.code);
  const q=(F.search||'').toLowerCase(),since=F.period?Date.UTC(2026,10,21)-F.period*864e5:0;
  const rows=DEMO_HISTORY().filter(r=>allowed.includes(r.code)&&(!F.kind||r.kind===F.kind)&&(!q||r.name.toLowerCase().includes(q)||r.title.toLowerCase().includes(q))&&(!since||Date.parse(r.when.replace(' ','T')+'Z')>=since));
  return {_base:base,empty:true,settings:base?.settings||{auto_retry:1},can:base?.can||{export:true},chips:[{category:'Fondasi',count:1},{category:'Blue Team',count:1},{category:'Red Team',count:1}],courses:DEMO_COURSES,selected_courses:allowed.length,
   total:rows.length,rows:rows.slice(0,hshown),all:rows,summary:{attempts:rows.length,passed:rows.filter(r=>r.passed).length,retries:rows.filter(r=>r.attempt>1).length}};
 }
 function historyPage(){
  const h=data,sm=h.summary,pct=sm.attempts?Math.round(100*sm.passed/sm.attempts):0;
  const kinds=[['','Semua jenis'],['quiz','Kuis'],['mini','Mini task'],['lab','Lab praktik']];
  const total=h.chips.reduce((a,c)=>a+c.count,0);
  const chip=(v,label,count)=>`<button class="gr-chip ${F.category===v?'on':''}" data-gr-cat="${esc(v)}" aria-pressed="${F.category===v}"><b>${esc(label)}</b> · ${count} kursus</button>`;
  const rows=h.rows.map(r=>`<tr><td class="gr-when">${when(r.when)}</td><td><b>${esc(r.name)}</b></td><td><span class="gr-code">${esc(r.code)}</span> <small>${esc(r.course_title)}</small></td><td><span class="gr-kind ${r.kind}">${KIND[r.kind][0]}</span></td><td>${esc(r.title)}</td><td>${r.attempt>1?`<span class="gr-tag blue">Ulang ke-${r.attempt}</span>`:'Pertama'}</td><td class="gr-s ${r.score==null?'':sc(r.score)}">${r.score==null?'—':n0(r.score)}</td><td>${result(r)}</td></tr>`).join('');
  return `<div class="sl gr"><p class="sl-crumb"><a href="#penilaian">Penilaian</a> / Riwayat</p>
  <header class="gr-head"><div><div class="gr-title"><h1>Riwayat penilaian lengkap</h1>${demo?'<span class="sl-demo">Data ilustrasi</span>':''}</div><p>Semua pengerjaan kuis, mini task, dan lab — <b>dinilai otomatis oleh sistem</b>. Halaman ini hanya untuk dilihat.</p></div>
  <div class="gr-actions"><a class="sl-btn" href="#penilaian">← Kembali ke dashboard</a><button class="sl-btn" data-gr-hexport ${h.can&&h.can.export===false?'disabled':''}>Ekspor</button></div></header>
  <section class="sl-card gr-filters"><div class="gr-chips"><span>Kategori kursus</span>${chip('','Semua kategori',total)}${h.chips.map(c=>chip(c.category,c.category,c.count)).join('')}</div>
  <div class="gr-fgrid gr-hgrid"><label>Kursus<select data-gr-f="course">${courseOptions()}</select></label><label>Jenis<select data-gr-f="kind">${kinds.map(([v,l])=>`<option value="${v}" ${F.kind===v?'selected':''}>${l}</option>`).join('')}</select></label>
  <label>Periode<select data-gr-f="period"><option value="">Sepanjang kursus</option><option value="30" ${F.period==='30'?'selected':''}>30 hari terakhir</option><option value="7" ${F.period==='7'?'selected':''}>7 hari terakhir</option></select></label>
  <label>Cari<input type="search" data-gr-f="search" value="${esc(F.search)}" placeholder="Nama peserta atau item"></label></div>
  <button class="sl-link gr-reset" data-gr-reset>Reset filter</button><p class="gr-summary">Menampilkan ${h.rows.length} dari ${h.total} pengerjaan · ${scopeLabel()}</p></section>
  <div class="gr-hstats"><section class="sl-card"><span>Total pengerjaan</span><strong>${n0(sm.attempts)}</strong></section><section class="sl-card"><span>Lulus</span><strong>${n0(sm.passed)} <small>(${pct}%)</small></strong></section><section class="sl-card"><span>Ulang otomatis</span><strong>${n0(sm.retries)}</strong><small>${cfg().auto_retry!==0?'Peserta yang belum lulus mengulang sendiri':'Ulang otomatis dimatikan'}</small></section></div>
  <section class="sl-card"><div class="gr-dtable gr-history"><table><thead><tr><th>Waktu</th><th>Peserta</th><th>Kursus</th><th>Jenis</th><th>Item</th><th>Percobaan</th><th>Skor</th><th>Hasil</th></tr></thead><tbody>${rows||'<tr><td colspan="8" class="sl-muted">Belum ada pengerjaan untuk filter ini.</td></tr>'}</tbody></table></div>
  ${h.rows.length<h.total?'<button class="sl-btn gr-loadmore" data-gr-more>Muat lebih banyak</button>':''}</section><p class="sl-msg" id="gr-msg" role="status"></p></div>`;
 }
 function paintHistory(){host.innerHTML=historyPage();bindHistory()}
 async function loadHistory(append=false){
  const turn=++serial;
  if(!append)hshown=50;
  try{
   const start=append?data.rows.length:0;
   const d=await api('get_history',{category:F.category,course:F.course,kind:F.kind,search:F.search,period:F.period,start});
   if(turn!==serial)return;
   const untouched=!F.category&&!F.course&&!F.kind&&!F.period&&!F.search;
   demo=!!d.empty&&(untouched||demo);
   if(demo){if(append)hshown+=50;data=demoHistory(d)}
   else data=append?{...d,rows:data.rows.concat(d.rows)}:d;
   paintHistory();
  }catch(e){if(turn===serial)host.innerHTML='<p role="alert" class="sl-msg">'+esc(e.message)+'</p>'}
 }
 function bindHistory(){
  host.querySelectorAll('[data-gr-cat]').forEach(b=>b.onclick=()=>{F.category=b.dataset.grCat;if(!F.category||courseOf(F.course)?.category!==F.category)F.course='';loadHistory()});
  host.querySelectorAll('[data-gr-f]').forEach(el=>{const k=el.dataset.grF;
   if(k==='search')el.oninput=()=>{F.search=el.value;clearTimeout(timer);timer=setTimeout(()=>{loadHistory().then(()=>{const i=host.querySelector('[data-gr-f=search]');if(i){i.focus();i.setSelectionRange(i.value.length,i.value.length)}})},350)};
   else if(k==='course')el.onchange=()=>{F.course=el.value;const c=courseOf(F.course);if(c)F.category=c.category;loadHistory()};
   else el.onchange=()=>{F[k]=el.value;loadHistory()}});
  host.querySelector('[data-gr-reset]').onclick=()=>{Object.keys(F).forEach(k=>F[k]='');loadHistory()};
  host.querySelector('[data-gr-more]')?.addEventListener('click',()=>loadHistory(true));
  host.querySelector('[data-gr-hexport]').onclick=exportHistory;
 }
 async function exportHistory(){
  try{
   let rows=demo?data.all:data.rows;
   if(!demo){
    rows=[];
    for(let start=0;start<5000;start+=50){const d=await api('get_history',{category:F.category,course:F.course,kind:F.kind,search:F.search,period:F.period,start});rows=rows.concat(d.rows);if(rows.length>=d.total)break}
    await api('log_export',{rows:rows.length});
   }
   const q=v=>{v=String(v??'');if(/^[=+\-@]/.test(v))v="'"+v;return /[";\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
   const head=['Waktu','Peserta','Kode','Kursus','Jenis','Item','Percobaan ke','Skor','Hasil'];
   const body=rows.map(r=>[r.when,r.name,r.code,r.course_title,KIND[r.kind][0],r.title,r.attempt,r.score==null?'':String(r.score).replace('.',','),r.passed==null?'Menunggu hasil':r.passed?'Lulus':'Belum lulus']);
   const text=(demo?'# DATA ILUSTRASI - bukan nilai sungguhan\r\n':'')+[head,...body].map(r=>r.map(q).join(';')).join('\r\n')+'\r\n';
   const name='riwayat-penilaian'+(demo?'-ilustrasi':'')+'.csv';
   const url=URL.createObjectURL(new Blob(['﻿'+text],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');
   a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
   msg(name+' diunduh ('+rows.length+' pengerjaan).');
  }catch(e){msg(e.message)}
 }

 window.TramaGrading={
  mount(el,state){host=el;S=state;dirty=false;view='board';el.className='gr-host';el.innerHTML='<p role="status" class="sl-msg">Memuat penilaian…</p>';load()},
  history(el,state){host=el;S=state;dirty=false;view='history';el.className='gr-host';el.innerHTML='<p role="status" class="sl-msg">Memuat riwayat penilaian…</p>';loadHistory()},
  isEditing:()=>dirty
 };
})();
