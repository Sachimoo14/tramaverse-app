/* Course-scoped curriculum workspace ("Manajemen Course"). Reuses the native studio writers and editors. */
window.TramaCourseCurriculum = { install(ctx) {
  const {S,esc,ic,clone,rid,newBlock,newQuestion,findQuiz,findLab,pubChecked,scheduleSave,
    flushSave,flushQuiz,flushLab,render,rerenderEditor,store,toast,lessonPanel,outline,viewEditor,quizEditor,blockEditorHTML,parseMtChecks} = ctx;
  let moduleIndex=0, preview=false, previewOutline=false, selectedQuiz=null, selectedLab=null, activeMaterial=null, infoOpen=true, openQuestion=0, openTask=0;
  const previewDone={};
  // rerenderEditor() resets the outline-min class from S.outlineMin; keep the collapsed rail while previewing.
  const refresh=()=>{rerenderEditor();document.getElementById('edGrid')?.classList.toggle('outline-min',!!S.outlineMin||(preview&&!previewOutline));};
  const module=()=>S.draft?.modules?.[moduleIndex];
  const quizBlock=l=>(l.blocks||[]).find(b=>b.type==='quiz'||b._native?.type==='quiz');
  const kind=l=>quizBlock(l)?'quiz':(l.blocks||[]).some(b=>b.type==='tasklab')&&!(l.blocks||[]).some(b=>['materi','video'].includes(b.type))?'lab':'lesson';
  const badge=(text,type='')=>`<span class="cc-badge ${type}">${esc(text)}</span>`;
  const button=(a,text,extra='',cls='btn sm')=>`<button class="${cls}" data-cc="${a}" ${extra}>${text}</button>`;
  const status=x=>badge(pubChecked(x)?'Terbit':'Draf',pubChecked(x)?'green':'');
  const plain=html=>String(html||'').replace(/<[^>]*>/g,' ').replace(/&nbsp;/g,' ').replace(/\s+/g,' ').trim();
  const shortTitle=t=>String(t||'').split(/\s[-–:]\s|:\s/)[0]||t;
  const quizOf=l=>{const b=quizBlock(l);if(!b)return null;const id=b.content?.quizId||b._native?.data?.quiz;return findQuiz(id)||S.quizzes.find(q=>q._native_name===id)||null;};
  const labsIn=l=>(l.blocks||[]).filter(b=>b.type==='tasklab');
  const labOf=b=>b?.content?.labId?findLab(b.content.labId):null;
  const mtCount=b=>{try{return parseMtChecks(b.content?.checks).filter(r=>!r.hidden).length;}catch(e){return 0;}};
  const minitasks=l=>(l.blocks||[]).filter(b=>b.type==='minitask');
  const code=(mi,li)=>`${mi+1}.${li+1}`;
  const fmtMin=n=>{n=Math.round(+n||0);const h=Math.floor(n/60),m=n%60;return h?`${h} jam${m?' '+m+' menit':''}`:`${m} menit`;};
  const osLabel=lab=>!lab?'Lab':lab.desktop==='web'?'Web':/windows/i.test(lab.os||'')||lab.desktop==='windows'?'Windows':/kali/i.test(lab.os||'')||lab.desktop==='linux'?'Kali Linux':(lab.os||'Linux');

  /* ---------- module statistics ---------- */
  function stats(m){
    const lessons=(m.lessons||[]);let lesson=0,lab=0,quiz=0,mini=0,minutes=0;
    lessons.forEach(l=>{const k=kind(l);
      if(k==='quiz'){quiz++;minutes+=+(quizOf(l)?.durationMinutes)||+l.duration||0;return;}
      if(k==='lab'){lab++;minutes+=+(labOf(labsIn(l)[0])?.duration_minutes)||+l.duration||0;return;}
      lesson++;minutes+=+l.duration||0;mini+=minitasks(l).length;
      labsIn(l).forEach(b=>{lab++;minutes+=+(labOf(b)?.duration_minutes)||0;});
    });
    return {lesson,lab,quiz,mini,minutes};
  }
  function lessonChips(l){
    const blocks=l.blocks||[],materi=blocks.filter(b=>b.type==='materi').length,video=blocks.find(b=>b.type==='video'),out=[];
    if(materi)out.push(`<span class="cc-chip blue">Teks · ${materi} materi</span>`);
    if(video)out.push(`<span class="cc-chip blue">Video${video.content?.duration?' · '+esc(video.content.duration):''}</span>`);
    minitasks(l).forEach(b=>{const n=mtCount(b);out.push(`<span class="cc-chip purple">Mini task${n?' · '+n+' soal':''}</span>`);});
    if(!out.length)out.push('<span class="cc-chip">Kosong</span>');
    return out.join('');
  }
  function pattern(m){
    const parts=[];(m.lessons||[]).forEach(l=>{const k=kind(l);
      if(k==='quiz')return parts.push('Kuis');if(k==='lab')return parts.push('Lab');
      const b=l.blocks||[],p=[];if(b.some(x=>x.type==='materi'))p.push('Teks');if(b.some(x=>x.type==='video'))p.push('Video');if(b.some(x=>x.type==='minitask'))p.push('mini task');
      parts.push(p.join(' + ')||'Lesson');if(labsIn(l).length)parts.push('Lab');});
    // labs and quizzes always come last in the student flow
    return [...parts.filter(p=>p!=='Lab'&&p!=='Kuis'),...parts.filter(p=>p==='Lab'),...parts.filter(p=>p==='Kuis')].join(' → ');
  }

  /* ---------- context bar (shared by module / lesson / lab / quiz) ---------- */
  function contextBar(crumb,tag,tagType,title,item,extra=''){
    return `<section class="panel cc-context"><div><small>${crumb}</small><h3>${badge(tag,tagType)} <span>${esc(title)}</span></h3></div>
      ${item?status(item):''}${preview?'':`${extra}${button('save','Simpan draf')}${button('publish','Perbarui terbitan','','btn sm cc-publish')}`}</section>`;
  }

  /* ---------- module overview ---------- */
  function overview(){
    const m=module(); if(!m)return lessonPanel();
    if(preview)return previewView(m);
    const lessons=m.lessons||[],st=stats(m),hasLab=st.lab>0,rules=m.rules||{};
    const items=lessons.map((l,i)=>({l,i,k:kind(l)}));
    const lessonRows=items.filter(x=>x.k==='lesson').map(({l,i},n)=>`<div class="cc-flow" draggable="true" data-cc-drag="${i}"><span class="grip">${ic('grip')}</span><span class="cc-kind">Lesson ${n+1}</span><div class="grow"><b>${esc(l.title||'Tanpa judul')}</b><div class="cc-chips">${lessonChips(l)}</div></div>${status(l)}<small class="cc-min">${esc(l.duration||0)} menit</small>${button('open','Edit',`data-lid="${esc(l.id)}"`)}</div>`).join('');
    const labCards=[];
    items.forEach(({l,k})=>{
      if(k==='lab'){const b=labsIn(l)[0],lab=labOf(b);labCards.push(labCard(l,b,lab));}
      else if(k==='lesson')labsIn(l).forEach(b=>labCards.push(labCard(l,b,labOf(b))));
    });
    const quizCards=items.filter(x=>x.k==='quiz').map(({l})=>{const q=quizOf(l),n=(q?.questions||[]).length;
      return `<div class="cc-flow cc-special quiz"><span class="cc-item-icon quiz">${ic('quiz')}</span><div class="grow"><b>${esc(l.title||q?.title||'Kuis')}</b><small>${n} soal · ${esc(q?.durationMinutes||l.duration||0)} menit · Terbuka setelah ${hasLab?'lab':'semua lesson'} selesai · KKM ${esc(q?.passing??70)}</small></div>${status(l)}${button('open','Edit Kuis',`data-lid="${esc(l.id)}"`)}</div>`;}).join('');
    const firstQuiz=items.find(x=>x.k==='quiz'),kkm=firstQuiz?(quizOf(firstQuiz.l)?.passing??70):70;
    const rule=(key,label)=>`<label class="cc-check"><input type="checkbox" data-cc-rule="${key}" ${rules[key]!==false?'checked':''}> ${label}</label>`;
    return `<div class="cc-module">${contextBar(`Kurikulum / Modul ${moduleIndex+1}: ${esc(m.title)}`,'Alur modul','',`Modul ${moduleIndex+1}: ${m.title||''}`,m)}
      <section class="panel"><h3>Info modul</h3><div class="cc-module-fields"><label class="field"><span>Nomor</span><input class="inp" value="M${moduleIndex+1}" readonly></label><label class="field"><span>Judul modul</span><input class="inp" data-root="module" data-mi="${moduleIndex}" data-bind="title" value="${esc(m.title||'')}"></label></div>
        <small class="muted">${st.lesson} lesson · ${st.mini} mini task · ${st.lab} lab · ${st.quiz} kuis · ± ${fmtMin(st.minutes)}</small></section>
      <section class="panel"><div class="panel-head"><h3>Alur modul</h3><small class="muted">Urutan yang dilalui peserta, dari atas ke bawah</small></div><small class="cc-kicker">LESSON · URUTAN BEBAS, SERET UNTUK MENGATUR</small>
        ${lessonRows||'<p class="muted">Belum ada lesson di modul ini.</p>'}${labCards.join('')}${quizCards}
        <div class="cc-add"><div class="cc-add-head"><b>Tambah ke modul ini</b><small>Pilih jenisnya, item langsung masuk ke tempat yang benar</small></div><div class="cc-add-grid">${[
          ['lesson','Lesson','Lesson baru. Video, mini task, dan lainnya ditambahkan di editor isi lesson.','Masuk setelah lesson terakhir','materi'],
          ['lab','Lab practice','Praktik di mesin Windows, Kali, atau web. Opsional.','Setelah semua lesson','terminal'],
          ['quiz','Kuis','Ujian modul, otomatis tampil paling akhir. Bisa lebih dari satu.','Paling akhir modul','quiz']].map(([k,t,d,h,i])=>`<button class="${k}" data-cc="add" data-kind="${k}"><span class="cc-add-top"><span class="cc-item-icon ${k}">${ic(i)}</span><span class="cc-pill">Tambah</span></span><b>${t}</b><small>${d}</small><em>${h}</em></button>`).join('')}</div></div>
      </section>
      <div class="cc-grid2"><section class="panel"><h3>Syarat lulus modul</h3>${rule('lessons','Semua lesson dibuka')}${rule('minitask','Semua mini task dijawab benar')}${rule('lab','Lab selesai (bila modul punya lab)')}${rule('quiz','Nilai kuis minimal '+esc(kkm))}</section>
        <section class="panel"><h3>Pakai pola ini untuk modul lain</h3><p class="muted cc-pattern">${esc(pattern(m)||'Modul ini masih kosong.')}</p>${lessons.length?button('clone-pattern','Buat modul baru dengan pola ini','', 'btn cc-outline-btn'):''}</section></div></div>`;
  }
  function labCard(l,b,lab){
    const tasks=(lab?.tasks||[]).length,dur=lab?.duration_minutes||l.duration||0;
    return `<div class="cc-flow cc-special lab"><span class="cc-item-icon lab">${ic('terminal')}</span><div class="grow"><b>${esc(lab?.title||b?.title||l.title||'Lab practice')}</b><small>${esc(osLabel(lab))} · ${tasks} tugas · ${esc(dur)} menit · Terbuka setelah semua lesson selesai</small></div>${status(l)}${b?button('open-lab','Edit Lab',`data-lid="${esc(l.id)}" data-bid="${esc(b.id)}"`):button('open','Edit Lab',`data-lid="${esc(l.id)}"`)}</div>`;
  }

  /* ---------- learner preview (simulated, never touches real progress) ---------- */
  function previewView(m){
    const flow=[];
    (m.lessons||[]).forEach((l,i)=>{const k=kind(l);
      if(k==='lesson'){flow.push({l,i,k});labsIn(l).forEach(b=>flow.push({l,i,k:'lab',b}));}else flow.push({l,i,k,b:k==='lab'?labsIn(l)[0]:null});});
    const ordered=[...flow.filter(x=>x.k==='lesson'),...flow.filter(x=>x.k==='lab'),...flow.filter(x=>x.k==='quiz')].filter(x=>pubChecked(x.l));
    const key=S.draft.id+':'+moduleIndex,done=Math.min(previewDone[key]||0,ordered.length),pct=ordered.length?Math.round(done/ordered.length*100):0;
    let lessonNo=0;
    const rows=ordered.map((x,n)=>{const l=x.l,lab=x.b&&labOf(x.b),q=x.k==='quiz'&&quizOf(l);
      const label=x.k==='lesson'?`Lesson · ${code(moduleIndex,lessonNo++)}`:x.k==='lab'?`Lab · ${code(moduleIndex,n)}`:`Kuis · ${code(moduleIndex,n)}`;
      const title=x.k==='lab'?(lab?.title||x.b?.title||l.title):l.title;
      const meta=x.k==='lesson'?[(l.blocks||[]).filter(b=>b.type==='materi').length?`${(l.blocks||[]).filter(b=>b.type==='materi').length} materi`:'',(l.blocks||[]).some(b=>b.type==='video')?'Video':'',minitasks(l).length?'Mini task':'',`${l.duration||0} menit`].filter(Boolean).join(' · ')
        :x.k==='lab'?`${osLabel(lab)} · ${(lab?.tasks||[]).length} tugas · ${lab?.duration_minutes||0} menit`:`${(q?.questions||[]).length} soal · ${q?.durationMinutes||l.duration||0} menit`;
      const state=n<done?`<span class="cc-state done">Selesai</span>`:n===done?`<button class="btn sm primary" data-cc="pv-next">Lanjutkan</button>`:`<span class="cc-state locked">Terkunci</span>`;
      return `<div class="cc-flow cc-pv ${n>done?'locked':''}"><span class="cc-item-icon ${x.k}">${ic(x.k==='lab'?'terminal':x.k==='quiz'?'quiz':(l.blocks||[]).some(b=>b.type==='video')&&!(l.blocks||[]).some(b=>b.type==='materi')?'video':'materi')}</span><div class="grow"><small class="cc-kind ${x.k}">${label}</small><button class="cc-pv-title" data-action="preview-lesson" data-id="${esc(l.id)}" title="Buka pratinjau lesson">${esc(title||'Tanpa judul')}</button><small>${esc(meta)}</small></div>${state}</div>`;}).join('');
    return `<div class="cc-module">${contextBar(`Kurikulum / Modul ${moduleIndex+1}: ${esc(m.title)}`,'Alur modul','',`Modul ${moduleIndex+1}: ${m.title||''}`,m)}
      <section class="panel cc-preview"><small>${esc(shortTitle(S.draft.title))} · tampilan peserta</small><div class="cc-pv-head"><h2>Modul ${moduleIndex+1}: ${esc(m.title)}</h2><small>${done} dari ${ordered.length} item selesai</small></div>
        <div class="cc-progress"><span style="width:${pct}%"></span></div>${rows||'<p class="muted">Belum ada item yang terbit di modul ini.</p>'}
        <p class="hint">Simulasi: klik Lanjutkan untuk menandai item selesai. Tidak mengubah progres peserta.${done?' '+button('pv-reset','Ulangi simulasi','','cc-linkbtn'):''}</p></section></div>`;
  }

  /* ---------- quiz ---------- */
  function activeQuiz(){
    const q=findQuiz(selectedQuiz)||S.quizzes.find(q=>q._native_name===selectedQuiz);if(!q)return '<section class="panel">Kuis belum tersedia untuk hak akses akun ini.</section>';
    if(S.qz.id!==q.id||!S.qz.draft)S.qz={mode:'edit',id:q.id,draft:clone(q),dirty:false};
    const d=S.qz.draft,qs=d.questions||(d.questions=[]),l=module()?.lessons.find(l=>l.id===S.editLesson),li=module()?.lessons.indexOf(l);
    const QB=(bind,extra='')=>`data-root="quiz" data-bind="${bind}" ${extra}`;
    const typeOf=x=>x.type||(String(x.options?.[0]).trim()==='Benar'&&String(x.options?.[1]).trim()==='Salah'&&!x.options?.[2]?'tf':'mc');
    const typeLabel={mc:'Pilihan ganda',tf:'Benar/salah'};
    const explain=x=>typeof x.explanation==='string'?x.explanation:'';
    const rows=qs.map((x,i)=>{const t=typeOf(x),open=i===openQuestion,opts=t==='tf'?[0,1]:[0,1,2,3];
      const head=`<div class="cc-q-head" data-cc="q-toggle" data-i="${i}"><span class="grip">${ic('grip')}</span><span class="cc-q-no">${i+1}</span><small>${typeLabel[t]}</small><span class="cc-q-text">${esc(plain(x.q)||'Soal baru')}</span><small>${esc(x.points||1)} poin</small><button class="icon-btn danger ${S.armed==='q-'+i?'armed':''}" aria-label="Hapus soal" title="${S.armed==='q-'+i?'Klik lagi untuk menghapus':'Hapus soal'}" data-action="rm-q" data-i="${i}">${ic('trash')}</button></div>`;
      if(!open)return `<div class="cc-q">${head}</div>`;
      return `<div class="cc-q open">${head}<div class="cc-q-body">
        <div class="cc-q-grid"><label class="field"><span>Jenis soal</span><select class="inp" data-cc-qtype="${i}"><option value="mc" ${t==='mc'?'selected':''}>Pilihan ganda</option><option value="tf" ${t==='tf'?'selected':''}>Benar/salah</option></select></label>
          <label class="field"><span>Pertanyaan</span><input class="inp" ${QB(`questions.${i}.q`)} value="${esc(plain(x.q))}" placeholder="Tulis pertanyaan"></label>
          <label class="field"><span>Poin (1–10)</span><select class="inp" ${QB(`questions.${i}.points`,'data-num')}>${[1,2,3,4,5,6,7,8,9,10].map(v=>`<option value="${v}" ${+x.points===v?'selected':''}>${v}</option>`).join('')}</select></label></div>
        <small class="muted">Klik lingkaran untuk menandai jawaban benar.</small>
        ${opts.map(oi=>`<div class="cc-opt ${+x.correct===oi?'right':''}"><span>${'ABCD'[oi]}</span><input type="radio" name="cc-qc-${i}" value="${oi}" ${QB(`questions.${i}.correct`,'data-num data-rerender')} ${+x.correct===oi?'checked':''} aria-label="Jawaban benar ${'ABCD'[oi]}"><input class="inp" ${QB(`questions.${i}.options.${oi}`)} value="${esc(x.options?.[oi]||'')}" ${t==='tf'?'readonly':''} placeholder="Pilihan ${'ABCD'[oi]}${oi>1?' (opsional)':''}">${+x.correct===oi?'<em>Jawaban benar</em>':'<em></em>'}</div>`).join('')}
        ${t==='mc'&&(x.options||[]).filter(o=>String(o||'').trim()).length<4?button('q-more','+ Pilihan',`data-i="${i}"`):''}
        <label class="field"><span>Pembahasan</span><textarea class="inp" ${QB(`questions.${i}.explanation`)} placeholder="Jelaskan kenapa jawaban ini benar">${esc(plain(explain(x)))}</textarea></label></div></div>`;}).join('');
    return `<div class="cc-quiz">${contextBar(`${esc(module()?.title?'Modul '+(moduleIndex+1)+': '+module().title:'Kurikulum')} / ${li>=0?code(moduleIndex,li)+' ':''}${esc(d.title)}`,'Kuis','orange',`${li>=0?code(moduleIndex,li)+' ':''}${d.title||'Kuis'}`,l)}
      <section class="panel"><h3>Pengaturan kuis</h3><div class="cc-quiz-grid">
        <label class="field cc-wide"><span>Judul kuis</span><input class="inp" ${QB('title')} value="${esc(d.title||'')}"></label>
        <label class="field"><span>Nilai lulus (KKM)</span><input class="inp" type="number" min="0" max="100" ${QB('passing','data-num')} value="${esc(d.passing??70)}"></label>
        <label class="field"><span>Waktu (menit)</span><input class="inp" type="number" min="0" max="1440" ${QB('durationMinutes','data-num')} value="${esc(d.durationMinutes||0)}"></label>
        <label class="field"><span>Percobaan maksimal</span><input class="inp" type="number" min="0" max="99" ${QB('maxAttempts','data-num')} value="${esc(d.maxAttempts??0)}" title="0 = tanpa batas"></label>
        <label class="field"><span>Tampilkan pembahasan</span><select class="inp" ${QB('showAnswers','data-bool')}><option value="1" ${d.showAnswers!==0&&d.showAnswers!==false?'selected':''}>Setelah menjawab</option><option value="0" ${d.showAnswers===0||d.showAnswers===false?'selected':''}>Tidak ditampilkan</option></select></label></div>
        <label class="cc-switch"><span><b>Acak urutan soal</b><small>Setiap peserta mendapat urutan soal berbeda.</small></span><input type="checkbox" ${QB('shuffle')} ${d.shuffle?'checked':''}><i></i></label></section>
      <section class="panel"><div class="panel-head"><h3>Soal</h3><span class="row"><small class="muted">${qs.length} soal</small><button class="btn sm" data-cc="q-import">Impor soal (.csv)</button></span></div>
        ${rows||'<p class="muted">Belum ada soal.</p>'}
        <div class="row">${button('q-add','+ Pilihan ganda','data-type="mc"')}${button('q-add','+ Benar/salah','data-type="tf"')}</div>
        <small class="muted">Format CSV: pertanyaan, pilihan A, pilihan B, pilihan C, pilihan D, jawaban (A–D), poin, pembahasan. Simpan file Excel sebagai CSV terlebih dahulu.</small></section></div>`;
  }

  /* ---------- lab ---------- */
  const MACHINES=[['windows','Windows 11 Lab','Desktop + Command Prompt','Windows 11'],['linux','Kali AttackBox','Terminal + Firefox','Kali Linux'],['web','Bank Trama (web)','Aplikasi web rentan + Kali','Kali Linux']];
  function guideParts(body){
    const parts=[],lines=String(body||'').split('\n');let para=[];
    const flush=()=>{if(para.join('\n').trim())parts.push({t:'p',v:para.join('\n').trim()});para=[];};
    for(let i=0;i<lines.length;i++){const s=lines[i];
      if(/^```/.test(s)){flush();const code=[];i++;while(i<lines.length&&!/^```/.test(lines[i]))code.push(lines[i++]);parts.push({t:'code',v:code.join('\n')});continue;}
      if(/^#{1,3}\s/.test(s)){flush();parts.push({t:'h',v:s.replace(/^#{1,3}\s/,'')});continue;}
      if(/^>\s?/.test(s)){flush();parts.push({t:'tip',v:s.replace(/^>\s?/,'')});continue;}
      const img=s.match(/^!\[[^\]]*\]\(([^)]+)\)\s*$/);if(img){flush();parts.push({t:'img',v:img[1]});continue;}
      para.push(s);}
    flush();return parts;
  }
  const guideBody=parts=>parts.map(p=>p.t==='h'?'## '+p.v:p.t==='code'?'```\n'+p.v+'\n```':p.t==='tip'?'> '+p.v:p.t==='img'?`![](${p.v})`:p.v).join('\n\n');
  function activeLab(l,b){
    const lab=labOf(b);
    if(!lab)return `${contextBar(`${esc(module()?.title||'')}`,'Lab practice','green',b.title||'Lab practice',l)}${blockEditorHTML(b,0,1)}`;
    if(S.lab.id!==lab.id||!S.lab.draft)S.lab={id:lab.id,draft:clone(lab),dirty:false,blockId:b.id,courseId:S.editId};
    const d=S.lab.draft,li=module().lessons.indexOf(l),desk=d.desktop||(/windows/i.test(d.os||'')?'windows':'linux');
    const LB=(bind,extra='')=>`data-root="lab" data-bind="${bind}" ${extra}`;
    const files=(d.files||[]).map(f=>String(f.path||'').split(/[\\/]/).pop()).filter(Boolean);
    const tasks=(d.tasks||[]).map((t,i)=>{const open=i===openTask,parts=guideParts(t.body);
      const head=`<div class="cc-task-head" data-cc="task-toggle" data-i="${i}"><span class="grip">${ic('grip')}</span><b>Tugas ${i+1}</b><span>${esc(t.title||'Tanpa judul')}</span><small>${t.answers?'1 soal':'Panduan saja'}</small></div>`;
      if(!open)return `<div class="cc-task">${head}</div>`;
      return `<div class="cc-task open">${head}<div class="cc-task-body"><label class="field"><span>Judul tugas</span><input class="inp" ${LB(`tasks.${i}.title`)} value="${esc(t.title||'')}"></label>
        <b class="cc-sub">Isi panduan</b>${parts.map((p,pi)=>`<div class="cc-guide"><span>${{h:'Judul',p:'Paragraf',code:'Kode',tip:'Tips',img:'Gambar'}[p.t]}</span>${p.t==='p'||p.t==='code'?`<textarea class="inp ${p.t==='code'?'cc-code':''}" data-cc-guide="${i}" data-pi="${pi}">${esc(p.v)}</textarea>`:`<input class="inp" data-cc-guide="${i}" data-pi="${pi}" value="${esc(p.v)}" ${p.t==='img'?'placeholder="URL gambar"':''}>`}<button class="icon-btn" aria-label="Hapus bagian" data-cc="guide-rm" data-i="${i}" data-pi="${pi}">${ic('x')}</button></div>`).join('')}
        <div class="row">${[['h','+ Judul'],['p','+ Paragraf'],['code','+ Kode'],['img','+ Gambar'],['tip','+ Tips']].map(([k,t])=>button('guide-add',t,`data-i="${i}" data-t="${k}"`)).join('')}</div>
        <b class="cc-sub">Soal di tugas ini</b><div class="cc-task-q"><label class="field"><span>Pertanyaan</span><input class="inp" ${LB(`tasks.${i}.question`)} value="${esc(t.question||'')}" placeholder="Kosongkan bila tugas cukup ditandai selesai"></label><label class="field"><span>Jawaban</span><input class="inp mono" ${LB(`tasks.${i}.answers`)} value="${esc(t.answers||'')}" placeholder="jawaban | jawaban lain" autocomplete="off"></label><label class="field"><span>Petunjuk</span><input class="inp" ${LB(`tasks.${i}.hint`)} value="${esc(t.hint||'')}"></label></div>
        <div class="row" style="justify-content:flex-end"><button class="btn sm danger" data-action="lab-rm-task" data-i="${i}">${ic('trash')}Hapus tugas</button></div></div></div>`;}).join('');
    return `<div class="cc-lab">${contextBar(`${esc(module().title?'Modul '+(moduleIndex+1)+': '+module().title:'')} / ${code(moduleIndex,li)} ${esc(d.title)}`,'Lab practice','green',`${code(moduleIndex,li)} ${d.title||'Lab'}`,l)}
      <section class="panel"><h3>1 · Mesin lab</h3><div class="cc-machines">${MACHINES.map(([k,t,s,os])=>`<button class="cc-machine ${desk===k?'on':''}" data-cc="machine" data-v="${k}" data-os="${os}"><span class="cc-machine-art ${k}">${ic(k==='web'?'chart':'terminal')}</span><b>${t}</b><small>${s}</small></button>`).join('')}</div>
        <div class="cc-quiz-grid three"><label class="field"><span>Durasi lab (menit)</span><input class="inp" type="number" min="1" max="480" ${LB('duration_minutes','data-num')} value="${esc(d.duration_minutes||60)}"></label>
          <label class="field"><span>Perpanjangan +1 jam (maks.)</span><input class="inp" value="2 kali (ketentuan sistem)" readonly title="Sesi mesin 60 menit, total maksimal 180 menit"></label>
          <label class="field"><span>Berkas di mesin</span><select class="inp" data-cc="noop"><option>${esc(files.join(', ')||'Belum ada berkas')}</option></select></label></div>
        <div class="cc-switch"><span><b>Uji mesin sebelum terbit</b><small>Menyalakan mesin dengan akun admin untuk memastikan berkas dan jawaban sesuai.</small></span><button class="btn sm" data-action="preview-lesson" data-id="${esc(l.id)}">Nyalakan mesin uji</button></div>
        <details class="cc-more"><summary>Pengaturan lanjutan (berkas, perintah, koneksi remote)</summary><button class="btn sm" data-action="edit-lab" data-id="${esc(lab.id)}">${ic('edit')}Buka editor lab lengkap</button></details></section>
      <section class="panel"><div class="panel-head"><h3>2 · Tugas dan panduan</h3><small class="muted">Tampil di panel kiri halaman lab</small></div>${tasks||'<p class="muted">Belum ada tugas.</p>'}<button class="btn sm" style="align-self:flex-start" data-action="lab-add-task">${ic('plus')}Tambah tugas</button></section></div>`;
  }

  /* ---------- lesson ---------- */
  function lessonView(){
    if(!S.editLesson)return overview();
    if(selectedQuiz)return activeQuiz();
    const m=module(),l=m?.lessons.find(l=>l.id===S.editLesson);
    if(!l)return overview();
    if(selectedLab){const b=l.blocks.find(b=>b.id===selectedLab);if(b)return activeLab(l,b);}
    const li=m.lessons.indexOf(l),c=code(moduleIndex,li);
    const root=document.createElement('div');root.innerHTML=lessonPanel();
    root.querySelector('section.panel')?.remove(); // replaced by the context bar + info lesson panel below
    root.querySelector('.typepick')?.closest('section.panel')?.remove();
    const blocks=l.blocks||[],materials=blocks.filter(b=>b.type==='materi');
    if(!materials.some(b=>b.id===activeMaterial))activeMaterial=materials[0]?.id||null;
    let group=null;
    blocks.forEach(b=>{
      const node=root.querySelector('#blk-'+CSS.escape(b.id));if(!node)return;
      if(b.type==='tasklab'){node.outerHTML=`<div class="cc-flow cc-special lab"><span class="cc-item-icon lab">${ic('terminal')}</span><div class="grow"><b>${esc(labOf(b)?.title||b.title)}</b><small>Lab practice tampil sebagai tahap tersendiri setelah semua lesson.</small></div>${button('open-lab','Edit Lab',`data-lid="${esc(l.id)}" data-bid="${esc(b.id)}"`)}</div>`;group=null;return;}
      if(b.type==='materi'){
        group=document.createElement('div');group.className='cc-material'+(b.id===activeMaterial?' active':'');group.dataset.material=b.id;
        node.before(group);group.append(node);const tag=node.querySelector('.tag');if(tag)tag.textContent='Materi '+(materials.indexOf(b)+1);
        if(S.open['ed:'+b.id]===false)node.insertAdjacentHTML('beforeend',`<small class="cc-summary">${esc(summary(b,blocks))}</small>`);
      }else if(group){node.classList.add('cc-nested-block');group.append(node);}
    });
    const activeNo=materials.findIndex(b=>b.id===activeMaterial)+1;
    const sel=(bind,opts,val)=>`<select class="inp" data-root="lesson" data-bind="${bind}">${opts.map(([v,t])=>`<option value="${v}" ${String(val??opts[0][0])===v?'selected':''}>${t}</option>`).join('')}</select>`;
    const info=`<section class="panel cc-info"><div class="panel-head"><h3>Info lesson</h3>${button('info-toggle','Buka / tutup')}</div>${infoOpen?`
      <div class="cc-info-grid"><label class="field"><span>Judul lesson</span><input class="inp" data-root="lesson" data-bind="title" value="${esc(l.title||'')}"></label><label class="field"><span>Kode</span><input class="inp" value="${c}" readonly></label><label class="field"><span>Estimasi (menit)</span><input class="inp" type="number" min="0" data-root="lesson" data-bind="duration" data-num value="${esc(l.duration??'')}"></label><label class="field"><span>Status</span><select class="inp" data-cc-status="${esc(l.id)}"><option value="1" ${pubChecked(l)?'selected':''}>Terbit</option><option value="0" ${pubChecked(l)?'':'selected'}>Draf</option></select></label></div>
      <label class="field"><span>Deskripsi singkat</span><input class="inp" data-root="lesson" data-bind="description" value="${esc(l.description||'')}" placeholder="Ringkasan singkat isi lesson ini, tampil di daftar lesson peserta."></label>
      <div class="cc-info-row"><label class="field"><span>Lesson terbuka setelah</span>${sel('unlock',[['prev','Lesson sebelumnya selesai'],['open','Langsung terbuka']],l.unlock)}</label>
        <label class="cc-switch"><span><b>Wajib selesai untuk lanjut</b><small>semua isi lesson harus selesai</small></span><input type="checkbox" data-root="lesson" data-bind="required" ${l.required!==false?'checked':''}><i></i></label>
        <label class="cc-switch"><span><b>Preview gratis</b><small>bisa dibuka sebelum membeli</small></span><input type="checkbox" data-root="lesson" data-bind="free" ${l.free?'checked':''}><i></i></label></div>`:''}</section>`;
    const insert=`<section class="panel cc-insert"><div class="panel-head"><h3>Isi lesson · ${materials.length} materi</h3><small class="muted">Tampilan sama dengan peserta${activeNo?` · sisipan masuk ke Materi ${activeNo} (aktif)`:''} · seret blok biru untuk memindah</small></div>
      <div class="cc-sisip"><span>SISIPKAN</span>${[['materi','+ Materi (blok biru)'],['image','Gambar'],['video','Video'],['resource','Berkas'],['minitask','Mini task'],['tasklab','Lab practice'],['live','Sesi live']].map(([k,t])=>`<button class="btn sm ${k==='materi'?'primary':''}" data-action="add-block" data-type="${k}">${t}</button>`).join('')}</div></section>`;
    const extra=`<button class="icon-btn" title="Lihat sebagai siswa" aria-label="Lihat sebagai siswa" data-action="preview-lesson" data-id="${esc(l.id)}">${ic('eye')}</button><button class="icon-btn" title="Duplikat lesson" aria-label="Duplikat lesson" data-action="dup-lesson" data-id="${esc(l.id)}">${ic('copy')}</button><button class="icon-btn danger ${S.armed==='les-'+l.id?'armed':''}" title="${S.armed==='les-'+l.id?'Klik lagi untuk menghapus':'Hapus lesson'}" aria-label="Hapus lesson" data-action="del-lesson" data-id="${esc(l.id)}">${ic('trash')}</button>`;
    return `<div class="cc-lesson">${contextBar(`Modul ${moduleIndex+1}: ${esc(m.title)} / ${c} ${esc(l.title||'')}`,'Lesson','blue',`${c} ${l.title||'Tanpa judul'}`,l,extra)}${info}${insert}<div class="cc-blocks">${root.innerHTML}</div>
      <button class="cc-dashed" data-action="add-block" data-type="materi">+ Tambah materi (blok biru)</button></div>`;
  }
  function summary(b,blocks){
    const html=String(b.content?.body||''),found=[];
    [[/<p[\s>]/i,'Paragraf'],[/<(ul|ol)[\s>]/i,'Daftar'],[/<table[\s>]/i,'Tabel (sheet)'],[/<img[\s>]/i,'Gambar'],[/<pre[\s>]|<code[\s>]/i,'Kode'],[/katex|\\\(|\$\$/i,'Rumus'],[/tv-chart|data-chart/i,'Grafik'],[/<h[1-6][\s>]/i,'Judul']].forEach(([r,t])=>{if(r.test(html))found.push(t);});
    const at=blocks.indexOf(b);for(let i=at+1;i<blocks.length&&blocks[i].type!=='materi'&&blocks[i].type!=='tasklab';i++)found.push({video:'Video',image:'Gambar',minitask:'Mini task',resource:'Berkas',live:'Sesi live'}[blocks[i].type]||blocks[i].type);
    const uniq=[...new Set(found)];return `${uniq.length} objek${uniq.length?' · '+uniq.join(', '):''}`;
  }

  /* ---------- curriculum outline (left column) ---------- */
  function outlineView(){
    const mods=S.draft.modules||[];
    if(preview&&!previewOutline)return `<button class="cc-rail" data-cc="outline-open" aria-label="Tampilkan kurikulum">${ic('next')}<span>Kurikulum · ${mods.length} modul</span></button>`;
    let html=outline();
    if(S.outlineMin)return html;
    const root=document.createElement('div');root.innerHTML=html;
    const top=root.querySelector('.outline-top');
    if(top){const q=top.querySelector('.outline-search')?.outerHTML||'';
      top.innerHTML=`<div class="cc-outline-head"><button class="icon-btn" data-${preview?'cc="outline-close"':'action="outline-toggle"'} aria-label="Perkecil daftar modul">${ic('back')}</button><b>${mods.length} modul</b><span class="grow"></span><button class="cc-linkbtn" data-action="mods-fold" data-v="open">Buka semua</button><button class="cc-linkbtn" data-action="mods-fold" data-v="close">Tutup semua</button></div><small class="muted">Klik nama modul untuk melihat alurnya. Seret untuk mengurutkan lesson. Centang hijau = tampil ke peserta.</small>${q}`;}
    root.querySelectorAll('.mod').forEach((el,i)=>{
      const m=mods[i],st=stats(m),head=el.querySelector('.mod-head');
      if(!S.editLesson&&i===moduleIndex)el.classList.add('cc-current');
      head?.querySelector('.mono')?.setAttribute('data-cc','module');head?.querySelector('.mono')?.setAttribute('data-mi',i);
      const meta=el.querySelector('.mod-meta');
      if(meta)meta.outerHTML=`<button class="mod-meta cc-mod-meta" data-cc="module" data-mi="${i}" title="Lihat alur modul ${i+1}">${st.lesson} lesson ${st.lab?`<span class="cc-chip green">${st.lab} Lab</span>`:''}${st.quiz?`<span class="cc-chip orange">${st.quiz} Kuis</span>`:''}${st.mini?`<span class="cc-chip purple">${st.mini} Mini task</span>`:''}</button>`;
      let n=0;
      el.querySelectorAll('.les').forEach(row=>{
        const l=m.lessons.find(l=>l.id===row.dataset.lid);if(!l)return;const k=kind(l);
        if(k==='lesson')n++;
        row.querySelector('.lmain')?.insertAdjacentHTML('afterbegin',`<small class="cc-kind ${k}">${k==='lab'?'Lab':k==='quiz'?'Kuis':'Lesson '+n}</small>`);
        if(k==='lesson')labsIn(l).forEach(b=>row.insertAdjacentHTML('afterend',`<div class="les cc-virtual-lab ${selectedLab===b.id?'on':''}" data-cc="open-lab" data-lid="${esc(l.id)}" data-bid="${esc(b.id)}" role="button" tabindex="0"><span class="grip"></span><span class="lid">↳</span><span class="lmain"><small class="cc-kind lab">Lab</small><span class="ln">${esc(labOf(b)?.title||b.title||'Lab practice')}</span><span class="dots"><span class="t-tasklab">${ic('terminal')}</span></span></span></div>`));
      });
      const add=el.querySelector('.add-row');if(add)add.innerHTML=`<button class="cc-dashed sm" data-cc="add" data-mi="${i}" data-kind="choose">+ Tambah lesson / lab / kuis ke M${i+1}</button>`;
    });
    const addMod=root.querySelector('[data-action="add-mod"]');if(addMod){addMod.className='cc-dashed';addMod.textContent='+ Tambah modul';}
    return root.innerHTML;
  }

  /* ---------- header + tabs ---------- */
  function editorView(){
    if(!S.draft)return viewEditor();
    const html=viewEditor(),root=document.createElement('div');root.innerHTML=html;
    const top=root.querySelector('.ed-top');
    if(top){
      const save=top.querySelector('#saveState')?.outerHTML||'';
      const time=S.lastSavedAt?' · '+new Date(S.lastSavedAt).toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'}):'';
      top.innerHTML=`<div class="titlebox"><span class="cc-crumb"><a href="#kursus">Manajemen Course</a> / ${esc(shortTitle(S.draft.title))} / <b>${S.editTab==='outline'?'Kurikulum':{info:'Info kursus',harga:'Harga dan akses',setelan:'Sertifikat',peserta:'Peserta'}[S.editTab]||'Kurikulum'}</b></span><h1>${esc(S.draft.title||'Course tanpa judul')} ${badge(S.draft.status==='published'?'Terbit':'Draf',S.draft.status==='published'?'green':'')}</h1></div>
        <span class="cc-saved">${save}<small>otomatis${time}</small></span>
        <div class="cc-seg" role="group" aria-label="Mode"><button class="${preview?'':'on'}" data-cc="mode-edit">${ic('edit')}Edit</button><button class="${preview?'on':''}" data-cc="mode-preview">${ic('eye')}Pratinjau peserta</button></div>
        ${button('save','Simpan perubahan','','btn primary')}`;
    }
    const tabs=root.querySelector('.tabs');if(tabs){tabs.innerHTML=[['outline','Kurikulum'],['info','Info kursus'],['harga','Harga dan akses'],['setelan','Sertifikat'],['peserta','Peserta']].map(([k,t])=>`<button data-action="ed-tab" data-v="${k}" class="${S.editTab===k?'on':''}">${t}</button>`).join('');}
    if(preview&&!previewOutline)root.querySelector('#edGrid')?.classList.add('outline-min','cc-preview-grid');
    if(S.editTab==='peserta'){
      const rows=(S.members||[]).filter(p=>ctx.enrollmentsOf(p.id).includes(S.draft.id));
      root.querySelector('#edGrid')?.remove();
      root.insertAdjacentHTML('beforeend',`<section class="panel"><h3>Peserta course</h3>${rows.length?rows.map(p=>`<div class="cc-flow"><b>${esc(p.name||p.full_name||p.id)}</b><span>${esc(p.email||p.id)}</span></div>`).join(''):'<p>Belum ada peserta terdaftar.</p>'}</section>`);
    }
    return `<div class="cc-workspace">${root.innerHTML}</div>`;
  }

  /* ---------- actions ---------- */
  async function open(lid){
    await flushQuiz();await flushLab();selectedQuiz=null;selectedLab=null;openQuestion=0;openTask=0;
    const mIndex=S.draft.modules.findIndex(m=>m.lessons.some(l=>l.id===lid));if(mIndex<0)return;
    moduleIndex=mIndex;S.editLesson=lid;S.open['mod:'+(module().id||moduleIndex)]=true;
    const l=module().lessons.find(l=>l.id===lid),b=quizBlock(l);
    if(b)selectedQuiz=b.content?.quizId||b._native?.data?.quiz;
    else if(kind(l)==='lab')selectedLab=labsIn(l)[0]?.id||null;
    preview=false;refresh();
  }
  async function createItem(k,mod,title){
    const l={id:'l-'+rid(),title:title||(k==='lab'?'Lab practice baru':k==='quiz'?'Kuis baru':'Lesson baru'),duration:0,published:false,blocks:[]};
    if(k==='quiz'){
      const q={id:'qz-'+rid(),title:l.title,courseId:S.draft.id,moduleId:mod.id,questions:[{...newQuestion(),points:1,time:90}],passing:70,durationMinutes:20,status:'draft',createdAt:Date.now(),updatedAt:Date.now()};
      const saved=await store.set('quizzes/'+q.id,q);S.quizzes.push(saved||q);l.blocks=[{...newBlock('quiz'),content:{quizId:q.id}}];
    }else l.blocks=[newBlock(k==='lab'?'tasklab':'materi')];
    return l;
  }
  async function importCsv(file){
    const text=await file.text(),rows=[];let row=[],cell='',q=false;
    for(let i=0;i<text.length;i++){const ch=text[i];
      if(q){if(ch==='"'&&text[i+1]==='"'){cell+='"';i++;}else if(ch==='"')q=false;else cell+=ch;continue;}
      if(ch==='"')q=true;else if(ch===','||ch===';'||ch==='\t'){row.push(cell);cell='';}else if(ch==='\n'||ch==='\r'){if(ch==='\r'&&text[i+1]==='\n')i++;row.push(cell);rows.push(row);row=[];cell='';}else cell+=ch;}
    if(cell||row.length){row.push(cell);rows.push(row);}
    const data=rows.filter(r=>r.some(c=>c.trim()));if(data.length&&/pertanyaan|question/i.test(data[0][0]))data.shift();
    let added=0;
    data.forEach(r=>{const [qq,a,b,c,d,ans,pts,ex]=r.map(x=>(x||'').trim());if(!qq||!a||!b)return;
      const idx=Math.max(0,'ABCD'.indexOf((ans||'A').toUpperCase()[0]));
      S.qz.draft.questions.push({...newQuestion(),q:qq,options:[a,b,c||'',d||''],correct:idx,points:Math.min(10,Math.max(1,parseInt(pts)||1)),explanation:ex||'',time:90});added++;});
    ctx.scheduleQuizSave?.();S.qz.dirty=true;await flushQuiz();toast(added?`${added} soal diimpor.`:'Tidak ada baris soal yang valid di file ini.');refresh();
  }
  document.addEventListener('click',async e=>{
    if(S.view!=='editor'||!S.draft)return;
    const el=e.target.closest('[data-cc]');
    if(!el){
      const material=e.target.closest('[data-material]');
      if(material&&material.dataset.material!==activeMaterial){activeMaterial=material.dataset.material;document.querySelectorAll('.cc-material').forEach(g=>g.classList.toggle('active',g===material));const n=[...document.querySelectorAll('.cc-material')].indexOf(material)+1;const hint=document.querySelector('.cc-insert .panel-head small');if(hint)hint.textContent=`Tampilan sama dengan peserta · sisipan masuk ke Materi ${n} (aktif) · seret blok biru untuk memindah`;}
      const add=e.target.closest('[data-action="add-block"]');
      if(add&&activeMaterial&&add.dataset.type!=='materi'&&add.dataset.type!=='tasklab'){
        const l=module()?.lessons.find(l=>l.id===S.editLesson),rows=l?.blocks,at=rows?.findIndex(b=>b.id===activeMaterial);
        if(at>=0){e.preventDefault();e.stopImmediatePropagation();const next=rows.findIndex((b,i)=>i>at&&(b.type==='materi'||b.type==='tasklab'));rows.splice(next<0?rows.length:next,0,newBlock(add.dataset.type));scheduleSave();refresh();return;}
      }
      const row=e.target.closest('[data-action="pick-lesson"]');if(row&&!e.target.closest('.grip,.pubchk')){e.stopImmediatePropagation();await open(row.dataset.id);}return;}
    if(el.dataset.cc==='noop')return;
    if(el.tagName==='SPAN'&&el.classList.contains('mono')&&el.dataset.cc!=='module')return;
    e.preventDefault();e.stopImmediatePropagation();
    try{
      const action=el.dataset.cc;
      if(action==='module'){await flushQuiz();await flushLab();moduleIndex=+el.dataset.mi;S.editLesson=null;selectedQuiz=null;selectedLab=null;refresh();}
      if(action==='open')await open(el.dataset.lid);
      if(action==='open-lab'){await open(el.dataset.lid);selectedQuiz=null;selectedLab=el.dataset.bid;refresh();}
      if(action==='mode-preview'||action==='mode-edit'){await flushQuiz();await flushLab();preview=action==='mode-preview';previewOutline=false;S.editLesson=null;selectedQuiz=null;selectedLab=null;render();}
      if(action==='outline-open'){previewOutline=true;refresh();}
      if(action==='outline-close'){previewOutline=false;render();}
      if(action==='pv-next'){const k=S.draft.id+':'+moduleIndex;previewDone[k]=(previewDone[k]||0)+1;refresh();}
      if(action==='pv-reset'){previewDone[S.draft.id+':'+moduleIndex]=0;refresh();}
      if(action==='info-toggle'){infoOpen=!infoOpen;refresh();}
      if(action==='save'||action==='publish'){
        if(action==='publish'){const l=module()?.lessons.find(l=>l.id===S.editLesson);if(l)l.published=true;else if(module())module().published=true;}
        scheduleSave();await flushQuiz();await flushLab();await flushSave();if(S.saveState!=='error'){toast(action==='publish'?'Perubahan diterbitkan.':'Perubahan course tersimpan.');render();}
      }
      if(action==='add'){
        if(el.dataset.mi!==undefined)moduleIndex=+el.dataset.mi;
        const k=el.dataset.kind;
        if(k==='choose'){await flushQuiz();await flushLab();S.editLesson=null;selectedQuiz=null;selectedLab=null;preview=false;refresh();document.querySelector('.cc-add')?.scrollIntoView({block:'center'});return;}
        const l=await createItem(k,module());
        const at=k==='lesson'?module().lessons.findIndex(x=>kind(x)!=='lesson'):k==='lab'?module().lessons.findIndex(x=>kind(x)==='quiz'):-1;
        module().lessons.splice(at<0?module().lessons.length:at,0,l);scheduleSave();await open(l.id);
      }
      if(action==='clone-pattern'){
        const src=module(),mod={id:'m-'+rid(),title:'Modul '+(S.draft.modules.length+1),published:false,lessons:[],rules:clone(src.rules||{})};
        for(const l of src.lessons){const k=kind(l);
          if(k==='quiz'){mod.lessons.push(await createItem('quiz',mod,'Kuis '+mod.title));continue;}
          if(k==='lab'){mod.lessons.push(await createItem('lab',mod));continue;}
          const copy={id:'l-'+rid(),title:'Lesson baru',duration:0,published:false,blocks:(l.blocks||[]).filter(b=>['materi','video','minitask','tasklab','image','resource'].includes(b.type)).map(b=>newBlock(b.type))};
          if(!copy.blocks.length)copy.blocks=[newBlock('materi')];mod.lessons.push(copy);}
        S.draft.modules.push(mod);moduleIndex=S.draft.modules.length-1;S.editLesson=null;scheduleSave();refresh();toast('Modul baru dibuat dengan pola yang sama. Isi judul dan materinya.');
      }
      /* quiz */
      if(action==='q-toggle'){if(e.target.closest('[data-action]'))return;openQuestion=openQuestion===+el.dataset.i?-1:+el.dataset.i;refresh();}
      if(action==='q-add'){const tf=el.dataset.type==='tf';S.qz.draft.questions.push({...newQuestion(),points:1,time:90,...(tf?{type:'tf',options:['Benar','Salah','',''],correct:0}:{type:'mc'})});openQuestion=S.qz.draft.questions.length-1;ctx.scheduleQuizSave?.();refresh();}
      if(action==='q-more'){const x=S.qz.draft.questions[+el.dataset.i];x.options=x.options||['','','',''];while(x.options.length<4)x.options.push('');refresh();setTimeout(()=>{const empty=[...document.querySelectorAll(`.cc-q.open .cc-opt input.inp`)].find(i=>!i.value);empty?.focus();},0);}
      if(action==='q-import'){const input=document.createElement('input');input.type='file';input.accept='.csv,.tsv,text/csv';input.onchange=()=>input.files[0]&&importCsv(input.files[0]);input.click();}
      /* lab */
      if(action==='task-toggle'){openTask=openTask===+el.dataset.i?-1:+el.dataset.i;refresh();}
      if(action==='machine'){const d=S.lab.draft;if(d){d.desktop=el.dataset.v;d.os=el.dataset.os;ctx.scheduleLabSave?.();refresh();}}
      if(action==='guide-add'||action==='guide-rm'){const t=S.lab.draft.tasks[+el.dataset.i],parts=guideParts(t.body);
        if(action==='guide-add')parts.push({t:el.dataset.t,v:el.dataset.t==='h'?'Judul baru':el.dataset.t==='code'?'perintah':el.dataset.t==='tip'?'Tips untuk peserta':el.dataset.t==='img'?'':'Tulis panduan di sini.'});else parts.splice(+el.dataset.pi,1);
        t.body=guideBody(parts);ctx.scheduleLabSave?.();refresh();}
    }catch(error){toast(error.message||'Perubahan belum tersimpan.');}
  },true);
  document.addEventListener('change',e=>{
    if(S.view!=='editor'||!S.draft)return;const el=e.target;
    if(el.dataset.ccStatus){const l=module()?.lessons.find(l=>l.id===el.dataset.ccStatus);if(l){l.published=el.value==='1';scheduleSave();refresh();}return;}
    if(el.dataset.ccRule){const m=module();m.rules={...(m.rules||{}),[el.dataset.ccRule]:el.checked};scheduleSave();return;}
    if(el.dataset.ccQtype!==undefined){const x=S.qz.draft.questions[+el.dataset.ccQtype];x.type=el.value;if(el.value==='tf'){x.options=['Benar','Salah','',''];if(x.correct>1)x.correct=0;}else if(x.options?.[0]==='Benar'&&x.options?.[1]==='Salah')x.options=['','','',''];ctx.scheduleQuizSave?.();refresh();return;}
  });
  document.addEventListener('input',e=>{
    const el=e.target;if(S.view!=='editor'||el.dataset.ccGuide===undefined||!S.lab.draft)return;
    const t=S.lab.draft.tasks[+el.dataset.ccGuide],parts=guideParts(t.body),p=parts[+el.dataset.pi];if(!p)return;p.v=el.value;t.body=guideBody(parts);ctx.scheduleLabSave?.();
  });
  let dragging=null;
  document.addEventListener('dragstart',e=>{const el=e.target.closest?.('[data-cc-drag]');if(!el)return;dragging=+el.dataset.ccDrag;e.dataTransfer.setData('text/plain',String(dragging));});
  document.addEventListener('dragover',e=>{if(dragging!==null&&e.target.closest?.('[data-cc-drag]'))e.preventDefault();});
  document.addEventListener('drop',e=>{const el=e.target.closest?.('[data-cc-drag]');if(dragging===null||!el)return;e.preventDefault();const rows=module().lessons,to=+el.dataset.ccDrag;
    if(kind(rows[dragging])!=='lesson'||kind(rows[to])!=='lesson'){toast('Lab mengikuti lesson dan kuis berada di akhir modul.');dragging=null;return;}
    rows.splice(to,0,rows.splice(dragging,1)[0]);dragging=null;scheduleSave();refresh();});
  document.addEventListener('dragend',()=>dragging=null);
  return {viewEditor:editorView,outlineHTML:outlineView,lessonPanelHTML:lessonView};
}};
