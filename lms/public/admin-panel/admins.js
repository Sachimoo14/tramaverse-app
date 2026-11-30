/* Manajemen Admin & Hak Akses — lms.lms.admin_roles (one catalog role per admin account). */
(()=>{
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const LEVEL={full:['Penuh','full'],partial:['Sebagian','partial'],view:['Lihat','view']};
 const SHORT=['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
 const COLORS=['#2f4fd8','#7b4fd8','#e27a1b','#1a9a5c','#d9534a','#0e8fa3','#b5367d','#5b6170'];
 let host,S,data=null,selected='',dirty=false,serial=0;

 async function api(method,body={}){
  const auth=await window.tramaverse.access('session_access');
  const r=await fetch('/api/method/lms.lms.admin_roles.'+method,{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json','X-Frappe-CSRF-Token':auth.csrf},body:JSON.stringify(body)});
  const j=await r.json().catch(()=>({}));
  if(!r.ok){let text='Permintaan tidak berhasil.';try{text=JSON.parse(JSON.parse(j._server_messages)[0]).message}catch{try{text=j.exception?.split(':').slice(1).join(':').trim()||text}catch{}}throw Error(text)}
  return j.message;
 }
 const roleOf=key=>data.roles.find(r=>r.key===key);
 const msg=(t,id='ad-msg')=>{const p=host.querySelector('#'+id);if(p){p.textContent=t;p.scrollIntoView?.({block:'nearest'})}};
 function when(v,me){
  if(me)return 'Sekarang';
  if(!v)return '—';
  const d=new Date(String(v).replace(' ','T'));if(isNaN(d))return '—';
  const now=new Date(),day=x=>new Date(x.getFullYear(),x.getMonth(),x.getDate()),diff=Math.round((day(now)-day(d))/864e5),hm=`${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
  if(diff<=0)return 'Hari ini, '+hm;
  if(diff===1)return 'Kemarin';
  if(diff<7)return diff+' hari lalu';
  return `${d.getDate()} ${SHORT[d.getMonth()]} ${d.getFullYear()}`;
 }
 const dot=c=>`<i class="ad-dot" style="background:${esc(c||'#9aa1ad')}"></i>`;

 /* ---------- sections ---------- */
 function header(){
  const can=data.can;
  return `<p class="sl-crumb"><a href="#dashboard">Dashboard</a> / Administrasi</p>
  <header class="ad-head"><h1>Manajemen Admin &amp; Hak Akses</h1><p>Setiap akun admin punya satu peran. Peran menentukan menu yang terlihat, data yang bisa dibuka, dan tindakan yang boleh dilakukan.</p>
  <div class="ad-actions"><button class="sl-btn sl-soft ad-strong" data-ad-new-role ${can.roles?'':'disabled title="Akun Anda tidak dapat mengatur peran"'}>+ Buat peran khusus</button><button class="sl-btn sl-primary" data-ad-invite ${can.accounts?'':'disabled title="Akun Anda tidak dapat mengundang admin"'}>+ Undang admin</button></div></header>`;
 }
 function roleCards(){
  return `<div class="ad-roles" role="list">${data.roles.map(r=>`<button type="button" role="listitem" class="ad-role ${r.key===selected?'on':''}" data-ad-role="${esc(r.key)}" aria-pressed="${r.key===selected}" title="${r.key===selected&&!r.protected&&data.can.roles?'Klik lagi untuk mengubah peran ini':'Lihat hak akses peran ini'}">
   <div class="ad-role-top"><b>${dot(r.color)}${esc(r.name)}</b><span>${r.count} akun</span></div>
   <p>${esc(r.description)}</p>${r.example?`<small>Contoh: ${esc(r.example)}</small>`:''}</button>`).join('')}</div>`;
 }
 function badge(c){
  if(!c||!c.level||c.level==='none')return '<span class="ad-none">—</span>';
  const [label,cls]=LEVEL[c.level];
  return `<span class="ad-lv ${cls}">${label}</span>${c.note?`<small>${esc(c.note)}</small>`:''}`;
 }
 function matrix(){
  const sel=roleOf(selected),editable=sel&&!sel.protected&&data.can.roles;
  const head=`<tr><th class="ad-feature">Menu / fitur</th>${data.roles.map(r=>`<th class="${r.key===selected?'on':''}">${esc(r.name)}</th>`).join('')}</tr>`;
  const rows=data.features.map(f=>`<tr><td class="ad-feature"><span>${esc(f.group)}</span><b>${esc(f.label)}</b></td>${data.roles.map(r=>`<td class="${r.key===selected?'on':''}">${badge(r.cells[f.key])}</td>`).join('')}</tr>`).join('');
  return `<section class="sl-card ad-matrix"><div class="ad-card-head"><div><h2>Matriks hak akses</h2><p class="sl-muted">Kolom yang disorot = peran yang dipilih di atas</p></div>${editable?`<button class="sl-link" data-ad-edit-role="${esc(sel.key)}">Ubah peran ini</button>`:''}</div>
  <p class="ad-legend"><span class="ad-lv full">Penuh</span> buat, ubah, hapus <span class="ad-lv partial">Sebagian</span> lihat catatan <span class="ad-lv view">Lihat</span> baca saja <span class="ad-dash">—</span> menu disembunyikan</p>
  <div class="ad-scroll" tabindex="0" aria-label="Matriks hak akses, gulir untuk melihat semua peran"><table><thead>${head}</thead><tbody>${rows}</tbody></table></div></section>`;
 }
 function sidebarPreview(){
  const r=roleOf(selected);if(!r)return '';
  const groups=[];
  data.features.forEach(f=>{const c=r.cells[f.key];if(!c||c.level==='none')return;let g=groups.find(x=>x.name===f.group);if(!g)groups.push(g={name:f.group,items:[]});g.items.push(f.label)});
  const n=groups.reduce((a,g)=>a+g.items.length,0);
  return `<section class="sl-card ad-preview"><h2>Sidebar untuk ${esc(r.name)}</h2><p class="sl-muted">${n} menu terlihat</p>${groups.map(g=>`<h3>${esc(g.name)}</h3><ul>${g.items.map(i=>`<li>${esc(i)}</li>`).join('')}</ul>`).join('')}<a class="ad-open" href="#dashboard">Buka Dashboard →</a></section>`;
 }
 function rules(){
  return `<section class="sl-card ad-rules"><h2>Aturan keamanan</h2><ol>${data.rules.map((t,i)=>`<li><i>${i+1}</i><span>${esc(t)}</span></li>`).join('')}</ol>${!data.two_fa.enforced?`<p class="ad-note">2FA belum dinyalakan di Pengaturan Sistem, jadi aturan 1 belum membatasi akun. <a href="/app/system-settings#login" target="_blank" rel="noopener">Nyalakan 2FA</a></p>`:''}</section>`;
 }
 function statusBadge(a){
  return {active:'<span class="sl-badge green">Aktif</span>',invited:'<span class="sl-badge amber">Undangan terkirim</span>',restricted:'<span class="sl-badge red">Dibatasi (tanpa 2FA)</span>',disabled:'<span class="sl-badge">Nonaktif</span>'}[a.status];
 }
 function accounts(){
  const list=data.accounts,no2fa=list.filter(a=>!a.two_fa&&a.status!=='invited').length,invited=list.filter(a=>a.status==='invited').length;
  const rows=list.map(a=>{
   const r=roleOf(a.role);
   const role=r?`${dot(r.color)}${esc(r.name)}`:`${dot()}${esc(a.legacy.join(', ')||'—')} <small class="ad-legacy">peran lama</small>`;
   const action=a.status==='invited'?`<button class="sl-btn ad-sm" data-ad-resend="${esc(a.name)}">Kirim ulang</button>`:a.status==='restricted'?`<button class="sl-btn ad-sm" data-ad-remind="${esc(a.name)}">Ingatkan 2FA</button>`:`<button class="sl-btn ad-sm" data-ad-edit="${esc(a.name)}">Ubah</button>`;
   return `<tr><td><button class="ad-name" data-ad-edit="${esc(a.name)}"><b>${esc(a.full_name)}</b><small>${esc(a.email)}</small></button></td><td class="ad-rolecell">${role}</td><td>${esc(a.scope)}</td><td class="${a.two_fa?'ad-ok':'ad-bad'}">${a.two_fa?'Aktif':'Belum'}</td><td>${a.status==='invited'?'—':esc(when(a.last_login,a.me))}</td><td>${statusBadge(a)}</td><td class="ad-act">${action}</td></tr>`;
  }).join('');
  return `<section class="sl-card ad-accounts"><h2>Akun admin</h2><p class="sl-muted">${list.length} akun · ${no2fa} belum mengaktifkan 2FA · ${invited} undangan tertunda</p><div class="ad-table"><table><thead><tr><th>Nama</th><th>Peran</th><th>Scope</th><th>2FA</th><th>Login terakhir</th><th>Status</th><th></th></tr></thead><tbody>${rows}</tbody></table></div><p class="sl-msg" id="ad-acc-msg" role="status"></p></section>`;
 }

 function paint(){
  const keep=host.querySelector('.ad-scroll')?.scrollLeft||0,dlg=host.querySelector('#ad-dialog');
  host.innerHTML=`<div class="sl ad">${header()}${roleCards()}<div class="ad-row">${matrix()}<aside class="ad-side">${sidebarPreview()}${rules()}</aside></div>${accounts()}<p class="sl-msg" id="ad-msg" role="status"></p><div id="ad-dialog"></div></div>`;
  const sc=host.querySelector('.ad-scroll');if(sc){sc.scrollLeft=keep;const th=sc.querySelector('th.on');if(th&&!keep){const left=th.offsetLeft-sc.querySelector('th').offsetWidth;if(left+th.offsetWidth>sc.clientWidth)sc.scrollLeft=left}}
  if(dlg&&dlg.childNodes.length)host.querySelector('#ad-dialog').replaceWith(dlg);
  bind();
 }
 async function load(){
  const turn=++serial;
  try{const d=await api('get_overview');if(turn!==serial)return;data=d;if(!roleOf(selected))selected=(roleOf('konten')||d.roles[0]).key;paint()}
  catch(e){if(turn===serial)host.innerHTML=`<p role="alert" class="sl-msg">${esc(e.message)}</p>`}
 }

 /* ---------- interactions ---------- */
 function bind(){
  host.querySelectorAll('[data-ad-role]').forEach(b=>b.onclick=()=>{const k=b.dataset.adRole;if(k===selected){const r=roleOf(k);if(!r.protected&&data.can.roles)roleDialog(r);return}selected=k;paint()});
  host.querySelector('[data-ad-edit-role]')?.addEventListener('click',e=>roleDialog(roleOf(e.currentTarget.dataset.adEditRole)));
  host.querySelector('[data-ad-new-role]')?.addEventListener('click',()=>roleDialog(null));
  host.querySelector('[data-ad-invite]')?.addEventListener('click',()=>accountDialog(null));
  host.querySelectorAll('[data-ad-edit]').forEach(b=>b.onclick=()=>accountDialog(data.accounts.find(a=>a.name===b.dataset.adEdit)));
  host.querySelectorAll('[data-ad-resend]').forEach(b=>b.onclick=async()=>{b.disabled=true;try{const r=await api('send_invite',{email:b.dataset.adResend});inviteResult(b.dataset.adResend,r,'Undangan dikirim ulang')}catch(e){msg(e.message,'ad-acc-msg')}b.disabled=false});
  host.querySelectorAll('[data-ad-remind]').forEach(b=>b.onclick=async()=>{b.disabled=true;try{const r=await api('remind_2fa',{email:b.dataset.adRemind});msg(r.emailed?`Pengingat 2FA dikirim ke ${b.dataset.adRemind} (email + notifikasi).`:`Pengingat 2FA dikirim sebagai notifikasi ke ${b.dataset.adRemind}. Email belum terkirim karena akun email keluar belum diatur.`,'ad-acc-msg')}catch(e){msg(e.message,'ad-acc-msg')}b.disabled=false});
 }
 function modal(title,body,label,save,extra=''){
  const area=host.querySelector('#ad-dialog');dirty=true;
  area.innerHTML=`<div class="sl-modal" role="dialog" aria-modal="true" aria-label="${esc(title)}"><form class="ad-form"><h2>${esc(title)}</h2>${body}<p class="sl-msg" role="status"></p><div class="sl-modal-actions">${extra}<span class="ad-grow"></span><button type="button" class="sl-btn" data-ad-cancel>${save?'Batal':'Tutup'}</button>${save?`<button type="submit" class="sl-btn sl-primary">${esc(label)}</button>`:''}</div></form></div>`;
  const close=()=>{dirty=false;area.innerHTML=''};
  area.querySelector('[data-ad-cancel]').onclick=close;
  area.querySelector('.sl-modal').onclick=e=>{if(e.target.classList.contains('sl-modal'))close()};
  const form=area.querySelector('form');form.onkeydown=e=>{if(e.key==='Escape')close()};
  form.onsubmit=async e=>{e.preventDefault();if(!save)return close();const b=form.querySelector('[type=submit]');b.disabled=true;try{const keep=await save(new FormData(form),form);if(keep!==true)close()}catch(err){form.querySelector('[role=status]').textContent=err.message;b.disabled=false}};
  form.querySelector('input:not([readonly]),select,textarea')?.focus();
  return form;
 }
 function inviteResult(email,r,title){
  modal(title,`<p class="sl-hint">${r.emailed?`Email undangan dikirim ke <b>${esc(email)}</b>.`:`Akun email keluar belum diatur, jadi email tidak terkirim. Bagikan tautan ini ke <b>${esc(email)}</b> untuk membuat password:`}</p>${r.invite_link?`<label>Tautan undangan<input readonly value="${esc(r.invite_link)}" data-ad-link></label><button type="button" class="sl-btn" data-ad-copy>Salin tautan</button>`:''}`,'',null);
  host.querySelector('[data-ad-copy]')?.addEventListener('click',async e=>{const i=host.querySelector('[data-ad-link]');try{await navigator.clipboard.writeText(i.value);e.target.textContent='Tersalin'}catch{i.select();document.execCommand('copy');e.target.textContent='Tersalin'}});
  load();
 }
 const courseScoped=r=>r&&!r.protected&&['courses','quiz','grading','certificates'].some(k=>r.cells[k]&&r.cells[k].level!=='none');
 function accountDialog(a){
  if(a&&a.protected)return modal('Akun sistem',`<p class="sl-hint"><b>${esc(a.full_name)}</b> (${esc(a.email)}) adalah akun System Manager. Peran dan statusnya dikelola melalui pengaturan sistem Frappe, bukan dari panel ini.</p>`,'',null);
  if(!data.can.accounts)return msg('Akun Anda tidak memiliki izin mengelola admin.','ad-acc-msg');
  const supers=data.accounts.filter(x=>x.role==='super'&&x.enabled).length;
  const current=a?.role||'';
  const options=data.roles.map(r=>{const full=r.key==='super'&&current!=='super'&&supers>=data.super_limit;return `<option value="${esc(r.key)}" ${r.key===current?'selected':''} ${full?'disabled':''}>${esc(r.name)}${full?` (maks. ${data.super_limit} akun)`:''}</option>`}).join('');
  const picked=new Set(a?.courses||[]);
  const body=`<div class="sl-grid2"><label>Nama lengkap<input name="full_name" required maxlength="140" value="${esc(a?.full_name||'')}"></label><label>Email<input name="email" type="email" required ${a?'readonly':''} value="${esc(a?.email||'')}"></label></div>
   <label>Peran<select name="role" required data-ad-pick-role><option value="">Pilih peran…</option>${options}</select></label>
   ${a?.legacy?.length&&!a.role?`<p class="sl-hint">Saat ini memakai peran lama: ${esc(a.legacy.join(', '))}. Menyimpan akan memindahkan akun ini ke satu peran baru.</p>`:''}
   <p class="sl-hint" data-ad-role-desc></p>
   <fieldset class="ad-courses" data-ad-courses><legend>Scope kursus</legend><p class="sl-hint">Kosongkan untuk semua kursus. Jika dipilih, akun hanya bisa membuka kursus ini beserta peserta, nilai, dan diskusinya.</p><input type="search" placeholder="Cari kursus" data-ad-course-search><div class="ad-course-list">${data.courses.map(c=>`<label><input type="checkbox" name="courses" value="${esc(c.name)}" ${picked.has(c.name)?'checked':''}> ${esc(c.title||c.name)}</label>`).join('')||'<p class="sl-hint">Belum ada kursus.</p>'}</div></fieldset>
   ${a?`<label class="ad-check"><input type="checkbox" name="enabled" ${a.enabled?'checked':''} ${a.me?'disabled':''}> Akun aktif</label>`:'<p class="sl-hint">Undangan berisi tautan untuk membuat password. Akun admin wajib mengaktifkan 2FA saat 2FA sistem dinyalakan.</p>'}`;
  const form=modal(a?'Ubah akun admin':'Undang admin',body,a?'Simpan':'Kirim undangan',async f=>{
   const payload={email:f.get('email'),full_name:f.get('full_name'),role:f.get('role'),courses:f.getAll('courses'),enabled:a?(a.me?1:(f.get('enabled')?1:0)):1};
   const r=await api('save_account',{data:payload});
   if(!a){inviteResult(payload.email,r,'Undangan dibuat');return true}
   await load();msg('Akun '+payload.email+' disimpan.','ad-acc-msg');
  });
  const sync=()=>{const r=roleOf(form.querySelector('[data-ad-pick-role]').value);form.querySelector('[data-ad-role-desc]').textContent=r?r.description:'';form.querySelector('[data-ad-courses]').hidden=!courseScoped(r)};
  form.querySelector('[data-ad-pick-role]').onchange=sync;sync();
  form.querySelector('[data-ad-course-search]').oninput=e=>{const q=e.target.value.toLowerCase();form.querySelectorAll('.ad-course-list label').forEach(l=>l.hidden=!l.textContent.toLowerCase().includes(q))};
 }
 function roleDialog(r){
  if(!data.can.roles)return msg('Akun Anda tidak memiliki izin mengatur peran.');
  const isNew=!r,cells=r?.cells||{};
  const levels=k=>['full','partial','view','none'].map(l=>`<option value="${l}" ${(cells[k]?.level||'none')===l?'selected':''}>${l==='none'?'— Tidak terlihat':LEVEL[l][0]}</option>`).join('');
  const colors=COLORS.map(c=>`<label class="ad-swatch"><input type="radio" name="color" value="${c}" ${(r?.color||COLORS[0])===c?'checked':''}><i style="background:${c}"></i></label>`).join('');
  const body=`${isNew||r.custom?`<label>Nama peran<input name="name" required maxlength="60" value="${esc(r?.name||'')}" placeholder="mis. Admin Video"></label>`:`<p class="sl-hint">Peran bawaan: <b>${esc(r.name)}</b>. Perubahan berlaku untuk semua akun dengan peran ini.</p>`}
   <div class="ad-colors" role="radiogroup" aria-label="Warna">${colors}</div>
   <label>Deskripsi<textarea name="description" maxlength="300" required>${esc(r?.description||'')}</textarea></label>
   <div class="sl-grid2"><label>Contoh pengguna<input name="example" maxlength="120" value="${esc(r?.example||'')}" placeholder="mis. video editor"></label><label>Label scope<input name="scope_label" maxlength="80" value="${esc(r?.scope_label||'Semua')}"></label></div>
   <div class="ad-edit-matrix"><div class="ad-em-head"><span>Menu / fitur</span><span>Akses</span><span>Catatan</span></div>${data.features.map(f=>`<div class="ad-em-row"><span><small>${esc(f.group)}</small>${esc(f.label)}</span><select name="lv_${f.key}" aria-label="Akses ${esc(f.label)}">${levels(f.key)}</select><input name="nt_${f.key}" maxlength="80" value="${esc(cells[f.key]?.note||'')}" aria-label="Catatan ${esc(f.label)}"></div>`).join('')}</div>
   <p class="sl-hint">Peran tidak bisa memberi akses lebih luas dari akses akun Anda sendiri. Perubahan tercatat di Audit Log.</p>`;
  const extra=r?.custom?`<button type="button" class="sl-btn sl-danger" data-ad-delete-role>Hapus peran</button>`:'';
  const form=modal(isNew?'Buat peran khusus':'Ubah peran '+r.name,body,isNew?'Buat peran':'Simpan peran',async f=>{
   const out={};data.features.forEach(x=>{const lv=f.get('lv_'+x.key);if(lv!=='none')out[x.key]={level:lv,note:f.get('nt_'+x.key)||''}});
   if(!Object.keys(out).length)throw Error('Pilih minimal satu menu yang terlihat.');
   const res=await api('save_role',{data:{key:r?.key||'',name:f.get('name')||r?.name,color:f.get('color'),description:f.get('description'),example:f.get('example'),scope_label:f.get('scope_label'),cells:out}});
   selected=res.key;await load();msg(isNew?'Peran dibuat.':'Peran disimpan.');
  },extra);
  form.classList.add('ad-wide');
  form.querySelector('[data-ad-delete-role]')?.addEventListener('click',async e=>{if(!confirm(`Hapus peran ${r.name}?`))return;e.target.disabled=true;try{await api('delete_role',{key:r.key});dirty=false;host.querySelector('#ad-dialog').innerHTML='';selected='';await load();msg('Peran dihapus.')}catch(err){form.querySelector('[role=status]').textContent=err.message;e.target.disabled=false}});
 }

 window.TramaAdmins={
  mount(el,state){host=el;S=state;dirty=false;el.className='ad-host';el.innerHTML='<p role="status" class="sl-msg">Memuat manajemen admin…</p>';load()},
  isEditing:()=>dirty
 };
})();
