/* TRAMAVERSE content visuals, shared by Admin Studio and the participant lesson page:
   - math formulas (KaTeX):  <span class="tv-math" data-tex="\frac{a}{b}" data-display="block">\frac{a}{b}</span>
   - charts (SVG):           <figure class="tv-chart" data-chart='{"type":"bar",…}'><table>data</table></figure>
   - videos inside text:     <figure class="tv-video" data-src="https://youtu.be/…"><a href="…">Video: …</a></figure>
   - callout boxes:          <div class="tv-callout tv-callout-info">…</div>  (styles only)
   The fallback text / table / link keeps content readable when scripts do not run. */
(()=>{
 if(window.TramaVisuals)return;
 const BASE='/assets/lms/admin-panel/vendor/katex/';
 const COLORS=['#3d5afe','#f97316','#16a34a','#8b5cf6','#e11d48','#0ea5e9','#ca8a04','#64748b'];
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 let katexPromise=null;
 function loadKatex(){
  if(window.katex)return Promise.resolve(window.katex);
  if(katexPromise)return katexPromise;
  katexPromise=new Promise((resolve,reject)=>{
   if(!document.querySelector('link[data-tv-katex]')){const link=document.createElement('link');link.rel='stylesheet';link.href=BASE+'katex.min.css';link.dataset.tvKatex='1';document.head.append(link)}
   const script=document.createElement('script');script.src=BASE+'katex.min.js';script.async=true;
   script.onload=()=>resolve(window.katex);script.onerror=()=>{katexPromise=null;reject(new Error('KaTeX gagal dimuat'))};document.head.append(script);
  });
  return katexPromise;
 }
 function injectStyle(){
  if(document.getElementById('tv-visuals-style'))return;
  const style=document.createElement('style');style.id='tv-visuals-style';
  style.textContent=[
   '.tv-math{white-space:nowrap}.tv-math[data-display="block"]{display:block;margin:12px 0;text-align:center;overflow-x:auto;overflow-y:hidden}',
   '.tv-math[data-size="large"]{font-size:1.35em}.tv-math.tv-math-error{color:#c22f45;font-family:ui-monospace,monospace}',
   '.tv-chart{margin:16px 0;padding:14px;border:1px solid #e3e7f1;border-radius:12px;background:#fff;max-width:760px}',
   '.tv-chart svg{display:block;width:100%;height:auto}.tv-chart .tv-chart-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap}',
   '.tv-chart figcaption{margin-top:6px;font-size:12px;color:#5d6580;text-align:center}',
   '.tv-video{margin:16px 0;max-width:760px}.tv-video-frame{position:relative;aspect-ratio:16/9;border-radius:12px;overflow:hidden;background:#10131a}',
   '.tv-video-frame iframe,.tv-video-frame video{position:absolute;inset:0;width:100%;height:100%;border:0}.tv-video.rendered>a{display:none}',
   '.tv-video figcaption{margin-top:6px;font-size:12px;color:#5d6580}',
   '.tv-callout{margin:12px 0;padding:12px 14px 12px 46px;border-radius:10px;border-left:4px solid;position:relative;line-height:1.6}',
   '.tv-callout:before{position:absolute;left:14px;top:11px;font-size:18px;line-height:1}',
   '.tv-callout>*:first-child{margin-top:0}.tv-callout>*:last-child{margin-bottom:0}',
   '.tv-callout-info{background:#eef3ff;border-color:#3d5afe;color:#1f2a6b}.tv-callout-info:before{content:"ℹ️"}',
   '.tv-callout-tips{background:#ecfbf1;border-color:#16a34a;color:#14532d}.tv-callout-tips:before{content:"💡"}',
   '.tv-callout-warning{background:#fff7e6;border-color:#f59e0b;color:#713f12}.tv-callout-warning:before{content:"⚠️"}',
   '.tv-callout-important{background:#fdecec;border-color:#e11d48;color:#7f1d1d}.tv-callout-important:before{content:"❗"}',
   '[contenteditable] .tv-math,[contenteditable] .tv-chart,[contenteditable] .tv-video{cursor:pointer;outline:1px dashed transparent;border-radius:6px}',
   '[contenteditable] .tv-math:hover,[contenteditable] .tv-chart:hover,[contenteditable] .tv-video:hover{outline-color:#8b95f5}'
  ].join('');
  document.head.append(style);
 }
 /* ---------- Charts ---------- */
 const TYPES=['bar','hbar','stacked','line','area','pie','donut'];
 function parseSpec(raw){
  try{const spec=typeof raw==='string'?JSON.parse(raw):raw;if(!spec||!Array.isArray(spec.labels)||!Array.isArray(spec.series))return null;
   spec.type=TYPES.includes(spec.type)?spec.type:'bar';
   spec.labels=spec.labels.slice(0,24).map(String);
   spec.series=spec.series.filter(s=>s&&Array.isArray(s.values)).slice(0,6).map(s=>({name:String(s.name||''),values:spec.labels.map((_,i)=>Number(s.values[i])||0)}));
   spec.unit=String(spec.unit||'').slice(0,12);spec.xLabel=String(spec.xLabel||'').slice(0,60);spec.yLabel=String(spec.yLabel||'').slice(0,60);
   spec.showValues=Boolean(spec.showValues);spec.title=String(spec.title||'').slice(0,120);spec.caption=String(spec.caption||'').slice(0,200);
   return spec.series.length?spec:null}catch{return null}
 }
 function niceMax(v){if(v<=0)return 1;const p=Math.pow(10,Math.floor(Math.log10(v))),n=v/p;return(n<=1?1:n<=2?2:n<=5?5:10)*p}
 const fmt=(n,unit='')=>{const v=Number(n).toLocaleString('id-ID',{maximumFractionDigits:2});return unit==='Rp'?'Rp '+v:v+(unit?unit:'')};
 const text=(x,y,t,o='')=>`<text x="${(+x).toFixed(1)}" y="${(+y).toFixed(1)}" ${o}>${esc(t)}</text>`;
 function chartSVG(spec){
  spec=parseSpec(spec);if(!spec)return'';
  const W=680,round=spec.type==='pie'||spec.type==='donut',H=round?320:spec.type==='hbar'?Math.max(260,90+spec.labels.length*34):340,u=spec.unit;
  const label=`${spec.title||'Grafik'}: `+spec.labels.map((l,i)=>`${l} ${spec.series.map(s=>fmt(s.values[i],u)).join('/')}`).join(', ');
  const top=spec.title?38:16,legendNames=round?spec.labels:spec.series.length>1?spec.series.map(s=>s.name):[];
  let body='';
  if(round){
   const vals=spec.series[0].values.map(v=>Math.max(0,v)),sum=vals.reduce((a,b)=>a+b,0)||1,cx=180,cy=top+(H-top)/2-6,r=Math.min(122,(H-top)/2-12),inner=spec.type==='donut'?r*0.58:0;let a=-Math.PI/2;
   const pt=(rad,ang)=>[cx+rad*Math.cos(ang),cy+rad*Math.sin(ang)];
   vals.forEach((v,i)=>{const share=v/sum,end=a+share*Math.PI*2,large=share>0.5?1:0,[x1,y1]=pt(r,a),[x2,y2]=pt(r,end),c=COLORS[i%8];
    if(share>=0.9999)body+=`<circle cx="${cx}" cy="${cy}" r="${r}" fill="${c}"/>`;
    else if(share>0){const [ix2,iy2]=pt(inner,end),[ix1,iy1]=pt(inner,a);body+=inner?`<path d="M${x1.toFixed(1)},${y1.toFixed(1)} A${r},${r} 0 ${large} 1 ${x2.toFixed(1)},${y2.toFixed(1)} L${ix2.toFixed(1)},${iy2.toFixed(1)} A${inner},${inner} 0 ${large} 0 ${ix1.toFixed(1)},${iy1.toFixed(1)} Z" fill="${c}" stroke="#fff" stroke-width="2"/>`:`<path d="M${cx},${cy} L${x1.toFixed(1)},${y1.toFixed(1)} A${r},${r} 0 ${large} 1 ${x2.toFixed(1)},${y2.toFixed(1)} Z" fill="${c}" stroke="#fff" stroke-width="2"/>`}
    if(share>0.06){const m=(a+end)/2,[tx,ty]=pt(inner?(r+inner)/2:r*0.62,m);body+=text(tx,ty+4,Math.round(share*100)+'%','text-anchor="middle" font-size="12" font-weight="700" fill="#fff"')}a=end});
   if(inner)body+=text(cx,cy+6,fmt(vals.reduce((x,y)=>x+y,0),u),'text-anchor="middle" font-size="16" font-weight="800" fill="#1c2140"');
   body+=spec.labels.map((l,i)=>`<rect x="360" y="${top+12+i*26}" width="13" height="13" rx="3" fill="${COLORS[i%8]}"/>`+text(381,top+23+i*26,`${l} · ${fmt(vals[i],u)}`,'font-size="13" fill="#1c2140"')).join('');
  }else if(spec.type==='hbar'){
   const left=120,right=W-30,bottom=H-(legendNames.length?50:30)-(spec.xLabel?16:0),all=spec.series.flatMap(s=>s.values),max=niceMax(Math.max(0,...all)),x=v=>left+v/max*(right-left);
   const n=spec.labels.length,step=(bottom-top)/Math.max(1,n),g=spec.series.length,bh=Math.min(26,step*0.7/g);
   for(let t=0;t<=4;t++){const v=max*t/4,xx=x(v);body+=`<line x1="${xx.toFixed(1)}" x2="${xx.toFixed(1)}" y1="${top}" y2="${bottom}" stroke="#e8ebf3"/>`+text(xx,bottom+16,fmt(v,u),'text-anchor="middle" font-size="11" fill="#6b7390"')}
   spec.labels.forEach((l,i)=>{body+=text(left-8,top+step*i+step/2+4,l.length>16?l.slice(0,15)+'…':l,'text-anchor="end" font-size="12" fill="#4a516b"');
    spec.series.forEach((s,si)=>{const v=Math.max(0,s.values[i]),y=top+step*i+step/2-bh*g/2+bh*si;body+=`<rect x="${left}" y="${y.toFixed(1)}" width="${Math.max(1,x(v)-left).toFixed(1)}" height="${(bh-2).toFixed(1)}" rx="3" fill="${COLORS[si%8]}"><title>${esc(s.name)} ${esc(l)}: ${esc(fmt(v,u))}</title></rect>`;if(spec.showValues)body+=text(x(v)+5,y+bh/2+3,fmt(v,u),'font-size="11" font-weight="700" fill="#1c2140"')})});
   if(spec.xLabel)body+=text((left+right)/2,bottom+32,spec.xLabel,'text-anchor="middle" font-size="12" font-weight="700" fill="#4a516b"');
  }else{
   const left=spec.yLabel?70:56,right=W-16,bottom=H-(legendNames.length?54:34)-(spec.xLabel?16:0);
   const stacked=spec.type==='stacked',totals=spec.labels.map((_,i)=>spec.series.reduce((a,s)=>a+Math.max(0,s.values[i]),0));
   const all=stacked?totals:spec.series.flatMap(s=>s.values),max=niceMax(Math.max(0,...all)),min=stacked?0:Math.min(0,...all),range=max-min||1;
   const y=v=>bottom-(v-min)/range*(bottom-top),n=spec.labels.length,step=(right-left)/Math.max(1,n);
   for(let t=0;t<=4;t++){const v=min+range*t/4,yy=y(v);body+=`<line x1="${left}" x2="${right}" y1="${yy.toFixed(1)}" y2="${yy.toFixed(1)}" stroke="#e8ebf3"/>`+text(left-8,yy+4,fmt(v,u),'text-anchor="end" font-size="11" fill="#6b7390"')}
   spec.labels.forEach((l,i)=>{body+=text(left+step*i+step/2,bottom+18,l.length>14?l.slice(0,13)+'…':l,'text-anchor="middle" font-size="11" fill="#4a516b"')});
   const cx=i=>left+step*i+step/2;
   if(spec.type==='bar'){const g=spec.series.length,bw=Math.min(44,step*0.7/g);spec.series.forEach((s,si)=>s.values.forEach((v,i)=>{const bx=cx(i)-bw*g/2+bw*si,y0=y(Math.max(0,v)),h=Math.abs(y(v)-y(0));body+=`<rect x="${bx.toFixed(1)}" y="${y0.toFixed(1)}" width="${(bw-2).toFixed(1)}" height="${Math.max(1,h).toFixed(1)}" rx="3" fill="${COLORS[si%8]}"><title>${esc(s.name)} ${esc(spec.labels[i])}: ${esc(fmt(v,u))}</title></rect>`;if(spec.showValues)body+=text(bx+bw/2-1,y0-5,fmt(v,u),'text-anchor="middle" font-size="10" font-weight="700" fill="#1c2140"')}))}
   else if(stacked){const bw=Math.min(52,step*0.6);spec.labels.forEach((l,i)=>{let base=0;spec.series.forEach((s,si)=>{const v=Math.max(0,s.values[i]),y1=y(base+v),h=y(base)-y1;body+=`<rect x="${(cx(i)-bw/2).toFixed(1)}" y="${y1.toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(0,h).toFixed(1)}" fill="${COLORS[si%8]}" stroke="#fff" stroke-width="1"><title>${esc(s.name)} ${esc(l)}: ${esc(fmt(v,u))}</title></rect>`;if(spec.showValues&&h>14)body+=text(cx(i),y1+h/2+4,fmt(v,u),'text-anchor="middle" font-size="10" font-weight="700" fill="#fff"');base+=v});if(spec.showValues)body+=text(cx(i),y(totals[i])-5,fmt(totals[i],u),'text-anchor="middle" font-size="10" font-weight="800" fill="#1c2140"')})}
   else spec.series.forEach((s,si)=>{const c=COLORS[si%8],pts=s.values.map((v,i)=>[cx(i),y(v)]);
    if(spec.type==='area')body+=`<path d="M${pts[0][0].toFixed(1)},${y(Math.max(min,0)).toFixed(1)} ${pts.map(p=>`L${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ')} L${pts[pts.length-1][0].toFixed(1)},${y(Math.max(min,0)).toFixed(1)} Z" fill="${c}" fill-opacity=".18"/>`;
    body+=`<polyline points="${pts.map(p=>p.map(n=>n.toFixed(1)).join(',')).join(' ')}" fill="none" stroke="${c}" stroke-width="2.5" stroke-linejoin="round"/>`+pts.map((p,i)=>`<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="4" fill="#fff" stroke="${c}" stroke-width="2"><title>${esc(s.name)} ${esc(spec.labels[i])}: ${esc(fmt(s.values[i],u))}</title></circle>`+(spec.showValues?text(p[0],p[1]-9,fmt(s.values[i],u),'text-anchor="middle" font-size="10" font-weight="700" fill="#1c2140"'):'')).join('')});
   body+=`<line x1="${left}" x2="${right}" y1="${y(Math.max(min,0)).toFixed(1)}" y2="${y(Math.max(min,0)).toFixed(1)}" stroke="#9aa1b6"/>`;
   if(spec.yLabel)body+=text(16,(top+bottom)/2,spec.yLabel,`text-anchor="middle" font-size="12" font-weight="700" fill="#4a516b" transform="rotate(-90 16 ${((top+bottom)/2).toFixed(1)})"`);
   if(spec.xLabel)body+=text((left+right)/2,bottom+36,spec.xLabel,'text-anchor="middle" font-size="12" font-weight="700" fill="#4a516b"');
  }
  if(!round&&legendNames.length)body+=legendNames.map((name,i)=>`<rect x="${56+i*140}" y="${H-22}" width="12" height="12" rx="3" fill="${COLORS[i%8]}"/>`+text(56+i*140+18,H-12,name,'font-size="12" fill="#1c2140"')).join('');
  return`<svg class="tv-chart-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}" xmlns="http://www.w3.org/2000/svg">${spec.title?text(W/2,22,spec.title,'text-anchor="middle" font-size="15" font-weight="700" fill="#1c2140"'):''}${body}</svg>`;
 }
 function chartMarkup(spec){
  spec=parseSpec(spec);if(!spec)return'';
  const table=`<table><thead><tr><th>Label</th>${spec.series.map(s=>`<th>${esc(s.name||'Nilai')}</th>`).join('')}</tr></thead><tbody>${spec.labels.map((l,i)=>`<tr><td>${esc(l)}</td>${spec.series.map(s=>`<td>${esc(s.values[i])}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  return`<figure class="tv-chart" data-chart="${esc(JSON.stringify(spec))}">${table}${spec.caption?`<figcaption>${esc(spec.caption)}</figcaption>`:''}</figure>`;
 }
 function mathMarkup(tex,block,size){return`<span class="tv-math" data-tex="${esc(tex)}"${block?' data-display="block"':''}${size==='large'?' data-size="large"':''}>${esc(tex)}</span>`}
 /* ---------- Videos inside text ---------- */
 function videoEmbed(src){
  const url=String(src||'').trim();
  const yt=url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([\w-]{11})/);if(yt)return{kind:'iframe',src:`https://www.youtube-nocookie.com/embed/${yt[1]}?rel=0`};
  const vm=url.match(/vimeo\.com\/(?:video\/)?(\d+)/);if(vm)return{kind:'iframe',src:`https://player.vimeo.com/video/${vm[1]}`};
  if(/^(https?:\/\/|\/(private\/)?files\/)/i.test(url)&&/\.(mp4|webm|mov|ogg)(?:[?#]|$)/i.test(url))return{kind:'video',src:url};
  if(/^\/(private\/)?files\//i.test(url))return{kind:'video',src:url};
  return null;
 }
 function videoMarkup(src,caption){const link=`<a href="${esc(src)}" target="_blank" rel="noopener noreferrer">▶ Video: ${esc(caption||src)}</a>`;return`<figure class="tv-video" data-src="${esc(src)}">${link}${caption?`<figcaption>${esc(caption)}</figcaption>`:''}</figure>`}
 /* ---------- Render inside a container ---------- */
 async function render(root,{editable=false}={}){
  if(!root)return;injectStyle();
  root.querySelectorAll('.tv-chart[data-chart]').forEach(fig=>{
   if(fig.querySelector(':scope > .tv-chart-svg'))return;const svg=chartSVG(fig.dataset.chart);if(!svg)return;
   fig.insertAdjacentHTML('afterbegin',svg);fig.querySelector(':scope > table')?.classList.add('tv-chart-sr');if(editable)fig.setAttribute('contenteditable','false');
  });
  root.querySelectorAll('.tv-video[data-src]').forEach(fig=>{
   if(fig.querySelector(':scope > .tv-video-frame'))return;const embed=videoEmbed(fig.dataset.src);if(!embed)return;
   const frame=document.createElement('div');frame.className='tv-video-frame';
   if(embed.kind==='iframe'){const f=document.createElement('iframe');f.src=embed.src;f.title='Video pembelajaran';f.allow='accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen';f.allowFullscreen=true;f.referrerPolicy='strict-origin-when-cross-origin';f.loading='lazy';frame.append(f)}
   else{const v=document.createElement('video');v.src=embed.src;v.controls=true;v.preload='metadata';v.setAttribute('playsinline','');frame.append(v)}
   fig.prepend(frame);fig.classList.add('rendered');if(editable)fig.setAttribute('contenteditable','false');
  });
  const maths=[...root.querySelectorAll('.tv-math[data-tex]')].filter(el=>!el.dataset.tvRendered);
  if(!maths.length)return;
  try{const katex=await loadKatex();maths.forEach(el=>{if(editable)el.setAttribute('contenteditable','false');try{/* renderToString: katex.render() refuses quirks-mode pages such as the Studio shell */el.innerHTML=katex.renderToString(el.dataset.tex,{throwOnError:false,displayMode:el.dataset.display==='block',strict:'ignore',trust:false});el.dataset.tvRendered='1';el.classList.remove('tv-math-error')}catch{el.textContent=el.dataset.tex;el.classList.add('tv-math-error')}})}catch{/* fallback text stays visible */}
 }
 // Back to stored markup: formula source text, chart table, video link only.
 function strip(root){
  root.querySelectorAll('.tv-math[data-tex]').forEach(el=>{el.textContent=el.dataset.tex;el.removeAttribute('data-tv-rendered');el.removeAttribute('contenteditable')});
  root.querySelectorAll('.tv-chart').forEach(fig=>{fig.querySelectorAll(':scope > .tv-chart-svg').forEach(s=>s.remove());fig.querySelector(':scope > table')?.classList.remove('tv-chart-sr');fig.removeAttribute('contenteditable')});
  root.querySelectorAll('.tv-video').forEach(fig=>{fig.querySelectorAll(':scope > .tv-video-frame').forEach(s=>s.remove());fig.classList.remove('rendered');fig.removeAttribute('contenteditable')});
  return root;
 }
 // Old textarea-style data ("Label, A, B" lines) is still accepted.
 function parseData(text){
  const lines=String(text||'').split(/\r?\n/).map(r=>r.trim()).filter(Boolean);
  if(lines.length<2)return{labels:[],series:[]};
  const other=/[|;\t]/.test(lines[0]),split=other?/\s*[|;\t]\s*/:/\s*,\s*/;
  const rows=lines.map(r=>r.split(split).map(c=>c.trim())),num=c=>{let v=String(c??'').replace(/\s/g,'');if(other)v=v.replace(',','.');return Number(v)||0};
  return{labels:rows.slice(1).map(r=>r[0]||''),series:rows[0].slice(1).map((name,i)=>({name,values:rows.slice(1).map(r=>num(r[i+1]))}))};
 }
 injectStyle();
 window.TramaVisuals={render,strip,chartSVG,chartMarkup,mathMarkup,videoMarkup,videoEmbed,parseData,parseSpec,loadKatex,esc,TYPES};
})();
