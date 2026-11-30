(function(){
"use strict";
window.__tvLoaded = true;

/* ================= Icons ================= */
const P = {
  dash:'<path d="M4 13h6V4H4zM14 20h6v-9h-6zM4 20h6v-4H4zM14 4v4h6V4z"/>',
  home:'<path d="M3 11l9-7 9 7M5 10v10h14V10"/>',
  book:'<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 19V5M8 7h7"/>',
  edit:'<path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4"/>',
  play:'<path d="M7 4l13 8-13 8z"/>',
  check:'<path d="M5 12l5 5L20 7"/>',
  inbox:'<path d="M4 13l3-8h10l3 8v6H4zM4 13h5l1 3h4l1-3h5"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  search:'<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  up:'<path d="M12 19V5M6 11l6-6 6 6"/>',
  down:'<path d="M12 5v14M6 13l6 6 6-6"/>',
  chev:'<path d="M6 15l6-6 6 6"/>',
  grip:'<circle cx="9" cy="6" r="1"/><circle cx="15" cy="6" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="9" cy="18" r="1"/><circle cx="15" cy="18" r="1"/>',
  copy:'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
  trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  eye:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  eyeoff:'<path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6 0 10 7 10 7a17 17 0 0 1-3.2 3.9M6.6 6.6C3.8 8.4 2 12 2 12s4 7 10 7a9.6 9.6 0 0 0 4.5-1.1M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
  upload:'<path d="M12 16V4M6 10l6-6 6 6M4 20h16"/>',
  download:'<path d="M12 4v12M6 10l6 6 6-6M4 20h16"/>',
  back:'<path d="M15 5l-7 7 7 7"/>',
  list:'<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  next:'<path d="M9 5l7 7-7 7"/>',
  link:'<path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1"/>',
  x:'<path d="M6 6l12 12M18 6L6 18"/>',
  users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6"/>',
  cart:'<path d="M3 4h2l2.4 11h11L21 7H6.2"/><circle cx="9" cy="19.5" r="1.3"/><circle cx="17" cy="19.5" r="1.3"/>',
  chat:'<path d="M4 5h16v11H9l-5 4z"/>',
  chart:'<path d="M4 20h16M7 16v-5M12 16V7M17 16v-8"/>',
  gear:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-2.7 1.1V21a2 2 0 1 1-4 0v-.1A1.6 1.6 0 0 0 9 19.4a1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0-1.1-2.7H3a2 2 0 1 1 0-4h.1A1.6 1.6 0 0 0 4.6 9a1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3H9a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8V9a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1z"/>',
  terminal:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9l3 3-3 3M12 15h5"/>',
  gift:'<rect x="3" y="8" width="18" height="4"/><path d="M5 12v8h14v-8M12 8v12M12 8S10 3 7.5 4.5 9 8 12 8zM12 8s2-5 4.5-3.5S15 8 12 8z"/>',
  tag:'<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.3"/>',
  lock:'<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  more:'<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>',
  award:'<circle cx="12" cy="9" r="6"/><path d="M8.5 14L7 22l5-3 5 3-1.5-8"/>',
  bell:'<path d="M6 9a6 6 0 0 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9zM10 20a2 2 0 0 0 4 0"/>',
  redo:'<path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"/>',
  trophy:'<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H4a3 3 0 0 0 4 4M16 6h4a3 3 0 0 1-4 4M12 13v4M8 20h8"/>',
  image:'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/>',
  materi:'<path d="M5 4h10l4 4v12H5zM14 4v5h5M8 13h8M8 17h6"/>',
  video:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M10 9l5 3-5 3z"/>',
  tasklab:'<path d="M4 5h16v11H4zM8 20h8M7 9l3 2-3 2M12 13h4"/>',
  minitask:'<path d="M9 5h10M9 12h10M9 19h10M4 5l1 1 2-2M4 12l1 1 2-2M4 19l1 1 2-2"/>',
  quiz:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14M12 17.5v.01"/>',
  resource:'<path d="M14 3H6v18h12V7zM14 3v4h4M12 11v6M9 14l3 3 3-3"/>',
  live:'<circle cx="12" cy="12" r="3"/><path d="M6.3 6.3a8 8 0 0 0 0 11.4M17.7 6.3a8 8 0 0 1 0 11.4"/>'
};
const ic = n => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n]||''}</svg>`;

const BT = {
  quiz:{label:'Kuis', title:'Kuis modul', desc:'Ujian modul'},
  materi:{label:'Materi', title:'Materi Pembelajaran', desc:'Poin-poin & penjelasan teks'},
  video:{label:'Video', title:'Video Pembelajaran', desc:'Tautan atau unggah video'},
  image:{label:'Gambar', title:'Ilustrasi', desc:'Unggah gambar, GIF, diagram'},
  minitask:{label:'Mini Task', title:'Mini Task', desc:'Tugas singkat, dinilai pengajar'},
  tasklab:{label:'Lab Task', title:'Lab Task', desc:'Praktik di terminal/lab'},
  resource:{label:'Lampiran', title:'Lampiran', desc:'PDF, slide, atau tautan'},
  live:{label:'Sesi Live', title:'Sesi Live', desc:'Jadwal & tautan meeting'}
};
const BT_ORDER = ['materi','video','image','minitask','tasklab','resource','live'];
const COLORS = ['#2F47D8','#0B7A64','#7A2E8E','#B4400E','#1F2A44','#0E6BA8','#9B1C48','#4D5B1E'];
const LEVELS = ['Pemula','Menengah','Lanjutan'];
const QTIMES = [10,20,30,60,90];
const ORDER_STATUS = {pending:['Menunggu','wait'], paid:['Lunas','done'], free:['Gratis','done'], rejected:['Ditolak','fail'], refunded:['Refund','draft']};
const ORDER_KIND = {buy:'Beli', gift:'Hadiah', voucher:'Tukar kode', free:'Gratis', manual:'Manual'};

function defaults(type){
  switch(type){
    case 'quiz': return {quizId:''};
    case 'materi': return {body:''};
    case 'video': return {source:'link', url:'', assetId:'', assetUrl:'', fileName:'', fileSize:0, notes:''};
    case 'image': return {assetId:'', assetUrl:'', fileName:'', fileSize:0, caption:'', alt:''};
    case 'tasklab': return {objective:'', labMode:'library', labId:'', environment:'', labUrl:'', steps:[''], flagHash:'', flagLen:0, points:100, deadline:'', hints:'', needReport:true};
    case 'minitask': return {prompt:'', answerType:'text', rubric:'', points:20, deadline:''};
    case 'resource': return {source:'upload', url:'', assetId:'', assetUrl:'', fileName:'', fileSize:0, desc:''};
    case 'live': return {datetime:'', meetUrl:'', agenda:''};
  }
  return {};
}
const newBlock = t => ({id:'b-'+rid(), type:t, title:BT[t].title, collapsed:false, hidden:false, content:defaults(t)});
const newQuestion = () => ({id:'q-'+rid(), q:'', options:['','','',''], correct:0, time:20, points:1000});
const newLab = () => ({id:'lab-'+rid(8), title:'Lab baru', desc:'', mode:'sim', os:'Kali Linux', hostname:'tramaverse-lab', user:'student', motd:'Selamat datang di lab Tramaverse. Ketik help untuk daftar perintah.',
  files:[{path:'/home/student/README.txt', content:'Tugas: temukan flag di sistem ini.'}], commands:[{cmd:'nmap*', output:'Starting Nmap 7.94\nNmap done: 1 IP address (1 host up)'}],
  remote:{url:'', sshHost:'', sshPort:22, sshUser:'', sshPass:'', note:''}, tags:'', createdAt:Date.now(), updatedAt:Date.now()});

/* ================= Helpers ================= */
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clone = o => o === undefined ? undefined : JSON.parse(JSON.stringify(o));
const rid = (n=6) => { let s=''; while(s.length<n) s += Math.random().toString(36).slice(2); return s.slice(0,n); };
const fmtSize = b => !b ? '' : b > 1048576 ? (b/1048576).toFixed(1)+' MB' : Math.max(1,Math.round(b/1024))+' KB';
const fmtDate = ts => { if(!ts) return ''; try { return new Date(ts).toLocaleDateString('id-ID',{day:'numeric',month:'short',year:'numeric'}); } catch(e){ return ''; } };
const fmtDT = v => { if(!v) return ''; try { return new Date(v).toLocaleString('id-ID',{weekday:'long',day:'numeric',month:'long',year:'numeric',hour:'2-digit',minute:'2-digit'}); } catch(e){ return v; } };
const fmtAgo = ts => { if(!ts) return 'belum pernah'; const m = Math.round((Date.now()-ts)/60000); if(m<2) return 'baru saja'; if(m<60) return m+' menit lalu'; const h=Math.round(m/60); if(h<24) return h+' jam lalu'; const d=Math.round(h/24); return d<30 ? d+' hari lalu' : fmtDate(ts); };
const rp = n => fmtMoney(n);
const rpShort = n => n>=1e9 ? (n/1e9).toFixed(1).replace('.0','')+' M' : n>=1e6 ? (n/1e6).toFixed(1).replace('.0','')+' jt' : n>=1e3 ? Math.round(n/1e3)+' rb' : String(Math.round(n));
const safeUrl = u => { const s = String(u||'').trim(); if(/^\/(?:files|private\/files|assets|api\/method)\//.test(s)) return s; return /^https?:\/\//i.test(s) ? s : (s ? 'https://' + s.replace(/^\/+/, '') : ''); };
const initials = s => (String(s||'?').trim().split(/\s+/).map(w=>w[0]).join('').slice(0,2) || '?').toUpperCase();
const ls = {
  get(k, d){ try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch(e){ return d; } },
  set(k, v){ try { localStorage.setItem(k, JSON.stringify(v)); } catch(e){} }
};
function getPath(o, p){ return p.split('.').reduce((a,k)=> a==null ? a : a[k], o); }
function setPath(o, p, v){ const ks = p.split('.'); let c = o; for(let i=0;i<ks.length-1;i++){ if(c[ks[i]]==null) c[ks[i]] = /^\d+$/.test(ks[i+1]) ? [] : {}; c = c[ks[i]]; } c[ks[ks.length-1]] = v; }
function deepMerge(t, s){ for(const k of Object.keys(s||{})){ const v = s[k]; if(v && typeof v==='object' && !Array.isArray(v) && t[k] && typeof t[k]==='object' && !Array.isArray(t[k])) deepMerge(t[k], v); else t[k] = clone(v); } return t; }
async function sha256(s){
  try { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); return 'sha256:' + [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join(''); }
  catch(e){ return 'plain:' + s; }
}
function ytId(u){ const m = String(u||'').match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/); return m ? m[1] : ''; }
function videoHost(u){ if(/youtu/.test(u)) return 'YouTube'; if(/vimeo/.test(u)) return 'Vimeo'; if(/drive\.google/.test(u)) return 'Google Drive'; try { return new URL(safeUrl(u)).hostname; } catch(e){ return 'tautan'; } }
function richText(src, emptyMsg){
  if(window.TramaRichEditor && src)return window.TramaRichEditor.html(src);
  const lines = esc(src||'').split('\n'); let html = '', inList = false;
  const inline = t => t.replace(/`([^`]+)`/g,'<code>$1</code>').replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>');
  for(const raw of lines){
    const l = raw.trimEnd();
    if(/^\s*[-*]\s+/.test(l)){ if(!inList){ html += '<ul>'; inList = true; } html += '<li>'+inline(l.replace(/^\s*[-*]\s+/,''))+'</li>'; continue; }
    if(inList){ html += '</ul>'; inList = false; }
    if(/^##\s+/.test(l)) html += '<h3>'+inline(l.replace(/^##\s+/,''))+'</h3>';
    else if(l.trim()) html += '<p>'+inline(l)+'</p>';
  }
  if(inList) html += '</ul>';
  return html || `<p class="muted">${emptyMsg||'Belum ada isi.'}</p>`;
}
const shape = i => `<span class="shape s${i}"></span>`;
const pubChecked = x => x.published !== false;

/* ================= State ================= */
const S = {
  mode:'connecting', db:null, user:null, assets:null, downloads:null, uid:null, myName:'', canEdit:false,
  loading:true, stale:false,
  courses:[], quizzes:[], labs:[], vouchers:[], settings:{}, members:[], grants:[], subsAll:[], threads:[],
  mySub:{answers:{}, completed:{}, steps:{}, watched:{}, attempts:[]}, myMember:{orders:{}}, myGrant:{courses:{}}, myThread:{posts:{}},
  exists:{}, names:{}, emails:{}, invites:[],
  view:'dashboard', q:'', filter:'all', subFilter:'wait', gradeTab:'tugas', att:{course:'all', sort:'new', range:'all'},
  salesTab:'orders', of:{status:'all', course:'all', q:''}, pf:{q:'', course:'all'}, df:{mode:'open', course:'all'},
  editId:ls.get('tv.editId', null), editLesson:null, editTab:'outline',
  previewId:ls.get('tv.previewId', null), previewLesson:null, landing:false, open:{},
  draft:null, dirty:false, saveState:'saved', armed:null, uploading:{}, pendingFile:{}, keep:{}, terms:{},
  qz:{mode:'list', id:null, draft:null, dirty:false}, solo:null, game:null, gamePlayers:[], player:null,
  lab:{id:null, draft:null, dirty:false}
};
const ROUTES = ['dashboard','home-content','roadmap','dashboard-peserta','konten','kursus','editor','lab','kuis','peserta','penjualan','keuangan','diskusi','penilaian','penilaian-riwayat','pengaturan','belajar','pesanan','profil','sertifikat','notifikasi','admins','permissions','audit','pricing','videos','enrollment'];
const VIEW_MODULE={dashboard:'dashboard','home-content':'courses',roadmap:'roadmap','dashboard-peserta':'participants',konten:'content',kursus:'courses',editor:'lessons',lab:'labs',kuis:'quiz',peserta:'participants',penjualan:'sales',keuangan:'finance',diskusi:'discussion',penilaian:'grading','penilaian-riwayat':'grading',pengaturan:'settings',sertifikat:'certificates',notifikasi:'notifications',admins:'admins',permissions:'permissions',audit:'audit',pricing:'pricing',videos:'content',enrollment:'enrollment'};
const permitted=(module,action='view')=>!!S.permissions?.[module]?.actions.includes(action);

/* ================= Store (cloud db or browser-local) ================= */
const LKEY = 'tv.lms.local.v3';
const Local = { docs: ls.get(LKEY, {}), subs: [], queued:false,
  save(){ ls.set(LKEY, this.docs); },
  notify(){ if(this.queued) return; this.queued = true; queueMicrotask(()=>{ this.queued=false; this.subs.forEach(f=>f()); }); } };
const store = {
  async set(path, data){ if(S.mode==='db') return S.db.doc(path).set(data); Local.docs[path] = clone(data); Local.save(); Local.notify(); },
  async update(path, patch){ if(S.mode==='db') return S.db.doc(path).update(patch); if(!Local.docs[path]) throw {code:'invalid_argument'}; deepMerge(Local.docs[path], patch); Local.save(); Local.notify(); },
  async del(path){ if(S.mode==='db') return S.db.doc(path).delete(); delete Local.docs[path]; Local.save(); Local.notify(); },
  watchCol(col, cb, onErr){
    if(S.mode==='db') return S.db.collection(col).onSnapshot(snap => cb(snap.docs.map(d=>({...clone(d.data()), id:d.id})), snap.metadata), err => onErr && onErr(err));
    const f = () => cb(Object.entries(Local.docs).filter(([p]) => { const s=p.split('/'); return s.length===2 && s[0]===col; }).map(([p,d]) => ({...clone(d), id:p.split('/')[1]})), {fromCache:false});
    Local.subs.push(f); setTimeout(f); return () => {};
  },
  watchDoc(path, cb){
    if(S.mode==='db') return S.db.doc(path).onSnapshot(s => cb(s.exists, s.exists ? clone(s.data()) : null), () => {});
    const f = () => cb(!!Local.docs[path], clone(Local.docs[path]) || null);
    Local.subs.push(f); setTimeout(f); return () => {};
  }
};
function detachNative(value){if(!value||typeof value!=='object')return;for(const key of ['_native_name','_native_modified','_source_blocks','_panel_version'])delete value[key];if(value.type==='minitask'||value.type==='tasklab'){delete value._native;delete value._source;if(value.content)delete value.content._assignment}for(const child of Object.values(value)){if(Array.isArray(child))child.forEach(detachNative)}}
function applyNativeRefs(target,source){if(!target||!source||target.id!==source.id)return;for(const key of ['_native_name','_native_modified','_source_blocks','_panel_version'])if(source[key]!=null)target[key]=source[key];for(const key of ['modules','lessons','questions'])for(const item of target[key]||[]){const saved=(source[key]||[]).find(x=>x.id===item.id);if(saved)applyNativeRefs(item,saved)}for(const block of target.blocks||[]){const saved=(source.blocks||[]).find(x=>x.id===block.id);if(saved?.content?._assignment)block.content._assignment=saved.content._assignment}}
const chains = {};
function queueWrite(path, fn){ const p = (chains[path] || Promise.resolve()).then(fn); chains[path] = p.catch(()=>{}); return p; }
async function upsert(path, patch, base){
  return queueWrite(path, async () => {
    try { await store.update(path, patch); }
    catch(e){ if(e && e.code==='invalid_argument') await store.set(path, deepMerge(clone(base||{}), patch)); else throw e; }
  });
}
function errMsg(e){
  const c = e && e.code;
  if(c === 'quota_exceeded') return 'Penyimpanan penuh. Hapus data atau file yang tidak dipakai.';
  if(c === 'not_granted' || c === 'revoked') return 'Anda tidak punya izin untuk tindakan ini.';
  if(c === 'too_large' || c === 'payload_too_large') return 'File terlalu besar. Batas unggah 20 MB per file.';
  return e?.message || 'Gagal menyimpan. Periksa koneksi lalu coba lagi.';
}
/* own-document patches (merge, never overwrite what the admin wrote) */
function patchSub(patch){ if(!S.uid){ toast('Masuk ke akun LMS untuk menyimpan progres.'); return Promise.resolve(); } deepMerge(S.mySub, patch); S.exists.sub = true; return upsert('submissions/'+S.uid, patch, S.mySub).catch(e=>toast(errMsg(e))); }
function patchMember(patch){ if(!S.uid){ toast('Masuk ke akun LMS untuk mendaftar.'); return Promise.reject({code:'no_user'}); } deepMerge(S.myMember, patch); return upsert('members/'+S.uid, patch, S.myMember).catch(e=>{ toast(errMsg(e)); throw e; }); }
function patchThread(patch){ if(!S.uid){ toast('Masuk ke akun LMS untuk berdiskusi.'); return Promise.resolve(); } deepMerge(S.myThread, patch); return upsert('threads/'+S.uid, patch, S.myThread).catch(e=>toast(errMsg(e))); }

/* course drafts & other editors autosave */
let saveTimer = null;
function scheduleSave(){ S.dirty = true; setSave('pending'); backupDraft(); clearTimeout(saveTimer); saveTimer = setTimeout(flushSave, 800); }
function flushSave(){
  clearTimeout(saveTimer);
  if(!S.draft || !S.dirty) return Promise.resolve();
  const data = clone(S.draft); data.updatedAt = Date.now(); S.draft.updatedAt = data.updatedAt;
  setSave('saving');
  // Take the version when the queued write runs: an earlier save may still have been in flight.
  return queueWrite('courses/'+data.id, () => { if(S.draft?.id===data.id) applyNativeRefs(data, S.draft); return store.set('courses/'+data.id, data); }).then(saved => { applyNativeRefs(S.draft,saved); S.lastSavedAt = Date.now(); ls.set('tv.backup.'+data.id, null); updateDraftState();
    if(S.draft && S.draft.updatedAt === data.updatedAt){ S.dirty = false; setSave('saved'); }
  }).catch(err => { setSave('error'); updateDraftState(); toast(errMsg(err)); });
}
let qzTimer = null;
function scheduleQuizSave(){ S.qz.dirty = true; setSave('pending'); clearTimeout(qzTimer); qzTimer = setTimeout(flushQuiz, 800); }
function flushQuiz(){
  clearTimeout(qzTimer);
  if(!S.qz.draft || !S.qz.dirty) return Promise.resolve();
  const data = clone(S.qz.draft); data.updatedAt = Date.now(); S.qz.draft.updatedAt = data.updatedAt; setSave('saving');
  return queueWrite('quizzes/'+data.id, () => store.set('quizzes/'+data.id, data)).then(saved=>{ applyNativeRefs(S.qz.draft,saved); if(S.qz.draft && S.qz.draft.updatedAt===data.updatedAt){ S.qz.dirty=false; setSave('saved'); } }).catch(err=>{ setSave('error'); toast(errMsg(err)); });
}
let labTimer = null;
function scheduleLabSave(){ S.lab.dirty = true; setSave('pending'); clearTimeout(labTimer); labTimer = setTimeout(flushLab, 800); }
function flushLab(){
  clearTimeout(labTimer);
  if(!S.lab.draft || !S.lab.dirty) return Promise.resolve();
  const data = clone(S.lab.draft); data.updatedAt = Date.now(); S.lab.draft.updatedAt = data.updatedAt; setSave('saving');
  return queueWrite('labs/'+data.id, () => store.set('labs/'+data.id, data)).then(saved=>{ applyNativeRefs(S.lab.draft,saved); if(S.lab.draft && S.lab.draft.id===data.id && S.lab.draft.updatedAt===data.updatedAt){ S.lab.dirty=false; setSave('saved'); } }).catch(err=>{ setSave('error'); toast(errMsg(err)); });
}

/* ================= Normalise courses ================= */
function normCourse(c){
  (c.modules = c.modules || []).forEach(m => {
    m.id = m.id || 'm-'+rid();
    (m.lessons = m.lessons || []).forEach(l => {
      l.id = l.id || 'l-'+rid();
      if(!Array.isArray(l.blocks)){
        l.blocks = [];
        if(l.type && l.type !== 'quiz'){ const t = l.type === 'reading' ? 'materi' : l.type; if(BT[t]) l.blocks.push({id:'b-'+rid(), type:t, title:BT[t].title, collapsed:false, hidden:false, content:{...(l.content||{})}}); }
        delete l.type; delete l.content;
      }
      l.blocks.forEach(b => { b.id = b.id || 'b-'+rid(); if(!BT[b.type]) b.type = 'materi'; b.content = {...defaults(b.type), ...(b.content||{})};
        if(b.type==='tasklab' && !b.content.labMode) b.content.labMode = b.content.labUrl ? 'link' : 'none'; });
    });
  });
  return c;
}

/* ================= Derived data ================= */
const findCourse = id => S.courses.find(c=>c.id===id);
const findQuiz = id => S.quizzes.find(q=>q.id===id);
const findLab = id => S.labs.find(l=>l.id===id);
const findVoucher = code => S.vouchers.find(v=>v.id===String(code||'').trim().toUpperCase());
function lessonsOf(c, visibleOnly){
  return (c.modules||[]).flatMap((m,mi)=> (visibleOnly && !pubChecked(m)) ? [] :
    (m.lessons||[]).map((l,li)=>({...l, mi, li, pos:`${mi+1}-${li+1}`})).filter(l => !visibleOnly || pubChecked(l)));
}
const blocksOf = c => lessonsOf(c).flatMap(l => (l.blocks||[]));
function findLessonIn(c, id){
  for(let mi=0; mi<(c.modules||[]).length; mi++){ const arr = c.modules[mi].lessons||[]; for(let li=0; li<arr.length; li++) if(arr[li].id===id) return {mi, li, lesson:arr[li]}; }
  return null;
}
function courseCode(c){ return (c.category||'TV').replace(/[^A-Za-z]/g,'').slice(0,3).toUpperCase() + '-' + String([...String(c.id||'')].reduce((a,ch)=>a+ch.charCodeAt(0),0) % 900 + 100); }
const totalMinutes = c => lessonsOf(c, true).reduce((a,l)=>a + (Number(l.duration)||0), 0);
const nameOf = uid => uid===S.uid ? (S.myName || 'Anda') : (S.names[uid] || 'Peserta');

function priceInfo(c){
  if(!c || !c.paid || !(+c.price > 0)) return {free:true, list:0, price:0, sale:false, pct:0};
  const list = +c.price, sp = +c.salePrice;
  const active = sp > 0 && sp < list && (!c.saleEnds || new Date(c.saleEnds+'T23:59:59').getTime() >= Date.now());
  return {free:false, list, price: active ? sp : list, sale:active, pct: active ? Math.round((1 - sp/list)*100) : 0};
}
function priceTag(c, lg){
  const p = priceInfo(c);
  if(p.free) return `<span class="price free ${lg?'lg':''}"><b>Gratis</b></span>`;
  return `<span class="price ${lg?'lg':''}"><b>${rp(p.price)}</b>${p.sale?`<s>${rp(p.list)}</s><span class="off">-${p.pct}%</span>`:''}${usdHint(p.price)}</span>`;
}
function applyVoucher(v, cid, amount){
  if(!v) return {ok:false, why:'Kode tidak ditemukan'};
  if(v.active === false) return {ok:false, why:'Kode nonaktif'};
  if(v.courseId && v.courseId!=='all' && v.courseId!==cid) return {ok:false, why:'Kode untuk kursus lain'};
  if(v.expires && new Date(v.expires+'T23:59:59').getTime() < Date.now()) return {ok:false, why:'Kode kedaluwarsa'};
  if(v.maxUses && (v.used||0) >= v.maxUses) return {ok:false, why:'Kuota kode habis'};
  const amt = v.type==='free' ? 0 : v.type==='percent' ? amount*(1 - Math.min(100,+v.value||0)/100) : Math.max(0, amount - (+v.value||0));
  return {ok:true, amount:Math.round(amt)};
}
function memberDocs(){ return S.canEdit ? S.members : (S.uid ? [{id:S.uid, ...S.myMember}] : []); }
function grantOf(uid){ return uid===S.uid && !S.canEdit ? S.myGrant : (S.grants.find(g=>g.id===uid) || (uid===S.uid ? S.myGrant : null)); }
function memberOf(uid){ return uid===S.uid ? S.myMember : S.members.find(m=>m.id===uid); }
function allOrders(){ return memberDocs().flatMap(m => Object.entries(m.orders||{}).map(([oid,o]) => ({...o, oid, uid:m.id}))).sort((a,b)=>(b.at||0)-(a.at||0)); }
function hasAccess(cid, uid){
  uid = uid || S.uid;
  if(uid===S.uid && S.canEdit) return true;
  const g = grantOf(uid), e = g && g.courses && g.courses[cid];
  if(e && !e.revoked && (!e.until || e.until > Date.now())) return true;
  const c = findCourse(cid); if(!c || !priceInfo(c).free) return false;
  const m = memberOf(uid);
  return Object.values((m && m.orders) || {}).some(o => o.courseId===cid && o.status==='free');
}
function enrollmentsOf(uid){ return S.courses.filter(c => hasAccessFor(c.id, uid)).map(c=>c.id); }
function hasAccessFor(cid, uid){ // admin-side check that ignores the admin's own blanket access
  const g = S.grants.find(x=>x.id===uid), e = g && g.courses && g.courses[cid];
  if(e && !e.revoked) return true;
  const c = findCourse(cid); if(!c || !priceInfo(c).free) return false;
  const m = S.members.find(x=>x.id===uid);
  return Object.values((m && m.orders) || {}).some(o => o.courseId===cid && o.status==='free');
}
function enrolledCount(cid){ return S.members.filter(m => hasAccessFor(cid, m.id)).length; }
function subOf(uid){ return uid===S.uid ? S.mySub : (S.subsAll.find(s=>s.id===uid) || {completed:{}, answers:{}, attempts:[]}); }
const keyOf = (cid, lid, bid) => bid ? `${cid}__${lid}__${bid}` : `${cid}__${lid}`;
const isDoneFor = (sub, cid, lid) => !!((sub.completed||{})[keyOf(cid,lid)]);
const isDone = (cid, lid) => isDoneFor(S.mySub, cid, lid);
function progressFor(c, sub){ const all = lessonsOf(c, true); if(!all.length) return 0; return Math.round(all.filter(l=>isDoneFor(sub, c.id, l.id)).length / all.length * 100); }
const progressOf = c => progressFor(c, S.mySub);
function allAnswers(){ const out=[]; for(const s of S.subsAll) for(const [key,a] of Object.entries(s.answers||{})) if(a && a.type) out.push({...a, key, sid:s.id}); return out.sort((a,b)=>(b.at||0)-(a.at||0)); }
function allAttempts(){ const out=[]; for(const s of S.subsAll) for(const a of (s.attempts||[])) out.push({...a, sid:s.id}); return out; }
function allPosts(){
  const src = S.threads.length ? S.threads : (S.uid ? [{id:S.uid, ...S.myThread}] : []);
  const out = []; for(const t of src) for(const [pid,p] of Object.entries(t.posts||{})) if(p) out.push({...p, pid, uid:t.id});
  return out.sort((a,b)=>(a.at||0)-(b.at||0));
}
function threadsOf(filterFn){
  const posts = allPosts();
  const roots = posts.filter(p => !p.parent && (!p.hidden || S.canEdit) && (!filterFn || filterFn(p)));
  return roots.map(r => ({...r, replies: posts.filter(p => p.parent && p.parent.uid===r.uid && p.parent.pid===r.pid && (!p.hidden || S.canEdit))})).sort((a,b)=>(b.lastAt||b.at)-(a.lastAt||a.at));
}
function resolveKey(k){
  const [cid, lid, bid] = k.split('__');
  const course = (S.draft && S.draft.id===cid) ? S.draft : findCourse(cid);
  const f = course && findLessonIn(course, lid);
  const block = f && (f.lesson.blocks||[]).find(b=>b.id===bid);
  return {course, lesson:f && f.lesson, block, pos: f ? `${f.mi+1}-${f.li+1}` : '', cid, lid, bid};
}
function revenue(){
  const paid = allOrders().filter(o=>o.status==='paid');
  const now = new Date(), mStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
  const total = paid.reduce((a,o)=>a+(+o.final||0),0), month = paid.filter(o=>(o.paidAt||o.at)>=mStart).reduce((a,o)=>a+(+o.final||0),0);
  const days = []; for(let i=29;i>=0;i--){ const d = new Date(now.getFullYear(), now.getMonth(), now.getDate()-i); days.push({d, v:0, n:0}); }
  paid.forEach(o => { const t = o.paidAt||o.at; const idx = days.findIndex((x,i)=> t>=x.d.getTime() && (i===29 || t<days[i+1].d.getTime())); if(idx>=0){ days[idx].v += (+o.final||0); days[idx].n++; } });
  return {total, month, days, buyers:new Set(paid.map(o=>o.uid)).size, count:paid.length};
}

/* ================= UI utilities ================= */
let toastT;
function toast(msg){
  clearTimeout(toastT);
  let el = $('#toast'); if(!el){ el = document.createElement('div'); el.id='toast'; el.className='toast'; el.setAttribute('role','status'); document.body.appendChild(el); }
  el.textContent = msg; el.hidden = false; toastT = setTimeout(()=> el.hidden = true, 3000);
}
function modal(html){ $('#overlay').innerHTML = `<div class="scrim" data-action="close-modal"><div class="modal" role="dialog" aria-modal="true">${html}</div></div>`; }
function closeModal(){ $('#overlay').innerHTML = ''; S.modal = null; }
function setSave(st){
  S.saveState = st; const el = $('#saveState'); if(!el) return;
  el.className = 'save ' + st;
  el.innerHTML = '<i></i>' + ({pending:'Belum tersimpan', saving:'Menyimpan…', saved:'Tersimpan', error:'Gagal menyimpan'}[st]);
}
async function copyText(t){ try { await navigator.clipboard.writeText(t); toast('Disalin.'); } catch(e){ toast('Salin manual: ' + t); } }
async function ensureNames(ids){
  if(!S.user) return; const need = [...new Set(ids)].filter(id => id && id!=='local' && !(id in S.names)); if(!need.length) return;
  need.forEach(id => S.names[id] = '');
  try { const ps = await S.user.profiles(need); need.forEach(id => { S.names[id] = (ps[id] && ps[id].name) || ''; if(ps[id] && ps[id].email) S.emails[id] = ps[id].email; }); } catch(e){}
  applyInvites();
  scheduleRender();
}
function emptyBox(icon, title, text, actions=''){ return `<div class="empty">${ic(icon)}<h3>${title}</h3><p>${text}</p>${actions}</div>`; }

/* ================= Navigation ================= */
function navModel(){
  const w = S.loading ? {waiting:0, pending:0, open:0} : badges();
  if(S.canEdit) return [
    {g:'', items:[{r:'dashboard', l:'Dashboard', i:'dash'}]},
    {g:'Pembelajaran', items:[{r:'kursus', l:'Manajemen Course', i:'book'},{r:'lab',l:'Lab Praktik',i:'terminal'},{r:'roadmap',l:'Roadmap',i:'book'},{r:'home-content',l:'Rekomendasi Kursus',i:'star'},{r:'penilaian', l:'Penilaian', i:'inbox', badge:w.waiting},{r:'sertifikat',l:'Sertifikat',i:'award'}]},
    {g:'Konten & Komunikasi',items:[{r:'konten',l:'Content Hub',i:'book'},{r:'videos',l:'Pilihan Video Home',i:'video'}]},
    {g:'Peserta & Komunitas', items:[{r:permitted('participants')?'peserta':'enrollment', l:'Peserta & Enrollment', i:'users'},{r:'diskusi', l:'Diskusi', i:'chat', badge:w.open}]},
    {g:'Penjualan & Keuangan',items:[{r:'penjualan', l:'Pesanan & Transaksi', i:'cart', badge:w.pending},{r:'keuangan', l:'Laporan Keuangan', i:'chart'}]},
    {g:'Administrasi', items:[{r:'notifikasi',l:'Notifikasi',i:'bell'},{r:'admins',l:'Manajemen Admin',i:'users'},{r:'audit',l:'Audit Log',i:'inbox'},{r:'pengaturan', l:'Pengaturan LMS', i:'gear'},{r:'profil', l:'Profil saya', s:'Profil', i:'users'}]}
  ].map(g=>({...g,items:g.items.filter(x=>!VIEW_MODULE[x.r]||permitted(VIEW_MODULE[x.r]))})).filter(g=>g.items.length);
  const sb = (S.settings||{}).sidebar || {};
  const links = [...((S.settings||{}).ravenUrl ? [{label:'Chat komunitas', url:S.settings.ravenUrl}] : []), ...(((S.settings||{}).sidebarLinks)||[]).filter(x=>x && x.label && x.url)];
  return [{g:'', items:[{r:'dashboard', l:'Beranda', i:'home'},{r:'kursus', l:'Katalog', i:'book'},{r:'belajar', l:'Kursus saya', s:'Belajar', i:'play'},{r:'kuis', l:'Kuis', i:'quiz'},{r:'diskusi', l:'Diskusi', i:'chat'},{r:'sertifikat', l:'Sertifikat', i:'award'},{r:'pesanan', l:'Pesanan saya', s:'Pesanan', i:'cart'},{r:'profil', l:'Profil', i:'users'}].filter(x => x.r==='dashboard' || sb[x.r] !== false)},
    ...(links.length ? [{g:'Tautan', items:links.map(x=>({href:safeUrl(x.url), l:x.label, i:'link'}))}] : [])];
}
function badges(){
  if(!S.canEdit) return {};
  return { waiting: allAnswers().filter(a=>a.status==='submitted').length, pending: allOrders().filter(o=>o.status==='pending').length,
    open: threadsOf().filter(t=>!t.hidden && !t.replies.some(r=>r.staff)).length };
}
function renderNav(){
  const model = navModel(), flat = model.flatMap(g=>g.items);
  $('#nav').innerHTML = model.map(g => (g.g?`<div class="nav-group">${g.g}</div>`:'') + g.items.map(x=> x.href ? `<a href="${esc(x.href)}" target="_blank" rel="noopener">${ic(x.i)}${esc(x.l)}</a>` : `<a href="#${x.r}" class="${S.view===x.r||(x.r==='penilaian'&&S.view==='penilaian-riwayat')?'on':''}">${ic(x.i)}${x.l}${x.badge?`<span class="badge num">${x.badge}</span>`:''}</a>`).join('')).join('');
  const mainTabs = S.canEdit ? ['dashboard','kursus','editor','penjualan'] : flat.filter(x=>x.r).map(x=>x.r).slice(0,4);
  const tabs = mainTabs.map(r => flat.find(x=>x.r===r)).filter(Boolean);
  const inMore = !mainTabs.includes(S.view);
  $('#tabbar').innerHTML = tabs.map(x=>`<a href="#${x.r}" class="${S.view===x.r?'on':''}">${ic(x.i)}${x.s||x.l}</a>`).join('') + `<a href="#${S.view}" data-action="more-menu" class="${inMore?'on':''}">${ic('more')}Lainnya</a>`;
  const modeTxt = S.mode==='db' ? 'Tersimpan di backend LMS' : S.mode==='local' ? 'Mode lokal: data hanya di browser ini' : 'Menghubungkan…';
  $('#railFoot').innerHTML = `<span class="conn ${S.mode==='db'?'live':''}"><i></i>${modeTxt}</span>${S.stale?'<span>Data mungkin belum terbaru.</span>':''}`;
}
function moreMenu(){
  const flat = navModel().flatMap(g=>g.items);
  modal(`<div class="row" style="justify-content:space-between"><h2>Menu</h2><button class="icon-btn" aria-label="Tutup" data-action="close-modal-btn">${ic('x')}</button></div>
    <div class="sheet-list">${flat.map(x=>`<a href="${x.href?esc(x.href):'#'+x.r}" ${x.href?'target="_blank" rel="noopener"':''} data-action="close-modal-btn">${ic(x.i)}${x.l}${x.badge?` <span class="badge num" style="margin-left:auto">${x.badge}</span>`:''}</a>`).join('')}</div>`);
}

/* ================= Render root ================= */
let renderQueued = false;
function scheduleRender(){ if(renderQueued) return; renderQueued = true; requestAnimationFrame(()=>{ renderQueued = false; if(isEditingSensitive()) { renderNav(); return; } render(); }); }
function isEditingSensitive(){
  if(S.view==='sertifikat'&&window.TramaCertificates?.isEditing())return true;
  return window.TramaInsights?.isEditing() || (S.view==='penjualan'&&window.TramaSales?.isEditing()) || (S.view==='keuangan'&&window.TramaFinance?.isEditing()) || (['penilaian','penilaian-riwayat'].includes(S.view)&&window.TramaGrading?.isEditing?.()) || (['admins','permissions'].includes(S.view)&&window.TramaAdmins?.isEditing?.()) || window.TramaWorkspace?.isEditing(S.view) || (['admins','permissions'].includes(S.view)&&window.TramaAccessAdmin?.isEditing()) || (S.view==='home-content'&&window.TramaHomeAdmin?.isEditing()) || (S.view==='roadmap'&&window.TramaRoadmapAdmin?.isEditing()) || (S.view==='editor' && S.draft) || (S.view==='kuis' && S.qz.mode==='edit') || (S.view==='lab' && S.lab.draft) || (S.view==='konten'&&window.TramaAdminExtras?.isEditing()) || (['sertifikat','notifikasi'].includes(S.view)&&window.TramaAdminManagement?.isEditing()) || !!dragState;
}
function render(){
  renderNav();
  const m = $('#main');
  if(S.loading){ m.innerHTML = `<div class="loading"><div class="spinner"></div>Memuat Tramaverse LMS…${S.stale?'<span>Koneksi lambat. Data muncul begitu tersambung.</span>':''}</div>`; return; }
  const a = document.activeElement, focusId = a && a.id && m.contains(a) ? a.id : null;
  let sel = null; try { if(focusId && a.selectionStart!=null) sel = [a.selectionStart, a.selectionEnd]; } catch(e){}
  const scrolls = {}; m.querySelectorAll('.term-body[id]').forEach(t => scrolls[t.id] = t.scrollTop);
  const v = S.view;
  if(S.canEdit&&v==='sertifikat'&&permitted('certificates')&&window.TramaCertificates){m.innerHTML='<div class="wrap"><div id="certificate-console"></div></div>';window.TramaCertificates.mount(document.getElementById('certificate-console'),S);return}
  if(S.canEdit&&VIEW_MODULE[v]&&!permitted(VIEW_MODULE[v])){m.innerHTML='<div class="wrap">'+emptyBox('lock','Akses dibatasi','Menu ini tidak termasuk penugasan akun Anda.')+'</div>';return}
  if(S.canEdit&&v==='dashboard'){m.innerHTML='<div class="wrap"><div id="insights-dashboard"></div></div>';window.TramaInsights.dashboard(document.getElementById('insights-dashboard'),S);return}
  if(S.canEdit&&['peserta','enrollment'].includes(v)){m.innerHTML='<div class="wrap"><div id="insights-participants"></div></div>';window.TramaInsights.participants(document.getElementById('insights-participants'),S,v==='enrollment'?'enrollment':'participants');return}
  if(S.canEdit&&v==='penilaian-riwayat'&&window.TramaGrading){m.innerHTML='<div class="wrap"><div id="grading-history"></div></div>';window.TramaGrading.history(document.getElementById('grading-history'),S);return}
  if(S.canEdit&&v==='penilaian'&&window.TramaGrading){m.innerHTML='<div class="wrap"><div id="grading-board"></div></div>';window.TramaGrading.mount(document.getElementById('grading-board'),S);return}
  if(S.canEdit&&(v==='admins'||v==='permissions')&&window.TramaAdmins){m.innerHTML='<div class="wrap"><div id="admin-roles"></div></div>';window.TramaAdmins.mount(document.getElementById('admin-roles'),S);return}
  if(S.canEdit&&v==='keuangan'){m.innerHTML='<div class="wrap"><div id="finance-report"></div></div>';window.TramaFinance.mount(document.getElementById('finance-report'),S);return}
  if(S.canEdit&&v==='penjualan'){m.innerHTML='<div class="wrap"><div id="sales-console"></div></div>';window.TramaSales.mount(document.getElementById('sales-console'),S);return}
  if(S.canEdit&&v==='videos'){m.innerHTML='<div class="wrap"><div id="workspace-videos"></div></div>';window.TramaWorkspace.videos(document.getElementById('workspace-videos'),S);return}
  if(S.canEdit&&['dashboard','admins','permissions','audit','pricing','videos','enrollment'].includes(v)){m.innerHTML='<div class="wrap"><div id="governance"></div>'+(v==='pricing'?vouchersPanel():'')+'</div>';window.TramaGovernance.mount(document.getElementById('governance'),v,S);return}
  if(!S.canEdit && !S.uid && S.mode==='db' && (S.settings||{}).allowGuest===false){ m.innerHTML = '<div class="wrap">' + emptyBox('lock','Masuk untuk melihat kursus','Akademi ini hanya untuk pengguna yang sudah masuk. Buka tautan ini saat masuk ke akun LMS Anda.') + '</div>'; return; }
  const html = S.canEdit&&v==='home-content' ? window.TramaHomeAdmin.render() : S.canEdit&&v==='roadmap' ? window.TramaRoadmapAdmin.render() : v==='kursus' ? viewCourses() : v==='editor' ? viewEditor() : v==='lab' ? viewLabs() : v==='kuis' ? viewQuiz() :
    v==='peserta' ? viewPeople() : v==='penjualan' ? viewSales() : v==='diskusi' ? viewDiscuss() : (v==='penilaian'||v==='penilaian-riwayat') ? viewGrading() :
    (S.canEdit&&(v==='sertifikat'||v==='notifikasi')) ? window.TramaAdminManagement.render(v) : (v==='konten'||v==='dashboard-peserta') ? window.TramaAdminExtras.render(v) : v==='pengaturan' ? viewSettings() : v==='belajar' ? viewPlayer() : v==='pesanan' ? viewMyOrders() : v==='profil' ? viewProfile() : v==='sertifikat' ? viewCertificates() : (S.canEdit ? viewDashboard() : viewStudentHome());
  m.innerHTML = '<div class="wrap">' + html + '</div>';
  window.TramaWorkspace?.decorate(v,S,m,render,{saveQuiz:scheduleQuizSave,saveLab:scheduleLabSave});
  if(['peserta','dashboard-peserta'].includes(v)){const tabs=document.createElement('nav');tabs.className='tabs';tabs.innerHTML=[['peserta','Data Peserta'],['enrollment','Enrollment & Akses Kelas'],['dashboard-peserta','Aktivitas Peserta']].filter(([r])=>permitted(VIEW_MODULE[r])).map(([r,l])=>'<a class="btn" href="#'+r+'">'+l+'</a>').join('');m.querySelector('.wrap').prepend(tabs)}
  for(const b of m.querySelectorAll('[data-action]')){const action=b.dataset.action,mod=VIEW_MODULE[v];const needed=/^export/.test(action)?'export':/^new-|^add-|^import/.test(action)?'create':/^delete|^del-|^rm-|^remove/.test(action)?'delete':null;if(needed&&mod&&!permitted(mod,needed))b.hidden=true}
  for(const [id,val] of Object.entries(S.keep)){ const el = document.getElementById(id); if(!el) continue; if(el.type==='checkbox') el.checked = val==='1'; else if(el.value !== val) el.value = val; }
  if(focusId){ const el = document.getElementById(focusId); if(el){ el.focus({preventScroll:true}); if(sel) try { el.setSelectionRange(sel[0], sel[1]); } catch(e){} } }
  m.querySelectorAll('.term-body[id]').forEach(t => { t.scrollTop = scrolls[t.id] != null ? scrolls[t.id] : t.scrollHeight; });
  if(v==='editor' || (v==='kuis' && S.qz.mode==='edit') || (v==='lab' && S.lab.draft)) setSave(S.saveState);
  if(v==='kuis') tickTimers();
  if(v==='belajar' && S.previewId && S.previewLesson){ const c = S.courses.find(x=>x.id===S.previewId); const f = c && findLessonIn(c, S.previewLesson); if(f) scheduleDwell(c, {...f.lesson, pos:''}); }
}
const keepVal = id => S.keep[id] || '';
function clearKeep(...ids){ ids.forEach(id => delete S.keep[id]); }

/* ================= Admin dashboard ================= */
function revenueChart(days){
  const W=600, H=170, pad={l:44,r:8,t:10,b:22};
  const max = Math.max(...days.map(d=>d.v), 100000), nice = niceMax(max);
  const bw = (W-pad.l-pad.r)/days.length;
  const y = v => pad.t + (H-pad.t-pad.b) * (1 - v/nice);
  const ticks = [0, nice/2, nice];
  return `<div class="chart-wrap" id="revChart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Pendapatan 30 hari terakhir">
    ${ticks.map(t=>`<line class="grid-l" x1="${pad.l}" x2="${W-pad.r}" y1="${y(t)}" y2="${y(t)}"/><text class="axis-t" x="${pad.l-6}" y="${y(t)+3}" text-anchor="end">${rpShort(t)}</text>`).join('')}
    ${days.map((d,i)=>{ const h = Math.max(0, y(0)-y(d.v)); const x = pad.l + i*bw + 1; const w = Math.max(2,bw-2);
      return `<rect class="bar-rect" x="${x}" y="${y(0)-h}" width="${w}" height="${h}" rx="${Math.min(4,w/2,h/2)}" data-tip="${esc(d.d.toLocaleDateString('id-ID',{day:'numeric',month:'short'})+': '+rp(d.v)+' · '+d.n+' pesanan')}"></rect>
      <rect x="${pad.l+i*bw}" y="${pad.t}" width="${bw}" height="${H-pad.t-pad.b}" fill="transparent" data-tip="${esc(d.d.toLocaleDateString('id-ID',{day:'numeric',month:'short'})+': '+rp(d.v)+' · '+d.n+' pesanan')}"><title>${esc(d.d.toLocaleDateString('id-ID')+': '+rp(d.v))}</title></rect>`; }).join('')}
    ${[0,10,20,29].map(i=>`<text class="axis-t" x="${pad.l+i*bw+bw/2}" y="${H-6}" text-anchor="middle">${days[i].d.toLocaleDateString('id-ID',{day:'numeric',month:'short'})}</text>`).join('')}
  </svg><div class="chart-tip" id="chartTip" hidden></div></div>`;
}
function niceMax(v){ const p = Math.pow(10, Math.floor(Math.log10(v))); const n = v/p; return (n<=1?1:n<=2?2:n<=5?5:10)*p; }

function viewDashboard(){
  const st = adminStats(), rev = revenue();
  const kpi = (v,l,s,cls='') => `<div class="kpi ${cls}"><span class="eyebrow">${l}</span><b>${v}</b><small>${s}</small></div>`;
  const recentOrders = allOrders().slice(0,6);
  const people = [...S.members].filter(m=>m.id!==S.uid).sort((a,b)=>(b.lastSeen||0)-(a.lastSeen||0)).slice(0,6);
  const open = threadsOf().filter(t=>!t.hidden && !t.replies.some(r=>r.staff)).slice(0,5);
  ensureNames([...recentOrders.map(o=>o.uid), ...people.map(p=>p.id), ...open.map(t=>t.uid)]);
  const top = S.courses.map(c => ({c, n:enrolledCount(c.id), rev: allOrders().filter(o=>o.courseId===c.id && o.status==='paid').reduce((a,o)=>a+(+o.final||0),0),
    prog: (()=>{ const us = S.members.filter(m=>hasAccessFor(c.id,m.id)); return us.length ? Math.round(us.reduce((a,m)=>a+progressFor(c, subOf(m.id)),0)/us.length) : 0; })()})).sort((a,b)=>b.rev-a.rev || b.n-a.n).slice(0,5);
  return `
  <div class="head"><div><span class="eyebrow">${esc(S.settings.siteName||'Tramaverse Academy')}</span><h1>Dashboard</h1></div>
    <div class="row"><a class="btn" href="#editor">${ic('terminal')}Task Lab di editor kursus</a><button class="btn" data-action="new-quiz">${ic('quiz')}Kuis baru</button><button class="btn primary" data-action="new-course">${ic('plus')}Kursus baru</button></div></div>
  <section class="panel" style="margin-bottom:20px"><h2>Kelola halaman peserta</h2><div class="row"><a class="btn" href="#dashboard-peserta">Dashboard peserta</a><a class="btn" href="#kursus">Course</a><a class="btn" href="#penjualan">Pembelian</a><a class="btn primary" href="#konten">Blog</a><a class="btn" href="#sertifikat">Sertifikat</a><a class="btn" href="#notifikasi">Notifikasi</a></div></section>
  <div class="kpis auto">
    ${kpi(rp(rev.month),'Pendapatan bulan ini',`Total ${rp(rev.total)}`)}
    ${kpi(st.pending,'Pesanan menunggu','perlu konfirmasi', st.pending?'attn':'')}
    ${kpi(st.people,'Peserta',`${st.active7} aktif 7 hari terakhir`)}
    ${kpi(st.enrolls,'Enroll aktif',`${rev.buyers} pembeli berbayar`)}
    ${kpi(st.courses,'Kursus',`${st.published} terbit · ${st.courses-st.published} draf`)}
    ${kpi(st.waiting + st.open,'Perlu ditanggapi',`${st.waiting} tugas · ${st.open} diskusi`, (st.waiting+st.open)?'attn':'')}
  </div>
  <div class="grid-2">
    <section class="panel">
      <div class="panel-head"><div><h2>Pendapatan 30 hari</h2><span class="muted" style="font-size:.82rem">${rev.count} pesanan lunas · ${rp(rev.days.reduce((a,d)=>a+d.v,0))}</span></div><a class="btn ghost sm" href="#penjualan">Detail penjualan</a></div>
      ${revenueChart(rev.days)}
    </section>
    <section class="panel">
      <div class="panel-head"><h2>Pesanan terbaru</h2><a class="btn ghost sm" href="#penjualan">Semua</a></div>
      ${recentOrders.length ? `<div class="list">${recentOrders.map(o=>`<div class="li"><div class="avatar">${esc(initials(nameOf(o.uid)))}</div><div class="grow"><div class="t">${esc(nameOf(o.uid))}</div><div class="s">${esc(findCourse(o.courseId)?.title||'Kursus dihapus')} · ${ORDER_KIND[o.kind]||''}</div></div><div style="text-align:right"><b class="num" style="font-size:.88rem">${o.status==='free'?'Gratis':rp(o.final ?? o.price)}</b><br><span class="status ${ORDER_STATUS[o.status]?.[1]||'draft'}">${ORDER_STATUS[o.status]?.[0]||o.status}</span></div></div>`).join('')}</div>` : '<p class="muted">Belum ada pesanan. Pesanan dan enroll gratis muncul di sini.</p>'}
    </section>
  </div>
  <section class="panel">
    <div class="panel-head"><h2>Kinerja kursus</h2><a class="btn ghost sm" href="#kursus">Kelola</a></div>
    ${top.length ? `<div class="tbl-wrap" style="border:0"><table><thead><tr><th>Kursus</th><th>Harga</th><th class="num">Peserta</th><th class="num">Pendapatan</th><th>Rata-rata progres</th><th>Status</th></tr></thead><tbody>
      ${top.map(x=>`<tr><td><b>${esc(x.c.title)}</b></td><td>${priceTag(x.c)}</td><td class="num">${x.n}${x.c.maxStudents?` / ${x.c.maxStudents}`:''}</td><td class="num">${rp(x.rev)}</td><td><div class="row" style="flex-wrap:nowrap"><div class="minibar" style="flex:1"><span style="width:${x.prog}%"></span></div><span class="num muted">${x.prog}%</span></div></td><td><span class="status ${x.c.status==='published'?'pub':'draft'}">${x.c.status==='published'?'Terbit':'Draf'}</span></td></tr>`).join('')}
    </tbody></table></div>` : emptyCourses()}
  </section>
  <div class="grid-3">
    <section class="panel">
      <div class="panel-head"><h2>Peserta aktif</h2><a class="btn ghost sm" href="#peserta">Semua</a></div>
      ${people.length ? `<div class="list">${people.map(p=>`<div class="li" data-action="person" data-id="${esc(p.id)}" style="cursor:pointer"><div class="avatar">${esc(initials(nameOf(p.id)))}</div><div class="grow"><div class="t">${esc(nameOf(p.id))}</div><div class="s">${enrollmentsOf(p.id).length} kursus · ${fmtAgo(p.lastSeen)}</div></div></div>`).join('')}</div>` : '<p class="muted">Peserta terdeteksi otomatis begitu mereka membuka halaman ini.</p>'}
    </section>
    <section class="panel">
      <div class="panel-head"><h2>Diskusi belum dijawab</h2><a class="btn ghost sm" href="#diskusi">Buka</a></div>
      ${open.length ? `<div class="list">${open.map(t=>`<div class="li"><div class="grow"><div class="t">${esc(t.text.slice(0,80))}</div><div class="s">${esc(nameOf(t.uid))} · ${esc(findCourse(t.courseId)?.title||'')}</div></div></div>`).join('')}</div>` : '<p class="muted">Semua pertanyaan sudah dijawab.</p>'}
    </section>
    <section class="panel">
      <div class="panel-head"><h2>Isi lesson</h2><span class="muted num">${st.blocks} blok</span></div>
      <div class="mix">${BT_ORDER.filter(t=>st.byType[t]).map(t=>`<span class="t-${t}" style="width:${st.byType[t]/(st.blocks||1)*100}%"></span>`).join('')}</div>
      <div class="legend">${BT_ORDER.map(t=>`<div class="t-${t}"><i></i>${BT[t].label}<b>${st.byType[t]}</b></div>`).join('')}</div>
      <div class="row muted" style="font-size:.82rem">${S.labs.length} lab · ${S.quizzes.length} kuis</div>
    </section>
  </div>`;
}
function adminStats(){
  const blocks = S.courses.flatMap(blocksOf);
  const byType = Object.fromEntries(BT_ORDER.map(t=>[t,0])); blocks.forEach(b => byType[b.type] = (byType[b.type]||0)+1);
  const others = S.members.filter(m=>m.id!==S.uid);
  const b = badges();
  return { courses:S.courses.length, published:S.courses.filter(c=>c.status==='published').length, blocks:blocks.length, byType,
    people:others.length, active7:others.filter(m=>(m.lastSeen||0) > Date.now()-7*864e5).length,
    enrolls: others.reduce((a,m)=>a+enrollmentsOf(m.id).length,0), pending:b.pending, waiting:b.waiting, open:b.open };
}

/* ================= Student home ================= */
function viewStudentHome(){
  const mine = S.courses.filter(c => c.status==='published' && hasAccess(c.id));
  const pend = allOrders().filter(o=>o.status==='pending');
  const recs = S.courses.filter(c => c.status==='published' && !hasAccess(c.id)).slice(0,3);
  return `<div class="head"><div><span class="eyebrow">${esc(S.settings.siteName||'Tramaverse Academy')}</span><h1>Halo${S.myName?', '+esc(S.myName.split(' ')[0]):''}!</h1></div></div>
  ${S.settings.announcement?`<div class="banner">${ic('bell')}<span>${esc(S.settings.announcement)}</span></div>`:''}
  ${pend.length?`<div class="banner">${ic('cart')}<span>${pend.length} pesanan menunggu konfirmasi pembayaran.</span><a class="btn sm" style="margin-left:auto" href="#pesanan">Lihat</a></div>`:''}
  <section class="panel"><div class="panel-head"><h2>Lanjutkan belajar</h2><a class="btn ghost sm" href="#belajar">Semua</a></div>
    ${mine.length?`<div class="list">${mine.map(c=>`<div class="li"><div class="swatch" style="background:${esc(c.color||COLORS[0])}">${esc((c.category||'TV').slice(0,2).toUpperCase())}</div><div class="grow"><div class="t">${esc(c.title)}</div><div class="progress" style="margin-top:6px"><span style="width:${progressOf(c)}%"></span></div></div><span class="num muted">${progressOf(c)}%</span><button class="btn sm primary" data-action="preview-course" data-id="${esc(c.id)}">${ic('play')}Buka</button></div>`).join('')}</div>`:emptyBox('book','Belum ikut kursus','Pilih kursus di katalog untuk mulai belajar.','<a class="btn primary" href="#kursus">Lihat katalog</a>')}
  </section>
  ${(()=>{ const bs = badgesFor(S.uid); return (S.settings.badges||[]).length ? `<section class="panel"><div class="panel-head"><h2>Lencana saya</h2><span class="muted num">${bs.length} / ${(S.settings.badges||[]).length}</span></div><div class="pill-row">${(S.settings.badges||[]).map(b=>bs.some(x=>x.id===b.id)?badgeChip(b):`<span class="chip" style="opacity:.45" title="${esc(b.desc||'')}">${ic('lock')}${esc(b.name)}</span>`).join('')}</div></section>` : ''; })()}
  ${(()=>{ if(S.settings.notifyBatches!=='inapp') return ''; const up = upcomingLive(); return up.length ? `<section class="panel"><div class="panel-head"><h2>Jadwal live mendatang</h2></div><div class="list">${up.map(x=>`<div class="li">${ic('live')}<div class="grow"><div class="t">${esc(x.b.title||'Sesi live')}</div><div class="s">${esc(x.c.title)} · ${esc(fmtDT(x.b.content.datetime))}</div></div><button class="btn sm" data-action="preview-course" data-id="${esc(x.c.id)}">Buka</button></div>`).join('')}</div></section>` : ''; })()}
  ${(()=>{ if(S.settings.notifyCourses!=='inapp') return ''; const fresh = S.courses.filter(c=>c.status==='published' && (c.publishedAt||0) > Date.now()-14*864e5 && !hasAccess(c.id)); return fresh.length ? `<section class="panel"><div class="panel-head"><h2>Baru terbit</h2></div><div class="cards">${fresh.map(courseCard).join('')}</div></section>` : ''; })()}
  ${recs.length?`<section class="panel"><div class="panel-head"><h2>Rekomendasi</h2></div><div class="cards">${recs.map(courseCard).join('')}</div></section>`:''}
  ${contactLine()}`;
}

/* ================= Courses (catalog) ================= */
function emptyCourses(){
  return emptyBox('book','Belum ada kursus','Buat kursus, tambahkan modul dan lesson, lalu isi tiap lesson dengan blok materi, video, gambar, mini task, dan lab.',
    S.canEdit?`<div class="row" style="justify-content:center"><button class="btn primary" data-action="new-course">${ic('plus')}Buat kursus</button><button class="btn" data-action="import">${ic('upload')}Impor JSON</button></div>`:'');
}
function coverHTML(c, inner){ return `<div class="cover" style="background:${esc(c.color||COLORS[0])}">${c.coverUrl?`<img src="${esc(c.coverUrl)}" alt="">`:''}${inner}</div>`; }
function courseCard(c){
  const k = `del-${c.id}`, mins = totalMinutes(c);
  return `<article class="card">
    ${coverHTML(c, `<span class="code">${esc(courseCode(c))}</span>${priceInfo(c).sale?`<span class="status fail" style="background:#fff">Diskon ${priceInfo(c).pct}%</span>`:''}`)}
    <div class="card-body">
      <h3>${esc(c.title||'Tanpa judul')}</h3>
      <p>${esc(c.description||'Belum ada deskripsi.')}</p>
      <div class="meta"><span>${esc(c.level||'Pemula')}</span><span class="num">${lessonsOf(c,!S.canEdit).length} lesson</span>${mins?`<span class="num">± ${mins} mnt</span>`:''}${S.canEdit?`<span class="num">${enrolledCount(c.id)} peserta</span>`:''}</div>
      ${priceTag(c)}
    </div>
    <div class="card-foot">
      ${S.canEdit?`<label class="pubchk" title="Centang untuk menerbitkan"><input type="checkbox" data-pub-course="${esc(c.id)}" ${c.status==='published'?'checked':''}> Terbit</label>
      <button class="btn sm" data-action="open-course" data-id="${esc(c.id)}">${ic('edit')}Edit</button>
      <button class="icon-btn" title="Pratinjau" aria-label="Pratinjau" data-action="preview-course" data-id="${esc(c.id)}">${ic('eye')}</button>
      <button class="icon-btn" title="Duplikat" aria-label="Duplikat kursus" data-action="dup-course" data-id="${esc(c.id)}">${ic('copy')}</button>
      <button class="icon-btn danger ${S.armed===k?'armed':''}" title="${S.armed===k?'Klik lagi untuk menghapus':'Hapus'}" aria-label="Hapus kursus" data-action="del-course" data-id="${esc(c.id)}">${ic('trash')}</button>`
      : `<button class="btn sm ${hasAccess(c.id)?'primary':''}" data-action="preview-course" data-id="${esc(c.id)}">${hasAccess(c.id)?ic('play')+'Lanjutkan':ic('eye')+'Lihat kursus'}</button>`}
    </div></article>`;
}
function viewCourses(){
  let list = S.courses.filter(c => S.canEdit || c.status==='published');
  if(S.filter!=='all') list = list.filter(c => (c.status||'draft')===S.filter);
  if(S.q) list = list.filter(c => (c.title+' '+(c.category||'')+' '+(c.description||'')+' '+(c.tags||'')).toLowerCase().includes(S.q.toLowerCase()));
  const cats = [...new Set([...(S.settings.categories||[]), ...S.courses.filter(c=>S.canEdit||c.status==='published').map(c=>c.category).filter(Boolean)])];
  if(S.cat) list = list.filter(c => (c.category||'')===S.cat);
  list.sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0));
  return `
  <div class="head"><div><span class="eyebrow">${S.canEdit?'Kelola':'Katalog'}</span><h1>${S.canEdit?'Manajemen Course':'Kursus'}</h1></div>
    ${S.canEdit?`<div class="row"><button class="btn" data-action="export-all">${ic('download')}Ekspor</button><button class="btn" data-action="import">${ic('upload')}Impor</button><button class="btn primary" data-action="new-course">${ic('plus')}Kursus baru</button></div>`:''}</div>
  <div class="toolbar">
    <label class="search">${ic('search')}<input id="q" type="search" placeholder="Cari judul, kategori, tag" value="${esc(S.q)}" aria-label="Cari kursus"></label>
    ${S.canEdit?`<div class="seg" role="group" aria-label="Filter status">${[['all','Semua'],['published','Terbit'],['draft','Draf']].map(([k,l])=>`<button data-action="filter" data-v="${k}" class="${S.filter===k?'on':''}">${l}</button>`).join('')}</div>`:''}
  </div>
  <label class="field">Kategori kelas<select class="inp" data-course-category-filter><option value="">Semua kategori</option>${cats.map(c=>`<option value="${esc(c)}" ${S.cat===c?'selected':''}>${esc(c)}</option>`).join('')}</select></label>
  ${!S.courses.length ? emptyCourses() : !list.length ? emptyBox('search','Tidak ada yang cocok','Ubah kata kunci atau filter.') : `<div class="cards">${list.map(courseCard).join('')}</div>`}`;
}

/* ================= Course editor ================= */
function viewEditor(){
  if(!S.draft){ const c = S.editId && findCourse(S.editId); if(c) S.draft = normCourse(clone(c)); }
  if(!S.draft){
    return `<div class="head"><div><span class="eyebrow">Editor kursus</span><h1>Pilih kursus</h1></div><button class="btn primary" data-action="new-course">${ic('plus')}Kursus baru</button></div>
    ${S.courses.length ? `<section class="panel"><div class="list">${S.courses.map(c=>`<div class="li"><div class="swatch" style="background:${esc(c.color||COLORS[0])}">${esc((c.category||'TV').slice(0,2).toUpperCase())}</div><div class="grow"><div class="t">${esc(c.title)}</div><div class="s">${lessonsOf(c).length} lesson</div></div><button class="btn sm" data-action="open-course" data-id="${esc(c.id)}">${ic('edit')}Edit</button></div>`).join('')}</div></section>` : emptyCourses()}`;
  }
  const d = S.draft;
  const tabs = [['outline','Modul & lesson'],['info','Info & gambar'],['harga','Harga & pendaftaran'],['setelan','Pengaturan']];
  return `
  <div class="ed-top">
    <div class="titlebox"><span class="eyebrow">Editor kursus · <span class="mono">/lms/courses/${esc(d.slug||d.id)}</span></span><h1>${esc(d.title||'Kursus tanpa judul')}</h1></div>
    <span id="saveState" class="save"><i></i></span>
    <div class="row">
      <label class="pubchk" style="font-size:.88rem"><input type="checkbox" id="pubToggle" ${d.status==='published'?'checked':''}> Terbit</label>
      <button class="btn" data-action="preview-course" data-id="${esc(d.id)}">${ic('eye')}Pratinjau</button>
      ${d._native_name?`<button class="btn" data-action="student-preview" data-id="${esc(d.id)}">${ic('eye')}Lihat halaman peserta</button>`:''}
      <button class="btn" data-action="export-course" title="Ekspor JSON">${ic('download')}<span class="hide-sm">Ekspor</span></button>
    </div>
  </div>
  <div class="tabs" role="tablist">${tabs.map(([k,l])=>`<button role="tab" data-action="ed-tab" data-v="${k}" class="${S.editTab===k?'on':''}">${l}</button>`).join('')}</div>
  ${S.editTab==='info' ? courseInfo(d) : S.editTab==='harga' ? coursePricing(d) : S.editTab==='setelan' ? courseOptions(d) : `
  ${S.backupOffer ? `<div class="backup-offer" role="alert">${ic('upload')}<span><b>Ada draf lokal yang belum tersimpan</b> (${esc(new Date(S.backupOffer.at).toLocaleString('id-ID'))}). Pulihkan untuk melanjutkan editan terakhir.</span><button class="btn sm primary" data-action="backup-restore">Pulihkan draf</button><button class="btn sm ghost" data-action="backup-drop">Abaikan</button></div>` : ''}
  <div class="ed-grid ${S.editLesson?'has-lesson':''} ${S.outlineMin?'outline-min':''}" id="edGrid">
    <div class="outline" id="outline">${outlineHTML()}</div>
    <div class="lesson-panel" id="lessonPanel">${lessonPanelHTML()}</div>
  </div>`}`;
}
const F = (id, label, inner, hint='') => `<div class="field"><label for="${id}">${label}</label>${inner}${hint?`<span class="hint">${hint}</span>`:''}</div>`;
const CI = (bind, ph='', extra='') => `<input class="inp" id="c-${bind}" data-root="course" data-bind="${bind}" value="${esc(getPath(S.draft,bind)??'')}" placeholder="${esc(ph)}" ${extra}>`;
const CT = (bind, ph='') => window.TramaRichEditor.render('c-'+bind,'',getPath(S.draft,bind)??'',`data-root="course" data-bind="${bind}"`);
const CB = (bind, label, hint='') => `<label class="toggle" style="align-items:flex-start"><input type="checkbox" data-root="course" data-bind="${bind}" ${getPath(S.draft,bind)?'checked':''}><span>${label}${hint?`<br><span class="muted" style="font-size:.78rem">${hint}</span>`:''}</span></label>`;
function courseInfo(d){
  const up = S.uploading['cover-'+d.id];
  return `<div class="grid-2">
  <section class="panel">
    <div class="f2">${F('c-title','Judul kursus',CI('title','Keamanan Siber Dasar'))}${F('c-slug','Slug URL',CI('slug','keamanan-siber-dasar','style="font-family:var(--f-mono)"'),'Dipakai di /lms/courses/&lt;slug&gt;')}</div>
    <div class="f3">${F('c-category','Kategori',CI('category','Cyber Security','list="catlist"') + `<datalist id="catlist">${(S.settings.categories||[]).map(c=>`<option value="${esc(c)}"></option>`).join('')}</datalist>`, (S.settings.categories||[]).length?'':'Atur daftar kategori di Pengaturan → Kategori')}
      ${F('c-level','Level',`<select class="inp" id="c-level" data-root="course" data-bind="level">${LEVELS.map(l=>`<option ${d.level===l?'selected':''}>${l}</option>`).join('')}</select>`)}
      ${F('c-language','Bahasa',CI('language','Indonesia'))}</div>
    <div class="f2">${F('c-instructor','Instruktur',CI('instructor','Nama pengajar'))}${F('c-tags','Tag',CI('tags','linux, nmap, jaringan'),'Pisahkan dengan koma')}</div>
    ${F('c-description','Deskripsi singkat',CT('description','Apa yang dipelajari peserta di kursus ini?'))}
    ${F('c-outcomes','Capaian belajar',CT('outcomes','- Memahami triad CIA\n- Melakukan scanning port dengan Nmap'))}
    <div class="f2">${F('c-requirements','Prasyarat',CT('requirements','- Laptop dengan RAM 8 GB\n- Paham dasar penggunaan terminal'))}${F('c-audience','Untuk siapa',CT('audience','- Mahasiswa IT\n- Admin jaringan pemula'))}</div>
    ${F('c-introVideo','Video perkenalan (opsional)',CI('introVideo','https://youtu.be/…','type="url"'))}
  </section>
  <section class="panel">
    <h3>Gambar sampul</h3>
    ${up ? `<div class="filebox"><div class="grow"><div class="t">${esc(up.name)}</div><div class="muted" style="font-size:.78rem">Mengunggah…</div></div></div>`
      : d.coverUrl ? `<img class="thumb" src="${esc(d.coverUrl)}" alt="Sampul kursus"><div class="row"><button class="btn sm" data-action="cover-pick">${ic('image')}Ganti gambar</button><button class="btn sm danger" data-action="cover-clear">${ic('x')}Hapus</button></div>`
      : `<div class="drop" data-action="cover-pick" data-drop-cover="1" role="button" tabindex="0">${ic('image')}<b>Unggah gambar sampul</b><span>JPG, PNG, WebP, atau GIF. Rasio 16:9 terlihat paling baik.</span></div>`}
    <div class="field"><span class="lbl">Warna cadangan</span><div class="swatches">${COLORS.map(c=>`<button style="background:${c}" class="${d.color===c?'on':''}" data-action="set-color" data-v="${c}" aria-label="Warna ${c}"></button>`).join('')}</div><span class="hint">Dipakai bila belum ada gambar, dan untuk kartu kursus.</span></div>
    <div class="card" style="max-width:320px">${coverHTML(d, `<span class="code">${esc(courseCode(d))}</span>`)}<div class="card-body"><b>${esc(d.title)}</b>${priceTag(d)}</div></div>
  </section></div>`;
}
function coursePricing(d){
  const p = priceInfo(d);
  return `<div class="grid-2">
  <section class="panel">
    <h3>Harga</h3>
    <div class="radio-cards"><label><input type="radio" name="paid" value="0" data-root="course" data-bind="paid" data-bool data-rerender-all ${!d.paid?'checked':''}><span><b>Gratis</b><br><span class="muted">Peserta langsung enroll</span></span></label>
      <label><input type="radio" name="paid" value="1" data-root="course" data-bind="paid" data-bool data-rerender-all ${d.paid?'checked':''}><span><b>Berbayar</b><br><span class="muted">Transfer lalu dikonfirmasi admin</span></span></label></div>
    ${d.paid ? `<div class="f2">${F('c-price','Harga normal (Rp)',CI('price','499000','type="number" min="0" data-num inputmode="numeric"'))}${F('c-salePrice','Harga diskon (Rp)',CI('salePrice','299000','type="number" min="0" data-num inputmode="numeric"'),'Kosongkan bila tidak ada diskon. Harga normal tampil dicoret.')}</div>
      <div class="f2">${F('c-saleEnds','Diskon berakhir',CI('saleEnds','','type="date"'),'Kosongkan bila tanpa batas waktu')}
        <div class="field"><span class="lbl">Tampilan harga</span><div style="padding-top:6px">${priceTag(d, true)}</div>${p.sale?`<span class="hint">Hemat ${rp(p.list-p.price)}</span>`:''}</div></div>
      ${CB('allowGift','Bisa dibeli sebagai hadiah','Pembeli mendapat kode hadiah untuk diberikan ke orang lain.')}` : '<div class="note">Kursus gratis: tombol “Ikuti gratis” langsung memberi akses.</div>'}
  </section>
  <section class="panel">
    <h3>Pendaftaran</h3>
    ${CB('enrollOpen','Pendaftaran dibuka','Matikan untuk menutup pendaftaran baru. Peserta lama tetap punya akses.')}
    <div class="f2">${F('c-maxStudents','Kuota peserta',CI('maxStudents','Tanpa batas','type="number" min="0" data-num'),`Terisi ${enrolledCount(d.id)}`)}${F('c-accessDays','Masa akses (hari)',CI('accessDays','Selamanya','type="number" min="0" data-num'),'Dihitung sejak pembayaran dikonfirmasi')}</div>
    <div class="f2">${F('c-startDate','Kelas mulai',CI('startDate','','type="date"'))}${F('c-endDate','Kelas berakhir',CI('endDate','','type="date"'))}</div>
  </section></div>`;
}
function courseOptions(d){
  return `<section class="panel" style="max-width:860px">
    <h3>Belajar</h3>
    ${CB('sequential','Wajib berurutan','Peserta harus menyelesaikan lesson sebelumnya sebelum membuka lesson berikutnya.')}
    ${CB('discussion','Aktifkan diskusi per lesson','Peserta bisa bertanya di bawah setiap lesson; pengajar membalas dari menu Diskusi.')}
    ${CB('allowRetake','Izinkan ulangi kursus','Tombol “Ulangi kursus” muncul setelah semua lesson selesai. Riwayat nilai tetap tersimpan.')}
    ${CB('certificate','Sertifikat penyelesaian','Sertifikat otomatis diterbitkan saat peserta menyelesaikan course 100%. Nama dan tanggal mengikuti data peserta.')}
    ${CB('showProgress','Tampilkan progres ke peserta','Bilah progres di samping daftar lesson.')}
    <div class="row" style="justify-content:space-between;border-top:1px solid var(--line);padding-top:14px">
      <span class="muted mono" style="font-size:.76rem">ID ${esc(d.id)} · dibuat ${fmtDate(d.createdAt)}</span>
      <button class="btn danger ${S.armed==='del-'+d.id?'armed':''}" data-action="del-course" data-id="${esc(d.id)}">${ic('trash')}${S.armed==='del-'+d.id?'Klik lagi untuk menghapus':'Hapus kursus'}</button>
    </div>
  </section>`;
}
function outlineHTML(){
  const d = S.draft, mods = d.modules||[];
  if(S.outlineMin) return `<div class="outline-rail"><button class="icon-btn" data-action="outline-toggle" title="Tampilkan daftar modul" aria-label="Tampilkan daftar modul & lesson" aria-expanded="false">${ic('list')}</button>${mods.map((m,mi)=>`<button class="rail-mod ${(m.lessons||[]).some(l=>l.id===S.editLesson)?'on':''}" data-action="rail-mod" data-mi="${mi}" title="M${mi+1} · ${esc(m.title||'Tanpa judul')} (${(m.lessons||[]).length} lesson)">M${mi+1}<small>${(m.lessons||[]).length}</small></button>`).join('')}</div>`;
  const total = mods.reduce((n,m)=>n+(m.lessons||[]).length,0);
  return `<div class="outline-top">
      <div class="outline-sum"><div class="row" style="justify-content:space-between;gap:6px"><b>${mods.length} modul · ${total} lesson</b><button class="icon-btn" data-action="outline-toggle" title="Perkecil daftar agar editor lebih lebar" aria-label="Perkecil daftar modul" aria-expanded="true">${ic('back')}</button></div><span class="muted">Seret ${ic('grip').replace('<svg','<svg style="width:12px;height:12px;vertical-align:-1px"')} untuk memindah. Centang = terbit.</span></div>
      <label class="outline-search">${ic('search')}<input type="search" id="outline-q" data-outline-filter placeholder="Cari lesson…" aria-label="Cari lesson" value="${esc(S.outlineQ||'')}"></label>
      <div class="row" style="gap:6px"><button class="btn sm ghost" data-action="mods-fold" data-v="open">Buka semua</button><button class="btn sm ghost" data-action="mods-fold" data-v="close">Tutup semua</button></div>
    </div>` + mods.map((m,mi)=>{
    const lessons = m.lessons||[], hasOpen = lessons.some(l=>l.id===S.editLesson), folded = S.open['mod:'+(m.id||mi)]===false && !hasOpen && !S.outlineQ;
    const count = t => lessons.reduce((n,l)=>n+(l.blocks||[]).filter(b=>b.type===t).length,0);
    const chips = [['materi','Materi'],['video','Video'],['minitask','Mini Task'],['tasklab','Lab']].map(([t,lbl])=>[count(t),lbl,t]).filter(x=>x[0]).map(([n,lbl,t])=>`<span class="mod-chip t-${t}">${n} ${lbl}</span>`).join('');
    return `
    <div class="mod ${pubChecked(m)?'':'unpub'} ${folded?'folded':''}" data-mi="${mi}">
      <div class="mod-head"><span class="grip" data-drag="module" data-mi="${mi}" title="Seret untuk memindah modul" aria-label="Pindahkan modul">${ic('grip')}</span>
        <button class="icon-btn mod-fold" data-action="mod-fold" data-key="${esc(m.id||mi)}" aria-expanded="${!folded}" aria-label="${folded?'Buka':'Tutup'} daftar lesson modul ${mi+1}" title="${folded?'Tampilkan':'Sembunyikan'} lesson" style="transform:rotate(${folded?180:0}deg)">${ic('chev')}</button>
        <span class="mono">M${mi+1}</span>
        <textarea class="mod-title" rows="1" data-root="module" data-mi="${mi}" data-bind="title" id="mod-title-${mi}" placeholder="Judul modul" aria-label="Judul modul ${mi+1}" title="${esc(m.title)}">${esc(m.title)}</textarea>
        <button class="icon-btn" data-action="add-lesson" data-mi="${mi}" title="Tambah lesson ke modul ini" aria-label="Tambah lesson ke modul ${mi+1}">${ic('plus')}</button>
        <label class="pubchk" title="Terbitkan modul" style="font-size:0"><input type="checkbox" data-pub-mod="${mi}" ${pubChecked(m)?'checked':''} aria-label="Terbitkan modul"></label>
        <button class="icon-btn danger ${S.armed==='mod-'+mi?'armed':''}" title="${S.armed==='mod-'+mi?'Klik lagi untuk menghapus modul':'Hapus modul'}" aria-label="Hapus modul" data-action="del-mod" data-mi="${mi}">${ic('trash')}</button>
      </div>
      <div class="mod-meta"><span class="mod-count">${lessons.length} lesson</span>${chips}</div>
      ${folded ? '' : lessons.map((l,li)=>`
        <div class="les ${S.editLesson===l.id?'on':''} ${pubChecked(l)?'':'unpub'} ${S.outlineQ&&!((l.title||'')+' '+(mi+1)+'-'+(li+1)).toLowerCase().includes(S.outlineQ.toLowerCase())?'filtered':''}" data-action="pick-lesson" data-id="${esc(l.id)}" data-lid="${esc(l.id)}" data-search="${esc(((l.title||'')+' '+(mi+1)+'-'+(li+1)).toLowerCase())}" tabindex="0" role="button">
          <span class="grip" data-drag="lesson" data-id="${esc(l.id)}" title="Seret untuk memindah lesson" aria-label="Pindahkan lesson">${ic('grip')}</span>
          <span class="lid">${mi+1}-${li+1}</span>
          <span class="lmain"><span class="ln ${l.title?'':'untitled'}" data-lesson-label="${esc(l.id)}">${esc(l.title||'Tanpa judul')}</span>
            <span class="dots">${(l.blocks||[]).map(b=>`<span class="t-${esc(b.type)}" title="${esc(b.title||BT[b.type].label)}">${ic(b.type==='tasklab'&&b.content?.labMode==='library'?'terminal':b.type)}</span>`).join('')||'<span class="muted" style="width:auto;background:none;font-size:.72rem">kosong</span>'}</span></span>
          <label class="pubchk" title="Terbitkan lesson"><input type="checkbox" data-pub-les="${esc(l.id)}" ${pubChecked(l)?'checked':''} aria-label="Terbitkan lesson"></label>
        </div>`).join('')}
      ${folded ? '' : `<div class="add-row"><button class="btn sm" data-action="add-lesson" data-mi="${mi}">${ic('plus')}Tambah lesson ke M${mi+1}</button></div>`}
    </div>`; }).join('') + `<button class="btn" style="justify-content:center;border-style:dashed" data-action="add-mod">${ic('plus')}Tambah modul</button>`;
}
function lessonPanelHTML(){
  const d = S.draft, f = S.editLesson && findLessonIn(d, S.editLesson);
  if(!f){ const n = lessonsOf(d).length;
    return emptyBox('edit', n?'Pilih lesson untuk diedit':'Tambahkan lesson pertama', n?'Klik salah satu lesson di daftar modul.':'Klik “Tambah lesson”, lalu isi dengan blok Materi, Video, Gambar, Mini Task, Lab Task, Lampiran, atau Sesi Live.'); }
  const l = f.lesson, blocks = l.blocks || (l.blocks = []);
  return `
  <section class="panel">
    <div class="lp-head">
      <button class="btn sm ghost back-btn" data-action="back-outline">${ic('back')}Daftar lesson</button>
      <span class="lid">Lesson ${f.mi+1}-${f.li+1}</span>${pubChecked(l)?'':'<span class="status draft">Belum terbit</span>'}
      <span style="flex:1"></span>
      <span class="draft-state" id="draftState" aria-live="polite">${draftStateText()}</span>
      <button class="btn sm" data-action="save-draft" title="Simpan perubahan lesson sekarang. Lesson yang belum dicentang Terbit tetap tersembunyi dari peserta.">${ic('check')}<span class="hide-sm">Simpan draf</span></button>
      <button class="btn sm" data-action="preview-lesson" data-id="${esc(l.id)}">${ic('eye')}<span class="hide-sm">Lihat sebagai siswa</span></button>
      <button class="icon-btn" title="Duplikat lesson" aria-label="Duplikat lesson" data-action="dup-lesson" data-id="${esc(l.id)}">${ic('copy')}</button>
      <button class="btn sm danger ${S.armed==='les-'+l.id?'armed':''}" data-action="del-lesson" data-id="${esc(l.id)}">${ic('trash')}${S.armed==='les-'+l.id?'Yakin hapus?':'Hapus'}</button>
    </div>
    <div class="field"><label for="l-title">Judul lesson</label><input class="inp" id="l-title" style="font-size:1.05rem;font-weight:600" data-root="lesson" data-bind="title" value="${esc(l.title)}" placeholder="Contoh: Mengenal Cyber Security"></div>
    <div class="f3">
      <div class="field"><label for="l-dur">Durasi (menit)</label><input class="inp num" id="l-dur" type="number" min="0" data-root="lesson" data-bind="duration" data-num value="${esc(l.duration??'')}" placeholder="20"></div>
      <div class="field"><label for="l-mod">Modul</label><select class="inp" id="l-mod" data-action-change="move-to-mod">${(d.modules||[]).map((m,i)=>`<option value="${i}" ${i===f.mi?'selected':''}>M${i+1} · ${esc(m.title||'Tanpa judul')}</option>`).join('')}</select></div>
      <div class="field"><span class="lbl">Akses</span><div class="row" style="padding-top:6px"><label class="toggle"><input type="checkbox" data-root="lesson" data-bind="free" ${l.free?'checked':''}> Preview gratis</label><label class="toggle"><input type="checkbox" data-pub-les="${esc(l.id)}" ${pubChecked(l)?'checked':''}> Terbit</label></div></div>
    </div>
  </section>
  ${blocks.map((b,bi)=>blockEditorHTML(b,bi,blocks.length)).join('')}
  <section class="panel" style="gap:10px">
    <div class="panel-head"><h3>Tambah blok ke lesson ini</h3><span class="muted" style="font-size:.8rem">Tiap blok tampil sebagai bar yang bisa dibuka-tutup</span></div>
    <div class="typepick">${BT_ORDER.map(t=>`<button class="t-${t}" data-action="add-block" data-type="${t}"><span class="tico">${ic(t)}</span><span>${BT[t].label}<small>${BT[t].desc}</small></span></button>`).join('')}</div>
  </section>`;
}
function blockEditorHTML(b, bi, n){
  const armed = S.armed==='blk-'+b.id, edOpen = S.open['ed:'+b.id] !== false;
  return `<section class="blk-ed ${b.hidden?'blk is-hidden':'blk'}" id="blk-${esc(b.id)}">
    <div class="bar" style="cursor:default">
      <span class="tag">${ic(b.type)}${BT[b.type].label}</span>
      <input data-root="block" data-bid="${esc(b.id)}" data-bind="title" id="bt-${esc(b.id)}" value="${esc(b.title)}" placeholder="${esc(BT[b.type].title)}" aria-label="Judul bar">
      <button class="icon-btn" title="Naik" aria-label="Blok naik" data-action="blk-up" data-bid="${esc(b.id)}" ${bi===0?'disabled':''}>${ic('up')}</button>
      <button class="icon-btn" title="Turun" aria-label="Blok turun" data-action="blk-down" data-bid="${esc(b.id)}" ${bi===n-1?'disabled':''}>${ic('down')}</button>
      <button class="icon-btn" title="${b.hidden?'Tampilkan ke siswa':'Sembunyikan dari siswa'}" aria-label="${b.hidden?'Tampilkan ke siswa':'Sembunyikan dari siswa'}" data-action="blk-hide" data-bid="${esc(b.id)}">${ic(b.hidden?'eyeoff':'eye')}</button>
      <button class="icon-btn ${armed?'armed':''}" title="${armed?'Klik lagi untuk menghapus':'Hapus blok'}" aria-label="Hapus blok" data-action="blk-del" data-bid="${esc(b.id)}">${ic('trash')}</button>
      <button class="icon-btn" title="${edOpen?'Tutup':'Buka'}" aria-expanded="${edOpen}" aria-label="${edOpen?'Tutup editor blok':'Buka editor blok'}" data-action="blk-fold" data-bid="${esc(b.id)}" style="transform:rotate(${edOpen?0:180}deg)">${ic('chev')}</button>
    </div>
    ${edOpen ? `<div class="blk-body">${blockFields(b)}</div>
    <div class="blk-foot"><label class="toggle"><input type="checkbox" data-root="block" data-bid="${esc(b.id)}" data-bind="collapsed" ${b.collapsed?'checked':''}> Tertutup saat siswa membuka lesson</label>${b.hidden?'<span class="status draft">Disembunyikan dari siswa</span>':''}</div>` : ''}
  </section>`;
}
function uploadBox(b, kind, hint, accept){
  const c = b.content, up = S.uploading[b.id];
  if(up) return `<div class="filebox"><div class="grow"><div class="t">${esc(up.name)}</div><div class="progress" style="margin-top:6px"><span style="width:40%"></span></div><div class="muted" style="font-size:.78rem;margin-top:4px">Mengunggah…</div></div></div>`;
  if(c.assetUrl) return `<div class="filebox">${ic(kind==='video'?'video':kind==='image'?'image':'resource')}<div class="grow"><div class="t">${esc(c.fileName||'File')}</div><div class="muted" style="font-size:.78rem">${fmtSize(c.fileSize)}${c.assetTemp?' · sementara (mode lokal)':' · tersimpan'}</div></div>
    <button class="btn sm" data-action="pick-file" data-bid="${esc(b.id)}" data-kind="${kind}">Ganti</button><button class="icon-btn danger" aria-label="Hapus file" data-action="clear-file" data-bid="${esc(b.id)}">${ic('x')}</button></div>
    ${kind==='video'?`<video src="${esc(c.assetUrl)}" controls playsinline preload="metadata"></video>`:kind==='image'?`<img class="thumb" style="max-height:320px;object-fit:contain;background:var(--surface-2)" src="${esc(c.assetUrl)}" alt="">`:''}`;
  return `<div class="drop" data-action="pick-file" data-bid="${esc(b.id)}" data-kind="${kind}" data-drop="${esc(b.id)}" tabindex="0" role="button">${ic(kind==='image'?'image':'upload')}<b>Klik atau tarik file ke sini</b><span>${hint}</span></div>`;
}
function blockFields(b){
  const c = b.content, id = b.id;
  const at = (bind, extra='') => `id="f-${id}-${bind.replace(/\./g,'-')}" data-root="block" data-bid="${esc(id)}" data-bind="content.${bind}" ${extra}`;
  const B = (bind, label, ph='', extra='', hint='') => `<div class="field"><label for="f-${id}-${bind}">${label}</label><input class="inp" ${at(bind, extra)} value="${esc(getPath(c,bind)??'')}" placeholder="${esc(ph)}">${hint?`<span class="hint">${hint}</span>`:''}</div>`;
  const T = (bind, label, ph='', hint='') => window.TramaRichEditor.render(`f-${id}-${bind.replace(/\./g,'-')}`,label,getPath(c,bind)??'',`data-root="block" data-bid="${esc(id)}" data-bind="content.${bind}"`);
  const radios = (bind, opts, rer) => `<div class="radio-cards">${opts.map(([v,t,s])=>`<label><input type="radio" name="${bind}-${esc(id)}" value="${v}" data-root="block" data-bid="${esc(id)}" data-bind="content.${bind}" ${rer?'data-rerender':''} ${c[bind]===v?'checked':''}><span><b>${t}</b><br><span class="muted">${s}</span></span></label>`).join('')}</div>`;
  const fmtHint = 'Baris diawali <span class="mono">- </span> jadi poin, <span class="mono">## </span> jadi subjudul, <span class="mono">`teks`</span> jadi kode, <span class="mono">**teks**</span> tebal.';
  switch(b.type){
    case 'materi': return T('body','Isi materi','- Gunakan kata sandi unik untuk setiap layanan.\n- Aktifkan autentikasi dua faktor bila tersedia.\n- Simpan kode pemulihan di tempat yang aman.', fmtHint);
    case 'video': return `${radios('source',[['link','Tautan video','YouTube, Vimeo, Google Drive'],['upload','Unggah video','MP4/WebM hingga 20 MB']],true)}
      ${c.source==='link' ? B('url','URL video','https://youtu.be/…','type="url" inputmode="url"') + (ytId(c.url)?`<div class="note">YouTube terdeteksi · ID <span class="mono">${esc(ytId(c.url))}</span>. Di pratinjau ini siswa membuka video lewat tombol tonton; di aplikasi Tramaverse URL ini bisa disematkan langsung.</div>`:'')
        : uploadBox(b,'video','MP4 atau WebM, maksimal 20 MB. Untuk video panjang, gunakan tautan.')}
      ${T('notes','Catatan / transkrip','- 00:45 Definisi keamanan siber', fmtHint)}`;
    case 'image': return `${uploadBox(b,'image','JPG, PNG, WebP, SVG, atau GIF animasi. Maksimal 20 MB.')}
      <div class="f2">${B('caption','Keterangan gambar','Contoh: Alur serangan phishing')}${B('alt','Teks alternatif','Deskripsi untuk pembaca layar')}</div>`;
    case 'tasklab': {
      const lab = c.labId && findLab(c.labId);
      return `${T('objective','Tujuan lab','Apa yang harus dicapai peserta di akhir lab?')}
      <div class="field"><span class="lbl">Lingkungan praktik</span>${radios('labMode',[['library','Lab praktik','Atur Kali Linux, Windows, atau lab remote langsung di lesson ini'],['link','Tautan luar','TryHackMe, HackTheBox, lab kampus'],['none','Tanpa lab','Praktik di perangkat peserta']],true)}</div>
      ${c.labMode==='library' ? `<div class="f2"><div class="field"><label for="f-${id}-labId">Pilih lab</label><select class="inp" id="f-${id}-labId" data-root="block" data-bid="${esc(id)}" data-bind="content.labId" data-rerender><option value="">— pilih —</option>${S.labs.map(x=>`<option value="${esc(x.id)}" ${c.labId===x.id?'selected':''}>${esc(x.title)} · ${x.mode==='sim'?'Terminal simulasi':'Remote'}</option>`).join('')}</select></div>
          <div class="field"><span class="lbl">&nbsp;</span><div class="row"><button class="btn sm" data-action="new-lab-for" data-bid="${esc(id)}">${ic('plus')}Buat lab baru</button>${lab?`<button class="btn sm" data-action="edit-lab" data-id="${esc(lab.id)}" data-bid="${esc(id)}">${ic('edit')}Edit lab</button>`:''}</div></div></div>
          ${lab?`<div class="note">${lab.mode==='sim'?`Terminal ${esc(lab.os||'Linux')} di browser · ${(lab.files||[]).length} file · ${(lab.commands||[]).length} perintah khusus`:`Lab remote · ${esc(lab.remote?.url||lab.remote?.sshHost||'belum diisi')}`}</div>`:''}${S.lab.draft&&S.lab.blockId===id&&S.lab.courseId===S.editId?`<section class="course-lab-editor">${labEditor(true)}</section>`:''}`
        : c.labMode==='link' ? `<div class="f2">${B('environment','Nama lingkungan','Kali Linux VM / Windows VM, TryHackMe room…')}${B('labUrl','Tautan lab','https://tryhackme.com/room/…','type="url" inputmode="url"')}</div>`
        : B('environment','Kebutuhan perangkat','Contoh: Kali Linux / Windows / WSL di laptop peserta')}
      <div class="field"><span class="lbl">Langkah pengerjaan</span>
        <div class="list-ed">${(c.steps||[]).map((s,i)=>`<div class="item"><span class="n">${i+1}.</span><input class="inp" id="f-${id}-step-${i}" data-root="block" data-bid="${esc(id)}" data-bind="content.steps.${i}" value="${esc(s)}" placeholder="Contoh: Jalankan nmap -sV ke target" aria-label="Langkah ${i+1}"><button class="icon-btn danger" aria-label="Hapus langkah" data-action="rm-step" data-bid="${esc(id)}" data-i="${i}">${ic('x')}</button></div>`).join('')}</div>
        <button class="btn sm" style="align-self:flex-start" data-action="add-step" data-bid="${esc(id)}">${ic('plus')}Tambah langkah</button></div>
      <div class="f3">
        <div class="field"><label for="flag-${esc(id)}">Flag jawaban</label><input class="inp mono" id="flag-${esc(id)}" data-flag="${esc(id)}" placeholder="${c.flagHash?'•'.repeat(Math.min(c.flagLen||8,14))+' (tersimpan)':'TRM{contoh_flag}'}" autocomplete="off"><span class="hint">${c.flagHash?'Tersimpan sebagai hash. Ketik flag baru untuk mengganti.':'Opsional. Disimpan sebagai hash.'}</span></div>
        ${B('points','Poin','100','type="number" min="0" data-num')}${B('deadline','Tenggat','','type="date"')}
      </div>
      ${T('hints','Petunjuk (tersembunyi sampai peserta membukanya)','- Banner SSH biasanya di port 22')}
      <label class="toggle"><input type="checkbox" data-root="block" data-bid="${esc(id)}" data-bind="content.needReport" ${c.needReport?'checked':''}> Peserta wajib mengirim laporan / tautan write-up</label>`; }
    case 'minitask': {
      // Auto-checked Mini Task: 1) layout, 2) reading text, 3) questions & answers, 4) live preview.
      // No points: ranking only counts quizzes and lab practice.
      const auto = parseMtChecks(c.checks).length > 0, inline = c.layout==='inline';
      return `<div class="field"><span class="lbl">1 · Tampilan</span>${radios('layout',[['panel','Panel dua kolom','Bacaan & data di kiri, jawaban di kanan'],['inline','Langsung di materi','Soal di bawah materi lesson di atas']],true)}</div>
      ${inline
        ? `<div class="note">2 · Materi bacaan: peserta membaca blok <b>Materi</b> di atas Mini Task ini. Edit bacaannya di blok tersebut (tabel, rumus, grafik tersedia di toolbar).</div>`
        : T('prompt','2 · Materi bacaan / data (tampil di kolom kiri)','Tulis instruksi dan data yang dibaca peserta. Gunakan Tabel, Rumus, atau Grafik di toolbar.')}
      ${mtBuilderHTML(b)}
      <div class="mtp-wrap"><div class="mtp-wrap-head"><b>${ic('eye')} 4 · Pratinjau tampilan peserta</b><span class="muted">Coba jawab & buka petunjuk untuk mengetes kunci jawaban. Tidak tersimpan.</span></div><div id="mtp-${esc(id)}">${mtPreviewHTML(b)}</div></div>
      <details class="mt-manual" ${auto?'':'open'}><summary>Mini Task manual (tanpa soal otomatis, dinilai pengajar)</summary>
        <div class="field"><span class="lbl">Bentuk jawaban</span>${radios('answerType',[['text','Teks','Esai singkat'],['link','Tautan','GitHub, Google Doc'],['file','File','PDF, gambar, zip ≤ 20 MB'],['any','Bebas','Teks, tautan, atau file']])}</div>
        <div class="f2">${B('deadline','Tenggat','','type="date"')}</div>
        ${T('rubric','Rubrik penilaian','- Definisi benar\n- Contoh relevan')}
        ${inline?T('prompt','Instruksi tugas manual','Jelaskan tugas yang dikirim peserta.'):''}
      </details>`; }
    case 'resource': return `${radios('source',[['upload','Unggah file','PDF, slide, zip ≤ 20 MB'],['link','Tautan','Google Drive, GitHub, situs']],true)}
      ${c.source==='link' ? B('url','URL lampiran','https://…','type="url" inputmode="url"') : uploadBox(b,'resource','PDF, PPTX, DOCX, ZIP, gambar. Maksimal 20 MB.')}
      ${T('desc','Keterangan','Isi lampiran dan kapan peserta memakainya.')}`;
    case 'live': return `<div class="f2">${B('datetime','Jadwal','','type="datetime-local"')}${B('meetUrl','Tautan meeting','https://meet.google.com/…','type="url" inputmode="url"')}</div>${T('agenda','Agenda','- Pembukaan\n- Demo\n- Tanya jawab')}`;
  }
  return '';
}

/* ================= Labs (library, editor, terminal) ================= */
function viewLabs(){
  if(!S.canEdit) return emptyBox('lock','Khusus pengajar','Lab dibuka dari dalam lesson.');
  if(S.lab.draft) return labEditor();
  return `<div class="head"><div><span class="eyebrow">Pustaka praktik</span><h1>Lab praktik</h1></div><button class="btn primary" data-action="new-lab">${ic('plus')}Lab baru</button></div>
  <p class="muted" style="max-width:72ch">Buat lingkungan praktik sekali, lalu pakai di blok Lab Task mana saja. <b>Terminal simulasi</b> berjalan di browser peserta dengan file dan output perintah yang Anda tentukan. <b>Lab remote</b> menyambungkan peserta ke mesin Linux atau Windows sungguhan (web terminal, SSH, atau RDP).</p>
  ${S.labs.length ? `<div class="cards">${S.labs.map(l=>{ const used = S.courses.flatMap(blocksOf).filter(b=>b.type==='tasklab' && b.content?.labId===l.id).length, k='labdel-'+l.id;
    return `<article class="card"><div class="cover" style="background:#0B0F14"><span class="code">${l.mode==='sim'?'TERMINAL':'REMOTE'}</span><span class="mono" style="color:#7EE787;font-size:.76rem">${esc(l.user||'student')}@${esc(l.hostname||'lab')}</span></div>
      <div class="card-body"><h3>${esc(l.title)}</h3><p>${esc(l.desc||'')}</p><div class="meta"><span>${esc(l.os||'Linux')}</span>${l.mode==='sim'?`<span>${(l.files||[]).length} file</span><span>${(l.commands||[]).length} perintah</span>`:''}<span>dipakai di ${used} blok</span></div></div>
      <div class="card-foot"><button class="btn sm" data-action="edit-lab" data-id="${esc(l.id)}">${ic('edit')}Edit</button><button class="icon-btn" title="Duplikat" aria-label="Duplikat lab" data-action="dup-lab" data-id="${esc(l.id)}">${ic('copy')}</button><button class="icon-btn danger ${S.armed===k?'armed':''}" aria-label="Hapus lab" title="${S.armed===k?'Klik lagi untuk menghapus':'Hapus'}" data-action="del-lab" data-id="${esc(l.id)}">${ic('trash')}</button></div></article>`; }).join('')}</div>`
  : emptyBox('terminal','Belum ada lab','Contoh: lab “Recon dengan Nmap” berisi file /etc/hosts dan output nmap palsu, atau tautan ke server Kali di kampus.',`<button class="btn primary" data-action="new-lab">${ic('plus')}Buat lab</button>`)}`;
}
function labEditor(inline=false){
  const l = S.lab.draft;
  const LI = (bind, label, ph='', extra='', hint='') => F('lb-'+bind.replace(/\./g,'-'), label, `<input class="inp" id="lb-${bind.replace(/\./g,'-')}" data-root="lab" data-bind="${bind}" value="${esc(getPath(l,bind)??'')}" placeholder="${esc(ph)}" ${extra}>`, hint);
  return `${inline?`<div class="panel-head"><h3>Pengaturan Lab Praktik</h3><button class="btn sm" data-action="lab-back">Selesai mengatur lab</button></div><p class="hint">Lab ini terhubung ke Task Lab pada lesson yang sedang diedit. Perubahan disimpan otomatis.</p>`:`<div class="ed-top"><button class="btn ghost" data-action="lab-back">${ic('back')}Lab</button><div class="titlebox"><span class="eyebrow">Editor lab</span><h1>${esc(l.title||'Lab tanpa judul')}</h1></div><span id="saveState" class="save"><i></i></span></div>`}
  <div class="lab-ed">
    <div style="display:flex;flex-direction:column;gap:16px;min-width:0">
      <section class="panel">
        ${LI('title','Nama lab','Recon dengan Nmap')}
        <div class="f3">${LI('duration_minutes','Estimasi durasi (menit)','30','type="number" min="1" max="480" data-num')}${LI('difficulty','Tingkat kesulitan','Menengah')}${LI('cover','URL gambar pembuka','/files/cover-lab.png')}</div>
        ${F('lb-objectives','Yang akan dikerjakan (satu langkah per baris)',`<textarea class="inp" id="lb-objectives" data-root="lab" data-bind="objectives" placeholder="Kenali berkas lab&#10;Telusuri log keamanan&#10;Kirim laporan temuan">${esc(l.objectives||'')}</textarea>`)}
        ${F('lb-desc','Deskripsi',`<textarea class="inp" id="lb-desc" data-root="lab" data-bind="desc" placeholder="Apa yang dipraktikkan di lab ini?">${esc(l.desc)}</textarea>`)}
        <div class="radio-cards">${[['sim','Terminal simulasi','Jalan di browser, tanpa server'],['remote','Lab remote','Mesin Linux/Windows via web, SSH, atau RDP']].map(([v,t,s])=>`<label><input type="radio" name="labmode" value="${v}" data-root="lab" data-bind="mode" data-rerender ${l.mode===v?'checked':''}><span><b>${t}</b><br><span class="muted">${s}</span></span></label>`).join('')}</div>
        <div class="f3">${LI('os','Sistem operasi','Kali Linux / Windows 11','list="lab-operating-systems" data-rerender')}<datalist id="lab-operating-systems"><option value="Kali Linux"></option><option value="Windows 11"></option><option value="Windows 10"></option><option value="Windows Server 2022"></option><option value="Ubuntu Linux"></option></datalist>${l.mode==='sim'?LI('hostname','Hostname','tramaverse-lab')+LI('user','Username','student'):''}</div>
        ${window.TramaLabPlatforms.isWindows(l)?'<p class="hint">Windows: preview simulasi memakai perintah dasar PowerShell/CMD. Untuk mesin sungguhan, pilih Lab remote dan isi URL web desktop atau koneksi RDP.</p>':''}
      </section>
      <section class="panel"><div class="panel-head"><h3>Ruang Lab Practice</h3><button class="btn sm" data-action="lab-add-task">${ic('plus')}Tugas</button></div>
        <span class="hint">Tugas tampil sebagai akordeon di samping mesin lab. Jawaban dicek di server dan tidak pernah dikirim ke peserta; pisahkan jawaban alternatif dengan <span class="mono">|</span>. Kosongkan jawaban untuk tugas yang cukup ditandai selesai. Isi tugas mendukung <span class="mono">## judul</span>, <span class="mono">\`kode\`</span>, blok <span class="mono">\`\`\`</span>, dan tombol <span class="mono">[[mulai-mesin]]</span> <span class="mono">[[buka-terminal]]</span> <span class="mono">[[buka-firefox]]</span> <span class="mono">[[ikon-terminal]]</span> <span class="mono">[[ikon-cmd]]</span> <span class="mono">[[desktop]]</span>.</span>
        <div class="f3">${F('lb-desktop','Tampilan mesin',`<select class="inp" id="lb-desktop" data-root="lab" data-bind="desktop" data-rerender>${[['','Otomatis dari sistem operasi'],['windows','Desktop Windows'],['linux','Desktop Linux (Kali)'],['web','Kali + target web (Bank Trama)']].map(([v,t])=>`<option value="${v}" ${(l.desktop||'')===v?'selected':''}>${t}</option>`).join('')}</select>`)}${LI('ip','IP mesin / target','10.10.24.50')}${l.desktop==='web'?LI('target.host','Host situs target','bank-trama.lab'):''}</div>
        ${(l.tasks||[]).map((t,i)=>`<div class="fileed"><div class="row"><input class="inp" id="lb-tt-${i}" data-root="lab" data-bind="tasks.${i}.title" value="${esc(t.title)}" placeholder="Judul tugas ${i+1}, mis. Mengintai Target" aria-label="Judul tugas ${i+1}"><select class="inp" id="lb-ta-${i}" data-root="lab" data-bind="tasks.${i}.action" aria-label="Tombol aksi tugas ${i+1}" style="max-width:200px">${[['','Tanpa tombol aksi'],['start','Tombol Mulai mesin'],['terminal','Tombol Buka Terminal'],['browser','Tombol Buka Firefox']].map(([v,x])=>`<option value="${v}" ${(t.action||'')===v?'selected':''}>${x}</option>`).join('')}</select><button class="icon-btn danger" aria-label="Hapus tugas ${i+1}" data-action="lab-rm-task" data-i="${i}">${ic('x')}</button></div>
          <textarea class="inp" id="lb-tb-${i}" data-root="lab" data-bind="tasks.${i}.body" placeholder="## Jalankan Nmap&#10;Pindai server target:&#10;\`\`\`&#10;nmap -sV 10.10.24.50&#10;\`\`\`" aria-label="Isi tugas ${i+1}">${esc(t.body)}</textarea>
          <div class="f3"><input class="inp" id="lb-tq-${i}" data-root="lab" data-bind="tasks.${i}.question" value="${esc(t.question)}" placeholder="Pertanyaan, mis. Port database apa yang terbuka?" aria-label="Pertanyaan tugas ${i+1}"><input class="inp mono" id="lb-tk-${i}" data-root="lab" data-bind="tasks.${i}.answers" value="${esc(t.answers)}" placeholder="Jawaban | jawaban lain" aria-label="Jawaban tugas ${i+1}" autocomplete="off"><input class="inp" id="lb-th-${i}" data-root="lab" data-bind="tasks.${i}.hint" value="${esc(t.hint)}" placeholder="Petunjuk (opsional)" aria-label="Petunjuk tugas ${i+1}"></div></div>`).join('')}
      </section>
      ${l.mode==='sim' ? `
      <section class="panel"><div class="panel-head"><h3>Pesan pembuka</h3></div>
        <textarea class="inp" id="lb-motd" data-root="lab" data-bind="motd" style="font-family:var(--f-mono);font-size:.82rem">${esc(l.motd)}</textarea></section>
      <section class="panel"><div class="panel-head"><h3>File di sistem</h3><button class="btn sm" data-action="lab-add-file">${ic('plus')}File</button></div>
        ${window.TramaLabPlatforms.isWindows(l)?`<span class="hint">Path Windows, misalnya <span class="mono">${esc(window.TramaLabPlatforms.home(l))}\\notes.txt</span>. Gunakan Get-ChildItem/dir, Set-Location/cd, Get-Content/type, dan Select-String. File dan perintah yang sudah diisi tidak diubah otomatis.</span>`:`<span class="hint">Path absolut, misalnya <span class="mono">/home/${esc(l.user||'student')}/notes.txt</span> atau <span class="mono">/etc/hosts</span>. Folder dibuat otomatis. Peserta bisa <span class="mono">ls</span>, <span class="mono">cd</span>, <span class="mono">cat</span>, <span class="mono">grep</span>, <span class="mono">find</span>.</span>`}
        ${(l.files||[]).map((f,i)=>`<div class="fileed"><div class="row"><input class="inp mono" id="lb-fp-${i}" data-root="lab" data-bind="files.${i}.path" value="${esc(f.path)}" placeholder="/home/student/file.txt" aria-label="Path file"><button class="icon-btn danger" aria-label="Hapus file" data-action="lab-rm-file" data-i="${i}">${ic('x')}</button></div><textarea class="inp" id="lb-fc-${i}" data-root="lab" data-bind="files.${i}.content" placeholder="Isi file" aria-label="Isi file">${esc(f.content)}</textarea></div>`).join('')}
      </section>
      <section class="panel"><div class="panel-head"><h3>Perintah khusus</h3><button class="btn sm" data-action="lab-add-cmd">${ic('plus')}Perintah</button></div>
        <span class="hint">Output yang muncul saat peserta mengetik perintah ini. Akhiri dengan <span class="mono">*</span> untuk mencocokkan awalan, misalnya <span class="mono">nmap -sV*</span>. Diperiksa sebelum perintah bawaan.</span>
        ${(l.commands||[]).map((c,i)=>`<div class="fileed"><div class="row"><input class="inp mono" id="lb-cc-${i}" data-root="lab" data-bind="commands.${i}.cmd" value="${esc(c.cmd)}" placeholder="nmap -sV 10.10.0.5" aria-label="Perintah"><button class="icon-btn danger" aria-label="Hapus perintah" data-action="lab-rm-cmd" data-i="${i}">${ic('x')}</button></div><textarea class="inp" id="lb-co-${i}" data-root="lab" data-bind="commands.${i}.output" placeholder="Output terminal" aria-label="Output">${esc(c.output)}</textarea></div>`).join('')}
      </section>` : `
      <section class="panel"><h3>Koneksi lab remote</h3>
        ${window.TramaLabPlatforms.isWindows(l)?`<div class="f3">${LI('remote.rdpHost','Host RDP','windows-lab.example.com')}${LI('remote.rdpPort','Port RDP','3389','type="number" min="1" max="65535" data-num')}${LI('remote.rdpUser','Username Windows','student')}</div>`:''}
        ${LI('remote.url',window.TramaLabPlatforms.isWindows(l)?'URL web desktop / lab Windows':'URL web terminal','https://lab.tramaverse.id/guacamole/…','type="url"','Contoh: Apache Guacamole, ttyd, Wetty, atau halaman room TryHackMe.')}
        <div class="f3">${LI('remote.sshHost','Host SSH','lab.tramaverse.id')}${LI('remote.sshPort','Port','22','type="number" data-num')}${LI('remote.sshUser','Username','student')}</div>
        ${LI('remote.sshPass','Password','','autocomplete="off"','Terlihat oleh semua peserta. Pakai akun lab khusus, jangan akun server utama.')}
        ${F('lb-remote-note','Catatan',`<textarea class="inp" id="lb-remote-note" data-root="lab" data-bind="remote.note" placeholder="Contoh: VPN wajib aktif. Mesin di-reset tiap jam 00.00.">${esc(l.remote?.note)}</textarea>`)}
      </section>`}
    </div>
    <div class="sticky"><span class="eyebrow">Coba langsung</span>${labRuntime(l, 'preview-'+l.id)}</div>
  </div>`;
}
function labRuntime(l, key){
  if(!l) return '<div class="note">Lab belum dipilih atau sudah dihapus.</div>';
  if(l.mode==='remote'){
    const r = l.remote||{}, cmd = r.sshHost ? `ssh ${r.sshUser?r.sshUser+'@':''}${r.sshHost}${r.sshPort && +r.sshPort!==22?' -p '+r.sshPort:''}` : '';
    return `<div class="remote"><div class="row"><span class="chip t-tasklab">${ic('terminal')}${esc(l.os||'Linux')}</span><b>${esc(l.title)}</b></div>
      ${r.url?`<a class="btn primary" style="align-self:flex-start" href="${esc(safeUrl(r.url))}" target="_blank" rel="noopener">${ic('terminal')}Buka terminal lab</a>`:''}
      ${cmd?`<div class="kv"><span>SSH</span><code>${esc(cmd)}</code><button class="icon-btn" aria-label="Salin perintah SSH" data-action="copy" data-text="${esc(cmd)}">${ic('copy')}</button>
        ${r.sshUser?`<span>User</span><code>${esc(r.sshUser)}</code><button class="icon-btn" aria-label="Salin user" data-action="copy" data-text="${esc(r.sshUser)}">${ic('copy')}</button>`:''}
        ${r.sshPass?`<span>Password</span><code>${esc(r.sshPass)}</code><button class="icon-btn" aria-label="Salin password" data-action="copy" data-text="${esc(r.sshPass)}">${ic('copy')}</button>`:''}</div>`:''}
      ${window.TramaLabPlatforms.isWindows(l)&&r.rdpHost?`<div class="kv"><span>RDP</span><code>${esc(r.rdpHost)}:${Number(r.rdpPort)||3389}</code><button class="icon-btn" aria-label="Salin perintah RDP" data-action="copy" data-text="${esc('mstsc /v:'+r.rdpHost+':'+(Number(r.rdpPort)||3389))}">${ic('copy')}</button>${r.rdpUser?`<span>User Windows</span><code>${esc(r.rdpUser)}</code>`:''}</div>`:''}
      ${r.note?`<div class="rt" style="font-size:.86rem">${richText(r.note)}</div>`:''}
      ${!r.url && !cmd && !(window.TramaLabPlatforms.isWindows(l)&&r.rdpHost) ? '<span class="muted">Koneksi lab belum diisi admin.</span>' : ''}</div>`;
  }
  const t = termState(key, l);
  return `<div class="term" data-term="${esc(key)}">
    <div class="term-bar"><i></i><i></i><i></i><span>${esc(l.user||'student')}@${esc(l.hostname||'lab')} · ${esc(l.os||'Linux')}</span><button data-action="term-reset" data-k="${esc(key)}">Reset</button></div>
    <div class="term-body" id="tb-${esc(key)}" data-term-focus="${esc(key)}"><div class="term-out" id="to-${esc(key)}">${t.lines.map(x=>`<div class="${x.c||''}">${esc(x.t)}</div>`).join('')}</div>
      <div class="term-in"><span class="ps1" id="ps-${esc(key)}">${ps1(l, t)}</span><input id="ti-${esc(key)}" data-term-input="${esc(key)}" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Perintah terminal"></div></div></div>`;
}
function ps1(l, t){ if(window.TramaLabPlatforms.isWindows(l))return 'PS '+esc(t.cwd)+'&gt;'; const home = '/home/'+(l.user||'student'); const cwd = t.cwd===home ? '~' : t.cwd.startsWith(home+'/') ? '~'+t.cwd.slice(home.length) : t.cwd; return `${esc(l.user||'student')}@${esc(l.hostname||'lab')}:<em>${esc(cwd)}</em>$`; }
function termState(key, l){
  const platform=window.TramaLabPlatforms.isWindows(l)?'windows':'linux';if(S.terms[key]&&(S.terms[key].platform||'linux')!==platform)delete S.terms[key];
  if(!S.terms[key]) S.terms[key] = {platform,cwd:platform==='windows'?window.TramaLabPlatforms.home(l):'/home/'+(l.user||'student'), hist:[], hi:-1, lines:(l.motd?String(l.motd).split('\n').map(t=>({t, c:'sys'})):[])};
  return S.terms[key];
}
function buildFS(l){
  const files = {}, dirs = new Set(['/','/home','/home/'+(l.user||'student'),'/tmp','/etc']);
  for(const f of (l.files||[])){ let p = String(f.path||'').trim(); if(!p) continue; if(!p.startsWith('/')) p = '/home/'+(l.user||'student')+'/'+p; p = p.replace(/\/+/g,'/');
    files[p] = String(f.content||''); const parts = p.split('/'); for(let i=1;i<parts.length-1;i++) dirs.add(parts.slice(0,i+1).join('/')); }
  return {files, dirs};
}
function resolvePath(cwd, p, l){
  const home = '/home/'+(l.user||'student');
  if(!p || p==='~') return home; if(p.startsWith('~/')) p = home + p.slice(1);
  const parts = (p.startsWith('/') ? p : cwd + '/' + p).split('/'), out = [];
  for(const x of parts){ if(!x || x==='.') continue; if(x==='..') out.pop(); else out.push(x); }
  return '/' + out.join('/');
}
function children(fs, dir){
  const pre = dir==='/' ? '/' : dir + '/', set = new Map();
  for(const d of fs.dirs) if(d!==dir && d.startsWith(pre)){ const name = d.slice(pre.length).split('/')[0]; set.set(name,'d'); }
  for(const f of Object.keys(fs.files)) if(f.startsWith(pre)){ const rest = f.slice(pre.length); const name = rest.split('/')[0]; if(!set.has(name)) set.set(name, rest.includes('/')?'d':'f'); }
  return [...set.entries()].sort((a,b)=>a[0].localeCompare(b[0]));
}
function runCommand(l, t, raw){
  const fs = buildFS(l), out = [], line = raw.trim();
  const say = (s, c) => String(s).split('\n').forEach(x => out.push({t:x, c}));
  if(!line) return out;
  const norm = s => {const value=s.trim().replace(/\s+/g,' ');return window.TramaLabPlatforms.isWindows(l)?value.toLowerCase():value};
  for(const c of (l.commands||[])){ const pat = norm(c.cmd||''); if(!pat) continue;
    if(pat.endsWith('*') ? norm(line).startsWith(pat.slice(0,-1).trim()) : norm(line)===pat){ say(c.output||''); return out; } }
  if(window.TramaLabPlatforms.isWindows(l))return window.TramaLabPlatforms.run(l,t,line);
  const segs = line.split('|').map(s=>s.trim());
  let text = null;
  for(let si=0; si<segs.length; si++){
    const args = segs[si].match(/"[^"]*"|'[^']*'|\S+/g)?.map(a=>a.replace(/^["']|["']$/g,'')) || [];
    const cmd = args.shift(), flags = args.filter(a=>a.startsWith('-')), pos = args.filter(a=>!a.startsWith('-'));
    const readFile = p => { const r = resolvePath(t.cwd, p, l); if(fs.files[r]!=null) return fs.files[r]; if(fs.dirs.has(r)) throw `${cmd}: ${p}: Is a directory`; throw `${cmd}: ${p}: No such file or directory`; };
    try {
      switch(cmd){
        case 'help': text = 'Perintah bawaan: ls, cd, pwd, cat, grep, find, head, tail, wc, echo, whoami, id, hostname, uname, date, history, clear\nPerintah lain sesuai skenario lab (mis. nmap, ssh, nc).'; break;
        case 'pwd': text = t.cwd; break;
        case 'whoami': text = l.user||'student'; break;
        case 'id': text = `uid=1000(${l.user||'student'}) gid=1000(${l.user||'student'}) groups=1000(${l.user||'student'})`; break;
        case 'hostname': text = l.hostname||'lab'; break;
        case 'uname': text = flags.includes('-a') ? `Linux ${l.hostname||'lab'} 6.6.0-kali1-amd64 #1 SMP x86_64 GNU/Linux` : 'Linux'; break;
        case 'date': text = new Date().toString(); break;
        case 'echo': text = args.join(' '); break;
        case 'clear': t.lines = []; return [{clear:true}];
        case 'history': text = t.hist.map((h,i)=>`${String(i+1).padStart(4)}  ${h}`).join('\n'); break;
        case 'cd': { const r = resolvePath(t.cwd, pos[0], l); if(!fs.dirs.has(r)){ if(fs.files[r]!=null) throw `cd: ${pos[0]}: Not a directory`; throw `cd: ${pos[0]}: No such file or directory`; } t.cwd = r; text = ''; break; }
        case 'ls': { const all = flags.some(f=>f.includes('a')), long = flags.some(f=>f.includes('l'));
          const r = resolvePath(t.cwd, pos[0]||'.', l);
          if(fs.files[r]!=null){ text = pos[0]; break; }
          if(!fs.dirs.has(r)) throw `ls: cannot access '${pos[0]}': No such file or directory`;
          let items = children(fs, r); if(!all) items = items.filter(([n])=>!n.startsWith('.'));
          text = long ? items.map(([n,k])=>`${k==='d'?'drwxr-xr-x':'-rw-r--r--'} 1 ${l.user||'student'} ${l.user||'student'} ${String(k==='d'?4096:(fs.files[(r==='/'?'':r)+'/'+n]||'').length).padStart(5)} Nov  9 10:00 ${n}`).join('\n') : items.map(([n,k])=>k==='d'?n+'/':n).join('  ');
          break; }
        case 'cat': text = text!=null && !pos.length ? text : pos.map(readFile).join('\n'); break;
        case 'head': case 'tail': { const nI = flags.find(f=>/^-\d+$/.test(f)); const n = nI ? +nI.slice(1) : 10; const src = (text!=null && !pos.length ? text : readFile(pos[0])).split('\n'); text = (cmd==='head'?src.slice(0,n):src.slice(-n)).join('\n'); break; }
        case 'wc': { const src = text!=null && !pos.length ? text : readFile(pos[0]); text = flags.includes('-l') ? String(src.split('\n').length) : `${src.split('\n').length} ${src.split(/\s+/).filter(Boolean).length} ${src.length}`; break; }
        case 'grep': { const pat = pos.shift(); if(!pat) throw 'grep: pola kosong'; const iflag = flags.some(f=>f.includes('i'));
          const test = s => iflag ? s.toLowerCase().includes(pat.toLowerCase()) : s.includes(pat);
          if(text!=null && !pos.length) text = text.split('\n').filter(test).join('\n');
          else if(flags.some(f=>f.includes('r'))){ const base = resolvePath(t.cwd, pos[0]||'.', l); text = Object.entries(fs.files).filter(([p])=>p.startsWith(base==='/'?'/':base+'/')).flatMap(([p,c])=>c.split('\n').filter(test).map(x=>p+':'+x)).join('\n'); }
          else text = pos.flatMap(p => readFile(p).split('\n').filter(test).map(x => pos.length>1 ? p+':'+x : x)).join('\n');
          break; }
        case 'find': { const base = resolvePath(t.cwd, pos[0] && !pos[0].startsWith('-') ? pos[0] : '.', l); const ni = args.indexOf('-name'); const name = ni>=0 ? args[ni+1] : null;
          const rx = name ? new RegExp('^' + name.replace(/[.+^${}()|[\]\\]/g,'\\$&').replace(/\*/g,'.*').replace(/\?/g,'.') + '$') : null;
          const all = [...fs.dirs, ...Object.keys(fs.files)].filter(p => p===base || p.startsWith(base==='/'?'/':base+'/')).sort();
          text = all.filter(p => !rx || rx.test(p.split('/').pop())).join('\n'); break; }
        case 'sudo': throw `[sudo] password for ${l.user||'student'}: \nSorry, user ${l.user||'student'} may not run sudo on ${l.hostname||'lab'}.`;
        default: throw `${cmd}: command not found`;
      }
    } catch(e){ say(typeof e==='string' ? e : 'Error', 'err'); return out; }
  }
  if(text) say(text);
  return out;
}
function termExec(key, input){
  const l = labForTerm(key); if(!l) return;
  const t = termState(key, l), raw = input.value; input.value = ''; clearKeep(input.id);
  t.lines.push({t: ps1Plain(l,t) + ' ' + raw, c:'cmd'});
  if(raw.trim()){ t.hist.push(raw); if(t.hist.length>200) t.hist.shift(); }
  t.hi = -1;
  const res = runCommand(l, t, raw);
  if(res[0] && res[0].clear) t.lines = []; else t.lines.push(...res);
  if(t.lines.length > 400) t.lines.splice(0, t.lines.length-400);
  const o = document.getElementById('to-'+key), ps = document.getElementById('ps-'+key), body = document.getElementById('tb-'+key);
  if(o) o.innerHTML = t.lines.map(x=>`<div class="${x.c||''}">${esc(x.t)}</div>`).join('');
  if(ps) ps.innerHTML = ps1(l, t);
  if(body) body.scrollTop = body.scrollHeight;
}
function ps1Plain(l, t){ const d = document.createElement('div'); d.innerHTML = ps1(l,t); return d.textContent; }
function labForTerm(key){
  if(key.startsWith('preview-')) return S.lab.draft && ('preview-'+S.lab.draft.id)===key ? S.lab.draft : findLab(key.slice(8));
  const r = resolveKey(key); return r.block && findLab(r.block.content.labId);
}

/* ================= Player, landing & certificate ================= */
function visibleLessons(c){ return lessonsOf(c, true); }
function lessonLocked(c, l, all){
  if(S.canEdit) return false;
  if(!hasAccess(c.id)) return !l.free;
  if(!c.sequential) return false;
  const idx = all.findIndex(x=>x.id===l.id);
  return all.slice(0, idx).some(x => !isDone(c.id, x.id));
}
function viewPlayer(){
  if(!S.previewId){
    const list = S.canEdit ? S.courses : S.courses.filter(c => c.status==='published' && hasAccess(c.id));
    return `<div class="head"><div><span class="eyebrow">${S.canEdit?'Tampilan siswa':'Belajar'}</span><h1>${S.canEdit?'Pratinjau kursus':'Kursus saya'}</h1></div></div>
    ${list.length?`<div class="cards">${list.map(x=>`<article class="card">${coverHTML(x, `<span class="code">${esc(courseCode(x))}</span>`)}<div class="card-body"><h3>${esc(x.title)}</h3><div class="progress"><span style="width:${progressOf(x)}%"></span></div><div class="meta"><span>${visibleLessons(x).length} lesson</span><span class="num">${progressOf(x)}% selesai</span></div></div><div class="card-foot"><button class="btn sm primary" data-action="preview-course" data-id="${esc(x.id)}">${ic('play')}${progressOf(x)?'Lanjutkan':'Mulai'}</button></div></article>`).join('')}</div>`
      : S.canEdit ? emptyCourses() : emptyBox('book','Belum ada kursus','Kursus yang Anda ikuti muncul di sini.','<a class="btn primary" href="#kursus">Lihat katalog</a>')}`;
  }
  let c = S.courses.find(x=>x.id===S.previewId && (S.canEdit || x.status==='published'));
  if(!c) return emptyBox('book','Kursus tidak tersedia','Kursus ini belum terbit atau sudah dihapus.','<button class="btn" data-action="preview-course" data-id="">Kembali</button>');
  c = (S.draft && S.draft.id===c.id) ? S.draft : normCourse(clone(c));
  if(S.landing || (!S.canEdit && !hasAccess(c.id) && !S.previewLesson)) return landingView(c);
  const all = visibleLessons(c);
  let cur = all.find(l=>l.id===S.previewLesson) || all.find(l=>!isDone(c.id,l.id) && !lessonLocked(c,l,all)) || all[0];
  if(cur) S.previewLesson = cur.id;
  const idx = cur ? all.indexOf(cur) : -1, pct = progressOf(c), access = hasAccess(c.id);
  return `
  <div class="head"><div><span class="eyebrow">${S.canEdit?'Pratinjau sebagai siswa · ':''}${esc(c.category||'Kursus')}</span><h1>${esc(c.title)}</h1></div>
    <div class="row">${S.canEdit?`<button class="btn" data-action="open-course" data-id="${esc(c.id)}" data-lesson="${esc(cur?.id||'')}">${ic('edit')}Edit lesson ini</button><button class="btn" data-action="show-landing">${ic('cart')}Halaman jual</button>`:''}${!access?`<button class="btn primary" data-action="show-landing">${ic('cart')}Daftar kursus</button>`:''}<button class="btn ghost" data-action="preview-course" data-id="">Semua kursus</button></div></div>
  <div class="player">
    <div class="lesson-view">${cur ? (lessonLocked(c,cur,all) ? lockedView(c, cur) : lessonView(c, cur)) + `
      <div class="row" style="justify-content:space-between;border-top:1px solid var(--line);padding-top:14px">
        <button class="btn" data-action="goto-lesson" data-id="${esc(all[idx-1]?.id||'')}" ${idx>0?'':'disabled'}>${ic('back')}Sebelumnya</button>
        <button class="btn primary" data-action="goto-lesson" data-id="${esc(all[idx+1]?.id||'')}" ${idx<all.length-1?'':'disabled'}>Berikutnya${ic('next')}</button>
      </div>` : emptyBox('book','Belum ada lesson terbit','Lesson muncul di sini setelah dicentang terbit di editor.')}</div>
    <aside class="side panel" style="padding:12px">
      ${c.showProgress!==false?`<div style="padding:4px 6px 8px;display:flex;flex-direction:column;gap:6px"><div class="row" style="justify-content:space-between"><span class="eyebrow">Progres</span><b class="num">${pct}%</b></div><div class="progress"><span style="width:${pct}%"></span></div>
        ${pct===100 ? `<div class="row" style="margin-top:6px">${c.certificate?(quizzesPassedFor(c, S.mySub)?`<button class="btn sm primary" data-action="certificate" data-id="${esc(c.id)}">${ic('award')}Sertifikat</button>`:`<span class="hint">Sertifikat terbit setelah ${(S.settings||{}).enforceQuizPassing?'lulus':'mengerjakan'} kuis kursus ini.</span>`):''}${c.allowRetake?`<button class="btn sm" data-action="retake" data-id="${esc(c.id)}">${ic('redo')}Ulangi kursus</button>`:''}${!c.certificate&&!c.allowRetake?'<span class="status done">Kursus selesai</span>':''}</div>` : ''}</div>`:''}
      ${(c.modules||[]).filter(pubChecked).map((m,mi)=>`<div class="pl-mod">M${mi+1} · ${esc(m.title||'Modul')}</div>${(m.lessons||[]).filter(pubChecked).map(l=>{
        const done = isDone(c.id,l.id), lk = lessonLocked(c, all.find(x=>x.id===l.id)||l, all);
        return `<div class="pl-les ${cur&&cur.id===l.id?'on':''}" data-action="goto-lesson" data-id="${esc(l.id)}" role="button" tabindex="0"><span class="ck ${done?'done':''}">${done?ic('check'):lk?ic('lock'):''}</span><span class="ln">${esc(l.title||'Tanpa judul')}</span>${l.free&&!access?'<span class="status pub">Gratis</span>':l.duration?`<span class="muted num" style="font-size:.74rem">${esc(l.duration)}m</span>`:''}</div>`;}).join('')}`).join('')}
    </aside>
  </div>`;
}
function lockedView(c, l){
  const access = hasAccess(c.id);
  return `<h2 style="font-size:1.4rem">${esc(l.title)}</h2><div class="lockcard">${ic('lock')}<h3>${access?'Selesaikan lesson sebelumnya dulu':'Lesson ini khusus peserta'}</h3><p class="muted">${access?'Kursus ini wajib dikerjakan berurutan.':'Daftar kursus untuk membuka semua lesson, lab, dan tugas.'}</p>${access?'':`<button class="btn primary" data-action="show-landing">${ic('cart')}Lihat harga</button>`}</div>`;
}
function landingView(c){
  const p = priceInfo(c), access = hasAccess(c.id), mods = (c.modules||[]).filter(pubChecked);
  const closed = c.enrollOpen === false || (c.endDate && new Date(c.endDate+'T23:59:59') < Date.now());
  const pend = allOrders().find(o=>o.uid===S.uid && o.courseId===c.id && o.status==='pending' && o.kind!=='gift');
  const giftBtn = !p.free && c.allowGift && !closed ? `<button class="btn" style="justify-content:center" data-action="checkout" data-id="${esc(c.id)}" data-gift="1">${ic('gift')}Beli sebagai hadiah</button>` : '';
  return `<div class="row"><button class="btn ghost sm" data-action="preview-course" data-id="">${ic('back')}Katalog</button>${S.canEdit?'<span class="status draft">Pratinjau halaman jual</span>':''}</div>
  <div class="landing">
    <div style="display:flex;flex-direction:column;gap:18px;min-width:0">
      <div class="hero" style="background:${esc(c.color||COLORS[0])}">${c.coverUrl?`<img src="${esc(c.coverUrl)}" alt="">`:''}<span class="eyebrow" style="color:rgba(255,255,255,.8)">${esc(c.category||'')} · ${esc(c.level||'')}</span><h1>${esc(c.title)}</h1><p style="max-width:60ch;opacity:.9">${esc(c.description||'')}</p>
        <div class="row" style="font-size:.84rem;opacity:.9"><span>${visibleLessons(c).length} lesson</span><span>· ± ${totalMinutes(c)} menit</span>${c.instructor?`<span>· ${esc(c.instructor)}</span>`:''}${c.language?`<span>· ${esc(c.language)}</span>`:''}</div></div>
      ${c.outcomes?`<section class="panel"><h2>Yang akan dipelajari</h2><div class="rt">${richText(c.outcomes)}</div></section>`:''}
      <section class="panel"><h2>Kurikulum</h2><div class="curr">${mods.map((m,mi)=>`<div class="cm">M${mi+1} · ${esc(m.title)}</div>${(m.lessons||[]).filter(pubChecked).map(l=>{ const can = access || l.free; return `<div class="cl ${can?'can':''}" ${can?`data-action="open-lesson-from-landing" data-id="${esc(l.id)}" role="button" tabindex="0"`:''}>${ic(can?'play':'lock')}<span class="grow">${esc(l.title)}</span>${l.free&&!access?'<span class="status pub">Preview gratis</span>':''}<span class="muted num" style="font-size:.78rem">${l.duration?esc(l.duration)+' mnt':''}</span></div>`; }).join('')}`).join('')}</div></section>
      ${(c.requirements||c.audience)?`<div class="grid-2">${c.requirements?`<section class="panel"><h3>Prasyarat</h3><div class="rt">${richText(c.requirements)}</div></section>`:''}${c.audience?`<section class="panel"><h3>Untuk siapa</h3><div class="rt">${richText(c.audience)}</div></section>`:''}</div>`:''}
      ${c.introVideo?`<a class="linkcard" href="${esc(safeUrl(c.introVideo))}" target="_blank" rel="noopener"><span class="play">${ic('play')}</span><span class="grow"><b>Tonton video perkenalan</b><div class="u">${esc(c.introVideo)}</div></span></a>`:''}
    </div>
    <aside class="panel buybox">
      ${priceTag(c, true)}
      ${p.sale && c.saleEnds?`<span class="muted" style="font-size:.82rem">Diskon berakhir ${fmtDate(c.saleEnds+'T12:00')}</span>`:''}
      ${access ? `<button class="btn primary lg" style="justify-content:center" data-action="start-learning">${ic('play')}${S.canEdit?'Buka pemutar':'Lanjutkan belajar'}</button>`
        : pend ? `<div class="result info">Pesanan Anda sedang menunggu konfirmasi.</div><a class="btn" href="#pesanan" style="justify-content:center">Lihat pesanan</a>`
        : closed ? `<div class="result bad">Pendaftaran ditutup.</div>`
        : signupBlocked() ? `<div class="result bad">Pendaftaran akun baru sedang ditutup.</div>`
        : p.free ? `<button class="btn primary lg" style="justify-content:center" data-action="enroll-free" data-id="${esc(c.id)}">Ikuti gratis</button>`
        : `<button class="btn primary lg" style="justify-content:center" data-action="checkout" data-id="${esc(c.id)}">${ic('cart')}Beli kursus</button>`}
      ${giftBtn}
      ${!access && !closed && !pend ? `<details><summary style="cursor:pointer;font-size:.88rem;font-weight:600">Punya kode voucher atau hadiah?</summary><div class="row" style="margin-top:8px;flex-wrap:nowrap"><input class="inp mono" id="redeem-${esc(c.id)}" data-keep placeholder="GIFT-XXXXXX" style="text-transform:uppercase" value="${esc(keepVal('redeem-'+c.id))}"><button class="btn" data-action="redeem" data-id="${esc(c.id)}">Tukar</button></div></details>`:''}
      <div class="list" style="font-size:.84rem">
        ${c.accessDays?`<div class="li">${ic('lock')}<span>Akses ${esc(c.accessDays)} hari</span></div>`:`<div class="li">${ic('check')}<span>Akses selamanya</span></div>`}
        ${blocksOf(c).some(b=>b.type==='tasklab')?`<div class="li">${ic('terminal')}<span>Praktik lab terminal</span></div>`:''}
        ${taxPct() && !p.free ? `<div class="li">${ic('tag')}<span>Belum termasuk ${esc(S.settings.taxLabel||'pajak')} ${taxPct()}%</span></div>` : ''}
        ${c.certificate?`<div class="li">${ic('award')}<span>Sertifikat penyelesaian</span></div>`:''}
        ${c.discussion?`<div class="li">${ic('chat')}<span>Diskusi dengan pengajar</span></div>`:''}
        ${c.startDate?`<div class="li">${ic('bell')}<span>Mulai ${fmtDate(c.startDate+'T12:00')}</span></div>`:''}
      </div>
    </aside>
  </div>`;
}
function lessonView(course, l){
  const done = isDone(course.id, l.id), blocks = (l.blocks||[]).filter(b=>!b.hidden);
  return `<div style="display:flex;flex-direction:column;gap:6px"><div class="row"><span class="mono muted">Lesson ${l.pos}</span>${l.duration?`<span class="muted num">· ${esc(l.duration)} menit</span>`:''}</div><h2 style="font-size:1.55rem">${esc(l.title||'Tanpa judul')}</h2></div>
  ${blocks.length ? blocks.map(b=>blockView(course, l, b)).join('') : '<div class="note">Lesson ini belum punya isi yang ditampilkan.</div>'}
  ${hasAccess(course.id) ? (()=>{ const miss = done || S.canEdit ? [] : lessonRequirements(course, l); return miss.length
      ? `<div class="result info">Untuk menyelesaikan lesson ini: ${esc(miss.join(', '))}.</div>`
      : `<button class="btn ${done?'':'primary'}" style="align-self:flex-start" data-action="toggle-done" data-k="${esc(keyOf(course.id,l.id))}">${ic('check')}${done?'Lesson selesai':'Tandai lesson selesai'}</button>${!done && +(S.settings.dwellTime||0) && !S.canEdit ? `<span class="hint">Lesson juga selesai otomatis setelah ${esc(S.settings.dwellTime)} detik.</span>`:''}`; })() : `<div class="banner">${ic('lock')}<span>Ini preview gratis. Daftar untuk mengerjakan tugas dan menyimpan progres.</span><button class="btn sm primary" style="margin-left:auto" data-action="show-landing">Daftar</button></div>`}
  ${course.discussion ? discussionPanel(course, l) : ''}`;
}
function blockView(course, l, b){
  const ok = 'p:'+b.id, open = S.open[ok] !== undefined ? S.open[ok] : !b.collapsed;
  return `<section class="blk">
    <button class="bar" aria-expanded="${open}" data-action="blk-toggle" data-k="${esc(ok)}"><span class="bt">${esc(b.title||BT[b.type].title)}</span>${b.type!=='materi'?`<span class="tag">${ic(b.type)}${BT[b.type].label}</span>`:''}<span class="chev">${ic('chev')}</span></button>
    ${open ? `<div class="blk-body">${blockContent(course, l, b)}</div>` : ''}
  </section>`;
}
function blockContent(course, l, b){
  const c = b.content||{}, k = keyOf(course.id, l.id, b.id), ans = (S.mySub.answers||{})[k], canWork = hasAccess(course.id);
  switch(b.type){
    case 'materi': return `<div class="rt">${richText(c.body,'Materi belum diisi.')}</div>`;
    case 'image': return c.assetUrl ? `<figure class="imgblk" style="margin:0"><img src="${esc(c.assetUrl)}" alt="${esc(c.alt||c.caption||'')}">${c.caption?`<figcaption>${esc(c.caption)}</figcaption>`:''}</figure>` : '<div class="note">Gambar belum diunggah.</div>';
    case 'video': {
      let v = c.source==='upload' && c.assetUrl ? `<video src="${esc(c.assetUrl)}" data-vk="${esc(k)}" controls playsinline preload="metadata"></video>${(S.mySub.watched||{})[k]?'<span class="status done" style="align-self:flex-start">Sudah ditonton</span>':''}`
        : c.url ? `<a class="linkcard" href="${esc(safeUrl(c.url))}" target="_blank" rel="noopener" data-watch="${esc(k)}"><span class="play">${ic('play')}</span><span class="grow"><b>Tonton di ${esc(videoHost(c.url))}</b><div class="u">${esc(c.url)}</div></span>${ic('link')}</a>` : '<div class="note">Video belum ditambahkan.</div>';
      return v + (c.notes?`<div class="rt">${richText(c.notes)}</div>`:''); }
    case 'resource': { const href = c.source==='upload' ? c.assetUrl : safeUrl(c.url);
      return (href ? `<a class="linkcard" href="${esc(href)}" target="_blank" rel="noopener"><span class="play" style="background:var(--t-resource)">${ic('download')}</span><span class="grow"><b>${esc(c.fileName||'Buka lampiran')}</b><div class="u">${c.source==='upload'?fmtSize(c.fileSize):esc(c.url)}</div></span></a>` : '<div class="note">Lampiran belum ditambahkan.</div>') + (c.desc?`<div class="rt">${richText(c.desc)}</div>`:''); }
    case 'live': return `<div class="subbox"><span class="eyebrow">Jadwal</span><b style="font-size:1.05rem">${esc(fmtDT(c.datetime)||'Belum dijadwalkan')}</b>${(S.settings.calendarLinks!==false) && c.datetime ? `<a class="btn sm" style="align-self:flex-start" href="${esc(gcalUrl(b.title + ' · ' + course.title, c.datetime, c.meetUrl, c.agenda))}" target="_blank" rel="noopener">${ic('bell')}Tambah ke Google Calendar</a>`:''}${c.meetUrl?`<a class="btn primary" style="align-self:flex-start" href="${esc(safeUrl(c.meetUrl))}" target="_blank" rel="noopener">${ic('live')}Gabung sesi</a><span class="mono muted" style="font-size:.78rem;overflow-wrap:anywhere">${esc(c.meetUrl)}</span>`:''}</div>${c.agenda?`<div class="rt">${richText(c.agenda)}</div>`:''}`;
    case 'tasklab': {
      const steps = (c.steps||[]).filter(s=>s.trim()), checked = (S.mySub.steps||{})[k] || [];
      const lab = c.labMode==='library' && c.labId ? findLab(c.labId) : null;
      return `${c.objective?`<div class="rt"><p><b>Tujuan.</b> ${esc(c.objective)}</p></div>`:''}
        <div class="row">${c.environment?`<span class="chip t-tasklab">${ic('tasklab')}${esc(c.environment)}</span>`:''}${lab?`<span class="chip t-tasklab">${ic('terminal')}${esc(lab.os||'Linux')}</span>`:''}${c.points?`<span class="chip">${esc(c.points)} poin</span>`:''}${c.deadline?`<span class="chip">Tenggat ${esc(fmtDate(c.deadline+'T12:00'))}</span>`:''}</div>
        ${c.labMode==='library' ? (canWork ? labRuntime(lab, k) : `<div class="lockcard">${ic('lock')}<span>Terminal lab terbuka setelah Anda terdaftar.</span></div>`) : c.labMode==='link' && c.labUrl ? `<a class="btn" style="align-self:flex-start" href="${esc(safeUrl(c.labUrl))}" target="_blank" rel="noopener">${ic('link')}Buka lab</a>` : ''}
        ${steps.length?`<div class="checklist">${steps.map((s,i)=>`<label><input type="checkbox" data-action-change="step-check" data-k="${esc(k)}" data-i="${i}" ${checked.includes(i)?'checked':''} ${canWork?'':'disabled'}><span><span class="n">Langkah ${i+1}</span><br>${esc(s)}</span></label>`).join('')}</div>`:''}
        ${c.hints?`<details class="note"><summary style="cursor:pointer;font-weight:600">Lihat petunjuk</summary><div class="rt" style="margin-top:8px">${richText(c.hints)}</div></details>`:''}
        ${canWork ? `<div class="subbox"><h3>Kirim hasil lab</h3>
          ${c.flagHash?`<div class="field"><label for="flag-in-${esc(b.id)}">Flag</label><input class="inp mono" id="flag-in-${esc(b.id)}" data-keep placeholder="TRM{...}" autocomplete="off" value="${esc(keepVal('flag-in-'+b.id) || (ans?.flagOk?ans.flagShown||'':''))}"></div>`:''}
          ${c.needReport?`<div class="field"><label for="rep-in-${esc(b.id)}">Laporan singkat / tautan write-up</label><textarea class="inp" id="rep-in-${esc(b.id)}" data-keep placeholder="Ringkas langkah, temuan, dan mitigasi.">${esc(keepVal('rep-in-'+b.id) || ans?.answer || '')}</textarea></div>`:''}
          ${lab && lab.mode==='sim' ? '<span class="hint">Riwayat perintah terminal ikut terkirim agar pengajar bisa melihat proses Anda.</span>' : ''}
          <button class="btn primary" style="align-self:flex-start" data-action="submit-lab" data-k="${esc(k)}">${ans?'Kirim ulang':'Kirim'}</button>
          ${ans?answerResult(ans, c):''}</div>` : ''}`; }
    case 'minitask': {
      // Auto-checked Mini Task: same layout the participant gets in the lesson.
      if(parseMtChecks(c.checks).length) return mtPreviewHTML(b);
      const t = c.answerType||'text', pf = S.pendingFile[k];
      return `<div class="rt">${richText(c.prompt,'Instruksi belum diisi.')}</div>
        <div class="row">${c.points?`<span class="chip">${esc(c.points)} poin</span>`:''}${c.deadline?`<span class="chip">Tenggat ${esc(fmtDate(c.deadline+'T12:00'))}</span>`:''}</div>
        ${c.rubric?`<details class="note"><summary style="cursor:pointer;font-weight:600">Rubrik penilaian</summary><div class="rt" style="margin-top:8px">${richText(c.rubric)}</div></details>`:''}
        ${canWork ? `<div class="subbox"><h3>Jawaban Anda</h3>
          ${t==='text'||t==='any'?`<textarea class="inp" id="mt-text-${esc(b.id)}" data-keep placeholder="Tulis jawaban" aria-label="Jawaban teks">${esc(keepVal('mt-text-'+b.id) || ans?.answer || '')}</textarea>`:''}
          ${t==='link'||t==='any'?`<input class="inp" id="mt-link-${esc(b.id)}" data-keep type="url" placeholder="https://…" aria-label="Tautan jawaban" value="${esc(keepVal('mt-link-'+b.id) || ans?.link || '')}">`:''}
          ${t==='file'||t==='any'?`<div class="row"><button class="btn" data-action="mt-file" data-k="${esc(k)}">${ic('upload')}${S.uploading[k]?'Mengunggah…':'Lampirkan file'}</button><span class="muted">${esc(pf?.fileName || ans?.fileName || '')}</span></div>`:''}
          <button class="btn primary" style="align-self:flex-start" data-action="submit-mt" data-k="${esc(k)}" ${S.uploading[k]?'disabled':''}>${ans?'Kirim ulang':'Kirim jawaban'}</button>
          ${ans?answerResult(ans, c):''}</div>` : ''}`; }
  }
  return '';
}
function answerResult(a, c){
  let out = '';
  if(a.flagChecked) out += `<div class="result ${a.flagOk?'ok':'bad'}">${a.flagOk?'Flag benar.':'Flag belum tepat. Periksa lagi lalu kirim ulang.'}</div>`;
  if(a.status==='graded') out += `<div class="result ok">Dinilai: <b class="num">${esc(a.score)}${c.points?' / '+esc(c.points):''}</b>${a.feedback?` · ${esc(a.feedback)}`:''}</div>`;
  else out += `<div class="result info">Terkirim ${fmtDate(a.at)}. Menunggu penilaian pengajar.</div>`;
  return out;
}
function certificateSVG(c){
  const name = S.myName || 'Peserta', date = new Date().toLocaleDateString('id-ID',{day:'numeric',month:'long',year:'numeric'});
  const e = s => esc(s);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1123 794" width="1123" height="794"><rect width="1123" height="794" fill="#F7F8FC"/><rect x="28" y="28" width="1067" height="738" fill="none" stroke="${e(c.color||'#2F47D8')}" stroke-width="6"/><rect x="44" y="44" width="1035" height="706" fill="none" stroke="#C9D1E6" stroke-width="1.5"/>
  <text x="561" y="160" text-anchor="middle" font-family="Georgia,serif" font-size="22" letter-spacing="6" fill="#5A6580">${e((S.settings.siteName||'TRAMAVERSE ACADEMY').toUpperCase())}</text>
  <text x="561" y="240" text-anchor="middle" font-family="Georgia,serif" font-size="54" fill="#121A2E">Sertifikat Penyelesaian</text>
  <text x="561" y="310" text-anchor="middle" font-family="Helvetica,Arial,sans-serif" font-size="20" fill="#5A6580">diberikan kepada</text>
  <text x="561" y="390" text-anchor="middle" font-family="Georgia,serif" font-size="48" font-style="italic" fill="${e(c.color||'#2F47D8')}">${e(name)}</text>
  <line x1="311" y1="415" x2="811" y2="415" stroke="#C9D1E6"/>
  <text x="561" y="465" text-anchor="middle" font-family="Helvetica,Arial,sans-serif" font-size="20" fill="#121A2E">atas keberhasilan menyelesaikan kursus</text>
  <text x="561" y="510" text-anchor="middle" font-family="Helvetica,Arial,sans-serif" font-size="28" font-weight="bold" fill="#121A2E">${e(c.title)}</text>
  <text x="250" y="660" text-anchor="middle" font-family="Helvetica,Arial,sans-serif" font-size="16" fill="#5A6580">${e(date)}</text><line x1="150" y1="635" x2="350" y2="635" stroke="#C9D1E6"/>
  <text x="873" y="660" text-anchor="middle" font-family="Helvetica,Arial,sans-serif" font-size="16" fill="#5A6580">${e(S.settings.certSigner || c.instructor || 'Pengajar')}</text><line x1="773" y1="635" x2="973" y2="635" stroke="#C9D1E6"/>
  <text x="561" y="720" text-anchor="middle" font-family="monospace" font-size="12" fill="#95A1BD">ID ${e(c.id)}-${e((S.uid||'local').slice(-6))}</text></svg>`;
}

/* ================= Discussion ================= */
function discussionPanel(course, l){
  const ts = threadsOf(p => p.courseId===course.id && p.lessonId===l.id);
  const can = hasAccess(course.id) && S.uid;
  ensureNames(ts.flatMap(t=>[t.uid, ...t.replies.map(r=>r.uid)]));
  return `<section class="panel"><div class="panel-head"><h3>Diskusi lesson ini</h3><span class="muted num">${ts.length} topik</span></div>
    ${can?`<div class="field"><textarea class="inp" id="ask-${esc(l.id)}" data-keep placeholder="Tanyakan sesuatu tentang lesson ini…" aria-label="Pertanyaan">${esc(keepVal('ask-'+l.id))}</textarea><button class="btn primary sm" style="align-self:flex-start" data-action="post" data-cid="${esc(course.id)}" data-lid="${esc(l.id)}">${ic('chat')}Kirim pertanyaan</button></div>`:'<span class="muted">Daftar kursus untuk ikut berdiskusi.</span>'}
    ${ts.map(t=>threadHTML(t, can)).join('')}</section>`;
}
function threadHTML(t, canReply, showCtx){
  const rk = `rep-${t.uid}-${t.pid}`;
  return `<div class="post ${t.hidden?'hid':''}">
    <div class="post-head"><div class="avatar">${esc(initials(nameOf(t.uid)))}</div><div class="grow"><b>${esc(nameOf(t.uid))}</b>${t.staff?' <span class="staff">Pengajar</span>':''}<div class="muted" style="font-size:.78rem">${fmtAgo(t.at)}${showCtx?` · ${esc(findCourse(t.courseId)?.title||'')} · ${esc(resolveKey(keyOf(t.courseId,t.lessonId)).lesson?.title||'')}`:''}</div></div>
      ${t.hidden?'<span class="status draft">Disembunyikan</span>':''}
      ${S.canEdit?`<button class="btn sm ghost" data-action="post-hide" data-uid="${esc(t.uid)}" data-pid="${esc(t.pid)}" data-v="${t.hidden?'0':'1'}">${ic(t.hidden?'eye':'eyeoff')}${t.hidden?'Tampilkan':'Sembunyikan'}</button>`:''}</div>
    <div class="post-text">${esc(t.text)}</div>
    ${t.replies.length?`<div class="replies">${t.replies.map(r=>`<div class="reply ${r.hidden?'hid':''}"><span class="who"><b>${esc(nameOf(r.uid))}</b>${r.staff?' <span class="staff">Pengajar</span>':''} · ${fmtAgo(r.at)}${S.canEdit?` · <a href="#" data-action="post-hide" data-uid="${esc(r.uid)}" data-pid="${esc(r.pid)}" data-v="${r.hidden?'0':'1'}">${r.hidden?'tampilkan':'sembunyikan'}</a>`:''}</span><span class="post-text">${esc(r.text)}</span></div>`).join('')}</div>`:''}
    ${canReply?`<div class="row" style="flex-wrap:nowrap"><input class="inp" id="${esc(rk)}" data-keep placeholder="Tulis balasan…" value="${esc(keepVal(rk))}" aria-label="Balasan"><button class="btn sm" data-action="reply" data-uid="${esc(t.uid)}" data-pid="${esc(t.pid)}" data-cid="${esc(t.courseId)}" data-lid="${esc(t.lessonId)}">Balas</button></div>`:''}
  </div>`;
}
function viewDiscuss(){
  if(S.canEdit) return `<iframe src="/lms/admin-diskusi" title="Diskusi Peserta" style="display:block;width:100%;height:calc(100dvh - 60px);min-height:780px;border:0;border-radius:12px" ></iframe>`;
  const f = S.df;
  let ts = threadsOf(p => (f.course==='all' || p.courseId===f.course) && (S.canEdit || hasAccess(p.courseId)));
  if(S.canEdit && f.mode==='open') ts = ts.filter(t=>!t.hidden && !t.replies.some(r=>r.staff));
  if(S.canEdit && f.mode==='hidden') ts = ts.filter(t=>t.hidden || t.replies.some(r=>r.hidden));
  ensureNames(ts.flatMap(t=>[t.uid, ...t.replies.map(r=>r.uid)]));
  return `<div class="head"><div><span class="eyebrow">Tanya jawab per lesson</span><h1>Diskusi</h1></div></div>
  <div class="filters">
    ${S.canEdit?`<div class="seg" role="group">${[['open','Belum dijawab'],['all','Semua'],['hidden','Disembunyikan']].map(([k,l])=>`<button data-action="df-mode" data-v="${k}" class="${f.mode===k?'on':''}">${l}</button>`).join('')}</div>`:''}
    <div class="field"><label for="df-course">Kursus</label><select class="inp" id="df-course" data-filter="df.course"><option value="all">Semua kursus</option>${S.courses.filter(c=>S.canEdit||hasAccess(c.id)).map(c=>`<option value="${esc(c.id)}" ${f.course===c.id?'selected':''}>${esc(c.title)}</option>`).join('')}</select></div>
  </div>
  ${ts.length ? `<div class="subs">${ts.map(t=>threadHTML(t, !!S.uid, true)).join('')}</div>` : emptyBox('chat', S.canEdit && f.mode==='open' ? 'Semua pertanyaan sudah dijawab' : 'Belum ada diskusi', 'Pertanyaan peserta dari bawah setiap lesson muncul di sini. Aktifkan diskusi di Editor → Pengaturan.')}`;
}

/* ================= People ================= */
function viewPeople(){
  if(!S.canEdit) return emptyBox('lock','Khusus pengajar','');
  const f = S.pf; let list = S.members.filter(m=>m.id!==S.uid);
  ensureNames(list.map(m=>m.id));
  if(f.course!=='all') list = list.filter(m => hasAccessFor(f.course, m.id));
  if(f.q) list = list.filter(m => nameOf(m.id).toLowerCase().includes(f.q.toLowerCase()));
  list.sort((a,b)=>(b.lastSeen||0)-(a.lastSeen||0));
  const spent = uid => Object.values(memberOf(uid)?.orders||{}).filter(o=>o.status==='paid').reduce((a,o)=>a+(+o.final||0),0);
  return `<div class="head"><div><span class="eyebrow">Terdeteksi otomatis saat membuka halaman</span><h1>Peserta</h1></div><button class="btn" data-action="export-people">${ic('download')}Ekspor CSV</button></div>
  <div class="filters">
    <label class="search" style="max-width:360px">${ic('search')}<input id="pf-q" data-filter="pf.q" type="search" placeholder="Cari nama" value="${esc(f.q)}" aria-label="Cari peserta"></label>
    <div class="field"><label for="pf-course">Kursus</label><select class="inp" id="pf-course" data-filter="pf.course"><option value="all">Semua peserta</option>${S.courses.map(c=>`<option value="${esc(c.id)}" ${f.course===c.id?'selected':''}>${esc(c.title)}</option>`).join('')}</select></div>
    <span class="muted num" style="padding-bottom:8px">${list.length} peserta</span>
  </div>
  ${list.length ? `<div class="tbl-wrap"><table><thead><tr><th>Peserta</th><th>Kategori</th><th>Kursus</th><th>Progres</th><th class="num">Tugas</th><th class="num">Belanja</th><th>Bergabung</th><th>Terakhir aktif</th><th></th></tr></thead><tbody>
    ${list.map(m=>{ const en = enrollmentsOf(m.id), sub = subOf(m.id); const prog = en.length ? Math.round(en.reduce((a,cid)=>a+progressFor(findCourse(cid), sub),0)/en.length) : 0;
      return `<tr><td><div class="row" style="flex-wrap:nowrap"><div class="avatar">${esc(initials(nameOf(m.id)))}</div><b>${esc(nameOf(m.id))}</b></div></td><td>${esc(m.category||'—')}</td><td>${en.length}</td><td><div class="row" style="flex-wrap:nowrap"><div class="minibar" style="width:80px"><span style="width:${prog}%"></span></div><span class="num muted">${prog}%</span></div></td><td class="num">${Object.keys(sub.answers||{}).length}</td><td class="num">${rp(spent(m.id))}</td><td>${fmtDate(m.joinedAt)}</td><td>${fmtAgo(m.lastSeen)}</td><td><button class="btn sm" data-action="person" data-id="${esc(m.id)}">Detail</button></td></tr>`; }).join('')}
  </tbody></table></div>` : emptyBox('users','Belum ada peserta','Bagikan halaman ini ke peserta dengan akses “can use”. Mereka tercatat begitu membuka halaman.')}`;
}
function personModal(uid){
  const m = memberOf(uid) || {}, sub = subOf(uid), orders = Object.entries(m.orders||{}).map(([oid,o])=>({...o,oid})).sort((a,b)=>b.at-a.at);
  const en = S.courses.filter(c => hasAccessFor(c.id, uid));
  const posts = allPosts().filter(p=>p.uid===uid);
  modal(`<div class="row" style="justify-content:space-between;flex-wrap:nowrap"><div class="row" style="flex-wrap:nowrap"><div class="avatar">${esc(initials(nameOf(uid)))}</div><div><h2>${esc(nameOf(uid))}</h2><span class="muted" style="font-size:.8rem">${m.category?esc(m.category)+' · ':''}Bergabung ${fmtDate(m.joinedAt)} · aktif ${fmtAgo(m.lastSeen)}</span></div></div><button class="icon-btn" aria-label="Tutup" data-action="close-modal-btn">${ic('x')}</button></div>
    <button class="btn sm" style="align-self:flex-start" data-action="open-profile" data-id="${esc(uid)}">${ic('users')}Go to Profile</button>
    <h3>Kursus</h3>
    ${en.length ? `<div class="list">${en.map(c=>`<div class="li"><div class="grow"><div class="t">${esc(c.title)}</div><div class="progress" style="margin-top:6px"><span style="width:${progressFor(c, sub)}%"></span></div></div><span class="num muted">${progressFor(c, sub)}%</span><button class="btn sm danger" data-action="revoke" data-uid="${esc(uid)}" data-cid="${esc(c.id)}">Cabut</button></div>`).join('')}</div>` : '<p class="muted">Belum terdaftar di kursus mana pun.</p>'}
    <div class="row"><select class="inp" id="grant-course" style="flex:1"><option value="">Beri akses ke kursus…</option>${S.courses.filter(c=>!hasAccessFor(c.id, uid)).map(c=>`<option value="${esc(c.id)}">${esc(c.title)}</option>`).join('')}</select><button class="btn primary" data-action="grant" data-uid="${esc(uid)}">${ic('plus')}Beri akses</button></div>
    <h3>Pesanan</h3>
    ${orders.length ? `<div class="list">${orders.map(o=>`<div class="li"><div class="grow"><div class="t">${esc(findCourse(o.courseId)?.title||'Kursus dihapus')}</div><div class="s">${ORDER_KIND[o.kind]||''} · ${fmtDate(o.at)}</div></div><b class="num">${o.status==='free'?'Gratis':rp(o.final ?? o.price)}</b><span class="status ${ORDER_STATUS[o.status]?.[1]}">${ORDER_STATUS[o.status]?.[0]}</span></div>`).join('')}</div>` : '<p class="muted">Belum ada pesanan.</p>'}
    ${(S.settings.badges||[]).length?`<h3>Lencana</h3><div class="pill-row">${badgesFor(uid).map(badgeChip).join('') || '<span class="muted">Belum ada lencana.</span>'}</div>`:''}
    <h3>Aktivitas</h3>
    <div class="row muted" style="font-size:.86rem"><span>${Object.keys(sub.answers||{}).length} jawaban tugas</span>·<span>${(sub.attempts||[]).length} percobaan kuis</span>·<span>${posts.length} pesan diskusi</span></div>`);
}

/* ================= Sales ================= */
function viewSales(){
  if(!S.canEdit) return emptyBox('lock','Khusus pengajar','');
  return `<div class="head"><div><span class="eyebrow">Pembayaran transfer · dikonfirmasi admin</span><h1>Penjualan</h1></div>
    <div class="row"><button class="btn" data-action="manual-sale">${ic('plus')}Catat penjualan manual</button><button class="btn" data-action="export-orders">${ic('download')}Ekspor CSV</button></div></div>
  ${ordersPanel()}`;
}
function ordersPanel(){
  const rev = revenue(), f = S.of; let list = allOrders();
  ensureNames(list.map(o=>o.uid));
  if(f.status!=='all') list = list.filter(o=>o.status===f.status);
  if(f.course!=='all') list = list.filter(o=>o.courseId===f.course);
  if(f.q) list = list.filter(o => (nameOf(o.uid)+' '+o.oid+' '+(o.coupon||'')+' '+(o.giftTo||'')).toLowerCase().includes(f.q.toLowerCase()));
  const pending = allOrders().filter(o=>o.status==='pending').length;
  return `<div class="kpis auto">
    <div class="kpi"><span class="eyebrow">Total pendapatan</span><b>${rp(rev.total)}</b><small>${rev.count} pesanan lunas</small></div>
    <div class="kpi"><span class="eyebrow">Bulan ini</span><b>${rp(rev.month)}</b><small>${new Date().toLocaleDateString('id-ID',{month:'long',year:'numeric'})}</small></div>
    <div class="kpi ${pending?'attn':''}"><span class="eyebrow">Menunggu konfirmasi</span><b>${pending}</b><small>cek mutasi rekening</small></div>
    <div class="kpi"><span class="eyebrow">Pembeli</span><b>${rev.buyers}</b><small>rata-rata ${rp(rev.count?rev.total/rev.count:0)}</small></div>
  </div>
  <div class="filters">
    <label class="search" style="max-width:320px">${ic('search')}<input id="of-q" data-filter="of.q" type="search" placeholder="Nama, ID pesanan, kode" value="${esc(f.q)}" aria-label="Cari pesanan"></label>
    <div class="field"><label for="of-status">Status</label><select class="inp" id="of-status" data-filter="of.status"><option value="all">Semua</option>${Object.entries(ORDER_STATUS).map(([k,v])=>`<option value="${k}" ${f.status===k?'selected':''}>${v[0]}</option>`).join('')}</select></div>
    <div class="field"><label for="of-course">Kursus</label><select class="inp" id="of-course" data-filter="of.course"><option value="all">Semua kursus</option>${S.courses.map(c=>`<option value="${esc(c.id)}" ${f.course===c.id?'selected':''}>${esc(c.title)}</option>`).join('')}</select></div>
  </div>
  ${list.length ? `<div class="tbl-wrap"><table><thead><tr><th>Tanggal</th><th>Pembeli</th><th>Kursus</th><th>Jenis</th><th class="num">Harga</th><th>Kode</th><th>Bukti</th><th>Status</th><th>Aksi</th></tr></thead><tbody>
    ${list.map(o=>{ const c = findCourse(o.courseId); const v = o.coupon || o.voucher ? applyVoucher(findVoucher(o.coupon||o.voucher), o.courseId, +o.price||0) : null; const est = o.final ?? withTax(v && v.ok ? v.amount : o.price, o.taxPct||0);
      return `<tr><td>${fmtDate(o.at)}<div class="mono muted" style="font-size:.7rem">${esc(o.oid)}</div></td><td><b>${esc(nameOf(o.uid))}</b>${o.giftTo?`<div class="muted" style="font-size:.76rem">${ic('gift').replace('<svg','<svg style="width:12px;height:12px;vertical-align:-2px"')} untuk ${esc(o.giftTo)}</div>`:''}</td><td>${esc(c?.title||'Kursus dihapus')}</td><td>${ORDER_KIND[o.kind]||o.kind}</td>
      <td class="num">${o.status==='free'?'Gratis':`${o.list && +o.list>+est?`<s class="muted">${rp(o.list)}</s><br>`:''}<b>${rp(est)}</b>`}</td>
      <td>${o.coupon||o.voucher?`<span class="mono">${esc(o.coupon||o.voucher)}</span><br><span class="status ${v&&v.ok?'done':'fail'}">${v&&v.ok?'valid':esc(v?.why||'')}</span>`:''}${o.giftCode?`<span class="mono">${esc(o.giftCode)}</span>`:''}</td>
      <td>${o.proofUrl?`<a href="${esc(o.proofUrl)}" target="_blank" rel="noopener">Lihat</a>`:o.paidClaim?'<span class="muted">Mengaku sudah transfer</span>':''}</td>
      <td><span class="status ${ORDER_STATUS[o.status]?.[1]||'draft'}">${ORDER_STATUS[o.status]?.[0]||o.status}</span></td>
      <td><div class="row" style="flex-wrap:nowrap">${o.status==='pending'?`<button class="btn sm primary" data-action="order-approve" data-uid="${esc(o.uid)}" data-oid="${esc(o.oid)}">Konfirmasi</button><button class="btn sm" data-action="order-reject" data-uid="${esc(o.uid)}" data-oid="${esc(o.oid)}">Tolak</button>`+(S.settings.remindPayments && Date.now()-(o.at||0) > 864e5 ? `<button class="btn sm ghost" data-action="copy-msg" data-tpl="reminder" data-uid="${esc(o.uid)}" data-oid="${esc(o.oid)}">Salin pengingat</button>` : ''):o.status==='paid'?`<button class="btn sm ghost" data-action="copy-msg" data-tpl="${o.kind==='gift'?'gift':'payment'}" data-uid="${esc(o.uid)}" data-oid="${esc(o.oid)}">Salin pesan</button><button class="btn sm ghost" data-action="order-refund" data-uid="${esc(o.uid)}" data-oid="${esc(o.oid)}">Refund</button>`:''}</div></td></tr>`; }).join('')}
  </tbody></table></div>` : emptyBox('cart','Belum ada pesanan','Peserta membeli dari halaman kursus. Anda juga bisa mencatat penjualan offline lewat “Catat penjualan manual”.')}`;
}
function vouchersPanel(){
  const vs = [...S.vouchers].sort((a,b)=>(b.createdAt||0)-(a.createdAt||0));
  return `<section class="panel"><h3>Buat kode</h3>
    <div class="f3">
      <div class="field"><label for="vc-code">Kode</label><div class="row" style="flex-wrap:nowrap"><input class="inp mono" id="vc-code" data-keep placeholder="HEMAT50" style="text-transform:uppercase" value="${esc(keepVal('vc-code'))}"><button class="btn sm" data-action="vc-gen" title="Buat kode acak">Acak</button></div></div>
      <div class="field"><label for="vc-type">Jenis</label><select class="inp" id="vc-type" data-keep>${[['percent','Diskon persen'],['fixed','Potongan rupiah'],['free','Akses gratis (hadiah)']].map(([v,l])=>`<option value="${v}" ${keepVal('vc-type')===v?'selected':''}>${l}</option>`).join('')}</select></div>
      <div class="field"><label for="vc-value">Nilai</label><input class="inp num" id="vc-value" data-keep type="number" min="0" placeholder="50" value="${esc(keepVal('vc-value'))}"><span class="hint">Persen atau rupiah; diabaikan untuk akses gratis</span></div>
    </div>
    <div class="f3">
      <div class="field"><label for="vc-course">Berlaku untuk</label><select class="inp" id="vc-course" data-keep><option value="all">Semua kursus</option>${S.courses.map(c=>`<option value="${esc(c.id)}" ${keepVal('vc-course')===c.id?'selected':''}>${esc(c.title)}</option>`).join('')}</select></div>
      <div class="field"><label for="vc-max">Batas pemakaian</label><input class="inp num" id="vc-max" data-keep type="number" min="0" placeholder="Tanpa batas" value="${esc(keepVal('vc-max'))}"></div>
      <div class="field"><label for="vc-exp">Berlaku sampai</label><input class="inp" id="vc-exp" data-keep type="date" value="${esc(keepVal('vc-exp'))}"></div>
    </div>
    <button class="btn primary" style="align-self:flex-start" data-action="vc-create">${ic('tag')}Simpan kode</button></section>
  ${vs.length ? `<div class="tbl-wrap"><table><thead><tr><th>Kode</th><th>Jenis</th><th>Kursus</th><th class="num">Dipakai</th><th>Berlaku sampai</th><th>Aktif</th><th></th></tr></thead><tbody>
    ${vs.map(v=>`<tr><td><span class="mono"><b>${esc(v.id)}</b></span> <button class="icon-btn" aria-label="Salin kode" data-action="copy" data-text="${esc(v.id)}">${ic('copy')}</button>${v.gift?`<div class="muted" style="font-size:.74rem">${ic('gift').replace('<svg','<svg style="width:12px;height:12px;vertical-align:-2px"')} hadiah dari ${esc(nameOf(v.buyer))}</div>`:''}</td>
      <td>${v.type==='percent'?esc(v.value)+'%':v.type==='fixed'?rp(v.value):'Akses gratis'}</td><td>${v.courseId==='all'||!v.courseId?'Semua':esc(findCourse(v.courseId)?.title||'—')}</td><td class="num">${v.used||0}${v.maxUses?' / '+v.maxUses:''}</td><td>${v.expires?fmtDate(v.expires+'T12:00'):'—'}</td>
      <td><label class="pubchk"><input type="checkbox" data-vc-active="${esc(v.id)}" ${v.active!==false?'checked':''}> ${v.active!==false?'Aktif':'Nonaktif'}</label></td>
      <td><button class="icon-btn danger ${S.armed==='vc-'+v.id?'armed':''}" aria-label="Hapus kode" data-action="vc-del" data-id="${esc(v.id)}">${ic('trash')}</button></td></tr>`).join('')}
  </tbody></table></div>` : emptyBox('tag','Belum ada kode','Kode diskon dipakai saat checkout. Kode hadiah dibuat otomatis saat pesanan hadiah dikonfirmasi.')}`;
}
function checkoutModal(cid, gift){
  const c = findCourse(cid), p = priceInfo(c);
  modal(`<div class="row" style="justify-content:space-between"><h2>${gift?'Beli sebagai hadiah':'Beli kursus'}</h2><button class="icon-btn" aria-label="Tutup" data-action="close-modal-btn">${ic('x')}</button></div>
    <div class="li" style="border:0;padding:0"><div class="swatch" style="background:${esc(c.color||COLORS[0])}">${esc((c.category||'TV').slice(0,2).toUpperCase())}</div><div class="grow"><div class="t">${esc(c.title)}</div>${priceTag(c)}</div></div>
    ${gift?`<div class="f2"><div class="field"><label for="co-giftto">Untuk siapa</label><input class="inp" id="co-giftto" placeholder="Nama atau email penerima"></div><div class="field"><label for="co-msg">Pesan (opsional)</label><input class="inp" id="co-msg" placeholder="Selamat belajar!"></div></div><div class="note">Setelah pembayaran dikonfirmasi, Anda menerima <b>kode hadiah</b> di “Pesanan saya” untuk diberikan ke penerima.</div>`:''}
    <div class="field"><label for="co-coupon">Kode diskon (opsional)</label><input class="inp mono" id="co-coupon" placeholder="HEMAT50" style="text-transform:uppercase"><span class="hint">Potongan dihitung admin saat konfirmasi pembayaran.</span></div>
    <div class="kv" style="grid-template-columns:minmax(0,1fr) auto;border-top:1px solid var(--line);padding-top:12px"><span>Subtotal</span><b class="num">${rp(p.price)}</b>${taxPct()?`<span>${esc(S.settings.taxLabel||'Pajak')} ${taxPct()}%</span><b class="num">${rp(withTax(p.price)-p.price)}</b>`:''}<span>Total sebelum kode</span><b class="num" style="font-size:1.2rem">${rp(withTax(p.price))}</b></div>
    ${usdHint(withTax(p.price))}
    ${consentHTML()}
    <button class="btn primary lg" style="justify-content:center" data-action="place-order" data-id="${esc(cid)}" data-gift="${gift?1:''}">Buat pesanan</button>`);
}
function paymentModal(oid){
  const o = (S.myMember.orders||{})[oid]; if(!o) return;
  const c = findCourse(o.courseId);
  modal(`<div class="row" style="justify-content:space-between"><h2>Selesaikan pembayaran</h2><button class="icon-btn" aria-label="Tutup" data-action="close-modal-btn">${ic('x')}</button></div>
    <div class="kv"><span>ID pesanan</span><code>${esc(oid)}</code><button class="icon-btn" aria-label="Salin ID" data-action="copy" data-text="${esc(oid)}">${ic('copy')}</button>
      <span>Kursus</span><span>${esc(c?.title||'')}</span><span></span>
      <span>Nominal</span><code>${rp(o.total ?? o.price)}</code><button class="icon-btn" aria-label="Salin nominal" data-action="copy" data-text="${esc(String(Math.round(o.total ?? o.price)))}">${ic('copy')}</button></div>
    ${o.coupon?`<div class="note">Kode <span class="mono">${esc(o.coupon)}</span> akan dicek admin. Bila valid, kelebihan transfer dikembalikan atau transfer sesuai nominal setelah diskon dari admin.</div>`:''}
    <div class="panel" style="background:var(--bg)"><span class="eyebrow">Transfer ke</span><div class="rt">${richText(S.settings.bankInfo || 'Informasi rekening belum diisi admin.')}</div>${S.settings.paymentNote?`<div class="muted" style="font-size:.86rem">${esc(S.settings.paymentNote)}</div>`:''}${S.settings.contact?`<div class="kv"><span>Konfirmasi</span><code>${esc(S.settings.contact)}</code><button class="icon-btn" aria-label="Salin kontak" data-action="copy" data-text="${esc(S.settings.contact)}">${ic('copy')}</button></div>`:''}</div>
    <div class="row"><button class="btn" data-action="upload-proof" data-oid="${esc(oid)}">${ic('upload')}${o.proofUrl?'Ganti bukti transfer':'Unggah bukti transfer'}</button>${o.proofUrl?'<span class="status done">Bukti terunggah</span>':''}</div>
    <button class="btn primary" style="justify-content:center" data-action="claim-paid" data-oid="${esc(oid)}">${o.paidClaim?'Sudah ditandai':'Saya sudah transfer'}</button>`);
}
function viewMyOrders(){
  const list = allOrders().filter(o=>o.uid===S.uid);
  return `<div class="head"><div><span class="eyebrow">Riwayat</span><h1>Pesanan saya</h1></div></div>
  ${list.length ? `<div class="subs">${list.map(o=>{ const c = findCourse(o.courseId);
    return `<div class="post"><div class="post-head"><div class="grow"><b>${esc(c?.title||'Kursus dihapus')}</b><div class="muted mono" style="font-size:.74rem">${esc(o.oid)} · ${fmtDate(o.at)} · ${ORDER_KIND[o.kind]||''}</div></div><b class="num">${o.status==='free'?'Gratis':rp(o.final ?? o.price)}</b><span class="status ${ORDER_STATUS[o.status]?.[1]}">${ORDER_STATUS[o.status]?.[0]}</span></div>
      ${o.giftTo?`<span class="muted">Hadiah untuk ${esc(o.giftTo)}</span>`:''}
      ${o.giftCode?`<div class="banner">${ic('gift')}<span>Kode hadiah: <b class="mono">${esc(o.giftCode)}</b>. Berikan ke penerima; mereka menukarnya di halaman kursus.</span><button class="btn sm" style="margin-left:auto" data-action="copy" data-text="${esc(o.giftCode)}">${ic('copy')}Salin</button></div>`:''}
      <div class="row">${o.status==='pending' && o.kind!=='voucher'?`<button class="btn sm primary" data-action="pay-info" data-oid="${esc(o.oid)}">Cara bayar & unggah bukti</button>`:''}${(o.status==='paid'||o.status==='free') && hasAccess(o.courseId) && o.kind!=='gift'?`<button class="btn sm" data-action="preview-course" data-id="${esc(o.courseId)}">${ic('play')}Belajar</button>`:''}${o.status==='rejected'&&o.note?`<span class="muted">Alasan: ${esc(o.note)}</span>`:''}</div></div>`; }).join('')}</div>`
  : emptyBox('cart','Belum ada pesanan','Pesanan kursus berbayar, gratis, dan hadiah tercatat di sini.','<a class="btn primary" href="#kursus">Lihat katalog</a>')}`;
}

/* ================= Settings ================= */
/* ================= Quiz (kept from v2) ================= */
function viewQuiz(){
  const z = S.qz;
  if(z.mode==='edit' && S.canEdit) return quizEditor();
  if(z.mode==='solo' && S.solo) return soloView();
  if(z.mode==='host' && S.game) return hostView();
  if(z.mode==='play') return playerView();
  const list = S.quizzes.filter(q => S.canEdit || (q.questions||[]).length);
  return `<div class="head"><div><span class="eyebrow">Terpisah dari lesson</span><h1>Kuis</h1></div>
    <div class="row"><button class="btn" data-action="join-open">${ic('users')}Gabung dengan PIN</button>${S.canEdit?`<button class="btn primary" data-action="new-quiz">${ic('plus')}Kuis baru</button>`:''}</div></div>
  <p class="muted" style="max-width:70ch">Main sendiri dengan timer dan 1 poin per jawaban benar, atau jalankan <b>kuis live</b>: tampilkan PIN di layar kelas, peserta bergabung dari HP, dan papan skor muncul setiap soal.</p>
  ${list.length ? `<div class="cards">${list.map(q=>{ const c = q.courseId && findCourse(q.courseId), k='qdel-'+q.id;
    return `<article class="card"><div class="qcover">${[0,1,2,3].map(i=>`<span class="k${i}" style="display:inline-flex"><span class="shape s${i}" style="background:var(--kc)"></span></span>`).join('')}</div>
      <div class="card-body"><h3>${esc(q.title||'Kuis tanpa judul')}</h3><p>${esc(q.description||'')}</p><div class="meta"><span class="num">${(q.questions||[]).length} soal</span>${c?`<span>${esc(c.title)}</span>`:''}</div></div>
      <div class="card-foot"><button class="btn sm" data-action="solo-start" data-id="${esc(q.id)}">${ic('play')}Main</button>
        ${S.canEdit?`<button class="btn sm primary" data-action="host-start" data-id="${esc(q.id)}" ${S.mode!=='db'?'disabled title="Kuis live butuh mode cloud"':''}>${ic('users')}Live</button>
        <button class="icon-btn" aria-label="Edit kuis" data-action="edit-quiz" data-id="${esc(q.id)}">${ic('edit')}</button>
        <button class="icon-btn danger ${S.armed===k?'armed':''}" aria-label="Hapus kuis" data-action="del-quiz" data-id="${esc(q.id)}">${ic('trash')}</button>`:''}</div></article>`;}).join('')}</div>`
  : emptyBox('quiz','Belum ada kuis','Buat kuis pilihan ganda dengan 4 warna jawaban, timer per soal, dan poin kecepatan.', S.canEdit?`<button class="btn primary" data-action="new-quiz">${ic('plus')}Buat kuis</button>`:'')}`;
}
function quizEditor(){
  if(!S.qz.draft){ const q = findQuiz(S.qz.id); if(q) S.qz.draft = clone(q); }
  const q = S.qz.draft; if(!q){ S.qz.mode='list'; return viewQuiz(); }
  return `<div class="ed-top"><button class="btn ghost" data-action="quiz-back">${ic('back')}${S.draft?'Kembali ke course':'Manajemen Course'}</button><div class="titlebox"><span class="eyebrow">Editor kuis</span><h1>${esc(q.title||'Kuis tanpa judul')}</h1></div><span id="saveState" class="save"><i></i></span><button class="btn" data-action="solo-start" data-id="${esc(q.id)}">${ic('play')}Coba</button></div>
  <section class="panel"><div class="f2">
      <div class="field"><label for="qz-title">Judul kuis</label><input class="inp" id="qz-title" data-root="quiz" data-bind="title" value="${esc(q.title)}" placeholder="Kuis Fondasi Keamanan"></div>
      <div class="field"><label for="qz-course">Terkait kursus</label><select class="inp" id="qz-course" data-root="quiz" data-bind="courseId"><option value="">Tidak terkait</option>${S.courses.map(c=>`<option value="${esc(c.id)}" ${q.courseId===c.id?'selected':''}>${esc(c.title)}</option>`).join('')}</select></div></div>
    <div class="field"><label for="qz-duration">Durasi pengerjaan kuis (menit)</label><input class="inp" id="qz-duration" type="number" min="0" max="1440" step="1" data-root="quiz" data-bind="durationMinutes" data-num value="${Number(q.durationMinutes)||0}"><span class="hint">Batas waktu total sejak soal dimulai, termasuk waktu membaca pembahasan antarsoal. Isi 0 untuk memakai waktu per soal saja. Saat durasi total habis, jawaban dikirim otomatis.</span></div><div class="f2"><label>Tampilan peserta<select class="inp" data-root="quiz" data-bind="presentation"><option value="standard" ${q.presentation!=='game'?'selected':''}>Standar</option><option value="game" ${q.presentation==='game'?'selected':''}>Game interaktif Trami</option></select></label><label><input type="checkbox" data-root="quiz" data-bind="sound" ${q.sound!==false?'checked':''}> Musik & efek suara</label><label><input type="checkbox" data-root="quiz" data-bind="showAnswers" ${q.showAnswers?'checked':''}> Tampilkan benar / salah setelah menjawab</label></div><div class="field"><label for="qz-desc">Deskripsi</label><input class="inp" id="qz-desc" data-root="quiz" data-bind="description" value="${esc(q.description)}" placeholder="Untuk dimainkan di akhir Modul 1"></div></section>
  ${(q.questions||[]).map((x,qi)=>`<section class="qed"><div class="row" style="justify-content:space-between"><b class="mono">Soal ${qi+1}</b><div class="row">
      <label style="font-size:12px">Detik per soal <input class="inp" style="width:100px" type="number" min="5" max="3600" step="1" id="qt-${qi}" data-root="quiz" data-bind="questions.${qi}.time" data-num aria-label="Waktu soal" value="${Number(x.time)||90}"></label>
      <select class="inp" style="width:auto" id="qp-${qi}" data-root="quiz" data-bind="questions.${qi}.points" data-num aria-label="Poin soal">${(q.presentation==='game'?[[1,'1 poin per jawaban benar']]:[[1,'1 poin'],[1000,'Poin standar'],[2000,'Poin ganda'],[0,'Tanpa poin']]).map(([v,l])=>`<option value="${v}" ${+x.points===v?'selected':''}>${l}</option>`).join('')}</select>
      <button class="icon-btn" aria-label="Soal naik" data-action="q-up" data-i="${qi}" ${qi===0?'disabled':''}>${ic('up')}</button><button class="icon-btn" aria-label="Soal turun" data-action="q-down" data-i="${qi}" ${qi===q.questions.length-1?'disabled':''}>${ic('down')}</button>
      <button class="icon-btn danger ${S.armed==='q-'+qi?'armed':''}" aria-label="Hapus soal" data-action="rm-q" data-i="${qi}">${ic('trash')}</button></div></div>
    ${window.TramaRichEditor.render(`qq-${qi}`,`Pertanyaan ${qi+1}`,x.q||'',`data-root="quiz" data-bind="questions.${qi}.q"`)}
    <div class="qopts">${[0,1,2,3].map(oi=>`<label class="qopt k${oi}">${shape(oi)}<input type="text" id="qo-${qi}-${oi}" data-root="quiz" data-bind="questions.${qi}.options.${oi}" value="${esc(x.options?.[oi]||'')}" placeholder="Jawaban ${oi+1}${oi>1?' (opsional)':''}" aria-label="Opsi ${oi+1}"><input type="radio" name="qc-${qi}" value="${oi}" data-root="quiz" data-bind="questions.${qi}.correct" data-num ${+x.correct===oi?'checked':''} aria-label="Opsi ${oi+1} benar"></label>`).join('')}</div>
    <span class="muted" style="font-size:.78rem">Pilih bulatan di jawaban yang benar. Opsi lainnya adalah jawaban salah. Opsi kosong tidak ditampilkan.</span>${window.TramaRichEditor.render(`qex-${qi}`,'Pembahasan jawaban benar dan salah',x.explanation||'',`data-root="quiz" data-bind="questions.${qi}.explanation"`)}</section>`).join('')}
  <button class="btn" style="align-self:flex-start" data-action="add-q">${ic('plus')}Tambah soal</button>`;
}
function playableQs(q){ return (q.questions||[]).filter(x => (x.q||'').trim() && (x.options||[]).filter(o=>(o||'').trim()).length>=2); }
function scoreFor(x, ms){ if(Number(x.points)===1)return 1; const t = (Number(x.time)||20)*1000; const pts = Number(x.points)||0; return Math.round(pts * (1 - Math.min(Math.max(ms,0),t)/t/2)); }
function soloView(){
  const s = S.solo, q = s.quiz, qs = s.qs;
  if(s.phase==='end') return `<div class="stage"><div class="top"><span class="pill">${esc(q.title)}</span><span style="flex:1"></span><button class="btn sm" data-action="quiz-back">${ic('x')}Tutup</button></div>
      <div class="feedback"><span class="eyebrow" style="color:rgba(255,255,255,.75)">Selesai</span><b>${s.score.toLocaleString('id-ID')} poin</b><span class="pts">${s.correct} dari ${qs.length} benar</span></div>
      <div class="row" style="justify-content:center;margin-top:auto"><button class="btn lg" data-action="solo-start" data-id="${esc(q.id)}">${ic('redo')}Main lagi</button></div></div>`;
  const x = qs[s.i], opts = (x.options||[]).map((o,oi)=>({o,oi})).filter(r=>(r.o||'').trim()), revealed = s.phase==='reveal';
  return `<div class="stage ${revealed ? (s.last.ok ? 'good' : 'badx') : ''}">
    <div class="top"><span class="pill">${s.i+1} / ${qs.length}</span><span class="pill">${s.score.toLocaleString('id-ID')} poin</span>${s.streak>1?`<span class="pill">Beruntun ${s.streak}</span>`:''}<span style="flex:1"></span><button class="btn sm" data-action="quiz-back">${ic('x')}Keluar</button></div>
    <div class="quiz-preview-question" style="font-size:24px;font-weight:700;overflow-wrap:anywhere">${richText(x.q)}</div>
    ${revealed ? `<div class="feedback"><b>${s.last.ok?'Benar!':s.last.timeout?'Waktu habis':'Kurang tepat'}</b><span class="pts">+${s.last.pts.toLocaleString('id-ID')}</span></div>` : `<div class="timer"><div class="ring" id="qtimer">${x.time||20}</div><div class="tbar"><span id="qtbar" style="width:100%"></span></div></div>`}
    <div class="tiles">${opts.map(({o,oi})=>`<button class="tile k${oi} ${revealed?(oi===+x.correct?'right':'dim'):''}" data-action="solo-pick" data-oi="${oi}" ${revealed?'disabled':''}>${shape(oi)}<span class="tx">${esc(o)}</span></button>`).join('')}</div>
    ${revealed?`<div class="row" style="justify-content:flex-end"><button class="btn lg" data-action="solo-next">${s.i<qs.length-1?'Soal berikutnya':'Lihat hasil'}${ic('next')}</button></div>`:''}</div>`;
}
function hostView(){
  const g = S.game, players = S.gamePlayers;
  const top = `<div class="top"><span class="pill">${esc(g.title)}</span><span class="pill">PIN ${esc(g.pin)}</span><span class="pill">${players.length} pemain</span><span style="flex:1"></span><button class="btn sm" data-action="host-end">${g.phase==='end'?'Tutup':'Akhiri'}</button></div>`;
  if(g.phase==='lobby') return `<div class="stage">${top}<div style="text-align:center;display:flex;flex-direction:column;gap:10px;align-items:center"><span>Peserta buka menu <b>Kuis → Gabung dengan PIN</b>, lalu masukkan:</span><div class="big-pin">${esc(g.pin)}</div></div>
      <div class="players">${players.length ? players.map(p=>`<span>${esc(p.nick)}</span>`).join('') : '<span style="opacity:.7">Menunggu pemain bergabung…</span>'}</div>
      <div class="row" style="justify-content:center;margin-top:auto"><button class="btn lg" data-action="host-next" ${players.length?'':'disabled'}>Mulai kuis${ic('next')}</button></div></div>`;
  if(g.phase==='end'){ const b = g.board||[];
    return `<div class="stage">${top}<h2>Podium</h2><div class="podium">${[1,0,2].map(i=>b[i]?`<div class="p${i+1}"><span>${esc(b[i].nick)}</span><b class="num">${i+1}</b><small class="num">${b[i].score.toLocaleString('id-ID')}</small></div>`:'<div style="background:none"></div>').join('')}</div>
      <div class="board">${b.slice(3,10).map((p,i)=>`<div><i>${i+4}</i>${esc(p.nick)}<b>${p.score.toLocaleString('id-ID')}</b></div>`).join('')}</div></div>`; }
  const x = g.q, answered = players.filter(p => p.answers && p.answers[g.qIndex] != null);
  const counts = [0,0,0,0]; answered.forEach(p=>{ const k=p.answers[g.qIndex].pick; if(counts[k]!=null) counts[k]++; });
  const revealed = g.phase==='reveal';
  return `<div class="stage">${top}<div class="row" style="justify-content:space-between"><span class="pill">Soal ${g.qIndex+1} / ${g.total}</span><span class="pill">${answered.length} / ${players.length} menjawab</span></div>
    <div class="quiz-preview-question" style="font-size:24px;font-weight:700;overflow-wrap:anywhere">${richText(x.q)}</div>
    ${revealed ? `<div class="board">${(g.board||[]).slice(0,5).map((p,i)=>`<div><i>${i+1}</i>${esc(p.nick)}<b>${p.score.toLocaleString('id-ID')}</b></div>`).join('')}</div>` : `<div class="timer"><div class="ring" id="qtimer">${x.time}</div><div class="tbar"><span id="qtbar" style="width:100%"></span></div></div>`}
    <div class="tiles">${x.options.map((o,oi)=>o?`<div class="tile k${oi} ${revealed?(oi===g.correct?'right':'dim'):''}">${shape(oi)}<span class="tx">${esc(o)}</span>${revealed?`<span class="cnt">${counts[oi]}</span>`:''}</div>`:'').join('')}</div>
    <div class="row" style="justify-content:flex-end">${revealed?`<button class="btn lg" data-action="host-next">${g.qIndex<g.total-1?'Soal berikutnya':'Lihat podium'}${ic('next')}</button>`:`<button class="btn" data-action="host-reveal">Tampilkan jawaban</button>`}</div></div>`;
}
function playerView(){
  const p = S.player;
  if(!p || !p.gid) return `<div class="stage" style="min-height:380px;justify-content:center"><div style="display:flex;flex-direction:column;gap:12px;max-width:340px;width:100%;align-self:center">
      <h2>Gabung kuis live</h2>
      <input class="inp" id="join-pin" data-keep inputmode="numeric" maxlength="6" placeholder="PIN 6 digit" style="font-size:1.4rem;text-align:center;font-weight:700;letter-spacing:.2em;color:#121A2E;background:#fff" value="${esc(keepVal('join-pin'))}">
      <input class="inp" id="join-nick" data-keep maxlength="20" placeholder="Nama panggilan" style="font-size:1.05rem;text-align:center;color:#121A2E;background:#fff" value="${esc(keepVal('join-nick') || (S.myName||'').split(' ')[0])}">
      <button class="btn lg" data-action="join-go" style="justify-content:center" ${S.mode!=='db'?'disabled':''}>Masuk</button>
      ${S.mode!=='db'?'<span style="opacity:.8;font-size:.85rem;text-align:center">Kuis live butuh mode cloud.</span>':''}
      <button class="btn ghost sm" style="color:#fff;align-self:center" data-action="quiz-back">Kembali</button></div></div>`;
  const g = p.game, top = `<div class="top"><span class="pill">${esc(p.nick)}</span>${g?`<span class="pill">${esc(g.title)}</span>`:''}<span style="flex:1"></span><button class="btn sm" data-action="leave-game">Keluar</button></div>`;
  if(!g) return `<div class="stage">${top}<div class="feedback"><b>Menyambungkan…</b></div></div>`;
  const myScore = (g.board||[]).find(b=>b.uid===S.uid), rank = (g.board||[]).findIndex(b=>b.uid===S.uid) + 1;
  if(g.phase==='lobby') return `<div class="stage">${top}<div class="feedback"><b>Anda sudah masuk!</b><span>Lihat nama Anda di layar. Menunggu pengajar memulai…</span></div></div>`;
  if(g.phase==='end') return `<div class="stage">${top}<div class="feedback"><span>Peringkat akhir</span><b class="num">#${rank||'-'}</b><span class="pts">${(myScore?.score||0).toLocaleString('id-ID')} poin</span></div></div>`;
  const mine = p.answers?.[g.qIndex];
  if(g.phase==='reveal'){ const ok = mine && mine.pick===g.correct; return `<div class="stage ${ok?'good':'badx'}">${top}<div class="feedback"><b>${mine?(ok?'Benar!':'Kurang tepat'):'Tidak menjawab'}</b><span class="pts">Total ${(myScore?.score||0).toLocaleString('id-ID')} · peringkat #${rank||'-'}</span></div></div>`; }
  if(mine) return `<div class="stage">${top}<div class="feedback"><b>Jawaban terkirim</b><span>Tunggu jawaban benar diumumkan…</span></div></div>`;
  return `<div class="stage">${top}<div class="timer"><div class="ring" id="qtimer">${g.q.time}</div><div class="tbar"><span id="qtbar" style="width:100%"></span></div></div><h2 style="font-size:1.15rem">${esc(g.q.q)}</h2>
    <div class="tiles" style="flex:1">${g.q.options.map((o,oi)=>o?`<button class="tile k${oi}" style="min-height:96px" data-action="live-pick" data-oi="${oi}">${shape(oi)}<span class="tx">${esc(o)}</span></button>`:'').join('')}</div></div>`;
}
let tickHandle = null;
function tickTimers(){
  clearInterval(tickHandle); const info = currentTimer(); if(!info) return;
  const step = () => { const left = Math.max(0, info.end - Date.now()), r = $('#qtimer'), bar = $('#qtbar'); if(!r){ clearInterval(tickHandle); return; }
    r.textContent = Math.ceil(left/1000); if(bar) bar.style.width = (left/info.dur*100)+'%'; if(left<=0){ clearInterval(tickHandle); info.onEnd && info.onEnd(); } };
  step(); tickHandle = setInterval(step, 200);
}
function currentTimer(){
  if(S.view!=='kuis') return null;
  if(S.qz.mode==='solo' && S.solo && S.solo.phase==='q'){ const x = S.solo.qs[S.solo.i]; const dur=(+x.time||20)*1000; return {end:S.solo.startedAt+dur, dur, onEnd:()=>soloAnswer(null)}; }
  if(S.qz.mode==='host' && S.game && S.game.phase==='question'){ const dur=S.game.q.time*1000; return {end:S.game.qStartedAt+dur, dur, onEnd:()=>hostReveal()}; }
  if(S.qz.mode==='play' && S.player?.game?.phase==='question' && !S.player.answers?.[S.player.game.qIndex]){ const g=S.player.game, dur=g.q.time*1000; return {end:g.qStartedAt+dur, dur}; }
  return null;
}
function soloAnswer(oi){
  const s = S.solo; if(!s || s.phase!=='q') return;
  const x = s.qs[s.i], ms = Date.now() - s.startedAt, ok = oi!==null && oi===+x.correct, pts = ok ? scoreFor(x, ms) : 0;
  s.score += pts; s.streak = ok ? s.streak+1 : 0; if(ok) s.correct++; s.last = {ok, pts, timeout: oi===null}; s.phase = 'reveal'; render();
}
function addAttempt(a){ const arr = (S.mySub.attempts||[]).concat([a]).slice(-200); return patchSub({attempts:arr}); }
async function soloFinish(){
  const s = S.solo; s.phase='end'; render();
  if(S.uid) await addAttempt({id:'a-'+rid(), quizId:s.quiz.id, courseId:s.quiz.courseId||'', score:s.score, correct:s.correct, total:s.qs.length, at:Date.now(), live:false});
}
let hostPlayersUnsub = null, hostChain = Promise.resolve();
function writeGame(patch){ Object.assign(S.game, patch); const data = clone(S.game); hostChain = hostChain.then(()=>S.db.doc('games/'+S.game.id).set(data)).catch(e=>toast(errMsg(e))); return hostChain; }
async function hostStart(quizId){
  const q = findQuiz(quizId); if(!q || !S.db) return;
  const qs = playableQs(q); if(!qs.length){ toast('Kuis ini belum punya soal yang lengkap.'); return; }
  const pin = String(Math.floor(100000 + Math.random()*900000));
  S.game = {id:'g-'+pin, pin, quizId, title:q.title||'Kuis', host:S.uid||'', phase:'lobby', qIndex:-1, total:qs.length, q:null, correct:null, qStartedAt:0, board:[], keys:{}, createdAt:Date.now()};
  S.hostQs = qs; S.gamePlayers = []; S.qz.mode = 'host'; render();
  await writeGame({});
  hostPlayersUnsub && hostPlayersUnsub();
  hostPlayersUnsub = S.db.collection('players').onSnapshot(snap => {
    S.gamePlayers = snap.docs.map(d=>({uid:d.id, ...((d.data()||{}).current||{})})).filter(p=>p.gid===S.game?.id).map(p=>({uid:p.uid, nick:p.nick||'Pemain', answers:p.answers||{}}));
    if(S.game && S.game.phase==='question' && S.gamePlayers.length && S.gamePlayers.every(p=>p.answers[S.game.qIndex]!=null)){ hostReveal(); return; }
    if(S.view==='kuis' && S.qz.mode==='host') render();
  }, () => toast('Daftar pemain tidak bisa dimuat.'));
}
function hostNext(){
  const g = S.game; if(!g) return;
  if(g.qIndex >= g.total-1 && g.phase==='reveal'){ writeGame({phase:'end', q:null}); render(); return; }
  const qi = g.qIndex + 1, x = S.hostQs[qi];
  writeGame({phase:'question', qIndex:qi, correct:null, qStartedAt:Date.now(), q:{q:x.q, options:[0,1,2,3].map(i=>(x.options?.[i]||'').trim()), time:+x.time||20}}); render();
}
function hostReveal(){
  const g = S.game; if(!g || g.phase!=='question') return;
  const keys = {...g.keys, [g.qIndex]: +S.hostQs[g.qIndex].correct};
  const board = S.gamePlayers.map(p => { let score = 0, correct = 0;
    Object.entries(keys).forEach(([qi, corr]) => { const a = p.answers[qi]; if(a && a.pick===corr){ correct++; score += scoreFor(S.hostQs[qi], a.ms); } });
    return {uid:p.uid, nick:p.nick, score, correct}; }).sort((a,b)=>b.score-a.score);
  writeGame({phase:'reveal', correct:keys[g.qIndex], keys, board}); render();
}
function hostEnd(){ if(S.game && S.game.phase!=='end') writeGame({phase:'end', q:null}); hostPlayersUnsub && hostPlayersUnsub(); hostPlayersUnsub = null; S.game = null; S.qz.mode = 'list'; render(); }
let playerGameUnsub = null;
async function joinGame(){
  const pin = (keepVal('join-pin')||'').replace(/\D/g,''), nick = (keepVal('join-nick') || $('#join-nick')?.value || '').trim().slice(0,20);
  if(pin.length!==6){ toast('PIN terdiri dari 6 angka.'); return; }
  if(!nick){ toast('Isi nama panggilan.'); return; }
  if(!S.uid || S.mode!=='db'){ toast('Masuk ke akun LMS untuk ikut kuis live.'); return; }
  const gid = 'g-'+pin, snap = await S.db.doc('games/'+gid).get().catch(()=>null);
  if(!snap || !snap.exists || snap.data().phase==='end'){ toast('PIN tidak ditemukan atau kuis sudah selesai.'); return; }
  try { await S.db.doc('players/'+S.uid).set({current:{gid, nick, joinedAt:Date.now(), answers:{}}}); }
  catch(e){ toast('Tidak bisa bergabung. Minta pengajar memberi akses “can use” ke halaman ini.'); return; }
  S.player = {gid, pin, nick, answers:{}, game:clone(snap.data())};
  playerGameUnsub && playerGameUnsub();
  playerGameUnsub = S.db.doc('games/'+gid).onSnapshot(s => {
    if(!S.player) return; S.player.game = s.exists ? clone(s.data()) : null;
    if(!s.exists){ toast('Kuis ditutup pengajar.'); leaveGame(); return; }
    if(S.player.game.phase==='end') recordLive();
    if(S.view==='kuis' && S.qz.mode==='play') render();
  }, () => {});
  render();
}
async function livePick(oi){
  const p = S.player, g = p?.game; if(!g || g.phase!=='question' || p.answers[g.qIndex]) return;
  const a = {pick:oi, ms:Math.max(0, Date.now() - g.qStartedAt)}; p.answers[g.qIndex] = a; render();
  try { await S.db.doc('players/'+S.uid).update({current:{answers:{[g.qIndex]:a}}}); } catch(e){ toast('Jawaban gagal terkirim.'); }
}
function recordLive(){
  const p = S.player, g = p?.game; if(!g || p.recorded) return;
  const mine = (g.board||[]).find(b=>b.uid===S.uid); if(!mine) return; p.recorded = true;
  addAttempt({id:'a-'+rid(), quizId:g.quizId, courseId:findQuiz(g.quizId)?.courseId||'', score:mine.score, correct:mine.correct, total:g.total, at:Date.now(), live:true});
}
function leaveGame(){ playerGameUnsub && playerGameUnsub(); playerGameUnsub = null; if(S.player?.game?.phase==='end') recordLive(); S.player = null; S.qz.mode = 'list'; render(); }

/* ================= Grading ================= */
function viewGrading(){
  if(!S.canEdit) return emptyBox('lock','Khusus pengajar','');
  return `<div class="head"><div><span class="eyebrow">Mini Task · Lab Task · Kuis</span><h1>Riwayat penilaian</h1></div>${S.view==='penilaian-riwayat'?'<a class="btn" href="#penilaian">← Kembali ke dashboard penilaian</a>':''}</div>
  <div class="tabs" role="tablist"><button role="tab" data-action="grade-tab" data-v="tugas" class="${S.gradeTab==='tugas'?'on':''}">Tugas & lab</button><button role="tab" data-action="grade-tab" data-v="kuis" class="${S.gradeTab==='kuis'?'on':''}">Percobaan kuis</button></div>
  ${S.gradeTab==='kuis' ? attemptsPanel() : tasksPanel()}`;
}
function tasksPanel(){
  let list = allAnswers(); if(S.subFilter==='wait') list = list.filter(a=>a.status==='submitted');
  ensureNames(list.map(a=>a.sid));
  return `<div class="seg" role="group" style="align-self:flex-start">${[['wait','Menunggu'],['all','Semua']].map(([k,l])=>`<button data-action="sub-filter" data-v="${k}" class="${S.subFilter===k?'on':''}">${l}</button>`).join('')}</div>
  ${!list.length ? emptyBox('inbox', S.subFilter==='wait'?'Tidak ada yang menunggu dinilai':'Belum ada jawaban', 'Kiriman mini task dan lab task dari peserta masuk ke sini.') :
  `<div class="subs">${list.map(a=>{ const r = resolveKey(a.key), pts = r.block?.content?.points, gid = esc(a.sid+'|'+a.key);
    return `<div class="sub"><div class="who"><span class="chip t-${esc(a.type)}" style="align-self:flex-start">${ic(a.type)}${esc(BT[a.type]?.label||a.type)}</span><b>${esc(r.block?.title||'')} · ${esc(r.lesson?.title||'Lesson dihapus')}</b><span class="muted" style="font-size:.8rem">${esc(r.course?.title||'')}${r.pos?' · lesson '+r.pos:''}</span><span style="font-size:.84rem">${esc(nameOf(a.sid))} · ${fmtDate(a.at)}</span></div>
      <div class="ans">${a.flagChecked?`<span class="status ${a.flagOk?'done':'fail'}" style="align-self:flex-start">Flag ${a.flagOk?'benar':'salah'}</span>`:''}${a.answer?`<div style="white-space:pre-wrap">${esc(a.answer)}</div>`:''}${a.link?`<a href="${esc(safeUrl(a.link))}" target="_blank" rel="noopener">${esc(a.link)}</a>`:''}${a.fileUrl?`<a href="${esc(a.fileUrl)}" target="_blank" rel="noopener">${esc(a.fileName||'File jawaban')}</a>`:''}
        ${a.cmds && a.cmds.length?`<details><summary style="cursor:pointer;font-size:.82rem">Riwayat terminal (${a.cmds.length} perintah)</summary><pre class="term" style="padding:10px;margin:6px 0 0;max-height:200px;overflow:auto;white-space:pre-wrap">${esc(a.cmds.join('\n'))}</pre></details>`:''}
        ${!a.answer&&!a.link&&!a.fileUrl&&!a.flagChecked?'<span class="muted">Tidak ada isi jawaban.</span>':''}</div>
      <div class="grade"><div class="row"><input class="inp num" type="number" min="0" id="sc-${gid}" data-keep value="${esc(S.keep['sc-'+a.sid+'|'+a.key] ?? a.score ?? (a.flagOk&&pts?pts:''))}" placeholder="0" aria-label="Nilai"><span class="muted">/ ${esc(pts??'–')}</span></div>
        <textarea class="inp" style="min-height:56px" id="fb-${gid}" data-keep placeholder="Umpan balik untuk peserta" aria-label="Umpan balik">${esc(S.keep['fb-'+a.sid+'|'+a.key] ?? a.feedback ?? '')}</textarea>
        <button class="btn ${a.status==='graded'?'':'primary'} sm" style="align-self:flex-start" data-action="grade" data-sid="${esc(a.sid)}" data-k="${esc(a.key)}">${a.status==='graded'?'Perbarui nilai':'Simpan nilai'}</button></div></div>`;}).join('')}</div>`}`;
}
function attemptsPanel(){
  const f = S.att; let list = allAttempts();
  ensureNames(list.map(a=>a.sid));
  if(f.course!=='all') list = list.filter(a => (a.courseId||'') === (f.course==='none'?'':f.course));
  if(f.range!=='all'){ const days = +f.range; list = list.filter(a => a.at >= Date.now() - days*864e5); }
  list.sort((a,b)=> f.sort==='old' ? a.at-b.at : f.sort==='score' ? (b.correct/b.total)-(a.correct/a.total) : b.at-a.at);
  return `<div class="filters">
    <div class="field"><label for="att-course">Kursus</label><select class="inp" id="att-course" data-filter="att.course"><option value="all">Semua kursus</option>${S.courses.map(c=>`<option value="${esc(c.id)}" ${f.course===c.id?'selected':''}>${esc(c.title)}</option>`).join('')}<option value="none" ${f.course==='none'?'selected':''}>Tanpa kursus</option></select></div>
    <div class="field"><label for="att-sort">Urutkan</label><select class="inp" id="att-sort" data-filter="att.sort">${[['new','Terbaru'],['old','Terlama'],['score','Nilai tertinggi']].map(([v,l])=>`<option value="${v}" ${f.sort===v?'selected':''}>${l}</option>`).join('')}</select></div>
    <div class="field"><label for="att-range">Tanggal</label><select class="inp" id="att-range" data-filter="att.range">${[['all','Semua waktu'],['1','24 jam terakhir'],['7','7 hari terakhir'],['30','30 hari terakhir']].map(([v,l])=>`<option value="${v}" ${f.range===v?'selected':''}>${l}</option>`).join('')}</select></div>
    <span class="muted num" style="padding-bottom:8px">${list.length} percobaan</span></div>
  ${list.length ? `<div class="tbl-wrap"><table><thead><tr><th>Peserta</th><th>Kuis</th><th>Kursus</th><th>Mode</th><th class="num">Benar</th><th class="num">Poin</th><th>Tanggal</th></tr></thead><tbody>
    ${list.map(a=>{ const pct = a.total ? Math.round(a.correct/a.total*100) : 0; return `<tr><td>${esc(nameOf(a.sid))}</td><td>${esc(findQuiz(a.quizId)?.title||'Kuis dihapus')}</td><td>${esc(findCourse(a.courseId)?.title||'–')}</td><td>${a.live?'Live':'Solo'}</td><td class="num"><span class="status ${pct>=70?'done':pct>=40?'wait':'fail'}">${a.correct}/${a.total}</span></td><td class="num">${(a.score||0).toLocaleString('id-ID')}</td><td>${fmtDate(a.at)}</td></tr>`;}).join('')}
  </tbody></table></div>` : emptyBox('quiz','Belum ada percobaan','Hasil main solo dan kuis live tercatat di sini.')}`;
}

/* ================= Course mutations ================= */
function newCourse(){
  const now = Date.now(), s = S.settings;
  return {id:'c-'+rid(8), slug:'kursus-baru-'+rid(4), title:'Kursus baru', category:'Cyber Security', level:'Pemula', language:'Indonesia', instructor:'', description:'', outcomes:'', color:COLORS[0], status:'draft',
    paid:false, price:'', salePrice:'', enrollOpen:true, allowGift: s.defGift!==false, showProgress:true,
    allowRetake: s.defRetake!==false, discussion: s.defDiscussion!==false, certificate: !!s.defCertificate, sequential: !!s.defSequential,
    createdAt:now, updatedAt:now, modules:[{id:'m-'+rid(), title:'Modul 1: Pengenalan', lessons:[]}]};
}
function openEditor(id, lessonId){
  flushSave(); flushLab(); const c = findCourse(id); if(!c) return;
  S.draft = normCourse(clone(c)); S.editId = id; S.editLesson = lessonId || null; S.editTab = 'outline'; S.dirty = false; S.saveState = 'saved';
  const backup = ls.get('tv.backup.'+id, null); S.backupOffer = backup && backup.at > (c.updatedAt||0) + 2000 ? backup : null;
  ls.set('tv.editId', id); go('editor');
}
function go(r){ if(location.hash !== '#' + r) location.hash = r; else { S.view = r; render(); window.scrollTo(0,0); } }
function rerenderEditor(){
  const o = $('#outline'), p = $('#lessonPanel'), g = $('#edGrid');
  if(!o || !p){ render(); return; }
  const a = document.activeElement, fid = a && a.id && p.contains(a) ? a.id : null;
  o.innerHTML = outlineHTML(); p.innerHTML = lessonPanelHTML(); g.classList.toggle('has-lesson', !!S.editLesson); g.classList.toggle('outline-min', !!S.outlineMin); setSave(S.saveState);
  if(fid) document.getElementById(fid)?.focus({preventScroll:true});
}
const lessonCtx = () => S.draft && S.editLesson ? findLessonIn(S.draft, S.editLesson) : null;
function blockById(bid){ const ctx = lessonCtx(); return ctx && (ctx.lesson.blocks||[]).find(b=>b.id===bid); }
async function setCoursePublished(id, on){
  const status = on ? 'published' : 'draft', now = Date.now();
  if(S.draft && S.draft.id===id){ S.draft.status = status; if(on) S.draft.publishedAt = now; scheduleSave(); }
  else { try { await queueWrite('courses/'+id, () => store.update('courses/'+id, {status, updatedAt:now, ...(on?{publishedAt:now}:{})})); } catch(e){ toast(errMsg(e)); return; } }
  toast(on ? 'Kursus diterbitkan.' : 'Kursus disembunyikan dari peserta (draf).');
}

async function doUpload(file, onDone, key, imageOnly){
  if(file.size > 20*1024*1024){ toast('File lebih dari 20 MB. Untuk video panjang, pakai tautan YouTube/Drive.'); return; }
  if(imageOnly && !/^image\//.test(file.type)){ toast('Pilih file gambar (JPG, PNG, WebP, GIF).'); return; }
  S.uploading[key] = {name:file.name}; refreshAfterUpload();
  try{
    if(S.assets){ const res = await S.assets.upload(file,{context:key,course:S.draft?.id}); onDone({assetId:res.id, assetUrl:res.url, fileName:file.name, fileSize:res.sizeBytes||file.size, assetTemp:false}); }
    else { onDone({assetId:'', assetUrl:URL.createObjectURL(file), fileName:file.name, fileSize:file.size, assetTemp:true}); toast('Mode lokal: file hanya tersedia selama tab ini terbuka.'); }
  } catch(e){ toast(errMsg(e)); }
  delete S.uploading[key]; refreshAfterUpload();
}
function refreshAfterUpload(){ if(S.view==='editor' && S.editTab==='outline') rerenderEditor(); else render(); }
function pickFile(accept, cb){
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = accept; inp.hidden = true;
  inp.onchange = () => { if(inp.files[0]) cb(inp.files[0]); inp.remove(); };
  document.body.appendChild(inp); inp.click();
}
function uploadToBlock(bid, kind, file){
  const lid = S.editLesson;
  doUpload(file, info => { const f = findLessonIn(S.draft, lid); const b = f && f.lesson.blocks.find(x=>x.id===bid); if(!b) return; Object.assign(b.content, info); scheduleSave(); }, bid, kind==='image');
}
function uploadCover(file){ const id = S.draft.id; doUpload(file, info => { if(!S.draft || S.draft.id!==id) return; S.draft.coverUrl = info.assetUrl; S.draft.coverId = info.assetId; scheduleSave(); }, 'cover-'+id, true); }

async function saveFile(filename, data, mime){
  if(S.downloads){ try { await S.downloads.save({filename, data}); return; } catch(e){ if(e && (e.code==='declined' || e.code==='cancelled')) return; } }
  try {
    const ext = String(filename).split('.').pop().toLowerCase();
    const type = mime || ({csv:'text/csv;charset=utf-8', json:'application/json;charset=utf-8', svg:'image/svg+xml;charset=utf-8', txt:'text/plain;charset=utf-8'}[ext] || 'application/octet-stream');
    const parts = ext==='csv' ? ['﻿', data] : [data];
    const url = URL.createObjectURL(data instanceof Blob ? data : new Blob(parts, {type}));
    const a = document.createElement('a'); a.href = url; a.download = filename; a.rel = 'noopener';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(()=>URL.revokeObjectURL(url), 1500);
    if(typeof toast==='function') toast(filename+' diunduh');
    return;
  } catch(e){}
  modal(`<h2>${esc(filename)}</h2><p class="muted">Unduhan langsung tidak tersedia di tampilan ini. Salin isinya:</p><textarea class="inp" id="exportBox" readonly>${esc(typeof data==='string'?data:'')}</textarea><div class="row" style="justify-content:flex-end"><button class="btn" data-action="close-modal-btn">Tutup</button><button class="btn primary" data-action="copy-export">${ic('copy')}Salin</button></div>`);
}
const csvCell = v => { const s = String(v ?? ''); return /[",\n;]/.test(s) ? '"'+s.replace(/"/g,'""')+'"' : s; };
const toCSV = rows => rows.map(r => r.map(csvCell).join(',')).join('\n');
function importJSON(){
  pickFile('application/json,.json', async file => {
    try{
      const parsed = JSON.parse(await file.text());
      const courses = Array.isArray(parsed) ? parsed : (parsed.courses || (parsed.modules ? [parsed] : []));
      let n = 0;
      for(const raw of courses){ if(!raw || !Array.isArray(raw.modules)) continue; const c = normCourse(clone(raw));
        if(!c.id || findCourse(c.id) || !/^[A-Za-z0-9_\-.~:@+]+$/.test(c.id)) c.id = 'c-' + rid(8);
        c.updatedAt = Date.now(); c.createdAt = c.createdAt || c.updatedAt; c.status = c.status || 'draft'; await store.set('courses/'+c.id, c); n++; }
      for(const q of (parsed.quizzes||[])){ if(!q || !Array.isArray(q.questions)) continue; const x = clone(q); if(!x.id || findQuiz(x.id)) x.id='qz-'+rid(8); await store.set('quizzes/'+x.id, x); n++; }
      for(const l of (parsed.labs||[])){ if(!l || !l.mode) continue; const x = clone(l); if(!x.id || findLab(x.id)) x.id='lab-'+rid(8); await store.set('labs/'+x.id, x); n++; }
      toast(n ? `${n} item diimpor.` : 'File tidak berisi data yang valid.');
    } catch(e){ toast('File JSON tidak bisa dibaca. Pastikan formatnya sama dengan hasil ekspor.'); }
  });
}

/* ================= Enrollment & orders ================= */
const newOid = () => 'o-' + Date.now().toString(36) + rid(3);
async function ensureMember(){ if(!S.uid){ toast('Masuk ke akun LMS untuk mendaftar.'); return false; } return true; }
async function enrollFree(cid, confirmed){
  if(!await ensureMember()) return;
  if(signupBlocked()){ toast('Pendaftaran akun baru sedang ditutup.'); return; }
  if(S.settings.consentText && !confirmed){ modal(`<div class="row" style="justify-content:space-between"><h2>Ikuti kursus</h2><button class="icon-btn" aria-label="Tutup" data-action="close-modal-btn">${ic('x')}</button></div><b>${esc(findCourse(cid)?.title||'')}</b>${consentHTML()}<button class="btn primary lg" style="justify-content:center" data-action="enroll-free-ok" data-id="${esc(cid)}">Ikuti gratis</button>`); return; }
  if(confirmed && !consentOk()) return;
  closeModal();
  const oid = newOid();
  try { await patchMember({orders:{[oid]:{courseId:cid, kind:'free', status:'free', price:0, list:0, final:0, at:Date.now()}}}); } catch(e){ return; }
  toast('Berhasil terdaftar. Selamat belajar!'); S.landing = false; S.previewLesson = null; render();
}
async function placeOrder(cid, gift){
  if(!await ensureMember()) return;
  const c = findCourse(cid), p = priceInfo(c), oid = newOid();
  const coupon = ($('#co-coupon')?.value||'').trim().toUpperCase(), giftTo = ($('#co-giftto')?.value||'').trim(), msg = ($('#co-msg')?.value||'').trim();
  if(gift && !giftTo){ toast('Isi nama atau email penerima hadiah.'); return; }
  if(!consentOk()) return;
  const tp = taxPct();
  const o = {courseId:cid, kind:gift?'gift':'buy', status:'pending', list:p.list, price:p.price, taxPct:tp, total:withTax(p.price, tp), coupon, at:Date.now(), ...(S.settings.consentText?{consentAt:Date.now()}:{})};
  if(gift){ o.giftTo = giftTo; o.giftMsg = msg; }
  try { await patchMember({orders:{[oid]:o}}); } catch(e){ return; }
  paymentModal(oid);
}
async function redeem(cid){
  if(!await ensureMember()) return;
  const code = (keepVal('redeem-'+cid)||'').trim().toUpperCase(); if(!code){ toast('Masukkan kode.'); return; }
  const oid = newOid();
  try { await patchMember({orders:{[oid]:{courseId:cid, kind:'voucher', status:'pending', voucher:code, list:priceInfo(findCourse(cid)).list, price:0, at:Date.now()}}}); } catch(e){ return; }
  clearKeep('redeem-'+cid); toast('Kode dikirim. Akses aktif setelah dicek admin.'); render();
}
async function writeGrant(uid, cid, info){
  const g = clone(S.grants.find(x=>x.id===uid) || {courses:{}}); delete g.id; g.courses = g.courses || {};
  const c = findCourse(cid); g.courses[cid] = {at:Date.now(), ...(c && +c.accessDays ? {until: Date.now() + (+c.accessDays)*864e5} : {}), ...info, revoked:false};
  await queueWrite('grants/'+uid, () => store.set('grants/'+uid, g));
}
async function revokeGrant(uid, cid){
  const g = clone(S.grants.find(x=>x.id===uid) || {courses:{}}); delete g.id; g.courses = g.courses || {};
  g.courses[cid] = {...(g.courses[cid]||{}), revoked:true, revokedAt:Date.now()};
  await queueWrite('grants/'+uid, () => store.set('grants/'+uid, g));
}
const processing = new Set();
async function approveOrder(uid, oid, silent){
  const key = uid+'/'+oid; if(processing.has(key)) return; processing.add(key);
  try {
    const m = memberOf(uid), o = m && m.orders && m.orders[oid]; if(!o || o.status!=='pending') return;
    const code = o.coupon || o.voucher, v = code ? findVoucher(code) : null, r = v ? applyVoucher(v, o.courseId, +o.price||0) : null;
    if(o.kind==='voucher' && !(r && r.ok && v.type==='free')){ if(!silent) toast('Kode tidak valid untuk akses gratis: ' + (r?.why || 'tidak ditemukan')); return; }
    const final = o.kind==='voucher' ? 0 : withTax(r && r.ok ? r.amount : +o.price||0, o.taxPct||0);
    const patch = {status:'paid', final, paidAt:Date.now()};
    if(o.kind==='gift'){
      const gcode = 'GIFT-' + rid(6).toUpperCase();
      await store.set('vouchers/'+gcode, {code:gcode, type:'free', value:100, courseId:o.courseId, maxUses:1, used:0, gift:true, buyer:uid, fromOrder:oid, note:o.giftTo||'', active:true, createdAt:Date.now()});
      patch.giftCode = gcode;
    } else await writeGrant(uid, o.courseId, {source:o.kind, orderId:oid});
    if(v && r && r.ok) await queueWrite('vouchers/'+v.id, () => store.update('vouchers/'+v.id, {used:(v.used||0)+1}));
    await queueWrite('members/'+uid, () => store.update('members/'+uid, {orders:{[oid]:patch}}));
    if(!silent) toast(o.kind==='gift' ? 'Lunas. Kode hadiah dibuat untuk pembeli.' : 'Pembayaran dikonfirmasi. Akses kursus aktif.');
  } catch(e){ toast(errMsg(e)); }
  finally { processing.delete(key); }
}
async function setOrderStatus(uid, oid, status){
  const m = memberOf(uid), o = m && m.orders && m.orders[oid]; if(!o) return;
  try {
    await queueWrite('members/'+uid, () => store.update('members/'+uid, {orders:{[oid]:{status, updatedAt:Date.now()}}}));
    if(status==='refunded' && o.kind!=='gift') await revokeGrant(uid, o.courseId);
    toast(status==='rejected' ? 'Pesanan ditolak.' : 'Pesanan ditandai refund dan akses dicabut.');
  } catch(e){ toast(errMsg(e)); }
}
function autoApprove(){
  if(!S.canEdit || !S.settings.autoApproveVouchers) return;
  for(const o of allOrders()) if(o.status==='pending' && o.kind==='voucher'){ const v = findVoucher(o.voucher), r = applyVoucher(v, o.courseId, 0); if(r.ok && v.type==='free') approveOrder(o.uid, o.oid, true); }
}

/* ================= Drag & drop (modules, lessons) ================= */
let dragState = null;
document.addEventListener('pointerdown', e => {
  const g = e.target.closest('.grip[data-drag]'); if(!g || !S.draft) return;
  e.preventDefault(); e.stopPropagation();
  const kind = g.dataset.drag, src = g.closest(kind==='lesson' ? '.les' : '.mod');
  dragState = {kind, id:g.dataset.id, mi:+g.dataset.mi, src, target:null, pid:e.pointerId};
  src.classList.add('dragging'); document.body.classList.add('is-dragging');
  try { g.setPointerCapture(e.pointerId); } catch(_){}
});
document.addEventListener('pointermove', e => {
  if(!dragState) return; e.preventDefault();
  document.querySelectorAll('.drop-before,.drop-after,.drop-into').forEach(x=>x.classList.remove('drop-before','drop-after','drop-into'));
  if(e.clientY < 70) window.scrollBy(0,-14); else if(e.clientY > innerHeight-90) window.scrollBy(0,14);
  const ol = $('#outline'); if(ol && ol.scrollHeight > ol.clientHeight){ const r = ol.getBoundingClientRect(); if(e.clientY < r.top+40) ol.scrollTop -= 12; else if(e.clientY > r.bottom-40) ol.scrollTop += 12; }
  const el = document.elementFromPoint(e.clientX, e.clientY); if(!el){ dragState.target = null; return; }
  if(dragState.kind==='lesson'){
    const les = el.closest('.les[data-lid]');
    if(les && les!==dragState.src){ const r = les.getBoundingClientRect(), before = e.clientY < r.top + r.height/2; les.classList.add(before?'drop-before':'drop-after'); dragState.target = {type:'les', id:les.dataset.lid, before}; return; }
    const mod = el.closest('.mod[data-mi]');
    if(mod && !les){ mod.classList.add('drop-into'); dragState.target = {type:'mod', mi:+mod.dataset.mi}; return; }
    dragState.target = null;
  } else {
    const mod = el.closest('.mod[data-mi]');
    if(mod && mod!==dragState.src){ const r = mod.getBoundingClientRect(), before = e.clientY < r.top + r.height/2; mod.classList.add(before?'drop-before':'drop-after'); dragState.target = {mi:+mod.dataset.mi, before}; }
    else dragState.target = null;
  }
}, {passive:false});
function endDrag(){
  if(!dragState) return;
  const ds = dragState; dragState = null;
  document.querySelectorAll('.dragging,.drop-before,.drop-after,.drop-into').forEach(x=>x.classList.remove('dragging','drop-before','drop-after','drop-into'));
  document.body.classList.remove('is-dragging');
  const t = ds.target, d = S.draft; if(!t || !d) return;
  if(ds.kind==='lesson'){
    const f = findLessonIn(d, ds.id); if(!f) return;
    d.modules[f.mi].lessons.splice(f.li, 1);
    if(t.type==='les'){ const g2 = findLessonIn(d, t.id); if(!g2){ d.modules[f.mi].lessons.splice(f.li,0,f.lesson); return; } d.modules[g2.mi].lessons.splice(g2.li + (t.before?0:1), 0, f.lesson); }
    else d.modules[t.mi].lessons.push(f.lesson);
  } else {
    const from = ds.mi; let to = t.mi + (t.before?0:1); if(from < to) to--; if(to===from) return;
    const [m] = d.modules.splice(from, 1); d.modules.splice(to, 0, m);
  }
  scheduleSave(); rerenderEditor();
}
document.addEventListener('pointerup', endDrag);
document.addEventListener('pointercancel', () => { if(dragState){ dragState.target = null; endDrag(); } });

/* ================= Click events ================= */
async function openStudentPreview(courseId,lessonId){
  const tab=window.open('about:blank','_blank');if(tab)tab.opener=null;
  await flushSave();
  if(S.dirty){if(tab)tab.close();toast('Selesaikan penyimpanan materi sebelum membuka preview.');return;}
  const course=S.draft?.id===courseId?S.draft:findCourse(courseId);
  const params=new URLSearchParams();
  if(course){params.set('course',course._native_name||course.id);if(lessonId){const lesson=course.modules.flatMap(m=>m.lessons||[]).find(l=>l.id===lessonId);if(lesson)params.set('lesson',lesson._native_name||lesson.id);}}
  const url='/student-preview'+(params.size?'?'+params:'');
  if(tab)tab.location.href=url;else toast('Izinkan tab baru untuk membuka pratinjau peserta.');
}
document.addEventListener('click', async e => {
  if(S.canEdit && e.target.closest('#nav a[href="#belajar"],#tabbar a[href="#belajar"]')){e.preventDefault();await openStudentPreview();return;}
  if(e.target.closest('[data-term-focus]') && !e.target.closest('button')){ const k = e.target.closest('[data-term-focus]').dataset.termFocus; const inp = document.getElementById('ti-'+k); if(inp && !window.getSelection().toString()) inp.focus({preventScroll:true}); }
  const el = e.target.closest('[data-action]'); if(!el) return;
  const a = el.dataset.action;
  if(a==='close-modal'){ if(e.target===el) closeModal(); return; }
  if(el.tagName==='INPUT' || el.tagName==='SELECT') return;
  if(el.tagName==='A' && (el.getAttribute('href')==='#' || a==='more-menu')) e.preventDefault();
  const armKey = {'del-course':'del-'+el.dataset.id, 'del-mod':'mod-'+el.dataset.mi, 'del-lesson':'les-'+el.dataset.id, 'blk-del':'blk-'+el.dataset.bid, 'del-quiz':'qdel-'+el.dataset.id, 'rm-q':'q-'+el.dataset.i, 'del-lab':'labdel-'+el.dataset.id, 'vc-del':'vc-'+el.dataset.id}[a] || null;
  if(S.armed && S.armed!==armKey) S.armed = null;
  const d = S.draft;
  switch(a){
    case 'more-menu': moreMenu(); break;
    case 'close-modal-btn': closeModal(); break;
    case 'copy': copyText(el.dataset.text); break;
    case 'copy-export': { const t=$('#exportBox'); try{ await navigator.clipboard.writeText(t.value); toast('Disalin.'); } catch(err){ t.focus(); t.select(); toast('Tekan Ctrl+C untuk menyalin.'); } break; }
    case 'new-course': { const c = newCourse(); await store.set('courses/'+c.id, c); if(!findCourse(c.id)) S.courses = [...S.courses, c]; openEditor(c.id); S.editTab='info'; render(); setTimeout(()=>{ const t=$('#c-title'); if(t){ t.focus(); t.select(); } },150); break; }
    case 'open-course': openEditor(el.dataset.id, el.dataset.lesson || null); break;
    case 'student-preview': await openStudentPreview(el.dataset.id); break;
    case 'preview-course': if(S.canEdit){await openStudentPreview(el.dataset.id);break;} flushSave(); S.previewId = el.dataset.id || null; S.previewLesson = null; S.landing = false; ls.set('tv.previewId', S.previewId); go('belajar'); window.scrollTo(0,0); break;
    case 'preview-lesson': if(S.canEdit){await openStudentPreview(d.id,el.dataset.id);break;} flushSave(); S.previewId = d.id; S.previewLesson = el.dataset.id; S.landing = false; go('belajar'); break;
    case 'show-landing': S.landing = true; render(); window.scrollTo(0,0); break;
    case 'start-learning': S.landing = false; S.previewLesson = null; render(); break;
    case 'open-lesson-from-landing': S.landing = false; S.previewLesson = el.dataset.id; render(); window.scrollTo(0,0); break;
    case 'dup-course': { const src = findCourse(el.dataset.id); if(!src) break; const c = normCourse(clone(src)); detachNative(c); delete c.id; c.id='c-'+rid(8); c.slug=(src.slug||'kursus')+'-salinan'; c.title=src.title+' (salinan)'; c.status='draft'; c.createdAt=c.updatedAt=Date.now(); c.modules.forEach(m=>{m.id='m-'+rid(); m.lessons.forEach(l=>{l.id='l-'+rid(); l.blocks.forEach(b=>b.id='b-'+rid());});}); await store.set('courses/'+c.id, c); toast('Kursus diduplikat sebagai draf.'); break; }
    case 'del-course': { const id = el.dataset.id;
      if(S.armed!=='del-'+id){ S.armed='del-'+id; render(); break; }
      S.armed=null; await store.del('courses/'+id).catch(e=>toast(errMsg(e)));
      if(S.draft && S.draft.id===id){ S.draft=null; S.editId=null; S.dirty=false; ls.set('tv.editId', null); }
      toast('Kursus dihapus.'); if(S.view==='editor') go('kursus'); else render(); break; }
    case 'filter': S.filter = el.dataset.v; render(); break;
    case 'sub-filter': S.subFilter = el.dataset.v; render(); break;
    case 'grade-tab': S.gradeTab = el.dataset.v; render(); break;
    case 'sales-tab': S.salesTab = el.dataset.v; render(); break;
    case 'df-mode': S.df.mode = el.dataset.v; render(); break;
    case 'import': importJSON(); break;
    case 'export-all': saveFile('tramaverse-lms.json', JSON.stringify({courses:S.courses, quizzes:S.quizzes, labs:S.labs, settings:S.settings}, null, 2)); break;
    case 'export-course': await flushSave(); saveFile((S.draft.slug||'kursus')+'.json', JSON.stringify(S.draft, null, 2)); break;
    case 'export-orders': saveFile('penjualan-tramaverse.csv', toCSV([['id_pesanan','tanggal','pembeli','kursus','jenis','harga_normal','harga','kode','total_dibayar','status','hadiah_untuk','kode_hadiah'],
      ...allOrders().map(o=>[o.oid, new Date(o.at).toISOString(), nameOf(o.uid), findCourse(o.courseId)?.title||o.courseId, ORDER_KIND[o.kind]||o.kind, o.list||0, o.price||0, o.coupon||o.voucher||'', o.final ?? '', ORDER_STATUS[o.status]?.[0]||o.status, o.giftTo||'', o.giftCode||''])])); break;
    case 'export-people': saveFile('peserta-tramaverse.csv', toCSV([['peserta','kursus_terdaftar','bergabung','terakhir_aktif'], ...S.members.filter(m=>m.id!==S.uid).map(m=>[nameOf(m.id), enrollmentsOf(m.id).map(cid=>findCourse(cid)?.title).join(' | '), m.joinedAt?new Date(m.joinedAt).toISOString():'', m.lastSeen?new Date(m.lastSeen).toISOString():''])])); break;
    case 'ed-tab': S.editTab = el.dataset.v; render(); break;
    case 'set-color': d.color = el.dataset.v; scheduleSave(); render(); break;
    case 'cover-pick': pickFile('image/*', uploadCover); break;
    case 'cover-clear': d.coverUrl=''; d.coverId=''; scheduleSave(); render(); break;
    case 'add-mod': d.modules.push({id:'m-'+rid(), title:`Modul ${d.modules.length+1}`, lessons:[]}); scheduleSave(); rerenderEditor(); break;
    case 'del-mod': { const i=+el.dataset.mi; if(S.armed!=='mod-'+i){ S.armed='mod-'+i; rerenderEditor(); toast('Klik sekali lagi. Semua lesson di modul ini ikut terhapus.'); break; } S.armed=null; const gone=d.modules.splice(i,1)[0]; if(gone && gone.lessons.some(l=>l.id===S.editLesson)) S.editLesson=null; scheduleSave(); rerenderEditor(); break; }
    case 'add-lesson': { const mi=+el.dataset.mi; const l={id:'l-'+rid(), title:'', duration:'', free:false, published:true, blocks:[newBlock('materi')]}; d.modules[mi].lessons.push(l); S.editLesson=l.id; scheduleSave(); rerenderEditor(); setTimeout(()=>$('#l-title')?.focus(),30); break; }
    case 'pick-lesson': { if(e.target.closest('.grip,.pubchk')) break; S.editLesson = el.dataset.id; rerenderEditor(); if(innerWidth<900) window.scrollTo(0,0); break; }
    case 'back-outline': S.editLesson=null; rerenderEditor(); break;
    case 'dup-lesson': { const f=findLessonIn(d, el.dataset.id); if(!f) break; const l=clone(f.lesson); detachNative(l); l.id='l-'+rid(); l.title=(l.title||'Lesson')+' (salinan)'; l.blocks.forEach(b=>b.id='b-'+rid()); d.modules[f.mi].lessons.splice(f.li+1,0,l); S.editLesson=l.id; scheduleSave(); rerenderEditor(); toast('Lesson diduplikat.'); break; }
    case 'del-lesson': { const id=el.dataset.id; if(S.armed!=='les-'+id){ S.armed='les-'+id; rerenderEditor(); break; } S.armed=null; const f=findLessonIn(d,id); if(f) d.modules[f.mi].lessons.splice(f.li,1); S.editLesson=null; scheduleSave(); rerenderEditor(); toast('Lesson dihapus.'); break; }
    case 'add-block': { const ctx=lessonCtx(); if(!ctx) break; const b=newBlock(el.dataset.type); if(b.type==='live' && S.settings.defaultMeetUrl) b.content.meetUrl = S.settings.defaultMeetUrl; ctx.lesson.blocks.push(b); scheduleSave(); rerenderEditor(); const n=$('#blk-'+b.id); n && n.scrollIntoView({behavior:'smooth', block:'center'}); break; }
    case 'blk-up': case 'blk-down': { const arr=lessonCtx().lesson.blocks; const i=arr.findIndex(b=>b.id===el.dataset.bid), j=a==='blk-up'?i-1:i+1; if(i<0||j<0||j>=arr.length) break; [arr[i],arr[j]]=[arr[j],arr[i]]; scheduleSave(); rerenderEditor(); break; }
    case 'blk-hide': { const b=blockById(el.dataset.bid); if(!b) break; b.hidden=!b.hidden; scheduleSave(); rerenderEditor(); toast(b.hidden?'Blok disembunyikan dari peserta.':'Blok ditampilkan ke peserta.'); break; }
    case 'blk-fold': { const k='ed:'+el.dataset.bid; S.open[k] = S.open[k]===false; rerenderEditor(); break; }
    case 'blk-del': { const bid=el.dataset.bid; if(S.armed!=='blk-'+bid){ S.armed='blk-'+bid; rerenderEditor(); break; } S.armed=null; const ctx=lessonCtx(); ctx.lesson.blocks=ctx.lesson.blocks.filter(b=>b.id!==bid); scheduleSave(); rerenderEditor(); toast('Blok dihapus.'); break; }
    case 'add-step': { const b=blockById(el.dataset.bid); b.content.steps.push(''); scheduleSave(); rerenderEditor(); document.getElementById(`f-${b.id}-step-${b.content.steps.length-1}`)?.focus(); break; }
    case 'rm-step': { const b=blockById(el.dataset.bid); b.content.steps.splice(+el.dataset.i,1); scheduleSave(); rerenderEditor(); break; }
    case 'pick-file': { const bid=el.dataset.bid, kind=el.dataset.kind; pickFile(kind==='video'?'video/*':kind==='image'?'image/*':'*/*', file => uploadToBlock(bid, kind, file)); break; }
    case 'clear-file': { const b=blockById(el.dataset.bid); Object.assign(b.content, {assetId:'', assetUrl:'', fileName:'', fileSize:0}); scheduleSave(); rerenderEditor(); break; }
    // labs
    case 'new-lab': {const l={...newLab(),status:'draft'};await store.set('labs/'+l.id,l);if(!findLab(l.id))S.labs.push(l);S.lab={id:l.id,draft:clone(l),dirty:false};go('lab');render();break;}
    case 'new-lab-for': { const b=blockById(el.dataset.bid); if(!b||!S.draft)break; await flushLab(); if(S.lab.dirty)break; const l=newLab(); await store.set('labs/'+l.id,l); if(!findLab(l.id))S.labs=[...S.labs,l]; b.content.labId=l.id;b.content.labMode='library';scheduleSave();await flushSave();S.lab={id:l.id,draft:clone(l),dirty:false,blockId:b.id,courseId:S.editId};render();setTimeout(()=>{const input=$('#lb-title');input?.focus();input?.select()},50);break;}
    case 'edit-lab': { if(!el.dataset.bid){await flushLab();const l=findLab(el.dataset.id);if(l){S.lab={id:l.id,draft:clone(l),dirty:false};go('lab');render()}break}const b=blockById(el.dataset.bid);if(!b||!S.draft){go('editor');break}await flushLab();if(S.lab.dirty)break;await flushSave();const l=findLab(el.dataset.id);if(!l)break;S.lab={id:l.id,draft:clone(l),dirty:false,blockId:b.id,courseId:S.editId};render();document.querySelector('.course-lab-editor')?.scrollIntoView({block:'start',behavior:'smooth'});break;}
    case 'dup-lab': { const src = findLab(el.dataset.id); if(!src) break; const l = clone(src); delete l.id; l.id='lab-'+rid(8); l.title += ' (salinan)'; l.createdAt=l.updatedAt=Date.now(); await store.set('labs/'+l.id, l); toast('Lab diduplikat.'); break; }
    case 'del-lab': { const id=el.dataset.id; if(S.armed!=='labdel-'+id){ S.armed='labdel-'+id; render(); break; } S.armed=null; await store.del('labs/'+id); toast('Lab dihapus.'); break; }
    case 'lab-back': await flushLab(); if(S.lab.dirty)break; S.lab = {id:null, draft:null, dirty:false}; render(); break;
    case 'lab-add-file': S.lab.draft.files = (S.lab.draft.files||[]).concat([{path:window.TramaLabPlatforms.isWindows(S.lab.draft)?window.TramaLabPlatforms.home(S.lab.draft)+'\\file.txt':'/home/'+(S.lab.draft.user||'student')+'/file.txt', content:''}]); scheduleLabSave(); render(); break;
    case 'lab-rm-file': S.lab.draft.files.splice(+el.dataset.i,1); scheduleLabSave(); render(); break;
    case 'lab-add-cmd': S.lab.draft.commands = (S.lab.draft.commands||[]).concat([{cmd:'', output:''}]); scheduleLabSave(); render(); document.getElementById('lb-cc-'+(S.lab.draft.commands.length-1))?.focus(); break;
    case 'lab-add-task': S.lab.draft.tasks = (S.lab.draft.tasks||[]).concat([{title:'', body:'', action:'', question:'', answers:'', hint:''}]); scheduleLabSave(); render(); document.getElementById('lb-tt-'+(S.lab.draft.tasks.length-1))?.focus(); break;
    case 'lab-rm-task': S.lab.draft.tasks.splice(+el.dataset.i,1); scheduleLabSave(); render(); break;
    case 'lab-rm-cmd': S.lab.draft.commands.splice(+el.dataset.i,1); scheduleLabSave(); render(); break;
    case 'term-reset': delete S.terms[el.dataset.k]; render(); break;
    // player
    case 'blk-toggle': { const cur = el.getAttribute('aria-expanded')==='true'; S.open[el.dataset.k] = !cur; render(); break; }
    case 'goto-lesson': if(!el.dataset.id) break; S.previewLesson = el.dataset.id; render(); window.scrollTo({top:0}); break;
    case 'toggle-done': { const k=el.dataset.k; patchSub({completed:{[k]: !isDone(...k.split('__'))}}); render(); break; }
    case 'retake': { const cid=el.dataset.id, comp={}, steps={}; Object.keys(S.mySub.completed||{}).forEach(k=>{ if(k.startsWith(cid+'__')) comp[k]=false; }); Object.keys(S.mySub.steps||{}).forEach(k=>{ if(k.startsWith(cid+'__')) steps[k]=[]; }); patchSub({completed:comp, steps}); S.previewLesson=null; render(); toast('Progres direset. Selamat belajar lagi!'); break; }
    case 'certificate': { const c = findCourse(el.dataset.id); saveFile('sertifikat-'+(c.slug||c.id)+'.svg', certificateSVG(c)); break; }
    case 'submit-lab': await submitLab(el.dataset.k); break;
    case 'submit-mt': await submitMinitask(el.dataset.k); break;
    case 'mt-file': { const k=el.dataset.k; pickFile('*/*', file => doUpload(file, info => { S.pendingFile[k] = {fileUrl:info.assetUrl, fileId:info.assetId, fileName:info.fileName}; }, k)); break; }
    case 'post': { const ta = 'ask-'+el.dataset.lid, text = (keepVal(ta)||'').trim(); if(!text){ toast('Tulis pertanyaan dulu.'); break; }
      const pid = 'p-'+Date.now().toString(36)+rid(3); await patchThread({posts:{[pid]:{courseId:el.dataset.cid, lessonId:el.dataset.lid, text, at:Date.now(), ...(S.canEdit?{staff:true}:{})}}}); clearKeep(ta); render(); toast('Pertanyaan terkirim.'); break; }
    case 'reply': { const rk = `rep-${el.dataset.uid}-${el.dataset.pid}`, text = (keepVal(rk)||'').trim(); if(!text) break;
      const pid = 'p-'+Date.now().toString(36)+rid(3); await patchThread({posts:{[pid]:{courseId:el.dataset.cid, lessonId:el.dataset.lid, text, at:Date.now(), parent:{uid:el.dataset.uid, pid:el.dataset.pid}, ...(S.canEdit?{staff:true}:{})}}}); clearKeep(rk); render(); break; }
    case 'post-hide': { const uid = el.dataset.uid, pid = el.dataset.pid, hidden = el.dataset.v==='1';
      try { if(uid===S.uid) await patchThread({posts:{[pid]:{hidden}}}); else await queueWrite('threads/'+uid, () => store.update('threads/'+uid, {posts:{[pid]:{hidden}}})); toast(hidden?'Disembunyikan dari peserta.':'Ditampilkan lagi.'); } catch(err){ toast(errMsg(err)); } break; }
    // commerce
    case 'enroll-free': await enrollFree(el.dataset.id); break;
    case 'enroll-free-ok': await enrollFree(el.dataset.id, true); break;
    case 'cat-filter': S.cat = el.dataset.v || ''; render(); break;
    case 'go': go(el.dataset.v); break;
    case 'open-profile': closeModal(); S.profileUid = el.dataset.id || S.uid; S.profTab = 'about'; S.profEdit = false; S.keepProfile = true; go('profil'); window.scrollTo(0,0); break;
    case 'prof-tab': S.profTab = el.dataset.v; render(); break;
    case 'profile-edit': S.profEdit = !S.profEdit; render(); break;
    case 'profile-save': { const p = {}; ['headline','location','bio','linkedin','twitter','github','website'].forEach(k => { const v = S.keep['pf-'+k] ?? document.getElementById('pf-'+k)?.value; if(v != null) p[k] = String(v).trim(); });
      try { await patchMember({profile:p}); clearKeep(...['headline','location','bio','linkedin','twitter','github','website'].map(k=>'pf-'+k)); S.profEdit = false; toast('Profil disimpan.'); render(); } catch(err){} break; }
    case 'cover-profile': pickFile('image/*', file => doUpload(file, info => { patchMember({profile:{coverUrl:info.assetUrl}}).catch(()=>{}); }, 'cover-profile', true)); break;
    case 'role-filter': S.roleFilter = el.dataset.v; render(); break;
    case 'user-menu': userMenu(el.dataset.id); break;
    case 'user-new': inviteModal(); break;
    case 'invite-save': await saveInvite(); break;
    case 'invite-del': try { await store.del('invites/'+el.dataset.id); toast('Undangan dibatalkan.'); } catch(err){ toast(errMsg(err)); } break;
    case 'badge-assign': { const uid = $('#ba-user')?.value, bid = $('#ba-badge')?.value; if(!uid || !bid) break; try { await queueWrite('members/'+uid, () => store.update('members/'+uid, {badges:{[bid]:{at:Date.now(), by:S.uid||'', revoked:false}}})); toast('Lencana diberikan.'); } catch(err){ toast(errMsg(err)); } break; }
    case 'badge-unassign': try { await queueWrite('members/'+el.dataset.uid, () => store.update('members/'+el.dataset.uid, {badges:{[el.dataset.bid]:{revoked:true}}})); toast('Lencana dicabut.'); } catch(err){ toast(errMsg(err)); } break;
    case 'favicon-pick': pickFile('image/*', file => doUpload(file, info => { ensureSetDraft().faviconUrl = info.assetUrl; markSetDirty(); }, 'favicon', true)); break;
    case 'favicon-clear': ensureSetDraft().faviconUrl = ''; markSetDirty(); render(); break;
    case 'set-tab': S.setTab = el.dataset.v; render(); window.scrollTo(0,0); break;
    case 'set-discard': S.setDraft = null; S.setDirty = false; applySite(S.settings); render(); break;
    case 'set-add': { const d2 = ensureSetDraft(), list = el.dataset.list; const blank = {badges:{id:'bd-'+rid(), name:'Lencana baru', desc:'', rule:'course', courseId:'', count:1, color:BADGE_COLORS[(d2[list]||[]).length % BADGE_COLORS.length]}, gateways:{provider:'midtrans', label:'', enabled:false}, zoomAccounts:{name:'', accountId:'', link:''}, sidebarLinks:{label:'', url:''}}[list];
      d2[list] = (d2[list]||[]).concat([blank === undefined ? '' : blank]); markSetDirty(); render(); break; }
    case 'set-rm': { const d2 = ensureSetDraft(); (d2[el.dataset.list]||[]).splice(+el.dataset.i, 1); markSetDirty(); render(); break; }
    case 'set-brand-color': ensureSetDraft().brandColor = el.dataset.v; markSetDirty(); render(); break;
    case 'logo-pick': pickFile('image/*', file => doUpload(file, info => { ensureSetDraft().logoUrl = info.assetUrl; markSetDirty(); }, 'logo', true)); break;
    case 'logo-clear': ensureSetDraft().logoUrl = ''; markSetDirty(); render(); break;
    case 'metaimg-pick': pickFile('image/*', file => doUpload(file, info => { ensureSetDraft().metaImage = info.assetUrl; markSetDirty(); }, 'metaimg', true)); break;
    case 'metaimg-clear': ensureSetDraft().metaImage = ''; markSetDirty(); render(); break;
    case 'goto-sales': S.salesTab = el.dataset.v; break;
    case 'pick-category': await patchMember({category:el.dataset.v}).catch(()=>{}); closeModal(); toast('Terima kasih!'); break;
    case 'copy-msg': { const m = memberOf(el.dataset.uid), o = m && m.orders && m.orders[el.dataset.oid]; if(o) copyText(fillTpl(el.dataset.tpl, orderVars({...o, oid:el.dataset.oid, uid:el.dataset.uid}))); break; }
    case 'checkout': if(await ensureMember()) checkoutModal(el.dataset.id, !!el.dataset.gift); break;
    case 'place-order': await placeOrder(el.dataset.id, !!el.dataset.gift); break;
    case 'pay-info': paymentModal(el.dataset.oid); break;
    case 'upload-proof': { const oid = el.dataset.oid; pickFile('image/*,application/pdf', file => doUpload(file, async info => { await patchMember({orders:{[oid]:{proofUrl:info.assetUrl, proofId:info.assetId, paidClaim:true}}}).catch(()=>{}); paymentModal(oid); toast('Bukti transfer terunggah.'); }, 'proof-'+oid)); break; }
    case 'claim-paid': await patchMember({orders:{[el.dataset.oid]:{paidClaim:true}}}).catch(()=>{}); closeModal(); toast('Terima kasih. Admin akan mengonfirmasi pembayaran Anda.'); render(); break;
    case 'redeem': await redeem(el.dataset.id); break;
    case 'order-approve': await approveOrder(el.dataset.uid, el.dataset.oid); break;
    case 'order-reject': await setOrderStatus(el.dataset.uid, el.dataset.oid, 'rejected'); break;
    case 'order-refund': await setOrderStatus(el.dataset.uid, el.dataset.oid, 'refunded'); break;
    case 'manual-sale': manualSaleModal(); break;
    case 'manual-save': await saveManualSale(); break;
    case 'vc-gen': S.keep['vc-code'] = 'TRM-' + rid(6).toUpperCase(); render(); break;
    case 'vc-create': await createVoucher(); break;
    case 'vc-del': { const id=el.dataset.id; if(S.armed!=='vc-'+id){ S.armed='vc-'+id; render(); break; } S.armed=null; await store.del('vouchers/'+id); toast('Kode dihapus.'); break; }
    case 'person': personModal(el.dataset.id); break;
    case 'grant': { const cid = $('#grant-course')?.value; if(!cid){ toast('Pilih kursus dulu.'); break; } try { await writeGrant(el.dataset.uid, cid, {source:'admin'}); toast('Akses diberikan.'); setTimeout(()=>personModal(el.dataset.uid), 300); } catch(err){ toast(errMsg(err)); } break; }
    case 'revoke': try { await revokeGrant(el.dataset.uid, el.dataset.cid); toast('Akses dicabut.'); setTimeout(()=>personModal(el.dataset.uid), 300); } catch(err){ toast(errMsg(err)); } break;
    case 'save-settings': await saveSettings(); break;
    case 'grade': await grade(el.dataset.sid, el.dataset.k); break;
    case 'goto-attempts': S.gradeTab = 'kuis'; go('penilaian'); break;
    // quizzes
    case 'new-quiz': { const now=Date.now(); const q={id:'qz-'+rid(8), title:'Kuis baru', description:'', courseId:'', questions:[newQuestion()], createdAt:now, updatedAt:now}; await store.set('quizzes/'+q.id, q); if(!findQuiz(q.id)) S.quizzes=[...S.quizzes, q]; S.qz={mode:'edit', id:q.id, draft:clone(q), dirty:false}; S.saveState='saved'; go('kuis'); render(); setTimeout(()=>{ const t=$('#qz-title'); if(t){ t.focus(); t.select(); } },150); break; }
    case 'edit-quiz': { const q=findQuiz(el.dataset.id); if(!q) break; S.qz={mode:'edit', id:q.id, draft:clone(q), dirty:false}; S.saveState='saved'; render(); window.scrollTo(0,0); break; }
    case 'del-quiz': { const id=el.dataset.id; if(S.armed!=='qdel-'+id){ S.armed='qdel-'+id; render(); break; } S.armed=null; await store.del('quizzes/'+id); toast('Kuis dihapus.'); break; }
    case 'quiz-back': await flushQuiz(); clearInterval(tickHandle); S.solo=null; S.qz={mode:'list', id:null, draft:null, dirty:false}; if(S.canEdit) go(S.draft?'editor':'kursus'); else render(); break;
    case 'add-q': S.qz.draft.questions.push({...newQuestion(),...(S.qz.draft.presentation==='game'?{time:90,points:1}:{})}); scheduleQuizSave(); render(); break;
    case 'rm-q': { const i=+el.dataset.i; if(S.armed!=='q-'+i){ S.armed='q-'+i; render(); break; } S.armed=null; S.qz.draft.questions.splice(i,1); scheduleQuizSave(); render(); break; }
    case 'q-up': case 'q-down': { const arr=S.qz.draft.questions, i=+el.dataset.i, j=a==='q-up'?i-1:i+1; if(j<0||j>=arr.length) break; [arr[i],arr[j]]=[arr[j],arr[i]]; scheduleQuizSave(); render(); break; }
    case 'solo-start': { await flushQuiz(); const q = (S.qz.draft && S.qz.draft.id===el.dataset.id) ? clone(S.qz.draft) : findQuiz(el.dataset.id); if(!q) break; const qs=playableQs(q); if(!qs.length){ toast('Kuis belum punya soal lengkap (pertanyaan + minimal 2 jawaban).'); break; }
      S.solo={quiz:q, qs, i:0, score:0, correct:0, streak:0, phase:'q', startedAt:Date.now()}; S.qz.mode='solo'; if(S.view!=='kuis') go('kuis'); render(); window.scrollTo(0,0); break; }
    case 'solo-pick': soloAnswer(+el.dataset.oi); break;
    case 'solo-next': { const s=S.solo; if(s.i<s.qs.length-1){ s.i++; s.phase='q'; s.startedAt=Date.now(); render(); } else soloFinish(); break; }
    case 'host-start': await hostStart(el.dataset.id); break;
    case 'host-next': hostNext(); break;
    case 'host-reveal': hostReveal(); break;
    case 'host-end': hostEnd(); break;
    case 'join-open': S.qz.mode='play'; S.player=null; render(); setTimeout(()=>$('#join-pin')?.focus(),50); break;
    case 'join-go': await joinGame(); break;
    case 'live-pick': await livePick(+el.dataset.oi); break;
    case 'leave-game': leaveGame(); break;
  }
});
function manualSaleModal(){
  const people = S.members.filter(m=>m.id!==S.uid); ensureNames(people.map(m=>m.id));
  modal(`<div class="row" style="justify-content:space-between"><h2>Catat penjualan manual</h2><button class="icon-btn" aria-label="Tutup" data-action="close-modal-btn">${ic('x')}</button></div>
    <p class="muted" style="font-size:.86rem">Untuk pembayaran di luar sistem (tunai, invoice perusahaan). Peserta harus sudah pernah membuka halaman ini.</p>
    ${people.length ? `<div class="field"><label for="ms-uid">Peserta</label><select class="inp" id="ms-uid">${people.map(m=>`<option value="${esc(m.id)}">${esc(nameOf(m.id))}</option>`).join('')}</select></div>
    <div class="field"><label for="ms-course">Kursus</label><select class="inp" id="ms-course">${S.courses.map(c=>`<option value="${esc(c.id)}">${esc(c.title)} · ${priceInfo(c).free?'Gratis':rp(priceInfo(c).price)}</option>`).join('')}</select></div>
    <div class="f2"><div class="field"><label for="ms-amount">Jumlah dibayar (Rp)</label><input class="inp num" id="ms-amount" type="number" min="0" placeholder="299000"></div><div class="field"><label for="ms-note">Catatan</label><input class="inp" id="ms-note" placeholder="Invoice #INV-0012"></div></div>
    <button class="btn primary" data-action="manual-save">${ic('check')}Simpan & beri akses</button>` : emptyBox('users','Belum ada peserta','Minta peserta membuka halaman ini sekali agar tercatat.')}`);
}
async function saveManualSale(){
  const uid = $('#ms-uid')?.value, cid = $('#ms-course')?.value, amount = +($('#ms-amount')?.value||0), note = $('#ms-note')?.value||'';
  if(!uid || !cid) return;
  const oid = newOid(), c = findCourse(cid);
  try {
    await queueWrite('members/'+uid, () => store.update('members/'+uid, {orders:{[oid]:{courseId:cid, kind:'manual', status:'paid', list:priceInfo(c).list, price:amount, final:amount, note, at:Date.now(), paidAt:Date.now()}}}));
    await writeGrant(uid, cid, {source:'manual', orderId:oid});
    closeModal(); toast('Penjualan dicatat dan akses diberikan.');
  } catch(e){ toast(errMsg(e)); }
}
async function createVoucher(){
  const code = (keepVal('vc-code')||'').trim().toUpperCase().replace(/[^A-Z0-9-]/g,'');
  if(code.length < 4){ toast('Kode minimal 4 karakter (huruf, angka, tanda minus).'); return; }
  if(findVoucher(code)){ toast('Kode sudah dipakai.'); return; }
  const type = keepVal('vc-type') || $('#vc-type')?.value || 'percent';
  const v = {code, type, value:+(keepVal('vc-value')||0), courseId:keepVal('vc-course') || $('#vc-course')?.value || 'all', maxUses:+(keepVal('vc-max')||0), expires:keepVal('vc-exp')||'', used:0, active:true, createdAt:Date.now()};
  if(type!=='free' && !(v.value>0)){ toast('Isi nilai diskon.'); return; }
  try { await store.set('vouchers/'+code, v); clearKeep('vc-code','vc-value','vc-max','vc-exp'); toast('Kode tersimpan.'); render(); } catch(e){ toast(errMsg(e)); }
}
/* ================= Key / input / change events ================= */
document.addEventListener('tramaverse-rich-change',e=>{const {editor,value}=e.detail;const target=bindTarget(editor);if(target){setPath(target,editor.dataset.bind,value);afterBind(editor)}});
document.addEventListener('tramaverse-rich-upload',e=>{if(e.detail.editor?.dataset.extraField)return;if(!S.assets){e.detail.reject(new Error('Unggahan belum tersedia.'));return;}S.assets.upload(e.detail.file,{context:e.detail.editor?.dataset.root==='quiz'?'quiz-content':'lesson-content',course:e.detail.editor?.dataset.root==='quiz'?S.qz.draft?.courseId:S.draft?.id}).then(e.detail.resolve,e.detail.reject)});
document.addEventListener('tramaverse-rich-add-block',e=>{const ctx=lessonCtx();if(!ctx)return;const block=newBlock(e.detail.type);if(block.type==='video'){block.content.source='link';block.content.url=e.detail.url;}const index=ctx.lesson.blocks.findIndex(b=>b.id===e.detail.editor.dataset.bid);ctx.lesson.blocks.splice(index<0?ctx.lesson.blocks.length:index+1,0,block);scheduleSave();rerenderEditor();document.getElementById('blk-'+block.id)?.scrollIntoView({behavior:'smooth',block:'center'})});
document.addEventListener('keydown', e => {
  const ti = e.target.dataset && e.target.dataset.termInput;
  if(ti){
    const l = labForTerm(ti), t = l && termState(ti, l);
    if(e.key==='Enter'){ e.preventDefault(); termExec(ti, e.target); return; }
    if(t && (e.key==='ArrowUp' || e.key==='ArrowDown')){ e.preventDefault(); if(!t.hist.length) return; t.hi = e.key==='ArrowUp' ? (t.hi<0 ? t.hist.length-1 : Math.max(0,t.hi-1)) : (t.hi<0 ? -1 : t.hi+1); if(t.hi>=t.hist.length) t.hi=-1; e.target.value = t.hi<0 ? '' : t.hist[t.hi]; return; }
    if(t && e.key==='l' && e.ctrlKey){ e.preventDefault(); t.lines=[]; render(); return; }
    return;
  }
  if((e.key==='Enter'||e.key===' ') && e.target.matches('[role="button"][data-action]')){ e.preventDefault(); e.target.click(); }
  if(e.key==='Enter' && (e.target.id==='join-pin' || e.target.id==='join-nick')){ e.preventDefault(); joinGame(); }
  if(e.key==='Escape' && $('#overlay').innerHTML) closeModal();
});
function bindTarget(el){
  switch(el.dataset.root){
    case 'course': return S.draft;
    case 'module': return S.draft.modules[+el.dataset.mi];
    case 'lesson': { const c=lessonCtx(); return c && c.lesson; }
    case 'block': return blockById(el.dataset.bid);
    case 'quiz': return S.qz.draft;
    case 'lab': return S.lab.draft;
    case 'settings': return ensureSetDraft();
  }
  return null;
}
function readVal(el){
  if(el.type==='checkbox') return el.checked;
  if(el.dataset.bool !== undefined) return el.value==='1';
  if(el.dataset.num !== undefined){ const n = el.value===''?'':Number(el.value); return Number.isNaN(n)?'':n; }
  return el.value;
}
function afterBind(el){ const r = el.dataset.root; if(r==='settings') markSetDirty(); else if(r==='quiz') scheduleQuizSave(); else if(r==='lab') scheduleLabSave(); else scheduleSave(); }
document.addEventListener('input', e => {
  const el = e.target;
  if(el.dataset.keep !== undefined && el.id) S.keep[el.id] = el.value;
  if(el.dataset.termInput) { S.keep[el.id] = el.value; return; }
  if(el.id==='q'){ S.q = el.value; render(); return; }
  if(el.dataset.filter && el.tagName==='INPUT'){ setPath(S, el.dataset.filter, el.value); render(); return; }
  if(!el.dataset.bind || el.type==='radio' || el.type==='checkbox' || el.tagName==='SELECT') return;
  const t = bindTarget(el); if(!t) return;
  setPath(t, el.dataset.bind, readVal(el));
  if(el.dataset.root==='lesson' && el.dataset.bind==='title'){ const lab=document.querySelector(`[data-lesson-label="${CSS.escape(S.editLesson)}"]`); if(lab){ lab.textContent = el.value||'Tanpa judul'; lab.classList.toggle('untitled', !el.value); } }
  if(['course','quiz','lab'].includes(el.dataset.root) && el.dataset.bind==='title'){ const h=document.querySelector('.titlebox h1'); if(h) h.textContent = el.value||'Tanpa judul'; }
  afterBind(el);
  if(el.dataset.root==='lab' && /^(files|commands|user|hostname|motd)/.test(el.dataset.bind)) refreshPreviewTerm();
});
function refreshPreviewTerm(){ const l = S.lab.draft; if(!l || l.mode!=='sim') return; const key='preview-'+l.id, t = termState(key, l), ps = document.getElementById('ps-'+key); if(ps) ps.innerHTML = ps1(l, t); }
document.addEventListener('change', async e => {
  const el = e.target;
  if(el.dataset.keep !== undefined && el.id) S.keep[el.id] = el.type==='checkbox' ? (el.checked?'1':'0') : el.value;
  if(el.dataset.filter && el.tagName==='SELECT'){ setPath(S, el.dataset.filter, el.value); render(); return; }
  if(el.dataset.pubCourse){ await setCoursePublished(el.dataset.pubCourse, el.checked); return; }
  if(el.dataset.roleToggle){ try { await queueWrite('members/'+el.dataset.uid, () => store.update('members/'+el.dataset.uid, {roles:{[el.dataset.roleToggle]:el.checked}})); toast('Peran diperbarui.'); } catch(err){ el.checked = !el.checked; toast(errMsg(err)); } return; }
  if(el.dataset.pubMod !== undefined && S.draft){ S.draft.modules[+el.dataset.pubMod].published = el.checked; scheduleSave(); rerenderEditor(); toast(el.checked?'Modul diterbitkan.':'Modul disembunyikan dari peserta.'); return; }
  if(el.dataset.pubLes && S.draft){ const f = findLessonIn(S.draft, el.dataset.pubLes); if(f){ f.lesson.published = el.checked; scheduleSave(); rerenderEditor(); toast(el.checked?'Lesson diterbitkan.':'Lesson disembunyikan dari peserta.'); } return; }
  if(el.dataset.vcActive){ try { await store.update('vouchers/'+el.dataset.vcActive, {active:el.checked}); } catch(err){ toast(errMsg(err)); } return; }
  if(el.dataset.actionChange){
    const a = el.dataset.actionChange, ctx = lessonCtx();
    if(a==='move-to-mod' && ctx){ const to=+el.value; if(to!==ctx.mi){ S.draft.modules[ctx.mi].lessons.splice(ctx.li,1); S.draft.modules[to].lessons.push(ctx.lesson); scheduleSave(); rerenderEditor(); } }
    if(a==='step-check'){ const k=el.dataset.k, i=+el.dataset.i; const arr=new Set((S.mySub.steps||{})[k]||[]); el.checked?arr.add(i):arr.delete(i); patchSub({steps:{[k]:[...arr].sort((x,y)=>x-y)}}); }
    return;
  }
  if(el.id==='pubToggle'){ S.draft.status = el.checked ? 'published' : 'draft'; if(el.checked) S.draft.publishedAt = Date.now(); scheduleSave(); toast(el.checked?'Kursus diterbitkan untuk peserta.':'Kursus dikembalikan ke draf.'); return; }
  if(el.dataset.flag){ const b=blockById(el.dataset.flag); const v=el.value.trim(); if(!b||!v) return; b.content.flagHash = await sha256(v); b.content.flagLen = v.length; el.value=''; scheduleSave(); rerenderEditor(); toast('Flag disimpan.'); return; }
  if(el.dataset.root==='lab' && el.dataset.bind==='os'){render();return;}
  if(el.dataset.bind && el.dataset.root==='course' && S.editTab!=='outline' && !(el.type==='radio' || el.type==='checkbox' || el.tagName==='SELECT')){ render(); return; }
  if(el.dataset.bind && (el.type==='radio' || el.type==='checkbox' || el.tagName==='SELECT')){
    const t = bindTarget(el); if(!t) return;
    setPath(t, el.dataset.bind, readVal(el)); afterBind(el);
    if(el.dataset.rerenderAll !== undefined || ((el.dataset.root==='lab' || el.dataset.root==='settings') && el.dataset.rerender !== undefined) || (el.dataset.root==='course' && S.editTab!=='outline')) render();
    else if(el.dataset.rerender !== undefined) rerenderEditor();
  }
});
document.addEventListener('dragover', e => { const d=e.target.closest('[data-drop],[data-drop-cover]'); if(d){ e.preventDefault(); d.classList.add('over'); } });
document.addEventListener('dragleave', e => { const d=e.target.closest('[data-drop],[data-drop-cover]'); if(d) d.classList.remove('over'); });
document.addEventListener('drop', e => {
  const d=e.target.closest('[data-drop],[data-drop-cover]'); if(!d) return; e.preventDefault(); d.classList.remove('over');
  const file=e.dataTransfer.files[0]; if(!file) return;
  if(d.dataset.dropCover) uploadCover(file); else uploadToBlock(d.dataset.drop, d.dataset.kind, file);
});
document.addEventListener('mouseover', e => {
  const r = e.target.closest && e.target.closest('[data-tip]'), tip = $('#chartTip'); if(!tip) return;
  if(!r){ tip.hidden = true; return; }
  const wrap = $('#revChart').getBoundingClientRect(), b = r.getBoundingClientRect();
  tip.textContent = r.dataset.tip; tip.hidden = false; tip.style.left = (b.left - wrap.left + b.width/2) + 'px'; tip.style.top = Math.max(16, b.top - wrap.top) + 'px';
});

/* ================= Learner submissions & grading ================= */
async function submitLab(k){
  const r = resolveKey(k); if(!r.block) return; const c = r.block.content;
  const flag = (keepVal('flag-in-'+r.bid) || document.getElementById('flag-in-'+r.bid)?.value || '').trim();
  const rep = (keepVal('rep-in-'+r.bid) || document.getElementById('rep-in-'+r.bid)?.value || '').trim();
  const cmds = (S.terms[k]?.hist || []).slice(-60);
  if(!flag && !rep && !cmds.length){ toast(c.flagHash ? 'Isi flag atau laporan dulu.' : 'Tulis laporan singkat dulu.'); return; }
  const ans = {courseId:r.cid, lessonId:r.lid, blockId:r.bid, type:'tasklab', answer:rep, cmds, at:Date.now(), status:'submitted', score:null, feedback:'', flagChecked:false, flagOk:false};
  if(c.flagHash && flag){ ans.flagChecked = true; ans.flagOk = (await sha256(flag)) === c.flagHash; if(ans.flagOk) ans.flagShown = flag; }
  await patchSub({answers:{[k]:ans}}); clearKeep('rep-in-'+r.bid); render();
  toast(ans.flagChecked ? (ans.flagOk?'Flag benar. Hasil lab terkirim.':'Flag belum tepat.') : 'Hasil lab terkirim.');
}
async function submitMinitask(k){
  const r = resolveKey(k); if(!r.block) return;
  const text = (keepVal('mt-text-'+r.bid) || document.getElementById('mt-text-'+r.bid)?.value || '').trim(), link = (keepVal('mt-link-'+r.bid) || document.getElementById('mt-link-'+r.bid)?.value || '').trim();
  const pf = S.pendingFile[k], prev = S.mySub.answers[k] || {};
  if(!text && !link && !pf && !prev.fileUrl){ toast('Jawaban masih kosong.'); return; }
  await patchSub({answers:{[k]:{courseId:r.cid, lessonId:r.lid, blockId:r.bid, type:'minitask', answer:text, link, fileUrl:pf?.fileUrl||prev.fileUrl||'', fileId:pf?.fileId||prev.fileId||'', fileName:pf?.fileName||prev.fileName||'', at:Date.now(), status:'submitted', score:null, feedback:''}}});
  delete S.pendingFile[k]; clearKeep('mt-text-'+r.bid, 'mt-link-'+r.bid); render(); toast('Jawaban terkirim.');
}
async function grade(sid, k){
  const gid = sid+'|'+k, sc = S.keep['sc-'+gid] ?? document.getElementById('sc-'+gid)?.value, fb = S.keep['fb-'+gid] ?? document.getElementById('fb-'+gid)?.value ?? '';
  if(sc===''||sc==null){ toast('Isi nilai dulu.'); return; }
  try { await queueWrite('submissions/'+sid, () => store.update('submissions/'+sid, {answers:{[k]:{score:Number(sc), feedback:fb, status:'graded', gradedAt:Date.now()}}})); clearKeep('sc-'+gid, 'fb-'+gid); toast('Nilai disimpan.'); }
  catch(e){ toast(errMsg(e)); }
}

/* ================= Routing ================= */
function route(){
  const h = location.hash.replace('#','');
  let next = ROUTES.includes(h) ? h : 'dashboard';
  // Bank soal kuis tidak lagi tersedia untuk admin; kuis dikelola dari kurikulum course.
  if(next==='kuis' && S.canEdit && S.qz.mode==='list'){ next='kursus'; history.replaceState(null,'','#kursus'); }
  if(S.view==='editor' && next!=='editor'){flushSave();flushLab();}
  if(S.view==='lab' && next!=='lab') flushLab();
  if(S.view==='kuis' && next!=='kuis'){ flushQuiz(); clearInterval(tickHandle); if(S.qz.mode==='solo'){ S.solo=null; S.qz.mode='list'; } }
  if(next==='profil' && !S.keepProfile){ S.profileUid = S.uid; S.profTab = S.profTab || 'about'; }
  S.keepProfile = false;
  S.view = next; S.armed = null; closeModal(); render();
}
window.addEventListener('hashchange', () => { route(); window.scrollTo(0,0); });
window.addEventListener('beforeunload', () => { if(S.dirty) flushSave(); if(S.qz.dirty) flushQuiz(); if(S.lab.dirty) flushLab(); });


/* ================= Settings v4 (modelled on Frappe LMS settings) ================= */
const SET_NAV = [
  {g:'Konfigurasi sistem', items:[['umum','Umum','gear'],['signup','Pendaftaran akun','users']]},
  {g:'Konfigurasi kursus', items:[['progres','Progres belajar','check'],['kategori','Kategori','tag'],['lencana','Lencana','award'],['bawaan','Bawaan kursus baru','book']]},
  {g:'Komunikasi', items:[['kontak','Kontak & pengumuman','chat'],['email','Template email','inbox'],['notif','Notifikasi','bell']]},
  {g:'Pengguna', items:[['pengguna','Pengguna & peran','users']]},
  {g:'Pembayaran', items:[['bayar','Konfigurasi','cart'],['rekening','Rekening & instruksi','tag']]},
  {g:'Integrasi', items:[['integrasi','Meeting & kalender','live']]},
  {g:'Kustomisasi', items:[['branding','Branding','image'],['seo','SEO','search'],['sidebar','Sidebar peserta','dash']]},
  {g:'Data', items:[['data','Ekspor & impor','download']]}
];
const CURRENCIES = [['IDR','Rupiah (IDR)'],['USD','US Dollar (USD)'],['SGD','Dolar Singapura (SGD)'],['MYR','Ringgit (MYR)'],['EUR','Euro (EUR)']];
const GATEWAYS = [['manual','Transfer manual (aktif di halaman ini)'],['midtrans','Midtrans'],['xendit','Xendit'],['stripe','Stripe'],['paypal','PayPal'],['razorpay','Razorpay']];
const USER_CATS = ['Pelajar / Mahasiswa','Profesional IT','Pengajar / Dosen','Lainnya'];
const BADGE_COLORS = ['#2F47D8','#0B7A64','#A15C07','#9B1C48','#6D3FD4','#1F2A44'];
const STUDENT_NAV = [['kursus','Katalog'],['belajar','Kursus saya'],['kuis','Kuis'],['diskusi','Diskusi'],['pesanan','Pesanan saya']];
const EMAIL_TPL = [['enroll','Konfirmasi pendaftaran','Hai {{nama}}, Anda terdaftar di {{kursus}}. Selamat belajar!'],['payment','Pembayaran diterima','Hai {{nama}}, pembayaran {{total}} untuk {{kursus}} (ID {{pesanan}}) sudah kami terima. Akses kursus sudah aktif.'],['reminder','Pengingat pembayaran','Hai {{nama}}, pesanan {{kursus}} sebesar {{total}} (ID {{pesanan}}) masih menunggu pembayaran.'],['gift','Kode hadiah','Hai {{nama}}, kode hadiah {{kode}} untuk {{kursus}} sudah siap. Berikan ke penerima.'],['certificate','Sertifikat terbit','Selamat {{nama}}! Anda menyelesaikan {{kursus}}. Unduh sertifikat di halaman kursus.']];

function fmtMoney(n){
  const cur = (S.settings && S.settings.currency) || 'IDR'; n = Number(n)||0;
  if(cur==='IDR') return 'Rp ' + Math.round(n).toLocaleString('id-ID');
  try { return new Intl.NumberFormat('id-ID',{style:'currency', currency:cur}).format(n); } catch(e){ return cur + ' ' + n; }
}
function usdHint(amount){
  const s = S.settings || {}; if(!s.showUsd || !(+s.usdRate > 0) || (s.currency||'IDR')==='USD' || !(amount>0)) return '';
  const v = amount / (+s.usdRate); return `<span class="muted" style="font-size:.78rem">≈ US$ ${s.roundUsd ? Math.round(v).toLocaleString('en-US') : v.toLocaleString('en-US',{minimumFractionDigits:2, maximumFractionDigits:2})}</span>`;
}
const taxPct = () => Math.max(0, +(S.settings && S.settings.taxPct) || 0);
const withTax = (amount, pct) => Math.round((+amount||0) * (1 + (pct ?? taxPct())/100));
function fillTpl(key, vars){
  const t = (S.settings.emailTemplates && S.settings.emailTemplates[key]) || {}, def = EMAIL_TPL.find(x=>x[0]===key);
  const body = t.body || (def && def[2]) || '';
  return body.replace(/\{\{(\w+)\}\}/g, (m, k) => vars[k] != null ? vars[k] : m);
}
function orderVars(o){ return {nama:nameOf(o.uid), kursus:findCourse(o.courseId)?.title||'', total:rp(o.final ?? o.total ?? o.price), pesanan:o.oid, kode:o.giftCode||''}; }

/* branding, direction, SEO applied to the live page */
function applySite(s){
  s = s || {}; const root = document.documentElement;
  if(s.brandColor && /^#[0-9a-f]{6}$/i.test(s.brandColor)){
    root.style.setProperty('--accent', s.brandColor); root.style.setProperty('--bar-a', s.brandColor);
    root.style.setProperty('--accent-soft', `color-mix(in srgb, ${s.brandColor} 14%, var(--surface))`);
    root.style.setProperty('--bar-b', `color-mix(in srgb, ${s.brandColor} 45%, #9fd4ff)`);
  } else ['--accent','--bar-a','--accent-soft','--bar-b'].forEach(p => root.style.removeProperty(p));
  root.dir = s.textDir==='rtl' ? 'rtl' : s.textDir==='ltr' ? 'ltr' : 'auto';
  const bn = $('#brandName'), bs = $('#brandSub'), bm = $('#brandMark');
  if(bn) bn.textContent = s.brandName || 'Tramaverse';
  if(bs) bs.textContent = s.tagline ? s.tagline.slice(0,28) : 'LMS Studio';
  if(bm) bm.innerHTML = s.logoUrl ? `<img src="${esc(s.logoUrl)}" alt="" style="width:100%;height:100%;object-fit:contain;border-radius:8px">` : '<svg viewBox="0 0 24 24" fill="none" stroke="var(--bg)" stroke-width="2.2" stroke-linecap="round"><path d="M4 6h16M12 6v13M7 19h10"/></svg>';
  if(bm) bm.style.background = s.logoUrl ? 'transparent' : '';
  const meta = (name, content) => { let m = document.querySelector(`meta[name="${name}"]`); if(!content){ if(m) m.remove(); return; } if(!m){ m = document.createElement('meta'); m.name = name; document.head.appendChild(m); } m.content = content; };
  meta('description', s.metaDescription||''); meta('keywords', s.metaKeywords||'');
  let fav = document.querySelector('link[rel="icon"]'); if(s.faviconUrl){ if(!fav){ fav = document.createElement('link'); fav.rel = 'icon'; document.head.appendChild(fav); } fav.href = s.faviconUrl; } else if(fav && fav.dataset.tv) fav.remove();
  if(fav) fav.dataset.tv = '1';
}

/* progress rules (Frappe: Lesson Completion Time, Enforce completion / passing, Prevent skipping videos) */
function lessonRequirements(course, l){
  const s = S.settings || {}, missing = [];
  for(const b of (l.blocks||[]).filter(b=>!b.hidden)){
    const k = keyOf(course.id, l.id, b.id), a = (S.mySub.answers||{})[k];
    if(b.type==='video' && s.enforceVideo && !(S.mySub.watched||{})[k]) missing.push(`tonton “${b.title||'video'}”`);
    if((b.type==='minitask' || b.type==='tasklab') && s.enforceAssignment){
      if(!a) missing.push(`kirim “${b.title||BT[b.type].label}”`);
      else if(s.enforcePassing){
        const pts = +b.content?.points || 0, need = pts * (+s.passPct || 60) / 100;
        const passed = (b.type==='tasklab' && a.flagOk) || (a.status==='graded' && (+a.score||0) >= need);
        if(!passed) missing.push(`lulus “${b.title||BT[b.type].label}”`);
      }
    }
  }
  return missing;
}
let dwellTimer = null, dwellKey = null;
const dwellDone = {};
function scheduleDwell(course, l){
  const secs = +(S.settings||{}).dwellTime || 0, k = keyOf(course.id, l.id);
  if(dwellKey === k) { maybeAutoComplete(course, l); return; }
  clearTimeout(dwellTimer); dwellKey = k;
  if(!secs || !hasAccess(course.id) || S.canEdit || isDone(course.id, l.id)) return;
  dwellTimer = setTimeout(() => { dwellDone[k] = true; maybeAutoComplete(course, l); }, secs*1000);
}
function maybeAutoComplete(course, l){
  const k = keyOf(course.id, l.id);
  if(!dwellDone[k] || isDone(course.id, l.id) || lessonRequirements(course, l).length) return;
  patchSub({completed:{[k]:true}}); toast('Lesson selesai otomatis.'); scheduleRender();
}
const vidMax = new WeakMap();
document.addEventListener('ended', e => { const v = e.target; if(!(v instanceof HTMLVideoElement) || !v.dataset.vk || S.canEdit) return; if(!(S.mySub.watched||{})[v.dataset.vk]) patchSub({watched:{[v.dataset.vk]:true}}); }, true);
document.addEventListener('timeupdate', e => { const v = e.target; if(!(v instanceof HTMLVideoElement) || !v.dataset.vk) return; if(!v.seeking) vidMax.set(v, Math.max(vidMax.get(v)||0, v.currentTime)); }, true);
document.addEventListener('seeking', e => { const v = e.target; if(!(v instanceof HTMLVideoElement) || !v.dataset.vk || S.canEdit || !(S.settings||{}).preventSkip) return;
  if((S.mySub.watched||{})[v.dataset.vk]) return; const max = vidMax.get(v)||0; if(v.currentTime > max + 1){ v.currentTime = max; toast('Video ini tidak bisa dilewati. Tonton sampai selesai.'); } }, true);

/* badges */
function badgesFor(uid){
  const sub = subOf(uid), out = [];
  for(const b of ((S.settings||{}).badges||[])){
    let ok = false;
    if(b.rule==='course'){ const c = findCourse(b.courseId); ok = !!c && progressFor(normCourse(clone(c)), sub) === 100; }
    else if(b.rule==='labs'){ ok = Object.values(sub.answers||{}).filter(a=>a && a.type==='tasklab' && a.flagOk).length >= (+b.count||1); }
    else if(b.rule==='quiz'){ ok = (sub.attempts||[]).filter(a=>a.total && a.correct/a.total >= .8).length >= (+b.count||1); }
    const man = ((memberOf(uid)||{}).badges||{})[b.id];
    if(man && !man.revoked) out.push({...b, at:man.at}); else if(ok && b.rule!=='manual') out.push(b);
  }
  return out;
}
const badgeChip = b => `<span class="chip" style="--tc:${esc(b.color||'#2F47D8')}">${ic('award')}${esc(b.name)}</span>`;

/* Google Calendar template link (no API key needed) */
function gcalUrl(title, dt, url, agenda){
  if(!dt) return ''; const d = new Date(dt); if(isNaN(d)) return '';
  const f = x => x.getFullYear() + String(x.getMonth()+1).padStart(2,'0') + String(x.getDate()).padStart(2,'0') + 'T' + String(x.getHours()).padStart(2,'0') + String(x.getMinutes()).padStart(2,'0') + '00';
  const end = new Date(d.getTime() + 60*60000);
  const p = new URLSearchParams({action:'TEMPLATE', text:title||'Sesi live', dates:f(d)+'/'+f(end), details:(agenda||'') + (url ? '\n\n' + url : ''), ctz:(S.settings||{}).timezone || Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Jakarta'});
  return 'https://calendar.google.com/calendar/render?' + p.toString();
}

/* settings editor */
function ensureSetDraft(){ if(!S.setDraft) S.setDraft = clone(S.settings || {}) || {}; delete S.setDraft.id; return S.setDraft; }
function markSetDirty(){ const was = S.setDirty; S.setDirty = true; applySite(S.setDraft); if(!was) scheduleRender(); }
async function saveSettings(){
  const s = clone(ensureSetDraft()); s.updatedAt = Date.now();
  if(Array.isArray(s.categories)) s.categories = s.categories.map(x=>String(x||'').trim()).filter(Boolean);
  try { const saved = await queueWrite('settings/app', () => store.set('settings/app', s)); s._panel_version=saved._panel_version; S.settings = s; S.setDraft = null; S.setDirty = false; applySite(s); toast('Pengaturan disimpan.'); render(); }
  catch(e){ toast(errMsg(e)); }
}
function categoryPrompt(){
  if(S.catAsked || S.canEdit || !S.uid || !(S.settings||{}).userCategory || !S.exists.member || S.myMember.category) return;
  S.catAsked = true;
  modal(`<h2>Selamat datang!</h2><p class="muted">Agar materi lebih sesuai, Anda termasuk yang mana?</p><div class="sheet-list">${USER_CATS.map(c=>`<button type="button" data-action="pick-category" data-v="${esc(c)}">${ic('users')}${esc(c)}</button>`).join('')}</div>`);
}

function signupBlocked(){ if(!(S.settings||{}).disableSignup || S.canEdit) return false; const hasHistory = Object.keys(S.myMember.orders||{}).length || Object.keys((S.myGrant||{}).courses||{}).length; return !hasHistory; }
function consentHTML(){ const t = (S.settings||{}).consentText; return t ? `<label class="toggle" style="align-items:flex-start;border:1px solid var(--line);border-radius:8px;padding:10px"><input type="checkbox" id="co-consent"><span class="rt" style="font-size:.86rem">${richText(t)}</span></label>` : ''; }
function consentOk(){ if(!(S.settings||{}).consentText) return true; if($('#co-consent')?.checked) return true; toast('Centang persetujuan dulu.'); return false; }
function contactLine(){ const s = S.settings||{}; if(!s.contactEmail && !s.contactUrl) return ''; return `<section class="panel"><div class="row"><b>Butuh bantuan?</b>${s.contactEmail?`<span class="mono">${esc(s.contactEmail)}</span><button class="icon-btn" aria-label="Salin email" data-action="copy" data-text="${esc(s.contactEmail)}">${ic('copy')}</button>`:''}${s.contactUrl?`<a class="btn sm" href="${esc(safeUrl(s.contactUrl))}" target="_blank" rel="noopener">${ic('chat')}Hubungi kami</a>`:''}</div></section>`; }
document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('[data-watch]'); if(a && !S.canEdit && !(S.mySub.watched||{})[a.dataset.watch]) { patchSub({watched:{[a.dataset.watch]:true}}); setTimeout(scheduleRender, 300); } }, true);


/* ================= v5: Settings mirrored on Frappe LMS + profile pages ================= */
const ROLE_ROWS = [
  {key:'lms_student', role:'LMS Student', label:'Student', desc:'Belajar kursus dan memantau progres'},
  {key:'course_creator', role:'Course Creator', label:'Instructor', desc:'Membuat dan mengelola kursus, modul, dan lesson'},
  {key:'batch_evaluator', role:'Batch Evaluator', label:'Evaluator', desc:'Mengelola kelas, memeriksa dan menilai tugas'},
  {key:'moderator', role:'Moderator', label:'Moderator', desc:'Mengawasi semua pengguna, konten, dan pengaturan'}
];
const SIDEBAR_BUILTIN = [['kursus','Courses · Katalog'],['belajar','Kursus saya'],['kuis','Kuis'],['diskusi','Diskusi'],['pesanan','Pesanan saya'],['profil','Profil'],['sertifikat','Certifications · Sertifikat']];
const SET_NAV5 = [
  {g:'System Configuration', items:[['umum','General','Umum','gear'],['signup','Signup','Pendaftaran akun','users']]},
  {g:'Course Configuration', items:[['progres','Progress','Progres belajar','check'],['lencana','Badges','Lencana','award'],['kategori','Categories','Kategori','tag'],['bawaan','Defaults','Bawaan kursus baru','book']]},
  {g:'Communication', items:[['kontak','General','Kontak & pengumuman','chat'],['email','Email Template','Template email','inbox'],['emailakun','Email Accounts','Akun email','inbox']]},
  {g:'User Management', items:[['pengguna','Users','Pengguna & peran','users']]},
  {g:'Payment', items:[['bayar','Configuration','Konfigurasi','cart'],['rekening','Bank Transfer','Rekening & instruksi','tag'],['gateway','Gateways','Payment gateway','cart'],['transaksi','Transactions','Transaksi','inbox'],['kupon','Coupons','Kupon & hadiah','gift']]},
  {g:'Integrations', items:[['layanan','Services','Layanan','link'],['gcal','Google Calendar','Google Calendar','bell'],['gmeet','Google Meet','Google Meet','live'],['zoom','Zoom','Zoom','live'],['raven','Raven','Raven (chat)','chat']]},
  {g:'Customization', items:[['branding','Branding','Branding','image'],['seo','SEO','SEO','search'],['sidebar','Sidebar','Sidebar peserta','dash']]},
  {g:'Data', items:[['data','Export / Import','Ekspor & impor','download']]}
];
function setNavItems(){ return SET_NAV5.flatMap(g=>g.items.map(x=>({g:g.g, k:x[0], en:x[1], id:x[2], i:x[3]}))); }

function roleOn(m, key){ const r = (m && m.roles) || {}; if(key==='lms_student') return r.lms_student !== false; return !!r[key]; }

/* ---- Profile (mirrors /lms/user/<name> in Frappe LMS: About, Certificates, Roles) ---- */
function certificatesOf(uid){
  const sub = subOf(uid);
  return S.courses.filter(c => c.certificate && (uid===S.uid ? true : hasAccessFor(c.id, uid))).map(c => normCourse(clone(c)))
    .filter(c => progressFor(c, sub) === 100 && quizzesPassedFor(c, sub)).map(c => ({c, at: certDate(c, sub)}));
}
function certDate(c, sub){ return Math.max(0, ...Object.values(sub.answers||{}).filter(a=>a && a.courseId===c.id).map(a=>a.at||0)) || Date.now(); }
function quizzesPassedFor(c, sub){
  const s = S.settings||{}; if(!s.enforceQuiz && !s.enforceQuizPassing) return true;
  const qs = S.quizzes.filter(q => q.courseId===c.id); const need = +s.quizPassPct || 70;
  return qs.every(q => { const at = (sub.attempts||[]).filter(a=>a.quizId===q.id); if(!at.length) return false; return !s.enforceQuizPassing || at.some(a => a.total && a.correct/a.total*100 >= need); });
}
function viewProfileLegacy(){
  const uid = S.profileUid || S.uid; if(!uid) return emptyBox('users','Masuk untuk melihat profil','');
  const m = memberOf(uid) || {}, p = m.profile || {}, mine = uid===S.uid, tab = S.profTab || 'about';
  ensureNames([uid]);
  const certs = certificatesOf(uid), badges = badgesFor(uid);
  const editing = mine && S.profEdit;
  const PF = (k, label, ph='', area) => F('pf-'+k, label, area ? `<textarea class="inp" id="pf-${k}" data-keep placeholder="${esc(ph)}">${esc(S.keep['pf-'+k] ?? p[k] ?? '')}</textarea>` : `<input class="inp" id="pf-${k}" data-keep placeholder="${esc(ph)}" value="${esc(S.keep['pf-'+k] ?? p[k] ?? '')}">`);
  const tabs = [['about','About'],['certificates','Certificates'], ...(S.canEdit && !mine ? [['roles','Roles']] : [])];
  return `${!mine && S.canEdit ? `<div class="row"><button class="btn ghost sm" data-action="go" data-v="peserta">${ic('back')}Peserta</button></div>` : ''}
  <section class="panel" style="padding:0;overflow:hidden">
    <div style="height:150px;background:${p.coverUrl?`url('${esc(p.coverUrl)}') center/cover`:'linear-gradient(120deg,var(--bar-a),var(--bar-b))'};position:relative">${mine?`<button class="btn sm" style="position:absolute;right:12px;bottom:12px" data-action="cover-profile">${ic('image')}${p.coverUrl?'Ganti sampul':'Unggah sampul'}</button>`:''}</div>
    <div style="padding:0 20px 18px;display:flex;gap:16px;align-items:flex-end;flex-wrap:wrap;margin-top:-40px">
      <div class="avatar" style="width:88px;height:88px;font-size:1.6rem;border:4px solid var(--surface)">${esc(initials(nameOf(uid)))}</div>
      <div style="flex:1;min-width:200px;display:flex;flex-direction:column;gap:2px;padding-top:44px"><h1 style="font-size:1.5rem">${esc(nameOf(uid))}</h1><span class="muted">${esc(p.headline || m.category || (S.canEdit && mine ? 'Administrator' : 'Peserta'))}</span>
        <div class="pill-row" style="margin-top:4px">${ROLE_ROWS.filter(r=>mine && S.canEdit ? r.key!=='lms_student' : roleOn(m, r.key)).map(r=>`<span class="chip">${r.label}</span>`).join('')}</div></div>
      ${mine?`<button class="btn" data-action="profile-edit">${ic('edit')}${editing?'Tutup':'Edit Profile'}</button>`:''}
    </div>
  </section>
  ${editing ? `<section class="panel"><h3>Edit Profile</h3><div class="f2">${PF('headline','Headline','Penetration Tester · Mentor Tramaverse')}${PF('location','Lokasi','Jakarta')}</div>${PF('bio','Tentang saya','Ceritakan sedikit tentang Anda…',true)}<div class="f2">${PF('linkedin','LinkedIn','https://linkedin.com/in/…')}${PF('twitter','Twitter / X','https://x.com/…')}</div><div class="f2">${PF('github','GitHub','https://github.com/…')}${PF('website','Website','https://…')}</div><button class="btn primary" style="align-self:flex-start" data-action="profile-save">${ic('check')}Simpan profil</button></section>` : ''}
  <div class="tabs" role="tablist">${tabs.map(([k,l])=>`<button role="tab" data-action="prof-tab" data-v="${k}" class="${tab===k?'on':''}">${l}</button>`).join('')}</div>
  ${tab==='certificates' ? (certs.length ? `<div class="cards">${certs.map(x=>`<article class="card">${coverHTML(x.c, `<span class="code">${ic('award').replace('<svg','<svg style="width:14px;height:14px;vertical-align:-2px"')} Sertifikat</span>`)}<div class="card-body"><h3>${esc(x.c.title)}</h3><span class="muted" style="font-size:.84rem">Issued on ${fmtDate(x.at)}</span></div>${mine?`<div class="card-foot"><button class="btn sm" data-action="certificate" data-id="${esc(x.c.id)}">${ic('download')}Unduh</button></div>`:''}</article>`).join('')}</div>` : emptyBox('award', mine ? 'Anda belum menerima sertifikat' : 'Belum ada sertifikat', 'Sertifikat terbit saat kursus dengan sertifikat diselesaikan 100%.'))
  : tab==='roles' ? `<section class="panel"><h3>Settings</h3>${S.mode!=='db' && false ? '' : ''}${ROLE_ROWS.map(r=>`<label class="toggle" style="align-items:flex-start;justify-content:space-between;border:1px solid var(--line);border-radius:8px;padding:12px"><span><b>${r.label}</b><br><span class="muted" style="font-size:.82rem">${r.desc}</span></span><input type="checkbox" data-role-toggle="${r.key}" data-uid="${esc(uid)}" ${roleOn(m, r.key)?'checked':''}></label>`).join('')}<span class="hint">Peran dicatat di profil dan dipakai situs Tramaverse. Izin teknis halaman ini tetap mengikuti cara halaman dibagikan.</span></section>`
  : `<div class="grid-2"><section class="panel"><h3>About</h3><div class="rt">${p.bio ? richText(p.bio) : '<p class="muted">No introduction</p>'}</div>
      <div class="pill-row">${[['linkedin','LinkedIn'],['twitter','Twitter / X'],['github','GitHub'],['website','Website']].filter(([k])=>p[k]).map(([k,l])=>`<a class="btn sm" href="${esc(safeUrl(p[k]))}" target="_blank" rel="noopener">${ic('link')}${l}</a>`).join('')}</div>
      ${p.location?`<span class="muted">${esc(p.location)}</span>`:''}</section>
    <section class="panel"><div class="panel-head"><h3>Achievements</h3><span class="muted num">${badges.length}</span></div>${badges.length ? `<div class="list">${badges.map(b=>`<div class="li">${badgeChip(b)}<div class="grow"><div class="s">${esc(b.desc||'')}</div></div><span class="muted" style="font-size:.78rem">${b.at?'Issued on '+fmtDate(b.at):''}</span></div>`).join('')}</div>` : '<p class="muted">Belum ada lencana.</p>'}
      <div class="row muted" style="font-size:.84rem"><span>${enrollmentsOf(uid).length || (mine ? S.courses.filter(c=>hasAccess(c.id)).length : 0)} kursus</span>·<span>${certs.length} sertifikat</span>·<span>${(subOf(uid).attempts||[]).length} percobaan kuis</span></div></section></div>`}`;
}
function viewCertificates(){
  const certs = certificatesOf(S.uid);
  return `<div class="head"><div><span class="eyebrow">Certifications</span><h1>Sertifikat saya</h1></div></div>
  ${certs.length ? `<div class="cards">${certs.map(x=>`<article class="card">${coverHTML(x.c, '<span class="code">SERTIFIKAT</span>')}<div class="card-body"><h3>${esc(x.c.title)}</h3><span class="muted">Issued on ${fmtDate(x.at)}</span></div><div class="card-foot"><button class="btn sm primary" data-action="certificate" data-id="${esc(x.c.id)}">${ic('download')}Unduh</button></div></article>`).join('')}</div>` : emptyBox('award','Belum ada sertifikat','Selesaikan kursus yang menyediakan sertifikat untuk mendapatkannya.')}`;
}
function upcomingLive(){
  const out = [];
  for(const c of S.courses.filter(c=>c.status==='published' && hasAccess(c.id))) for(const l of lessonsOf(c, true)) for(const b of (l.blocks||[])) if(b.type==='live' && !b.hidden && b.content?.datetime){ const t = new Date(b.content.datetime).getTime(); if(t > Date.now() - 3600e3) out.push({c, l, b, t}); }
  return out.sort((a,b)=>a.t-b.t).slice(0,5);
}


/* ================= v6: Settings matched to the live Tramaverse (Frappe LMS) settings screens ================= */
const SET_NAV6 = [
  {g:'Konfigurasi', items:[['umum','Umum','gear'],['progres','Course Progress','check'],['lencana','Badges','award'],['kategori','Categories','tag']]},
  {g:'Surel', items:[['emailakun','Accounts','inbox'],['email','Templat','inbox']]},
  {g:'User Management', items:[['pengguna','Pengguna','users']]},
  {g:'Pembayaran', items:[['bayar','Konfigurasi','cart'],['gateway','Gateways','tag'],['transaksi','Transactions','inbox'],['kupon','Coupons','gift']]},
  {g:'Conferencing', items:[['zoom','Zoom','live'],['gmeet','Google Meet','live']]},
  {g:'Sesuaikan', items:[['branding','Branding','image'],['sidebar','Bilah Sisi','dash'],['signup','Signup','users'],['seo','SEO','search']]},
  {g:'Tambahan Tramaverse', items:[['rekening','Rekening & instruksi','tag'],['bawaan','Bawaan kursus baru','book'],['pengumuman','Pengumuman','bell'],['raven','Raven (chat)','chat'],['data','Ekspor & impor','download']]}
];
const SET_DESC = {
  umum:'Configure system-wide defaults, notifications, and contact information',
  progres:'Control how lessons are marked complete: dwell time and enforcement toggles for video, quiz, and assignment.',
  lencana:'Create badges and assign them to members automatically or manually.',
  kategori:'Organise courses into categories shown as filters in the catalog.',
  emailakun:'Email accounts used to send and receive LMS emails.',
  email:'Templates for enrollment, payment, reminder, gift, and certificate emails.',
  pengguna:'Manage users by adding or inviting them, and assign roles to control their access and permissions',
  bayar:'Manage all your payment related settings and defaults',
  gateway:'Payment providers available for course and batch purchases.',
  transaksi:'All payments made on the platform.',
  kupon:'Discount and gift codes that students can redeem.',
  zoom:'Zoom accounts used for live classes.',
  gmeet:'Google Meet link and calendar options for live classes.',
  branding:'Brand name, logo, favicon, and colour used across the LMS.',
  sidebar:'Choose the items you want to show in the sidebar',
  signup:'Control who can sign up and what they agree to.',
  seo:'Manage the SEO settings to improve your website ranking on search engines',
  rekening:'Bank transfer details shown to students after they place an order.',
  bawaan:'Default options for every new course.',
  pengumuman:'Message shown on every student home page.',
  raven:'Link to the Raven chat workspace.',
  data:'Back up or move your courses, quizzes, labs, and settings.'
};
const PAY_GATEWAYS = [['gdcpay','GDCPay'],['manual','Transfer manual'],['midtrans','Midtrans'],['xendit','Xendit'],['stripe','Stripe'],['paypal','PayPal'],['razorpay','Razorpay']];

function viewSettings(){
  if(!S.canEdit) return emptyBox('lock','Khusus pengajar','');
  const d = ensureSetDraft(), tab = S.setTab || 'umum';
  const sid = k => 'sx-' + k.replace(/\./g,'-');
  const val = k => getPath(d, k);
  const row = (label, desc, control, id) => `<div class="srow"><div class="srow-t">${id?`<label for="${id}">${label}</label>`:`<span>${label}</span>`}${desc?`<p>${desc}</p>`:''}</div><div class="srow-c">${control}</div></div>`;
  const T = (k, label, desc='', def=false) => row(label, desc, `<label class="switch"><input type="checkbox" id="${sid(k)}" data-root="settings" data-bind="${k}" ${(val(k) ?? def)?'checked':''}><span></span></label>`, sid(k));
  const SL = (k, label, desc, opts, extra='') => row(label, desc, `<select class="inp" id="${sid(k)}" data-root="settings" data-bind="${k}" ${extra}>${!opts.some(o=>o[0]==='')?`<option value="" ${!val(k)?'selected':''}>Select option</option>`:''}${opts.map(([v,l])=>`<option value="${esc(v)}" ${String(val(k)??'')===String(v)?'selected':''}>${esc(l)}</option>`).join('')}</select>`, sid(k));
  const IN = (k, label, desc, ph='', extra='') => row(label, desc, `<input class="inp" id="${sid(k)}" data-root="settings" data-bind="${k}" value="${esc(val(k)??'')}" placeholder="${esc(ph)}" ${extra}>`, sid(k));
  const AR = (k, label, desc, ph='') => `<div class="field"><label for="${sid(k)}">${label}</label>${desc?`<span class="hint" style="margin-top:-2px">${desc}</span>`:''}<textarea class="inp" id="${sid(k)}" data-root="settings" data-bind="${k}" placeholder="${esc(ph)}">${esc(val(k)??'')}</textarea></div>`;
  const TXT = (k, label, ph='', extra='', hint='') => F(sid(k), label, `<input class="inp" id="${sid(k)}" data-root="settings" data-bind="${k}" value="${esc(val(k)??'')}" placeholder="${esc(ph)}" ${extra}>`, hint);
  const SEL = (k, label, opts, hint='', extra='') => F(sid(k), label, `<select class="inp" id="${sid(k)}" data-root="settings" data-bind="${k}" ${extra}>${opts.map(([v,l])=>`<option value="${esc(v)}" ${String(val(k)??'')===String(v)?'selected':''}>${esc(l)}</option>`).join('')}</select>`, hint);
  const sec = (title, inner) => `<section class="ssec">${title?`<h3>${title}</h3>`:''}${inner}</section>`;
  const note = t => `<div class="note">${t}</div>`;
  const backendNote = what => note(`${what} dihubungkan di server Tramaverse (Frappe). Kunci dan secret tidak disimpan di halaman ini karena isinya bisa dibaca peserta.`);
  const tplOpts = EMAIL_TPL.map(t=>[t[0], t[1]]);
  let body = '';
  switch(tab){
    case 'umum': body =
      sec('System Configurations',
        T('allowGuest','Allow Guest Access','If enabled, users can access the course and batch lists without logging in.', true) +
        T('preventSkip','Prevent Skipping Videos','If enabled, users will not be able to move forward in a video') +
        T('disablePwa','Disable PWA','If checked, users will not be able to install the application as a Progressive Web App.') +
        T('calendarInviteEval','Send calendar invite for evaluations','If enabled, it sends google calendar invite to the student for evaluations.')) +
      sec('Notifications',
        SL('notifyCourses','Send Notification for Published Courses','Notify members when a new course is published.',[['email','Email'],['inapp','In-app']]) +
        SL('notifyBatches','Send Notification for Published Batches','Notify members when a new batch is published.',[['email','Email'],['inapp','In-app']])) +
      sec('Email Templates',
        SL('tplEnroll','Batch Confirmation Email Template','Email template sent to students upon batch enrollment confirmation.', tplOpts) +
        SL('tplCertificate','Certification Email Template','Email template sent to students when they earn a certification.', tplOpts)) +
      sec('Contact Information',
        IN('contactEmail','Surel','Users can reach out to this email for support or inquiries.','Surel','type="email"') +
        IN('contactUrl','URL','Users can reach out to this URL for support or inquiries.','URL','type="url"')) +
      sec('Jobs', T('allowJobs','Allow Job Posting','If enabled, users can post job openings on the job board. Else only admins can post jobs.', true)) +
      sec('Integrations',
        IN('livecodeUrl','Livecode URL','https://docs.frappe.io/learning/falcon-self-hosting-guide','https://falcon.frappe.io','type="url"') +
        IN('unsplashKey','Unsplash Access Key','Allows users to pick a profile cover image from Unsplash. https://unsplash.com/documentation#getting-started.','Unsplash Access Key','autocomplete="off"')) +
      sec('Preferensi (tambahan)',
        SL('language','Bahasa sistem','Antarmuka dashboard ini berbahasa Indonesia.',[['id','Bahasa Indonesia'],['en','English']]) +
        SL('timezone','Zona waktu','Dipakai untuk tautan Google Calendar.',[['Asia/Jakarta','WIB · Asia/Jakarta'],['Asia/Makassar','WITA · Asia/Makassar'],['Asia/Jayapura','WIT · Asia/Jayapura'],['Asia/Singapore','Asia/Singapore'],['UTC','UTC']]) +
        SL('textDir','Arah teks','',[['auto','Otomatis'],['ltr','Kiri ke kanan'],['rtl','Kanan ke kiri']]) +
        T('userCategory','Identify User Category','Peserta baru memilih kategori saat pertama membuka halaman (juga ada di Signup).'));
      break;
    case 'progres': body =
      sec('Dwell Time', IN('dwellTime','Lesson dwell time (seconds)','Seconds a learner must stay on a lesson before it auto-marks complete.','30','type="number" min="0" data-num')) +
      sec('Enforcement',
        T('enforceVideo','Enforce video completion','When enabled, lessons that contain a video can only be marked complete by playing the video to the end. If the video fails to load, the dwell timer is used as a fallback.') +
        T('enforceAssignment','Enforce assignment completion','When enabled, lessons with an assignment (mini task or lab task) cannot be marked complete until the assignment is submitted.') +
        T('enforceQuiz','Enforce quiz completion','When enabled, the course certificate is issued only after every quiz linked to the course is submitted.')) +
      sec('Kelulusan (tambahan)',
        T('enforcePassing','Tugas harus lulus','Lab dengan flag benar dianggap lulus; selain itu menunggu nilai pengajar.') +
        IN('passPct','Batas lulus tugas (% poin)','','60','type="number" min="0" max="100" data-num') +
        T('enforceQuizPassing','Kuis harus lulus','Sertifikat terbit bila nilai kuis terkait memenuhi batas.') +
        IN('quizPassPct','Batas lulus kuis (%)','','70','type="number" min="0" max="100" data-num'));
      break;
    case 'lencana': { const bs = d.badges || [], people = S.members.filter(m=>m.id!==S.uid); ensureNames(people.map(m=>m.id));
      body = sec('Badges', `${bs.map((b,i)=>`<div class="fileed">
          <div class="row"><span class="chip" style="--tc:${esc(b.color||BADGE_COLORS[0])}">${ic('award')}${esc(b.name||'Lencana')}</span><span style="flex:1"></span><button class="icon-btn danger" aria-label="Hapus lencana" data-action="set-rm" data-list="badges" data-i="${i}">${ic('trash')}</button></div>
          <div class="f2">${TXT(`badges.${i}.name`,'Title','Pemburu Flag')}${TXT(`badges.${i}.desc`,'Description','Menyelesaikan 3 lab dengan flag benar')}</div>
          <div class="f3">${SEL(`badges.${i}.rule`,'Event',[['course','Menyelesaikan kursus'],['labs','Jumlah lab dengan flag benar'],['quiz','Jumlah kuis dengan nilai ≥ 80%'],['manual','Hanya manual']],'','data-rerender')}
            ${b.rule==='course' ? SEL(`badges.${i}.courseId`,'Kursus',[['','— pilih —'],...S.courses.map(c=>[c.id,c.title])]) : b.rule==='manual' ? '<div></div>' : TXT(`badges.${i}.count`,'Condition: jumlah minimal','3','type="number" min="1" data-num')}
            ${SEL(`badges.${i}.color`,'Warna',BADGE_COLORS.map((c,j)=>[c,['Biru','Hijau','Emas','Merah','Ungu','Gelap'][j]]),'','data-rerender')}</div></div>`).join('')}
        <button class="btn sm" style="align-self:flex-start" data-action="set-add" data-list="badges">${ic('plus')}Tambah lencana</button>`) +
        sec('Badge Assignments', bs.length && people.length ? `<div class="f3"><div class="field"><label for="ba-user">Member</label><select class="inp" id="ba-user">${people.map(m=>`<option value="${esc(m.id)}">${esc(nameOf(m.id))}</option>`).join('')}</select></div><div class="field"><label for="ba-badge">Badge</label><select class="inp" id="ba-badge">${bs.map(b=>`<option value="${esc(b.id)}">${esc(b.name)}</option>`).join('')}</select></div><div class="field"><span class="lbl">&nbsp;</span><button class="btn primary" data-action="badge-assign">${ic('award')}Assign</button></div></div>
          ${(()=>{ const rows = people.flatMap(m => Object.entries(m.badges||{}).filter(([,x])=>x && !x.revoked).map(([bid,x])=>({m, b:bs.find(b=>b.id===bid), x}))).filter(r=>r.b); return rows.length ? `<div class="tbl-wrap" style="border:0"><table><thead><tr><th>Member</th><th>Badge</th><th>Issued On</th><th></th></tr></thead><tbody>${rows.map(r=>`<tr><td>${esc(nameOf(r.m.id))}</td><td>${badgeChip(r.b)}</td><td>${fmtDate(r.x.at)}</td><td><button class="btn sm ghost" data-action="badge-unassign" data-uid="${esc(r.m.id)}" data-bid="${esc(r.b.id)}">Cabut</button></td></tr>`).join('')}</tbody></table></div>` : '<p class="muted">Belum ada pemberian manual.</p>'; })()}`
          : '<p class="muted">Buat lencana dan tunggu peserta terdeteksi untuk memberi lencana manual.</p>');
      break; }
    case 'kategori': { const cats = d.categories || [];
      body = sec('', `<div class="list-ed">${cats.map((c,i)=>`<div class="item"><span class="n">${i+1}.</span><input class="inp" id="sx-cat-${i}" data-root="settings" data-bind="categories.${i}" value="${esc(c)}" aria-label="Kategori ${i+1}"><span class="muted num" style="padding-top:9px;font-size:.78rem;white-space:nowrap">${S.courses.filter(x=>x.category===c).length} kursus</span><button class="icon-btn danger" aria-label="Hapus kategori" data-action="set-rm" data-list="categories" data-i="${i}">${ic('x')}</button></div>`).join('')}</div>
        <button class="btn sm" style="align-self:flex-start" data-action="set-add" data-list="categories">${ic('plus')}Tambah kategori</button>`); break; }
    case 'emailakun': body = sec('', backendNote('Akun email (SMTP/IMAP, Gmail, Frappe Mail)') + IN('mailFrom','Default Outgoing','Alamat pengirim email LMS.','noreply@tramaverse.id','type="email"') + IN('mailReplyTo','Default Incoming','Alamat yang menerima balasan peserta.','halo@tramaverse.id','type="email"')); break;
    case 'email': body = sec('', `${note('Halaman ini tidak mengirim email. Template dipakai backend Tramaverse dan tombol <b>Salin pesan</b> di Transactions. Variabel: <span class="mono">{{nama}} {{kursus}} {{total}} {{pesanan}} {{kode}}</span>.')}
      ${EMAIL_TPL.map(([k,l,def])=>`<div class="fileed"><b>${l}</b>${TXT(`emailTemplates.${k}.subject`,'Subjek',l)}${AR(`emailTemplates.${k}.body`,'Isi','',def)}</div>`).join('')}`); break;
    case 'pengguna': body = usersPanel(); break;
    case 'bayar': body =
      sec('',
        SL('currency','Mata Uang Default','Default currency used for course and batch pricing.', CURRENCIES.map(([v])=>[v,v]), 'data-rerender') +
        T('showUsd','Show USD equivalent amount','If enabled, it shows the USD equivalent amount for all transactions based on the current exchange rate.') +
        T('roundUsd','Apply rounding on equivalent','If enabled, it applies rounding on the USD equivalent amount.') +
        SL('gateway','Payment Gateway','Payment gateway used to process course and batch purchases.', PAY_GATEWAYS, 'data-rerender') +
        T('applyGst','Apply GST for India','If enabled, GST will be applied to the price for students from India.')) +
      ((d.gateway||'manual')!=='manual' ? note(`Pembayaran ${esc(PAY_GATEWAYS.find(g=>g[0]===d.gateway)?.[1]||'')} diproses oleh server Tramaverse. Di dashboard ini, checkout tetap memakai transfer manual dan konfirmasi admin.`) : '') +
      sec('Payment Reminders',
        T('remindBatch','Send payment reminders for batch','If enabled, it sends payment reminders to students who left the payment incomplete for a batch.') +
        T('remindPayments','Send payment reminders for course','If enabled, it sends payment reminders to students who left the payment incomplete for a course. Di sini: tombol “Salin pengingat” untuk pesanan yang menunggu lebih dari 24 jam.')) +
      sec('Tambahan Tramaverse',
        IN('usdRate','Kurs 1 USD','Dipakai untuk “Show USD equivalent amount”.','16000','type="number" min="0" data-num') +
        IN('taxPct','Pajak / PPN (%)','Ditambahkan saat checkout. 0 bila harga sudah termasuk pajak.','11','type="number" min="0" max="100" step="0.1" data-num') +
        IN('taxLabel','Nama pajak','','PPN'));
      break;
    case 'gateway': { const gws = d.gateways || [];
      body = sec('', `${backendNote('Kredensial gateway (mis. GDCPay)')}${gws.map((g,i)=>`<div class="fileed"><div class="row"><b>${esc(g.label || PAY_GATEWAYS.find(x=>x[0]===g.provider)?.[1] || g.provider)}</b><span class="status ${g.enabled?'done':'draft'}">${g.enabled?'Aktif':'Nonaktif'}</span><span style="flex:1"></span><button class="icon-btn danger" aria-label="Hapus gateway" data-action="set-rm" data-list="gateways" data-i="${i}">${ic('trash')}</button></div>
          <div class="f3">${SEL(`gateways.${i}.provider`,'Provider',PAY_GATEWAYS.filter(x=>x[0]!=='manual'),'','data-rerender')}${TXT(`gateways.${i}.label`,'Gateway','GDCPay Production')}<div class="field"><span class="lbl">&nbsp;</span><label class="switch"><input type="checkbox" data-root="settings" data-bind="gateways.${i}.enabled" ${g.enabled?'checked':''} aria-label="Aktif"><span></span></label></div></div></div>`).join('')}
        <button class="btn sm" style="align-self:flex-start" data-action="set-add" data-list="gateways">${ic('plus')}New Payment Gateway</button>`); break; }
    case 'transaksi': body = ordersPanel(); break;
    case 'kupon': body = vouchersPanel(); break;
    case 'zoom': { const zs = d.zoomAccounts || [];
      body = sec('', `${backendNote('Client ID & Client Secret Zoom')}${zs.map((z,i)=>`<div class="fileed"><div class="row"><b>${esc(z.name||'Akun Zoom')}</b><span style="flex:1"></span><button class="icon-btn danger" aria-label="Hapus akun" data-action="set-rm" data-list="zoomAccounts" data-i="${i}">${ic('trash')}</button></div><div class="f3">${TXT(`zoomAccounts.${i}.name`,'Account Name','Zoom Kelas A')}${TXT(`zoomAccounts.${i}.accountId`,'Account ID','')}${TXT(`zoomAccounts.${i}.link`,'Tautan ruang tetap','https://zoom.us/j/…','type="url"')}</div></div>`).join('')}
        <button class="btn sm" style="align-self:flex-start" data-action="set-add" data-list="zoomAccounts">${ic('plus')}Tambah akun Zoom</button>`); break; }
    case 'gmeet': body =
      sec('Google Meet', SL('meetProvider','Layanan meeting bawaan','',[['meet','Google Meet'],['zoom','Zoom'],['teams','Microsoft Teams'],['other','Lainnya']]) + IN('defaultMeetUrl','Tautan meeting bawaan','Otomatis terisi saat menambah blok Sesi Live.','https://meet.google.com/abc-defg-hij','type="url"')) +
      sec('Google Calendar', T('calendarLinks','Tombol “Tambah ke Google Calendar”','Tampil di blok Sesi Live. Tanpa kunci API.', true) + IN('calendarName','Nama kalender','','Kelas Tramaverse'));
      break;
    case 'branding': { const up = S.uploading['logo'], upf = S.uploading['favicon'];
      body = sec('Brand Settings',
        IN('brandName','Brand Name','Nama yang tampil di pojok kiri atas.','Tramaverse') +
        IN('tagline','Tagline','','Belajar keamanan siber dengan praktik nyata') +
        IN('siteName','Nama akademi','Dipakai di judul dashboard dan sertifikat.','Tramaverse Academy') +
        row('Brand Logo','PNG atau SVG persegi, latar transparan.', up?'<span class="muted">Mengunggah…</span>':d.logoUrl?`<div class="row"><img src="${esc(d.logoUrl)}" alt="Logo" style="width:40px;height:40px;object-fit:contain;border:1px solid var(--line);border-radius:8px;background:var(--surface)"><button class="btn sm" data-action="logo-pick">Ganti</button><button class="icon-btn danger" aria-label="Hapus logo" data-action="logo-clear">${ic('x')}</button></div>`:`<button class="btn sm" data-action="logo-pick">Upload an image</button>`) +
        row('Favicon','Ikon kecil di tab browser.', upf?'<span class="muted">Mengunggah…</span>':d.faviconUrl?`<div class="row"><img src="${esc(d.faviconUrl)}" alt="Favicon" style="width:28px;height:28px;object-fit:contain"><button class="btn sm" data-action="favicon-pick">Ganti</button><button class="icon-btn danger" aria-label="Hapus favicon" data-action="favicon-clear">${ic('x')}</button></div>`:`<button class="btn sm" data-action="favicon-pick">Upload an image</button>`) +
        row('Warna utama','Pratinjau langsung di seluruh dashboard.', `<div class="swatches">${['','#2F47D8','#0B7A64','#7A2E8E','#B4400E','#0E6BA8','#9B1C48','#111827'].map(c=>`<button style="background:${c||'linear-gradient(135deg,#2F47D8,#8193FF)'}" class="${(d.brandColor||'')===c?'on':''}" data-action="set-brand-color" data-v="${c}" aria-label="${c?'Warna '+c:'Warna bawaan'}"></button>`).join('')}</div>`));
      break; }
    case 'sidebar': { const links = d.sidebarLinks || [];
      body = sec('',
        T('sidebar.kursus','Courses','Show the Courses link in the sidebar.', true) +
        T('sidebar.batches','Batches','Show the Batches link in the sidebar.', true) +
        T('sidebar.programming','Programming Exercises','Show the Programming Exercises link in the sidebar.', true) +
        T('sidebar.sertifikat','Certifications','Show the Certifications link in the sidebar.', true) +
        T('sidebar.jobs','Pekerjaan','Show the Jobs link in the sidebar.', true) +
        T('sidebar.statistics','Statistik','Show the Statistics link in the sidebar.', true) +
        T('sidebar.notifications','Pemberitahuan','Show the Notifications link in the sidebar.', true)) +
      sec('Item dashboard ini (tambahan)',
        T('sidebar.belajar','Kursus saya','', true) + T('sidebar.kuis','Kuis','', true) + T('sidebar.diskusi','Diskusi','', true) + T('sidebar.pesanan','Pesanan saya','', true) + T('sidebar.profil','Profil','', true) +
        `${links.map((x,i)=>`<div class="row" style="flex-wrap:nowrap;align-items:flex-end">${TXT(`sidebarLinks.${i}.label`,'Label','Blog Tramaverse')}${TXT(`sidebarLinks.${i}.url`,'URL','https://…','type="url"')}<button class="icon-btn danger" aria-label="Hapus tautan" data-action="set-rm" data-list="sidebarLinks" data-i="${i}">${ic('x')}</button></div>`).join('')}
        <button class="btn sm" style="align-self:flex-start" data-action="set-add" data-list="sidebarLinks">${ic('plus')}Add link to sidebar</button>`);
      break; }
    case 'signup': body = sec('',
        T('disableSignup','Disable signup','If enabled, new users cannot sign up. Peserta yang belum pernah mendaftar tidak bisa enroll atau membeli.') +
        T('userCategory','Identify User Category','Peserta baru memilih kategori (pelajar, profesional, pengajar) saat pertama membuka halaman.') +
        AR('consentText','Signup Consent','Bila diisi, peserta wajib mencentang persetujuan sebelum enroll atau membeli.','Dengan mendaftar, saya menyetujui Syarat & Ketentuan serta Kebijakan Privasi Tramaverse.'));
      break;
    case 'seo': { const up = S.uploading['metaimg'];
      body = sec('', AR('metaDescription','Deskripsi meta',"This description will be shown on lists and pages that don't have meta description",'Deskripsi meta') +
        AR('metaKeywords','Meta Keywords','Comma separated keywords for search engines to find your website.','Meta Keywords') +
        `<div class="field"><span class="lbl">Gambar Meta</span><span class="hint" style="margin-top:-2px">Default social-share image used when pages lack their own meta image.</span><div class="row">${up?'<span class="muted">Mengunggah…</span>':d.metaImage?`<img src="${esc(d.metaImage)}" alt="" style="height:60px;border-radius:6px"><button class="btn sm" data-action="metaimg-pick">Ganti</button><button class="btn sm danger" data-action="metaimg-clear">${ic('x')}Hapus</button>`:`<button class="btn sm" data-action="metaimg-pick">Upload an image</button>`}</div></div>`); break; }
    case 'rekening': body = sec('', AR('bankInfo','Rekening tujuan','','- BCA 1234567890 a.n. PT Tramaverse\n- Mandiri 0987654321 a.n. PT Tramaverse') + AR('paymentNote','Catatan pembayaran','','Transfer sesuai nominal. Konfirmasi maksimal 1×24 jam.') + IN('contact','Kontak konfirmasi','','WhatsApp 0812-0000-0000') + T('autoApproveVouchers','Setujui otomatis kode hadiah/voucher gratis yang valid','Diproses saat dashboard admin terbuka.')); break;
    case 'bawaan': body = sec('', T('defDiscussion','Aktifkan diskusi','', true) + T('defRetake','Izinkan ulangi kursus','', true) + T('defCertificate','Sertifikat penyelesaian') + T('defSequential','Wajib berurutan') + T('defGift','Bisa dibeli sebagai hadiah','', true) + IN('certSigner','Penanda tangan sertifikat','','Nama kepala akademi')); break;
    case 'pengumuman': body = sec('', AR('announcement','Pengumuman untuk peserta','Kosongkan untuk menyembunyikan.','Kelas live minggu ini pindah ke Kamis 19.30.')); break;
    case 'raven': body = sec('', IN('ravenUrl','URL ruang chat Raven','Bila diisi, menu “Chat komunitas” muncul di sidebar peserta.','https://…/raven','type="url"')); break;
    case 'data': body = sec('', `<div class="row"><button class="btn" data-action="export-all">${ic('download')}Ekspor semua</button><button class="btn" data-action="import">${ic('upload')}Impor JSON</button></div>`); break;
  }
  const all = SET_NAV6.flatMap(g=>g.items.map(x=>({g:g.g, k:x[0], l:x[1], i:x[2]}))), cur = all.find(x=>x.k===tab) || all[0], q = (S.setQ||'').toLowerCase();
  const groups = SET_NAV6.map(g => ({g:g.g, items:all.filter(x => x.g===g.g && (!q || (x.l+' '+g.g+' '+(SET_DESC[x.k]||'')).toLowerCase().includes(q)))})).filter(g=>g.items.length);
  const noSave = ['transaksi','kupon','pengguna','data'].includes(tab);
  return `<div class="setgrid">
    <nav class="setnav" aria-label="Bagian pengaturan"><label class="search" style="min-width:0;margin-bottom:4px">${ic('search')}<input id="set-q" data-filter="setQ" type="search" placeholder="Cari pengaturan" value="${esc(S.setQ||'')}" aria-label="Cari pengaturan"></label>
      ${groups.map(g=>`<div class="nav-group">${g.g}</div>${g.items.map(x=>`<a href="#pengaturan" data-action="set-tab" data-v="${x.k}" class="${tab===x.k?'on':''}">${ic(x.i)}<span>${x.l}</span></a>`).join('')}`).join('') || '<span class="muted" style="padding:8px">Tidak ditemukan.</span>'}</nav>
    <div class="setbody">
      <div class="sethead"><div><h1>${esc(cur.l)}</h1><p>${esc(SET_DESC[cur.k]||'')}</p></div>
        ${tab==='pengguna' ? `<button class="btn dark" data-action="user-new">${ic('plus')}Baru</button>` : noSave ? '' : `<div class="row" style="flex-wrap:nowrap">${S.setDirty?'<span class="save pending"><i></i>Belum disimpan</span>':''}<button class="btn dark" data-action="save-settings">Perbaruan</button></div>`}</div>
      ${body}
    </div>
  </div>`;
}

/* ---- Pengguna (User Management) ---- */
function memberEmail(id){ return S.emails[id] || ''; }
function usersPanel(){
  const invites = S.invites || [];
  let people = S.members.filter(m=>m.id!==S.uid); ensureNames(people.map(m=>m.id));
  const rf = S.roleFilter || 'all', uq = (S.userQ||'').toLowerCase();
  const matchInvite = m => invites.find(v => v.email && memberEmail(m.id) && v.email.toLowerCase()===memberEmail(m.id).toLowerCase());
  if(rf!=='all') people = people.filter(m => roleOn(m, rf));
  if(uq) people = people.filter(m => (nameOf(m.id)+' '+memberEmail(m.id)).toLowerCase().includes(uq));
  const pend = invites.filter(v => !v.accepted && (!uq || (v.name+' '+v.email).toLowerCase().includes(uq)) && (rf==='all' || (v.roles||{})[rf]));
  const chips = m => ROLE_ROWS.filter(r=>r.key!=='lms_student' && roleOn(m, r.key)).map(r=>`<span class="rolechip">${ic('lock').replace('<svg','<svg style="width:12px;height:12px"')}${r.label}</span>`).join('');
  return `<div class="row" style="justify-content:space-between">
      <label class="search" style="max-width:260px">${ic('search')}<input id="user-q" data-filter="userQ" type="search" placeholder="Pencarian" value="${esc(S.userQ||'')}" aria-label="Cari pengguna"></label>
      <select class="inp" style="width:auto" id="user-role" data-filter="roleFilter" aria-label="Filter peran"><option value="all">Semua</option>${ROLE_ROWS.map(r=>`<option value="${r.key}" ${rf===r.key?'selected':''}>${r.label}</option>`).join('')}</select></div>
    <div class="ulist">
      ${people.map(m=>`<div class="urow"><div class="avatar">${esc(initials(nameOf(m.id)))}</div><div class="grow"><b>${esc(nameOf(m.id))}</b><span>${esc(memberEmail(m.id) || m.category || 'Peserta')}</span></div><div class="pill-row">${chips(m)}</div><button class="icon-btn" aria-label="Aksi untuk ${esc(nameOf(m.id))}" data-action="user-menu" data-id="${esc(m.id)}">${ic('more')}</button></div>`).join('')}
      ${pend.map(v=>`<div class="urow"><div class="avatar" style="opacity:.6">${esc(initials(v.name||v.email))}</div><div class="grow"><b>${esc(v.name||v.email)}</b><span>${esc(v.email)}</span></div><div class="pill-row"><span class="status wait">Diundang</span>${ROLE_ROWS.filter(r=>r.key!=='lms_student' && (v.roles||{})[r.key]).map(r=>`<span class="rolechip">${r.label}</span>`).join('')}</div><button class="icon-btn danger" aria-label="Batalkan undangan" data-action="invite-del" data-id="${esc(v.id)}">${ic('x')}</button></div>`).join('')}
      ${!people.length && !pend.length ? '<p class="muted" style="padding:12px">Tidak ada pengguna yang cocok.</p>' : ''}
    </div>
    <span class="hint">Pengguna tercatat otomatis saat membuka halaman ini. Email tampil bila organisasi Anda mengizinkan.</span>`;
}
function userMenu(uid){
  const m = memberOf(uid) || {};
  modal(`<div class="row" style="justify-content:space-between;flex-wrap:nowrap"><div class="row" style="flex-wrap:nowrap"><div class="avatar">${esc(initials(nameOf(uid)))}</div><div><h2>${esc(nameOf(uid))}</h2><span class="muted" style="font-size:.82rem">${esc(memberEmail(uid))}</span></div></div><button class="icon-btn" aria-label="Tutup" data-action="close-modal-btn">${ic('x')}</button></div>
    <button class="btn" style="align-self:flex-start" data-action="open-profile" data-id="${esc(uid)}">${ic('users')}Go to Profile</button>
    <h3>Roles</h3>
    ${ROLE_ROWS.map(r=>`<div class="srow"><div class="srow-t"><span>${r.label}</span><p>${r.desc}</p></div><div class="srow-c"><label class="switch"><input type="checkbox" data-role-toggle="${r.key}" data-uid="${esc(uid)}" ${roleOn(m, r.key)?'checked':''} aria-label="${r.label}"><span></span></label></div></div>`).join('')}
    <div class="row"><button class="btn sm" data-action="person" data-id="${esc(uid)}">Detail kursus & pesanan</button></div>`);
}
function inviteModal(){
  modal(`<div class="row" style="justify-content:space-between"><h2>Pengguna baru</h2><button class="icon-btn" aria-label="Tutup" data-action="close-modal-btn">${ic('x')}</button></div>
    <div class="f2"><div class="field"><label for="inv-name">Nama</label><input class="inp" id="inv-name" placeholder="Nama lengkap"></div><div class="field"><label for="inv-email">Email</label><input class="inp" id="inv-email" type="email" placeholder="nama@contoh.com"></div></div>
    <span class="lbl">Roles</span>${ROLE_ROWS.map(r=>`<label class="toggle"><input type="checkbox" id="inv-${r.key}" ${r.key==='lms_student'?'checked':''}> ${r.label} <span class="muted" style="font-size:.78rem">· ${r.desc}</span></label>`).join('')}
    <div class="note">Setelah disimpan, bagikan halaman ini ke email tersebut lewat tombol <b>Share</b>: izin <b>can use</b> untuk peserta, <b>can edit</b> untuk pengajar. Peran otomatis terpasang saat orang itu pertama kali membuka halaman.</div>
    <button class="btn primary" data-action="invite-save">${ic('check')}Simpan undangan</button>`);
}
async function saveInvite(){
  const name = ($('#inv-name')?.value||'').trim(), email = ($('#inv-email')?.value||'').trim().toLowerCase();
  if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)){ toast('Isi email yang valid.'); return; }
  const roles = Object.fromEntries(ROLE_ROWS.map(r=>[r.key, !!document.getElementById('inv-'+r.key)?.checked]));
  const id = 'inv-' + rid(8);
  try { await store.set('invites/'+id, {name, email, roles, at:Date.now(), by:S.uid||'', accepted:false}); closeModal(); toast('Undangan disimpan. Bagikan halaman ini ke ' + email + '.'); } catch(e){ toast(errMsg(e)); }
}
function applyInvites(){ return;
  if(!S.canEdit) return;
  for(const v of (S.invites||[])){
    if(v.accepted || !v.email) continue;
    const m = S.members.find(x => (memberEmail(x.id)||'').toLowerCase() === v.email.toLowerCase());
    if(!m || processing.has('inv/'+v.id)) continue;
    processing.add('inv/'+v.id);
    queueWrite('members/'+m.id, () => store.update('members/'+m.id, {roles:v.roles||{}}))
      .then(() => store.update('invites/'+v.id, {accepted:true, uid:m.id, acceptedAt:Date.now()}))
      .catch(()=>{}).finally(() => processing.delete('inv/'+v.id));
  }
}

/* ================= Boot ================= */
function setMySub(dt){ S.mySub = {answers:{}, completed:{}, steps:{}, watched:{}, attempts:[], ...(dt||{})}; ['answers','completed','steps','watched'].forEach(k=>{ if(!S.mySub[k] || typeof S.mySub[k]!=='object') S.mySub[k]={}; }); if(!Array.isArray(S.mySub.attempts)) S.mySub.attempts=[]; delete S.mySub.id; }
function subscribeAll(){
	let pendingCourse=new URLSearchParams(location.search).get('course');
	let pendingQuiz=new URLSearchParams(location.search).get('quiz');
  const timer = setTimeout(() => { S.stale = true; scheduleRender(); }, 10000);
  let gotCourses = false;
  store.watchCol('courses', (docs, meta) => {
    S.courses = docs; gotCourses = true;
    if(meta && !meta.fromCache){ clearTimeout(timer); S.stale = false; }
    S.loading = false;
    if(pendingCourse){const selected=S.courses.find(c=>c.id===pendingCourse||c._native_name===pendingCourse);pendingCourse=null;if(selected){const lesson=new URLSearchParams(location.search).get('lesson');const selectedLesson=selected.modules?.flatMap(m=>m.lessons||[]).find(l=>l.id===lesson||l._native_name===lesson);openEditor(selected.id,selectedLesson?.id);return;}}
    if(S.draft){ const remote = S.courses.find(c=>c.id===S.draft.id);
      if(!remote && !S.dirty) S.draft = null;
      else if(remote && !S.dirty && remote.updatedAt !== S.draft.updatedAt){ S.draft = normCourse(clone(remote)); if(S.view==='editor'){ render(); return; } } }
    scheduleRender();
  }, () => { clearTimeout(timer); S.loading = false; S.stale = true; scheduleRender(); });
  store.watchCol('quizzes', docs => { S.quizzes = docs; if(pendingQuiz){const quiz=docs.find(q=>q.id===pendingQuiz||q._native_name===pendingQuiz);pendingQuiz=null;if(quiz){S.qz={mode:'edit',id:quiz.id,draft:clone(quiz),dirty:false};go('kuis');}} scheduleRender(); });
  store.watchCol('labs', docs => { const firstLoad=!S.labsReady;S.labsReady=true;S.labs = docs; if(S.lab.draft && !S.lab.dirty){ const r = docs.find(x=>x.id===S.lab.draft.id); if(r && r.updatedAt!==S.lab.draft.updatedAt) S.lab.draft = clone(r); } if(firstLoad&&S.view==='editor'&&S.draft&&S.editLesson){rerenderEditor();return;}scheduleRender(); });
  store.watchDoc('settings/app', (ex, dt) => { S.settings = dt || {}; if(!S.setDirty) { S.setDraft = null; applySite(S.settings); } autoApprove(); categoryPrompt(); scheduleRender(); });
  store.watchCol('threads', docs => { S.threads = docs; const mine = docs.find(x=>x.id===S.uid); if(mine){ S.myThread = {posts:{}, ...mine}; delete S.myThread.id; } scheduleRender(); });
  if(S.uid){
    store.watchDoc('submissions/'+S.uid, (ex, dt) => { S.exists.sub = ex; if(ex) setMySub(dt); if(!S.canEdit) S.subsAll = [{id:S.uid, ...S.mySub}]; scheduleRender(); });
    if(!S.canEdit) store.watchDoc('members/'+S.uid, (ex, dt) => {
      S.exists.member = ex; if(ex){ S.myMember = {orders:{}, ...dt}; if(!S.myMember.orders) S.myMember.orders = {}; }
      if(!S.touched){ S.touched = true; const now = Date.now();
        if(!ex) upsert('members/'+S.uid, {joinedAt:now, lastSeen:now, orders:{}}, {}).catch(()=>{});
        else if(!dt.lastSeen || now - dt.lastSeen > 10*60000) upsert('members/'+S.uid, {lastSeen:now}, S.myMember).catch(()=>{}); }
      categoryPrompt(); scheduleRender(); });
    store.watchDoc('grants/'+S.uid, (ex, dt) => { S.myGrant = dt || {courses:{}}; if(!S.myGrant.courses) S.myGrant.courses = {}; scheduleRender(); });
  }
  if(S.canEdit){
    store.watchCol('vouchers', docs => { S.vouchers = docs; autoApprove(); scheduleRender(); });
    store.watchCol('members', docs => { S.members = docs; ensureNames(docs.map(d=>d.id)); autoApprove(); scheduleRender(); });
    store.watchCol('grants', docs => { S.grants = docs; scheduleRender(); });
    store.watchCol('invites', docs => { S.invites = docs; scheduleRender(); });
    store.watchCol('submissions', docs => { S.subsAll = docs; ensureNames(docs.map(d=>d.id)); scheduleRender(); });
  }
  setTimeout(()=>{ if(!gotCourses && S.mode==='local'){ S.loading=false; scheduleRender(); } }, 50);
}
async function boot(){
  S.view = ROUTES.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'dashboard';
  let db = null, user = null, assets = null, downloads = null;
  if(window.tramaverse && typeof window.tramaverse.use === 'function'){
    render();
    [db, user, assets, downloads] = await Promise.all(['db','user','assets','downloads'].map(n => window.tramaverse.use(n).catch(()=>null)));
  }
  if(!db || !user){ document.getElementById('main').textContent='Panel admin tidak dapat diakses. Login sebagai admin melalui website LMS, lalu muat ulang.'; return; }
  S.assets = assets; S.downloads = downloads;
  if(db){
    S.mode = 'db'; S.db = db; S.user = user;
    S.uid = user ? await user.id() : null;
    S.canEdit = user ? await user.canEdit() : false;
    if(user){ try { const me = await user.me(); S.myName = (me && me.name) || ''; S.permissions=me.permissions||{}; } catch(e){} }
  } else {
    S.mode = 'local'; S.uid = 'local'; S.canEdit = !/[?&]as=student/.test(location.search); S.myName = 'Anda';
  }
  subscribeAll();
  route();
}

function viewProfile(){return window.TramaWorkspace.profile(S)}
document.addEventListener('change',e=>{if(e.target.hasAttribute('data-course-category-filter')){S.cat=e.target.value;render()}});

/* ================= Mini Task: question builder + participant preview =================
   Questions are stored in content.checks as text lines
   "pertanyaan | jawaban | jawaban lain | petunjuk: …"; a "(sembunyi) " prefix hides the
   question from participants. The server compiles answers into hashes. */
const MT_HIDDEN = '(sembunyi)';
function parseMtChecks(src){
  const text = String(src||'').replace(/<br\s*\/?>|<\/(p|div|li|h\d)>/gi,'\n').replace(/<[^>]+>/g,'');
  const box = document.createElement('textarea'); box.innerHTML = text;
  return box.value.split('\n').filter(line=>line.trim()).map(line=>{
    let raw = line.trim(); const hidden = raw.toLowerCase().startsWith(MT_HIDDEN); if(hidden) raw = raw.slice(MT_HIDDEN.length).trim();
    const parts = raw.split('|').map(p=>p.trim());
    const hintPart = parts.slice(1).find(p=>/^petunjuk:/i.test(p)) || '';
    const answers = parts.slice(1).filter(p=>p && !/^(petunjuk|judul):/i.test(p));
    const title = (parts.slice(1).find(p=>/^judul:/i.test(p))||'').replace(/^judul:\s*/i,'');
    return {title, q:parts[0]==='…'?'':parts[0], a:answers[0]||'', alts:answers.slice(1), hint:hintPart.replace(/^petunjuk:\s*/i,''), hidden};
  });
}
function serializeMtChecks(rows){
  const clean = v => String(v||'').replace(/\|/g,'/').replace(/\s+/g,' ').trim();
  return rows.map(r=>(r.hidden?MT_HIDDEN+' ':'') + [clean(r.q)||'…', clean(r.a), ...r.alts.map(clean).filter(Boolean), ...(clean(r.hint)?['petunjuk: '+clean(r.hint)]:[]), ...(clean(r.title)?['judul: '+clean(r.title)]:[])].join(' | ')).join('\n');
}
const mtNorm = v => String(v||'').trim().toLowerCase().replace(/\s+/g,' ').replace(/^[ .,!?;:]+|[ .,!?;:]+$/g,'');
// Hint patterns: level 0 "_ _ _", 2 = first letter, 3 = first + last letter (per word).
function mtPattern(answer, level=0){
  return mtNorm(answer).split(' ').filter(Boolean).map(w=>{ const cells = Array(w.length).fill('_'); if(level>=1) cells[0]=w[0].toUpperCase(); if(level>=2 && w.length>1) cells[w.length-1]=w[w.length-1].toUpperCase(); return cells.join(' '); }).join('     ');
}
const MT_COLS = ['q','a','alts'];
// Letter tiles shared by the preview: '_' = empty box.
const mtTiles = (answer, level=0) => mtPattern(answer, level).split('     ').map(w=>`<span class="mtp-word">${w.split(' ').map(c=>`<span class="mtp-tile ${c==='_'?'':'filled'}">${c==='_'?'':esc(c)}</span>`).join('')}</span>`).join('');
function mtBuilderHTML(b){
  const rows = parseMtChecks(b.content.checks), id = esc(b.id);
  const cell = (r,i,f,ph) => `<textarea class="mt-cell ${f==='a'?'mono':''} ${f==='a'&&!r.a?'missing':''}" rows="1" data-mtq="${id}" data-i="${i}" data-f="${f}" placeholder="${ph}" aria-label="${{title:'Judul singkat task',q:'Pertanyaan',a:'Jawaban benar',alts:'Jawaban lain'}[f]} ${i+1}">${esc(f==='alts'?r.alts.join(', '):r[f])}</textarea>`;
  return `<div class="mt-builder">
    <div class="mt-b-head"><span class="lbl">3 · Soal & jawaban (dicek otomatis)</span>
      <span class="hint">Ketik seperti Excel: <b>Tab</b> pindah kolom, <b>Enter</b> turun ke baris berikutnya (di baris terakhir menambah soal), <b>Ctrl+V</b> dari Excel/Sheets langsung mengisi kolom. Kunci jawaban tidak pernah dikirim ke peserta; huruf besar/kecil tidak berpengaruh. Petunjuk dibuat otomatis: peserta bisa membuka huruf depan, lalu huruf depan & belakang.</span></div>
    <div class="mt-grid-wrap"><table class="mt-grid">
      <thead><tr><th class="c-num">#</th><th class="c-eye">Tampil</th><th>Pertanyaan</th><th>Jawaban benar</th><th>Jawaban lain yang diterima (pisah koma)</th><th class="c-act"><span class="sr-only">Aksi</span></th></tr></thead>
      <tbody>${rows.map((r,i)=>`<tr class="${r.hidden?'is-hidden':''}">
        <td class="c-num">${i+1}</td>
        <td class="c-eye"><button class="icon-btn" data-action="mtq-hide" data-bid="${id}" data-i="${i}" aria-pressed="${!r.hidden}" title="${r.hidden?'Tampilkan soal ke peserta':'Sembunyikan soal dari peserta'}" aria-label="${r.hidden?'Tampilkan':'Sembunyikan'} soal ${i+1}">${ic(r.hidden?'eyeoff':'eye')}</button></td>
        <td>${cell(r,i,'title','Inti singkat task…')}${cell(r,i,'q','Tulis pertanyaan…')}</td>
        <td>${cell(r,i,'a','jawaban')}</td>
        <td>${cell(r,i,'alts','sinonim, english')}</td>
        <td class="c-act"><button class="icon-btn" title="Naik" aria-label="Soal ${i+1} naik" data-action="mtq-move" data-bid="${id}" data-i="${i}" data-d="-1" ${i===0?'disabled':''}>${ic('up')}</button><button class="icon-btn" title="Turun" aria-label="Soal ${i+1} turun" data-action="mtq-move" data-bid="${id}" data-i="${i}" data-d="1" ${i===rows.length-1?'disabled':''}>${ic('down')}</button><button class="icon-btn danger" title="Hapus soal" aria-label="Hapus soal ${i+1}" data-action="mtq-del" data-bid="${id}" data-i="${i}">${ic('trash')}</button></td>
      </tr>`).join('') || `<tr><td colspan="6" class="mt-empty">Belum ada soal. Klik “Tambah soal” atau tempel tabel dari Excel ke sini.</td></tr>`}</tbody>
    </table></div>
    <div class="row" style="gap:8px"><button class="btn sm" data-action="mtq-add" data-bid="${id}">${ic('plus')}Tambah soal</button><span class="muted" style="font-size:.76rem">${rows.filter(r=>!r.hidden&&r.a).length} soal tampil ke peserta${rows.some(r=>r.hidden)?` · ${rows.filter(r=>r.hidden).length} disembunyikan`:''}</span></div>
  </div>`;
}
function mtPreviewHTML(b){
  const c = b.content||{}, rows = parseMtChecks(c.checks).filter(r=>r.a && !r.hidden), id = esc(b.id), inline = c.layout==='inline';
  if(!rows.length) return '<div class="note">Tambahkan soal dengan jawaban benar untuk melihat pratinjau.</div>';
  const list = `<ol class="mtp-list">${rows.map((r,i)=>`<li class="mtp-q idle ${i?'folded':''}" data-mtp="${id}" data-i="${i}" data-level="0">
      <button class="mtp-head-bar" data-action="mtp-fold" aria-expanded="${!i}"><span class="mtp-no">Soal ${i+1}</span><span class="mtp-state"></span><span class="mtp-qtext">${esc(r.title||'Latihan '+(i+1))}</span><span class="mtp-badge">Belum dijawab</span><span class="mtp-chev">${ic('down')}</span></button>
      <div class="mtp-body" ${i?'hidden':''}><div style="display:flex;align-items:center;gap:16px;margin:10px 0 20px">Jawab pertanyaan di bawah ini<span style="flex:1;border-top:1px solid #dce0ed"></span></div><p style="margin:0 0 18px;font-size:15px;line-height:1.65">${esc(r.q)}</p>
        <div class="mtp-row"><input class="mtp-in" aria-label="Jawaban ${i+1}" placeholder="${esc(mtPattern(r.a))}" data-mtp-in="${id}" data-i="${i}" autocomplete="off" spellcheck="false">
          <button class="mtp-btn" data-action="mtp-check" data-bid="${id}" data-i="${i}">${inline?'Kirim':'Cek'}</button>
          <span class="mtp-hintwrap"><button class="mtp-hintbtn" data-action="mtp-hint" data-bid="${id}" data-i="${i}">💡 Petunjuk</button><span class="mtp-tip" role="tooltip">Bisa dipakai 2 kali: 1) arahan materi, 2) huruf depan &amp; belakang.</span></span></div>
        <div class="mtp-format"><span class="mtp-flabel">Format jawaban</span><span class="mtp-tiles">${mtTiles(r.a)}</span></div>
        <p class="mtp-notice" hidden></p>
        <p class="mtp-fb" aria-live="polite"></p>
      </div></li>`).join('')}</ol>`;
  const score = `<span class="mtp-score"><b data-mtp-score="${id}">0/${rows.length} benar</b><span class="mtp-bar"><i data-mtp-bar="${id}" style="width:0%"></i></span></span>`;
  const done = `<p class="mtp-done" data-mtp-done="${id}" hidden>✓ Semua jawaban benar. Mini Task selesai otomatis.</p>`;
  if(inline) return `<div class="mtp inline"><div class="mtp-head"><span class="mtp-icon">${ic('minitask')}</span><div class="grow"><b>Mini Task</b><small>${rows.length} soal singkat dari materi di atas · jawaban langsung dicek</small></div>${score}</div>${list}${done}</div>`;
  return `<div class="mtp panel"><div class="mtp-brief"><p class="mtp-kicker">Penugasan: ${esc(b.title||'Mini Task')}</p><div class="rt">${richText(c.prompt,'Materi bacaan belum diisi.')}</div></div>
    <div class="mtp-ans"><div class="mtp-head"><div class="grow"><b>Jawaban</b><small>${rows.length} pertanyaan · jawaban langsung dicek</small></div>${score}</div>${list}${done}</div></div>`;
}
let mtpTimer = null;
function refreshMtPreview(bid){ clearTimeout(mtpTimer); mtpTimer = setTimeout(()=>{ const b = blockById(bid), box = document.getElementById('mtp-'+bid); if(b && box) box.innerHTML = mtPreviewHTML(b); }, 250); }
// Student preview renders blocks outside the lesson editor; look them up in the open course too.
function findAnyBlock(bid){
  const courses = [S.draft, ...(S.courses||[])].filter(Boolean);
  for(const c of courses) for(const l of lessonsOf(c)){ const b = (l.blocks||[]).find(x=>x.id===bid); if(b) return b; }
  return null;
}
function mtpRow(bid, i){ const b = blockById(bid) || findAnyBlock(bid); const rows = b ? parseMtChecks(b.content.checks).filter(r=>r.a && !r.hidden) : []; return {b, r:rows[i], rows, li:document.querySelector(`[data-mtp="${CSS.escape(bid)}"][data-i="${i}"]`)}; }
function mtpCheck(bid, i){
  const {r, rows, li} = mtpRow(bid, i); if(!li || !r) return;
  const value = li.querySelector('.mtp-in').value; if(!mtNorm(value)) return;
  const ok = [r.a, ...r.alts].some(x=>mtNorm(x)===mtNorm(value));
  li.className = 'mtp-q ' + (ok?'ok':'bad');
  li.querySelector('.mtp-badge').textContent = ok ? 'Benar' : 'Belum tepat';
  li.querySelector('.mtp-fb').textContent = ok ? '' : 'Belum tepat. Baca lagi materi atau buka Petunjuk.';
  if(ok){ li.querySelector('.mtp-in').readOnly = true; const btn = li.querySelector('.mtp-btn'); btn.textContent = '✓ Benar'; btn.disabled = true; li.querySelector('.mtp-hintwrap')?.remove(); li.querySelector('.mtp-notice').hidden = true; }
  const box = li.closest('.mtp'), done = box.querySelectorAll('.mtp-q.ok').length;
  box.querySelector('[data-mtp-score]').textContent = `${done}/${rows.length} benar`;
  box.querySelector('[data-mtp-bar]').style.width = (done/rows.length*100)+'%';
  box.querySelector('[data-mtp-done]').hidden = done !== rows.length;
}
function mtpHint(bid, i){
  const {r, li} = mtpRow(bid, i); if(!li || !r) return;
  const level = (+li.dataset.level) + 1; if(level > 2) return;
  li.dataset.level = level;
  li.querySelector('.mtp-flabel').textContent = 'Petunjuk';
  li.querySelector('.mtp-tiles').innerHTML = mtTiles(r.a, level === 2 ? 2 : 0);
  const notice = li.querySelector('.mtp-notice'); notice.hidden = false;
  notice.textContent = level === 1 ? (r.hint || 'Baca kembali materi lesson ini dan cari konsep yang ditanyakan.') : 'Perhatikan huruf pertama dan terakhir setiap kata.';
  const btn = li.querySelector('.mtp-hintbtn'), tip = li.querySelector('.mtp-tip');
  if(level >= 2){ btn.textContent = 'Petunjuk terpakai'; btn.disabled = true; tip.textContent = 'Semua petunjuk sudah dipakai.'; } else tip.textContent = 'Klik lagi: huruf depan & belakang dibuka.';
}
function mtSave(b, rows, focus){
  b.content.checks = serializeMtChecks(rows); scheduleSave(); rerenderEditor();
  if(focus) setTimeout(()=>{ const el = document.querySelector(`[data-mtq="${CSS.escape(b.id)}"][data-i="${focus.i}"][data-f="${focus.f}"]`); el?.focus(); el?.select?.(); }, 30);
}
function redrawOutline(){ const o = $('#outline'); if(o) o.innerHTML = outlineHTML(); }
document.addEventListener('input', e => {
  const el = e.target;
  if(el.dataset.outlineFilter !== undefined){ S.outlineQ = el.value.trim(); const pos = el.selectionStart; redrawOutline(); const inp = $('#outline-q'); if(inp){ inp.focus(); inp.setSelectionRange(pos,pos); } return; }
  if(el.dataset.mtq){
    const b = blockById(el.dataset.mtq); if(!b) return;
    const rows = parseMtChecks(b.content.checks), r = rows[+el.dataset.i]; if(!r) return;
    if(el.dataset.f==='alts') r.alts = el.value.split(',').map(x=>x.trim()).filter(Boolean); else r[el.dataset.f] = el.value;
    b.content.checks = serializeMtChecks(rows); scheduleSave(); refreshMtPreview(b.id);
    if(el.dataset.f==='a') el.classList.toggle('missing', !el.value.trim());
    // Grow with the text (browsers without CSS field-sizing).
    if(!CSS.supports('field-sizing','content')){ el.style.height = 'auto'; el.style.height = el.scrollHeight + 'px'; }
  }
});
document.addEventListener('tramaverse-rich-change', e => { const ed = e.detail.editor; if(ed?.dataset.root==='block' && ed.dataset.bind==='content.prompt'){ const b = blockById(ed.dataset.bid); if(b?.type==='minitask') refreshMtPreview(b.id); } });
document.addEventListener('keydown', e => {
  if(e.key==='Enter' && e.target.dataset?.mtpIn){ e.preventDefault(); mtpCheck(e.target.dataset.mtpIn, +e.target.dataset.i); return; }
  const el = e.target; if(!el.dataset?.mtq) return;
  // Excel-like: Enter / Arrow keys move between rows; Enter on the last row adds a question.
  const i = +el.dataset.i, f = el.dataset.f, bid = el.dataset.mtq;
  const go = j => { const t = document.querySelector(`[data-mtq="${CSS.escape(bid)}"][data-i="${j}"][data-f="${f}"]`); if(t){ e.preventDefault(); t.focus(); t.select?.(); return true; } return false; };
  if(e.key==='Enter' && !e.shiftKey){ if(!go(i+1)){ e.preventDefault(); const b = blockById(bid); const rows = parseMtChecks(b.content.checks); rows.push({q:'', a:'', alts:[], hint:'', hidden:false}); mtSave(b, rows, {i:rows.length-1, f:'q'}); } return; }
  // Arrow keys jump rows when the cell is a single line (multi-line cells keep normal caret moves).
  if(e.key==='ArrowDown' && !el.value.includes(String.fromCharCode(10))) go(i+1);
  if(e.key==='ArrowUp' && !el.value.includes(String.fromCharCode(10))) go(i-1);
});
document.addEventListener('paste', e => {
  const el = e.target; if(!el.dataset?.mtq) return;
  const text = e.clipboardData.getData('text/plain'); if(!/[\t\n]/.test(text.trim())) return;
  // Paste a block copied from Excel/Sheets: columns Pertanyaan, Jawaban, Jawaban lain, Petunjuk.
  e.preventDefault();
  const b = blockById(el.dataset.mtq), rows = parseMtChecks(b.content.checks), start = +el.dataset.i, col = MT_COLS.indexOf(el.dataset.f);
  text.replace(/\r/g,'').split('\n').filter(l=>l.trim()).forEach((line, k)=>{
    const r = rows[start+k] || (rows[start+k] = {q:'', a:'', alts:[], hint:'', hidden:false});
    line.split('\t').forEach((value, c)=>{ const f = MT_COLS[col+c]; if(!f) return; if(f==='alts') r.alts = value.split(',').map(x=>x.trim()).filter(Boolean); else r[f] = value.trim(); });
  });
  mtSave(b, rows); toast('Tabel dari Excel ditempel.');
}, true);
document.addEventListener('click', e => {
  const el = e.target.closest('[data-action]'); if(!el) return;
  const a = el.dataset.action;
  if(a==='mtp-check'){ e.preventDefault(); mtpCheck(el.dataset.bid, +el.dataset.i); return; }
  if(a==='mtp-hint'){ e.preventDefault(); mtpHint(el.dataset.bid, +el.dataset.i); return; }
  if(a==='mtp-fold'){ e.preventDefault(); const li = el.closest('.mtp-q'), open = el.getAttribute('aria-expanded')==='true'; el.setAttribute('aria-expanded', String(!open)); li.classList.toggle('folded', open); li.querySelector('.mtp-body').hidden = open; return; }
  if(a==='mod-fold'){ const k = 'mod:'+el.dataset.key; S.open[k] = S.open[k]===false; redrawOutline(); return; }
  if(a==='mods-fold'){ (S.draft?.modules||[]).forEach((m,mi)=>{ S.open['mod:'+(m.id||mi)] = el.dataset.v==='open'; }); redrawOutline(); return; }
  if(['mtq-add','mtq-del','mtq-move','mtq-hide'].includes(a)){
    const b = blockById(el.dataset.bid); if(!b) return;
    const rows = parseMtChecks(b.content.checks), i = +el.dataset.i;
    if(a==='mtq-add'){ rows.push({q:'', a:'', alts:[], hint:'', hidden:false}); return mtSave(b, rows, {i:rows.length-1, f:'q'}); }
    if(a==='mtq-del'){ if(!confirm('Hapus soal '+(i+1)+'?')) return; rows.splice(i,1); }
    if(a==='mtq-move'){ const j = i + (+el.dataset.d); if(j<0 || j>=rows.length) return; [rows[i], rows[j]] = [rows[j], rows[i]]; }
    if(a==='mtq-hide'){ rows[i].hidden = !rows[i].hidden; toast(rows[i].hidden ? `Soal ${i+1} disembunyikan dari peserta.` : `Soal ${i+1} ditampilkan ke peserta.`); }
    mtSave(b, rows);
  }
});

/* ================= Course editor: drafts + sidebar rail ================= */
S.outlineMin = ls.get('tv.outlineMin', false);
// Local backup of the open course on every change; cleared after a successful save.
let backupTimer = null;
function backupDraft(){ if(!S.draft) return; clearTimeout(backupTimer); backupTimer = setTimeout(()=>{ ls.set('tv.backup.'+S.draft.id, {at:Date.now(), draft:S.draft}); updateDraftState(); }, 300); }
function draftStateText(){
  if(S.saveState==='error') return '⚠ Gagal menyimpan · draf aman di browser';
  if(S.dirty) return 'Menyimpan draf…';
  return S.lastSavedAt ? 'Draf tersimpan '+new Date(S.lastSavedAt).toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'}) : 'Semua perubahan tersimpan';
}
function updateDraftState(){ const el = $('#draftState'); if(el){ el.textContent = draftStateText(); el.classList.toggle('bad', S.saveState==='error'); } }
document.addEventListener('keydown', e => { if(e.key==='Enter' && e.target.classList?.contains('mod-title')){ e.preventDefault(); e.target.blur(); } });
document.addEventListener('click', async e => {
  const el = e.target.closest('[data-action]'); if(!el) return;
  const a = el.dataset.action;
  if(a==='save-draft'){ e.preventDefault(); S.dirty = true; await flushSave(); updateDraftState(); if(S.saveState!=='error') toast('Draf lesson tersimpan.'); return; }
  if(a==='backup-drop'){ if(S.draft) ls.set('tv.backup.'+S.draft.id, null); S.backupOffer = null; render(); return; }
  if(a==='backup-restore' && S.backupOffer && S.draft){
    const current = S.draft; S.draft = normCourse(clone(S.backupOffer.draft));
    applyNativeRefs(S.draft, current); // keep the server's latest versions so the save is accepted
    S.backupOffer = null; scheduleSave(); render(); toast('Draf lokal dipulihkan.'); return;
  }
  if(a==='outline-toggle'){ S.outlineMin = !S.outlineMin; ls.set('tv.outlineMin', S.outlineMin); rerenderEditor(); return; }
  if(a==='rail-mod'){ const mi = +el.dataset.mi, m = S.draft?.modules?.[mi]; S.outlineMin = false; ls.set('tv.outlineMin', false); if(m) S.open['mod:'+(m.id||mi)] = true; rerenderEditor(); document.querySelector(`.mod[data-mi="${mi}"]`)?.scrollIntoView({block:'start'}); return; }
});

const curriculum = window.TramaCourseCurriculum.install({S,esc,ic,clone,rid,newBlock,newQuestion,findQuiz,findLab,pubChecked,scheduleSave,flushSave,flushQuiz,flushLab,render,rerenderEditor,store,toast,enrollmentsOf,courseOptions,lessonPanel:lessonPanelHTML,outline:outlineHTML,viewEditor,quizEditor,blockEditorHTML,parseMtChecks,scheduleQuizSave,scheduleLabSave});
viewEditor=curriculum.viewEditor;outlineHTML=curriculum.outlineHTML;lessonPanelHTML=curriculum.lessonPanelHTML;
boot();
})();
