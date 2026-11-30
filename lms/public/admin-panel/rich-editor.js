/* Rich lesson fields. Formatting is stored as sanitized HTML in existing fields. */
(()=>{
 // Formula/chart renderer lives next to this file; load it for any page that uses the editor.
 if(!window.TramaVisuals&&document.currentScript?.src){const s=document.createElement('script');s.src=new URL('tv-visuals.js?v=2',document.currentScript.src).href;s.onload=()=>scheduleVisuals();document.head.append(s)}
 const md=window.markdownit({html:true,linkify:true,breaks:true});
 const styleProperties=new Set(['font-family','font-size','font-weight','font-style','text-decoration','text-align','color','background-color','line-height','width','max-width','height','vertical-align','white-space','border','border-collapse','padding','margin']);
 DOMPurify.addHook('afterSanitizeAttributes',node=>{if(!node.style)return;for(const key of [...node.style])if(!styleProperties.has(key)||/url\s*\(|expression|javascript:/i.test(node.style.getPropertyValue(key)))node.style.removeProperty(key);if(node.tagName==='A'&&node.getAttribute('target')==='_blank')node.setAttribute('rel','noopener noreferrer')});
 const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const clean=value=>DOMPurify.sanitize(value,{USE_PROFILES:{html:true},FORBID_TAGS:['iframe','form','input','button','style','link','meta','object','embed'],FORBID_ATTR:['contenteditable','srcdoc']});
 const html=value=>clean(md.render(String(value||'')));
 const ranges=new WeakMap();
 const pendingSizes=new WeakMap();
 let formatting=false;
 let applyingSize=false;
 function render(id,label,value,attrs=''){
  const btn=(cmd,text,title=text)=>`<button type="button" data-rich-command="${cmd}" title="${esc(title)}" aria-label="${esc(title)}">${text}</button>`;
  const blocks=attrs.includes('data-root="block"');const editorial=attrs.includes('data-extra-field');
  return `<div class="field">${label?`<label id="${id}-label">${esc(label)}</label>`:''}<section class="rich-field" data-rich-field="${esc(id)}"><div class="rich-toolbar" role="toolbar" aria-label="Format ${esc(label||'teks')}">
  <select data-rich-select="formatBlock" aria-label="Gaya paragraf"><option value="p">Paragraf</option><option value="h2">Judul</option><option value="h3">Subjudul</option><option value="blockquote">Kutipan</option><option value="pre">Kode</option></select>
  <select data-rich-select="fontName" aria-label="Font"><option value="Arial">Arial</option><option value="Georgia">Georgia</option><option value="Verdana">Verdana</option><option value="Tahoma">Tahoma</option><option value="Times New Roman">Times New Roman</option><option value="monospace">Monospace</option></select>
  <label class="rich-size-control"><input type="number" data-rich-select="size" aria-label="Ukuran teks" inputmode="decimal" min="0" step="any" value="16"><span>px</span></label>
  <span class="rich-group" role="group" aria-label="Gaya teks">${btn('bold','<b>B</b>','Tebal (Ctrl+B)')}${btn('italic','<i>I</i>','Miring (Ctrl+I)')}${btn('underline','<u>U</u>','Garis bawah (Ctrl+U)')}${btn('strikeThrough','<s>S</s>','Coret')}${btn('superscript','x²','Pangkat atas (superscript)')}${btn('subscript','x₂','Indeks bawah (subscript)')}</span>
  <span class="rich-group" role="group" aria-label="Warna"><label class="rich-color" title="Warna teks">A<input type="color" data-rich-select="foreColor" value="#121a2e" aria-label="Warna teks"></label><label class="rich-color" title="Sorot teks">▰<input type="color" data-rich-select="hiliteColor" value="#fff29a" aria-label="Sorot teks"></label></span>
  <span class="rich-group" role="group" aria-label="Daftar & paragraf">${btn('insertUnorderedList','• List','Daftar poin')}${btn('insertOrderedList','1. List','Daftar bernomor')}${btn('outdent','⇤','Kurangi indentasi')}${btn('indent','⇥','Tambah indentasi')}${btn('justifyLeft','≡','Rata kiri')}${btn('justifyCenter','≡','Rata tengah')}${btn('justifyRight','≡','Rata kanan')}</span>
  <span class="rich-group rich-insert" role="group" aria-label="Sisipkan"><span class="rich-group-label">Sisipkan</span>${btn('link','🔗 Tautan','Tambah tautan')}${btn('unlink','Putus','Hapus tautan')}${btn('image','🖼 Gambar','Tambah gambar atau GIF')}${editorial?btn('inlineVideo','🎬 Video','Tambah video di isi Blog'):btn('tvVideo','🎬 Video','Video di dalam teks: unggah MP4/WebM atau tautan YouTube/Vimeo')}${btn('table','▦ Tabel','Tambah tabel (pilih ukuran)')}${btn('formula','∑ Rumus','Tambah rumus matematika')}${btn('chart','📊 Grafik','Tambah grafik')}
   <select data-rich-select="callout" aria-label="Kotak catatan"><option value="">💬 Kotak…</option><option value="info">ℹ️ Info</option><option value="tips">💡 Tips</option><option value="warning">⚠️ Peringatan</option><option value="important">❗ Penting</option></select>${btn('insertHorizontalRule','― Garis','Garis pemisah')}${blocks?btn('minitask','☰ Mini Task','Tambah blok Mini Task setelah blok ini'):''}</span>
  <span class="rich-table-tools" role="group" aria-label="Atur tabel">${btn('rowAdd','+ Baris','Tambah baris di bawah')}${btn('colAdd','+ Kolom','Tambah kolom di kanan')}${btn('rowDel','− Baris','Hapus baris ini')}${btn('colDel','− Kolom','Hapus kolom ini')}${btn('headToggle','Judul ⇅','Jadikan / batalkan baris judul')}${btn('tableDel','Hapus tabel','Hapus seluruh tabel')}</span>
  <span class="rich-group" role="group" aria-label="Lainnya">${btn('newParagraph','¶ +','Paragraf baru setelah blok')}${btn('undo','↶','Urungkan (Ctrl+Z)')}${btn('redo','↷','Ulangi (Ctrl+Y)')}${btn('removeFormat','Tx','Hapus format')}${btn('expand','↗','Perbesar editor')}</span>
  </div><div id="${esc(id)}" ${attrs} class="rich-content" data-rich-editor contenteditable="true" role="textbox" aria-multiline="true" ${label?`aria-labelledby="${esc(id)}-label"`:'aria-label="Isi teks"'} spellcheck="true">${html(value)}</div><button type="button" class="rich-end-paragraph" data-rich-command="endParagraph">+ Tambah paragraf di akhir</button></section><span class="hint">Ukuran font bisa diketik bebas. Kotak teks bisa ditarik lebih tinggi. ${attrs.includes('data-extra-field')?'Klik Simpan draf atau Simpan perubahan untuk menyimpan konten.':'Perubahan disimpan otomatis.'}</span></div>`;
 }
 function activeElement(editor){const node=getSelection()?.anchorNode,element=node?.nodeType===1?node:node?.parentElement;return element&&editor.contains(element)?element:null}
 function syncBlockStyle(editor){const active=activeElement(editor);if(!active)return;const select=editor.closest('[data-rich-field]').querySelector('[data-rich-select="formatBlock"]');if(select)select.value=active.closest('pre')?'pre':active.closest('blockquote')?'blockquote':active.closest('h3')?'h3':active.closest('h1,h2')?'h2':'p'}
 function remember(editor){const s=getSelection();if(s?.rangeCount&&editor.contains(s.anchorNode)){ranges.set(editor,s.getRangeAt(0).cloneRange());syncBlockStyle(editor)}}
 function restore(editor){const range=ranges.get(editor)?.cloneRange();editor.focus();const s=getSelection();if(range&&range.startContainer.isConnected){if(range.collapsed&&range.startContainer.nodeType===1&&!range.startContainer.textContent&&range.startContainer.querySelector('br')){range.setStart(range.startContainer,0);range.collapse(true)}s.removeAllRanges();s.addRange(range)}}
 function normalize(editor){
  const fonts=editor.querySelectorAll('font'),selection=getSelection();let offsets;
  if(fonts.length&&selection?.rangeCount&&editor.contains(selection.anchorNode)){const range=selection.getRangeAt(0),prefix=range.cloneRange();prefix.selectNodeContents(editor);prefix.setEnd(range.startContainer,range.startOffset);offsets=[prefix.toString().length,prefix.toString().length+range.toString().length]}
  fonts.forEach(font=>{const span=document.createElement('span');span.style.cssText=font.style.cssText;if(font.face)span.style.fontFamily=font.face;if(font.color)span.style.color=font.color;if(font.size&&!span.style.fontSize)span.style.fontSize=font.size==='7'&&pendingSizes.has(editor)?pendingSizes.get(editor)+'px':getComputedStyle(font).fontSize;while(font.firstChild)span.append(font.firstChild);font.replaceWith(span)});
  editor.querySelectorAll('[style]').forEach(node=>{const font=node.style.fontFamily.replace(/["']/g,'').trim();if(['Arial','Georgia','Verdana','Tahoma','Times New Roman','monospace'].includes(font))node.dataset.lmsFont=font});
  if(offsets){const nodes=[],walk=document.createTreeWalker(editor,NodeFilter.SHOW_TEXT);while(walk.nextNode())nodes.push(walk.currentNode);if(nodes.length){const point=offset=>{for(const node of nodes){if(offset<=node.length)return[node,offset];offset-=node.length}return[nodes.at(-1),nodes.at(-1).length]};const range=document.createRange();range.setStart(...point(offsets[0]));range.setEnd(...point(offsets[1]));selection.removeAllRanges();selection.addRange(range)}}
 }
 // Saved HTML keeps formula source / chart data only; rendered KaTeX and SVG stay on screen.
 function serialize(editor){const copy=editor.cloneNode(true);window.TramaVisuals?.strip(copy);return clean(copy.innerHTML)}
 function changed(editor){normalize(editor);remember(editor);document.dispatchEvent(new CustomEvent('tramaverse-rich-change',{detail:{editor,value:serialize(editor)}}));scheduleVisuals()}
 function command(editor,cmd,value){restore(editor);document.execCommand(cmd,false,value??null);changed(editor)}
 function setFontSize(editor,input){if(applyingSize)return;const size=Number(input.value);if(!input.value.trim()||!Number.isFinite(size)||size<=0){input.setCustomValidity('Isi ukuran font lebih dari 0 px. Angka ganjil dan desimal diperbolehkan.');input.reportValidity();return}applyingSize=true;try{input.setCustomValidity('');pendingSizes.set(editor,size);restore(editor);formatting=true;try{document.execCommand('fontSize',false,'7');editor.querySelectorAll('font[size="7"]').forEach(font=>{font.removeAttribute('size');font.style.fontSize=size+'px'})}finally{formatting=false}changed(editor)}finally{applyingSize=false}}
 function placeCaret(element){const range=document.createRange();range.selectNodeContents(element);range.collapse(!element.textContent&&!element.querySelector('img,video,audio,table'));const selection=getSelection();selection.removeAllRanges();selection.addRange(range)}
 function outsideQuote(block,editor){
  let quote=block.parentElement?.closest('blockquote');
  while(quote&&editor.contains(quote)){
   const before=document.createRange(),after=document.createRange();before.selectNodeContents(quote);before.setEndBefore(block);after.selectNodeContents(quote);after.setStartAfter(block);
   const left=quote.cloneNode(false),right=quote.cloneNode(false);left.append(before.cloneContents());right.append(after.cloneContents());
   const nodes=[];if(left.textContent.trim()||left.querySelector('img,table,video,pre'))nodes.push(left);nodes.push(block);if(right.textContent.trim()||right.querySelector('img,table,video,pre'))nodes.push(right);quote.replaceWith(...nodes);quote=block.parentElement?.closest('blockquote');
  }
 }
 function setBlockFormat(editor,value){
  restore(editor);const active=activeElement(editor);if(!active)return;
  const pre=active.closest('pre'),quote=active.closest('blockquote');
  if(!pre&&!quote){command(editor,'formatBlock',value);return}
  if((pre&&value==='pre')||(!pre&&quote&&value==='blockquote')){changed(editor);return}
  let block=pre||active.closest('p,h1,h2,h3,h4,h5,h6,li,div');
  if(!block||block===editor)block=quote;
  if(!block||block===editor)return;
  const replacement=document.createElement(value==='blockquote'?'p':value);
  if(value==='pre')replacement.textContent=block.innerText;
  else if(pre){block.textContent.split('\n').forEach((line,index)=>{if(index)replacement.append(document.createElement('br'));replacement.append(document.createTextNode(line))});if(!replacement.hasChildNodes())replacement.append(document.createElement('br'))}
  else while(block.firstChild)replacement.append(block.firstChild);
  block.replaceWith(replacement);outsideQuote(replacement,editor);
  if(value==='blockquote'){const wrapper=document.createElement('blockquote');replacement.replaceWith(wrapper);wrapper.append(replacement)}
  placeCaret(replacement);changed(editor);
 }
 function newParagraph(editor,trimEmptyLine=false){
  restore(editor);const active=activeElement(editor);if(!active)return;
  const block=active.closest('pre,blockquote,p,h1,h2,h3,h4,h5,h6,li')||active;
  if(block===editor){command(editor,'insertParagraph');return}
  if(trimEmptyLine&&block.tagName==='PRE'){
   let removedBreak=false;
   for(let count=0;count<2;count++){let tail=block;while(tail.lastChild)tail=tail.lastChild;if(tail.nodeName!=='BR')break;tail.remove();removedBreak=true}
   if(!removedBreak){const walk=document.createTreeWalker(block,NodeFilter.SHOW_TEXT),nodes=[];while(walk.nextNode())nodes.push(walk.currentNode);for(let index=nodes.length-1;index>=0;index--){const text=nodes[index].data;if(!text)continue;nodes[index].data=text.replace(/\n[\t ]*$/,'');break}}
  }
  const paragraph=document.createElement('p');paragraph.append(document.createElement('br'));block.after(paragraph);outsideQuote(paragraph,editor);placeCaret(paragraph);changed(editor);
 }
 function endParagraph(editor){
  let paragraph=editor.lastElementChild;
  const empty=paragraph?.tagName==='P'&&!paragraph.textContent.trim()&&!paragraph.querySelector('img,video,audio,table');
  if(!empty){paragraph=document.createElement('p');paragraph.append(document.createElement('br'));const field=editor.closest('[data-rich-field]'),size=Number(field.querySelector('[data-rich-select="size"]').value),font=field.querySelector('[data-rich-select="fontName"]').value;if(Number.isFinite(size)&&size>0)paragraph.style.fontSize=size+'px';paragraph.dataset.lmsFont=font;editor.append(paragraph)}
  editor.focus();placeCaret(paragraph);remember(editor);if(!empty)changed(editor);editor.scrollTop=editor.scrollHeight;
 }
 const safeUrl=(value,image=false)=>{const url=String(value||'').trim();return /^(https?:\/\/|\/(?:files|private\/files|assets)\/)/i.test(url)||(!image&&/^mailto:/i.test(url))?url:null};
 function insertImage(editor,url){restore(editor);document.execCommand('insertHTML',false,`<img src="${esc(url)}" alt="Gambar materi" style="max-width:100%;height:auto">`);changed(editor)}
 document.addEventListener('selectionchange',()=>{const node=getSelection()?.anchorNode;const editor=(node?.nodeType===1?node:node?.parentElement)?.closest('[data-rich-editor]');if(editor)remember(editor)});
 document.addEventListener('focusout',e=>{const editor=e.target.closest?.('[data-rich-editor]');if(editor)remember(editor)},true);
 for(const event of ['pointerup','keyup'])document.addEventListener(event,e=>{const editor=e.target.closest?.('[data-rich-editor]');if(editor)remember(editor)});
 document.addEventListener('pointerdown',e=>{const field=e.target.closest('[data-rich-field]');if(!field)return;const editor=field.querySelector('[data-rich-editor]');remember(editor);if(e.target.closest('button[data-rich-command]'))e.preventDefault();if(e.target===editor){const bounds=editor.getBoundingClientRect(),last=editor.lastElementChild;const below=last?e.clientY>last.getBoundingClientRect().bottom+2:true;const scrollbar=editor.offsetWidth-editor.clientWidth,resizing=e.clientX>bounds.right-22&&e.clientY>bounds.bottom-22;if(below&&!resizing&&e.clientX<bounds.right-scrollbar-2){e.preventDefault();endParagraph(editor)}}});
 document.addEventListener('input',e=>{if(e.target.matches?.('[data-rich-select="size"]'))e.target.setCustomValidity('');const editor=e.target.closest?.('[data-rich-editor]');if(editor){e.stopPropagation();if(!formatting)changed(editor)}},true);
 document.addEventListener('paste',e=>{const editor=e.target.closest?.('[data-rich-editor]');if(!editor)return;e.preventDefault();restore(editor);const rich=e.clipboardData.getData('text/html');document.execCommand('insertHTML',false,rich?clean(rich):html(e.clipboardData.getData('text/plain')));changed(editor)},true);
 document.addEventListener('keydown',e=>{
  if(e.key==='Enter'&&e.target.matches?.('[data-rich-select="size"]')){e.preventDefault();e.stopPropagation();setFontSize(e.target.closest('[data-rich-field]').querySelector('[data-rich-editor]'),e.target);return}
  // Excel-like tables: Tab / Shift+Tab move between cells; Tab in the last cell adds a row.
  if(e.key==='Tab'){const ed=e.target.closest?.('[data-rich-editor]'),cell=ed&&activeElement(ed)?.closest('td,th');if(cell){e.preventDefault();const cells=[...cell.closest('table').querySelectorAll('th,td')],i=cells.indexOf(cell);let next=cells[i+(e.shiftKey?-1:1)];if(!next&&!e.shiftKey){const row=cell.parentElement,tr=document.createElement('tr');[...row.cells].forEach(()=>{const td=document.createElement('td');td.append(document.createElement('br'));tr.append(td)});row.after(tr);next=tr.cells[0];changed(ed)}if(next)placeCaret(next);return}}
  const editor=e.target.closest?.('[data-rich-editor]');if(!editor||e.key!=='Enter'||e.isComposing||e.shiftKey||e.altKey)return;
  const active=activeElement(editor),pre=active?.closest('pre'),selection=getSelection();if(!selection?.isCollapsed)return;
  let exit=Boolean(e.ctrlKey||e.metaKey);
  if(pre&&!exit){const range=selection.getRangeAt(0),before=range.cloneRange(),after=range.cloneRange();before.selectNodeContents(pre);before.setEnd(range.startContainer,range.startOffset);after.selectNodeContents(pre);after.setStart(range.endContainer,range.endOffset);const visualText=range=>{const fragment=range.cloneContents();fragment.querySelectorAll('br').forEach(br=>br.replaceWith(document.createTextNode('\n')));return fragment.textContent};exit=!visualText(after).trim()&&(!pre.textContent.trim()||/\n[\t ]*$/.test(visualText(before)))}
  if(exit){e.preventDefault();e.stopPropagation();remember(editor);newParagraph(editor,Boolean(pre&&!e.ctrlKey&&!e.metaKey))}
 },true);
 document.addEventListener('change',e=>{const select=e.target.closest('[data-rich-select]');if(!select)return;const editor=select.closest('[data-rich-field]').querySelector('[data-rich-editor]');const cmd=select.dataset.richSelect;if(cmd==='callout'){const kind=select.value;select.value='';insertCallout(editor,kind);return}if(cmd==='formatBlock'){setBlockFormat(editor,select.value);return}if(cmd==='size')setFontSize(editor,select);else command(editor,cmd,select.value)});
 document.addEventListener('click',async e=>{
  const button=e.target.closest('[data-rich-command]');if(!button)return;e.preventDefault();
  const field=button.closest('[data-rich-field]'),editor=field.querySelector('[data-rich-editor]'),cmd=button.dataset.richCommand;
  if(cmd==='expand'){field.classList.toggle('rich-expanded');editor.focus();return}
  if(cmd==='newParagraph'){newParagraph(editor);return}
  if(cmd==='endParagraph'){endParagraph(editor);return}
  if(cmd==='table'){tablePicker(editor,button);return}
  if(['rowAdd','colAdd','rowDel','colDel','headToggle','tableDel'].includes(cmd)){tableTool(editor,cmd);return}
  if(cmd==='formula'){formulaDialog(editor);return}
  if(cmd==='chart'){chartDialog(editor);return}
  if(cmd==='tvVideo'){videoDialog(editor);return}
  if(cmd==='inlineVideo'){const url=prompt('URL video YouTube atau file video MP4/WebM:','https://');if(url===null||!url.trim())return;if(!/^https?:\/\//i.test(url.trim())&&!url.trim().startsWith('/files/')){alert('Gunakan tautan HTTP/HTTPS atau file video yang diunggah.');return}restore(editor);const value=url.trim();const markup=/\.(mp4|webm|ogg)(?:[?#]|$)/i.test(value)?'<video controls preload="metadata" src="'+esc(value)+'" style="width:100%;max-width:100%"></video><p><br></p>':'<p><a data-blog-video="1" href="'+esc(value)+'" target="_blank" rel="noopener noreferrer">Video: '+esc(value)+'</a></p><p><br></p>';const selection=getSelection();let range=selection?.rangeCount?selection.getRangeAt(0):null;if(!range||!editor.contains(range.commonAncestorContainer)){range=document.createRange();range.selectNodeContents(editor);range.collapse(false)}const fragment=range.createContextualFragment(markup);range.deleteContents();const last=fragment.lastChild;range.insertNode(fragment);if(last){range.setStartAfter(last);range.collapse(true);selection.removeAllRanges();selection.addRange(range)}changed(editor);return}
  if(cmd==='video'||cmd==='minitask'){const url=cmd==='video'?prompt('URL video YouTube atau video lainnya:','https://'):'';if(cmd==='video'&&(!url||!safeUrl(url)))return;document.dispatchEvent(new CustomEvent('tramaverse-rich-add-block',{detail:{editor,type:cmd==='video'?'video':'minitask',url}}));return}
  if(cmd==='link'){const url=prompt('Alamat tautan (https:// atau mailto:):','https://');if(url===null)return;if(!safeUrl(url)){alert('Gunakan URL https://, http://, atau mailto: yang valid.');return}restore(editor);if(getSelection().isCollapsed)document.execCommand('insertHTML',false,`<a href="${esc(url)}" rel="noopener">${esc(url)}</a>`);else document.execCommand('createLink',false,url);changed(editor);return}
  if(cmd==='image'){
   const url=prompt('URL gambar/GIF. Kosongkan lalu tekan OK untuk mengunggah file:','');if(url===null)return;
   if(url){if(!safeUrl(url,true)){alert('Gunakan URL gambar yang valid.');return}insertImage(editor,url);return}
   const input=document.createElement('input');input.type='file';input.accept='image/png,image/jpeg,image/webp,image/gif';
   input.addEventListener('change',async()=>{if(!input.files[0])return;button.disabled=true;try{const asset=await new Promise((resolve,reject)=>document.dispatchEvent(new CustomEvent('tramaverse-rich-upload',{detail:{editor,file:input.files[0],resolve,reject}})));const current=document.getElementById(editor.id);if(current)insertImage(current,asset.url)}catch(error){alert(error.message||'Gambar belum dapat diunggah.')}finally{button.disabled=false}});input.click();return;
  }
  command(editor,cmd);
 });
 /* ---------- Tables: size picker + row/column tools ---------- */
 const tableHTML=(rows,cols)=>'<table class="tv-table" style="border-collapse:collapse;width:100%" border="1"><tbody>'+Array.from({length:rows},(_,i)=>'<tr>'+Array.from({length:cols},(_,c)=>i===0?`<th>Judul ${c+1}</th>`:'<td><br></td>').join('')+'</tr>').join('')+'</tbody></table><p><br></p>';
 function closePopover(){document.querySelector('.rich-popover')?.remove()}
 function tablePicker(editor,button){
  closePopover();const max=8,pop=document.createElement('div');pop.className='rich-popover';pop.setAttribute('role','dialog');pop.setAttribute('aria-label','Pilih ukuran tabel');
  pop.innerHTML=`<div class="rich-grid">${Array.from({length:max*max},(_,i)=>`<button type="button" data-r="${Math.floor(i/max)+1}" data-c="${i%max+1}" aria-label="${Math.floor(i/max)+1} baris × ${i%max+1} kolom"></button>`).join('')}</div><div class="rich-grid-label">Arahkan lalu klik · baris pertama jadi judul</div>`;
  const label=pop.querySelector('.rich-grid-label'),cells=[...pop.querySelectorAll('button')];
  const mark=(r,c)=>{cells.forEach(b=>b.classList.toggle('on',+b.dataset.r<=r&&+b.dataset.c<=c));label.textContent=`${r} baris × ${c} kolom`};
  pop.addEventListener('mouseover',e=>{const b=e.target.closest('button');if(b)mark(+b.dataset.r,+b.dataset.c)});
  pop.addEventListener('focusin',e=>{const b=e.target.closest('button');if(b)mark(+b.dataset.r,+b.dataset.c)});
  pop.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;e.preventDefault();e.stopPropagation();closePopover();restore(editor);document.execCommand('insertHTML',false,tableHTML(+b.dataset.r,+b.dataset.c));changed(editor)});
  pop.addEventListener('keydown',e=>{if(e.key==='Escape'){closePopover();button.focus()}});
  // Fixed on <body> so toolbars, labels and scroll containers never cover it.
  const rect=button.getBoundingClientRect();pop.style.position='fixed';pop.style.left=Math.min(rect.left,innerWidth-200)+'px';pop.style.top=(rect.bottom+4)+'px';
  document.body.append(pop);mark(3,3);cells[2*max+2].focus();
  addEventListener('scroll',closePopover,{once:true,capture:true});
  setTimeout(()=>document.addEventListener('pointerdown',function off(ev){if(!pop.contains(ev.target)&&ev.target!==button){closePopover();document.removeEventListener('pointerdown',off)}}),0);
 }
 function tableTool(editor,cmd){
  restore(editor);const cell=activeElement(editor)?.closest('td,th');if(!cell){alert('Klik dulu salah satu sel tabel.');return}
  const row=cell.parentElement,table=cell.closest('table'),rows=[...table.rows],col=cell.cellIndex;
  if(cmd==='rowAdd'){const tr=document.createElement('tr');[...row.cells].forEach(()=>{const td=document.createElement('td');td.append(document.createElement('br'));tr.append(td)});row.after(tr);placeCaret(tr.cells[Math.min(col,tr.cells.length-1)])}
  if(cmd==='colAdd')rows.forEach((r,i)=>{const ref=r.cells[Math.min(col,r.cells.length-1)],c=document.createElement(ref?.tagName==='TH'?'th':'td');if(c.tagName==='TH')c.textContent='Judul';else c.append(document.createElement('br'));ref?ref.after(c):r.append(c)});
  if(cmd==='rowDel'){if(rows.length<2){alert('Tabel minimal 1 baris. Gunakan "Hapus tabel".');return}const next=row.nextElementSibling||row.previousElementSibling;row.remove();placeCaret(next.cells[Math.min(col,next.cells.length-1)])}
  if(cmd==='colDel'){if(row.cells.length<2){alert('Tabel minimal 1 kolom. Gunakan "Hapus tabel".');return}rows.forEach(r=>r.cells[col]?.remove())}
  if(cmd==='headToggle'){const first=rows[0],toTh=[...first.cells].some(c=>c.tagName==='TD');[...first.cells].forEach(c=>{const n=document.createElement(toTh?'th':'td');while(c.firstChild)n.append(c.firstChild);c.replaceWith(n)})}
  if(cmd==='tableDel'){if(!confirm('Hapus seluruh tabel ini?'))return;const p=document.createElement('p');p.append(document.createElement('br'));table.replaceWith(p);placeCaret(p)}
  changed(editor);
 }
 document.addEventListener('selectionchange',()=>{const node=getSelection()?.anchorNode,el=node?.nodeType===1?node:node?.parentElement,editor=el?.closest('[data-rich-editor]');if(!editor)return;editor.closest('[data-rich-field]')?.classList.toggle('rich-in-table',Boolean(el.closest('td,th')))});
 /* ---------- Dialogs: formula and chart with live preview ---------- */
 function dialog(title,bodyHTML,{submitLabel='Sisipkan',onOpen,onSubmit}){
  closePopover();document.querySelector('.tv-dialog-backdrop')?.remove();
  const back=document.createElement('div');back.className='tv-dialog-backdrop';
  back.innerHTML=`<section class="tv-dialog" role="dialog" aria-modal="true" aria-labelledby="tv-dialog-title"><header><h3 id="tv-dialog-title">${esc(title)}</h3><button type="button" class="tv-dialog-x" data-close aria-label="Tutup">✕</button></header><div class="tv-dialog-body">${bodyHTML}</div><footer><span class="tv-dialog-err" role="alert"></span><button type="button" class="btn" data-close>Batal</button><button type="button" class="btn primary" data-submit>${esc(submitLabel)}</button></footer></section>`;
  const opener=document.activeElement,close=()=>{back.remove();opener?.focus?.()};
  back.addEventListener('click',e=>{if(e.target===back||e.target.closest('[data-close]'))close();if(e.target.closest('[data-submit]')){const err=onSubmit(back);if(err)back.querySelector('.tv-dialog-err').textContent=err;else close()}});
  back.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();close()}});
  document.body.append(back);onOpen?.(back);back.querySelector('textarea,input')?.focus();
  return back;
 }
 /* Formula palette: categories of symbols + ready-made formulas (rendered as previews). */
 const TEX_GROUPS={
  'Dasar':[['a + b','a+b'],['a − b','a-b'],['×','\\times'],['÷','\\div'],['±','\\pm'],['·','\\cdot'],['Pecahan','\\frac{a}{b}'],['( )','\\left( x \\right)'],['| |','\\left| x \\right|'],['%','\\%'],['…','\\ldots']],
  'Pangkat & akar':[['x²','x^{2}'],['xⁿ','x^{n}'],['xᵢ','x_{i}'],['√x','\\sqrt{x}'],['ⁿ√x','\\sqrt[n]{x}'],['eˣ','e^{x}'],['log','\\log_{a} b'],['ln','\\ln x'],['10ⁿ','10^{n}']],
  'Kalkulus':[['Limit','\\lim_{x \\to 0} f(x)'],['Turunan','\\frac{d}{dx} f(x)'],['Turunan parsial','\\frac{\\partial f}{\\partial x}'],['Integral','\\int f(x)\\,dx'],['Integral tentu','\\int_{a}^{b} f(x)\\,dx'],['Σ','\\sum_{i=1}^{n} x_i'],['Π','\\prod_{i=1}^{n} x_i'],['∞','\\infty'],['Δ','\\Delta x']],
  'Statistik & peluang':[['Rata-rata','\\bar{x}'],['Σx/n','\\frac{\\sum x_i}{n}'],['σ','\\sigma'],['σ²','\\sigma^{2}'],['P(A)','P(A)'],['P(A|B)','P(A \\mid B)'],['Kombinasi','\\binom{n}{k}'],['n!','n!'],['≈','\\approx']],
  'Matriks':[['Matriks 2×2','\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}'],['Matriks 3×3','\\begin{pmatrix} a & b & c \\\\ d & e & f \\\\ g & h & i \\end{pmatrix}'],['Determinan','\\begin{vmatrix} a & b \\\\ c & d \\end{vmatrix}'],['Vektor','\\vec{v}'],['Sistem persamaan','\\begin{cases} x + y = 5 \\\\ x - y = 1 \\end{cases}']],
  'Huruf Yunani':[['α','\\alpha'],['β','\\beta'],['γ','\\gamma'],['δ','\\delta'],['θ','\\theta'],['λ','\\lambda'],['μ','\\mu'],['π','\\pi'],['ρ','\\rho'],['σ','\\sigma'],['φ','\\varphi'],['ω','\\omega'],['Ω','\\Omega']],
  'Relasi & logika':[['=','='],['≠','\\ne'],['<','<'],['>','>'],['≤','\\le'],['≥','\\ge'],['≈','\\approx'],['∝','\\propto'],['∧','\\land'],['∨','\\lor'],['¬','\\neg'],['⇒','\\Rightarrow'],['⇔','\\Leftrightarrow'],['∀','\\forall'],['∃','\\exists']],
  'Himpunan':[['∈','\\in'],['∉','\\notin'],['⊂','\\subset'],['⊆','\\subseteq'],['∪','\\cup'],['∩','\\cap'],['∅','\\emptyset'],['ℕ','\\mathbb{N}'],['ℤ','\\mathbb{Z}'],['ℝ','\\mathbb{R}']],
  'Panah & satuan':[['→','\\rightarrow'],['←','\\leftarrow'],['↔','\\leftrightarrow'],['°','^{\\circ}'],['°C','^{\\circ}\\text{C}'],['Teks','\\text{teks}'],['m/s','\\text{m/s}'],['Ω','\\Omega']]
 };
 const TEX_TEMPLATES=[['Rumus ABC','x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}'],['Pythagoras','c^2 = a^2 + b^2'],['Luas lingkaran','L = \\pi r^2'],['Keliling lingkaran','K = 2 \\pi r'],['Rata-rata','\\bar{x} = \\frac{1}{n}\\sum_{i=1}^{n} x_i'],['Simpangan baku','\\sigma = \\sqrt{\\frac{\\sum (x_i - \\bar{x})^2}{n}}'],['Peluang','P(A) = \\frac{n(A)}{n(S)}'],['Persentase','\\% = \\frac{\\text{bagian}}{\\text{total}} \\times 100\\%'],['Bunga majemuk','M = P\\left(1 + \\frac{r}{n}\\right)^{nt}'],['Kecepatan','v = \\frac{s}{t}'],['Hukum Ohm','V = I \\times R'],['Energi','E = mc^2'],['Gradien','m = \\frac{y_2 - y_1}{x_2 - x_1}'],['Persamaan garis','y = mx + c'],['Deret aritmetika','S_n = \\frac{n}{2}(2a + (n-1)b)'],['Deret geometri','S_n = \\frac{a(r^n - 1)}{r - 1}'],['Logaritma','\\log_a b = \\frac{\\log b}{\\log a}'],['Skor risiko','\\text{Risiko} = \\text{Kemungkinan} \\times \\text{Dampak}'],['Entropi password','E = L \\times \\log_2 R'],['Throughput','T = \\frac{\\text{data}}{\\text{waktu}}']];
 function formulaDialog(editor,target){
  const tex=target?.dataset.tex||'',block=target?.dataset.display==='block',large=target?.dataset.size==='large',V=window.TramaVisuals;
  const groups=Object.keys(TEX_GROUPS);
  dialog(target?'Edit rumus':'Rumus matematika',`<p class="tv-dialog-hint">Pilih rumus siap pakai atau klik simbol untuk menyusun rumus. Bisa juga ketik langsung (format LaTeX). Pratinjau langsung tampil.</p>
   <div class="tv-dialog-label">Rumus siap pakai</div>
   <div class="tv-templates">${TEX_TEMPLATES.map(([name,t])=>`<button type="button" data-tex="${esc(t)}" title="${esc(name)}"><small>${esc(name)}</small>${V.mathMarkup(t)}</button>`).join('')}</div>
   <div class="tv-dialog-label">Simbol</div>
   <div class="tv-tabs" role="tablist">${groups.map((g,i)=>`<button type="button" role="tab" aria-selected="${i===0}" data-group="${esc(g)}">${esc(g)}</button>`).join('')}</div>
   <div class="tv-quick" id="tv-symbols"></div>
   <label class="tv-dialog-label" for="tv-tex">Rumus</label><textarea id="tv-tex" class="inp mono" rows="3" spellcheck="false" placeholder="Contoh: x = \\frac{-b \\pm \\sqrt{b^2-4ac}}{2a}">${esc(tex)}</textarea>
   <div class="tv-row"><label class="toggle"><input type="checkbox" id="tv-block" ${block||!target?'checked':''}> Baris sendiri (rata tengah)</label><label class="toggle"><input type="checkbox" id="tv-large" ${large?'checked':''}> Ukuran besar</label></div>
   <div class="tv-dialog-label">Pratinjau</div><div class="tv-preview" id="tv-tex-preview" aria-live="polite"></div>`,{
   submitLabel:target?'Simpan rumus':'Sisipkan rumus',
   onOpen(root){const area=root.querySelector('#tv-tex'),box=root.querySelector('#tv-block'),big=root.querySelector('#tv-large'),out=root.querySelector('#tv-tex-preview'),sym=root.querySelector('#tv-symbols');
    const preview=()=>{const value=area.value.trim();if(!value){out.innerHTML='<span class="muted">Belum ada rumus.</span>';return}out.innerHTML=V.mathMarkup(value,box.checked,big.checked?'large':'');V.render(out)};
    const showGroup=g=>{sym.innerHTML=TEX_GROUPS[g].map(([l,t])=>`<button type="button" data-tex="${esc(t)}" title="${esc(t)}">${esc(l)}</button>`).join('');root.querySelectorAll('.tv-tabs [data-group]').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.group===g)))};
    const insert=t=>{const s=area.selectionStart;area.setRangeText(t,s,area.selectionEnd,'end');area.focus();preview()};
    root.querySelector('.tv-tabs').addEventListener('click',e=>{const b=e.target.closest('[data-group]');if(b)showGroup(b.dataset.group)});
    sym.addEventListener('click',e=>{const b=e.target.closest('[data-tex]');if(b)insert(b.dataset.tex)});
    root.querySelector('.tv-templates').addEventListener('click',e=>{const b=e.target.closest('[data-tex]');if(!b)return;area.value=b.dataset.tex;area.focus();preview()});
    area.addEventListener('input',preview);box.addEventListener('change',preview);big.addEventListener('change',preview);showGroup(groups[0]);preview();V.render(root.querySelector('.tv-templates'))},
   onSubmit(root){const value=root.querySelector('#tv-tex').value.trim(),isBlock=root.querySelector('#tv-block').checked,size=root.querySelector('#tv-large').checked?'large':'';if(!value)return'Tulis atau pilih rumus terlebih dahulu.';
    const markup=V.mathMarkup(value,isBlock,size);
    if(target){target.outerHTML=markup}else{restore(editor);document.execCommand('insertHTML',false,isBlock?`<p>${markup}</p><p><br></p>`:markup+'&nbsp;')}
    changed(editor)}});
 }
 // Spreadsheet-like data grid for charts: first row = series names, first column = labels.
 function gridHTML(grid){
  return `<div class="tv-sheet-wrap"><table class="tv-sheet"><tbody>${grid.map((row,r)=>`<tr>${row.map((v,c)=>`<td class="${r===0?'head':c===0?'label':''}"><input data-r="${r}" data-c="${c}" value="${esc(v)}" aria-label="${r===0?(c===0?'Judul kolom label':'Nama seri '+c):(c===0?'Label baris '+r:'Nilai baris '+r+' kolom '+c)}" ${r>0&&c>0?'inputmode="decimal"':''}></td>`).join('')}</tr>`).join('')}</tbody></table></div>
   <div class="tv-sheet-tools"><button type="button" class="btn" data-sheet="row+">+ Baris</button><button type="button" class="btn" data-sheet="col+">+ Kolom (seri)</button><button type="button" class="btn" data-sheet="row-">− Baris</button><button type="button" class="btn" data-sheet="col-">− Kolom</button><span class="tv-dialog-hint">Enter = sel bawah · Ctrl+V dari Excel</span></div>`;
 }
 const CHART_TYPES=[['bar','📊','Batang'],['hbar','📶','Batang horizontal'],['stacked','🧱','Bertumpuk'],['line','📈','Garis'],['area','⛰️','Area'],['pie','◔','Lingkaran'],['donut','🍩','Donat']];
 const CHART_SAMPLES={
  'Penjualan bulanan':{type:'bar',grid:[['Bulan','Penjualan','Target'],['Jan','12','15'],['Feb','18','15'],['Mar','9','15'],['Apr','21','15']]},
  'Komposisi (persen)':{type:'donut',unit:'%',grid:[['Kategori','Persen'],['Phishing','45'],['Malware','30'],['Password lemah','15'],['Lainnya','10']]},
  'Tren mingguan':{type:'line',grid:[['Minggu','Login gagal'],['M1','8'],['M2','14'],['M3','6'],['M4','19'],['M5','11']]},
  'Nilai per kelas':{type:'hbar',grid:[['Kelas','Rata-rata'],['Kelas A','78'],['Kelas B','85'],['Kelas C','69']]}
 };
 function chartDialog(editor,target){
  const V=window.TramaVisuals,spec=target?V.parseSpec(target.dataset.chart):null;
  let grid=spec?[['Label',...spec.series.map(s=>s.name)],...spec.labels.map((l,i)=>[l,...spec.series.map(s=>String(s.values[i]))])]:CHART_SAMPLES['Penjualan bulanan'].grid.map(r=>[...r]);
  dialog(target?'Edit grafik':'Grafik',`<p class="tv-dialog-hint">Pilih jenis grafik, isi data seperti di Excel, lalu atur tampilannya. Pratinjau langsung berubah.</p>
   <div class="tv-dialog-label">Jenis grafik</div>
   <div class="tv-chart-types" role="radiogroup" aria-label="Jenis grafik">${CHART_TYPES.map(([v,icon,l])=>`<label><input type="radio" name="tv-ctype" value="${v}" ${(spec?.type||'bar')===v?'checked':''}> <span aria-hidden="true">${icon}</span> ${l}</label>`).join('')}</div>
   <div class="tv-two"><div><label class="tv-dialog-label" for="tv-ctitle">Judul grafik</label><input id="tv-ctitle" class="inp" value="${esc(spec?.title||'')}" placeholder="Contoh: Insiden per bulan"></div>
   <div><label class="tv-dialog-label" for="tv-csample">Contoh data</label><select id="tv-csample" class="inp"><option value="">— pilih contoh —</option>${Object.keys(CHART_SAMPLES).map(k=>`<option>${esc(k)}</option>`).join('')}</select></div></div>
   <div class="tv-dialog-label">Data</div><div id="tv-sheet">${gridHTML(grid)}</div>
   <details class="tv-options" open><summary>Tampilan</summary><div class="tv-three">
    <div><label class="tv-dialog-label" for="tv-cx">Label sumbu X</label><input id="tv-cx" class="inp" value="${esc(spec?.xLabel||'')}" placeholder="Bulan"></div>
    <div><label class="tv-dialog-label" for="tv-cy">Label sumbu Y</label><input id="tv-cy" class="inp" value="${esc(spec?.yLabel||'')}" placeholder="Jumlah"></div>
    <div><label class="tv-dialog-label" for="tv-cunit">Satuan</label><select id="tv-cunit" class="inp">${['','%','Rp',' orang',' kasus',' jam',' GB'].map(u=>`<option value="${esc(u)}" ${(spec?.unit||'')===u?'selected':''}>${u?esc(u.trim()):'Tanpa satuan'}</option>`).join('')}</select></div></div>
    <div class="tv-row"><label class="toggle"><input type="checkbox" id="tv-cvals" ${spec?.showValues?'checked':''}> Tampilkan angka di grafik</label></div>
    <label class="tv-dialog-label" for="tv-ccap">Keterangan di bawah grafik</label><input id="tv-ccap" class="inp" value="${esc(spec?.caption||'')}" placeholder="Sumber: data simulasi"></details>
   <div class="tv-dialog-label">Pratinjau</div><div class="tv-preview" id="tv-chart-preview" aria-live="polite"></div>`,{
   submitLabel:target?'Simpan grafik':'Sisipkan grafik',
   onOpen(root){
    const sheet=root.querySelector('#tv-sheet'),out=root.querySelector('#tv-chart-preview'),val=id=>root.querySelector(id).value;
    const num=v=>Number(String(v||'').replace(/\s/g,'').replace(/[^\d,.-]/g,'').replace(',','.'))||0;
    const read=()=>({type:root.querySelector('[name="tv-ctype"]:checked').value,title:val('#tv-ctitle').trim(),caption:val('#tv-ccap').trim(),xLabel:val('#tv-cx').trim(),yLabel:val('#tv-cy').trim(),unit:val('#tv-cunit'),showValues:root.querySelector('#tv-cvals').checked,
     labels:grid.slice(1).map(r=>r[0]),series:grid[0].slice(1).map((name,c)=>({name,values:grid.slice(1).map(r=>num(r[c+1]))}))});
    const preview=()=>{const s=read();out.innerHTML=s.series.length&&s.labels.length?V.chartSVG(s):'<span class="muted">Isi minimal 1 seri dan 1 baris data.</span>'};
    const redraw=focus=>{sheet.innerHTML=gridHTML(grid);preview();if(focus)sheet.querySelector(`input[data-r="${focus[0]}"][data-c="${focus[1]}"]`)?.focus()};
    sheet.addEventListener('input',e=>{const i=e.target;if(i.dataset.r!==undefined){grid[+i.dataset.r][+i.dataset.c]=i.value;preview()}});
    sheet.addEventListener('keydown',e=>{const i=e.target;if(i.dataset.r===undefined||e.key!=='Enter')return;e.preventDefault();const r=+i.dataset.r+1,c=+i.dataset.c;if(r>=grid.length){grid.push(grid[0].map(()=>''));redraw([r,c])}else sheet.querySelector(`input[data-r="${r}"][data-c="${c}"]`)?.focus()});
    sheet.addEventListener('paste',e=>{const i=e.target,text=e.clipboardData.getData('text/plain');if(i.dataset.r===undefined||!/[\t\n]/.test(text.trim()))return;e.preventDefault();
     const r0=+i.dataset.r,c0=+i.dataset.c;text.replace(/\r/g,'').split('\n').filter(l=>l.length).forEach((line,k)=>{line.split('\t').forEach((v,j)=>{while(grid.length<=r0+k)grid.push(grid[0].map(()=>''));while(grid[0].length<=c0+j)grid.forEach(row=>row.push(''));grid[r0+k][c0+j]=v.trim()})});redraw([r0,c0])});
    sheet.addEventListener('click',e=>{const b=e.target.closest('[data-sheet]');if(!b)return;const op=b.dataset.sheet;
     if(op==='row+')grid.push(grid[0].map(()=>''));if(op==='col+')grid.forEach((row,r)=>row.push(r===0?'Seri '+row.length:''));
     if(op==='row-'&&grid.length>2)grid.pop();if(op==='col-'&&grid[0].length>2)grid.forEach(row=>row.pop());redraw()});
    root.querySelector('#tv-csample').addEventListener('change',e=>{const sample=CHART_SAMPLES[e.target.value];if(!sample)return;grid=sample.grid.map(r=>[...r]);root.querySelector(`[name="tv-ctype"][value="${sample.type}"]`).checked=true;root.querySelector('#tv-cunit').value=sample.unit||'';if(!val('#tv-ctitle'))root.querySelector('#tv-ctitle').value=e.target.value;redraw()});
    root.addEventListener('change',preview);root.addEventListener('input',e=>{if(!e.target.closest('#tv-sheet'))preview()});preview();root._read=read},
   onSubmit(root){const s=root._read();if(!s.labels.length||!s.series.length)return'Isi minimal judul kolom dan satu baris data.';
    const markup=window.TramaVisuals.chartMarkup(s);if(target){target.outerHTML=markup}else{restore(editor);document.execCommand('insertHTML',false,markup+'<p><br></p>')}changed(editor)}});
 }
 /* Video inside text: upload MP4/WebM or a YouTube/Vimeo link, placed exactly where the caret is. */
 function videoDialog(editor,target){
  const V=window.TramaVisuals,src=target?.dataset.src||'',caption=target?.querySelector('figcaption')?.textContent||'';
  dialog(target?'Edit video':'Video di dalam teks',`<p class="tv-dialog-hint">Video tampil tepat di posisi kursor, di antara teks di atas dan di bawahnya.</p>
   <div class="tv-chart-types" role="radiogroup" aria-label="Sumber video"><label><input type="radio" name="tv-vsrc" value="upload" ${src&&!/^https?:/i.test(src)?'checked':''}> ⬆️ Unggah file</label><label><input type="radio" name="tv-vsrc" value="link" ${!src||/^https?:/i.test(src)?'checked':''}> 🔗 Tautan YouTube / Vimeo / MP4</label></div>
   <div id="tv-vupload" class="tv-drop"><input type="file" id="tv-vfile" accept="video/mp4,video/webm,video/quicktime" aria-label="Pilih file video"><span>MP4, WebM, atau MOV · maksimal 20 MB. Untuk video panjang gunakan tautan YouTube.</span><span id="tv-vstatus" class="tv-dialog-hint" aria-live="polite"></span></div>
   <div id="tv-vlink"><label class="tv-dialog-label" for="tv-vurl">Tautan video</label><input id="tv-vurl" class="inp" type="url" inputmode="url" value="${esc(/^https?:/i.test(src)?src:'')}" placeholder="https://youtu.be/…"></div>
   <label class="tv-dialog-label" for="tv-vcap">Keterangan (opsional)</label><input id="tv-vcap" class="inp" value="${esc(caption)}" placeholder="Contoh: Demo membaca Event Viewer">
   <div class="tv-dialog-label">Pratinjau</div><div class="tv-preview" id="tv-vpreview" aria-live="polite"></div>`,{
   submitLabel:target?'Simpan video':'Sisipkan video',
   onOpen(root){
    let uploaded=src&&!/^https?:/i.test(src)?src:'';
    const mode=()=>root.querySelector('[name="tv-vsrc"]:checked').value,url=()=>mode()==='upload'?uploaded:root.querySelector('#tv-vurl').value.trim(),out=root.querySelector('#tv-vpreview'),status=root.querySelector('#tv-vstatus');
    const preview=()=>{root.querySelector('#tv-vupload').hidden=mode()!=='upload';root.querySelector('#tv-vlink').hidden=mode()==='upload';const u=url();
     if(!u){out.innerHTML='<span class="muted">Belum ada video.</span>';return}if(!V.videoEmbed(u)){out.innerHTML='<span class="muted">Tautan belum dikenali. Gunakan YouTube, Vimeo, atau file MP4/WebM.</span>';return}
     out.innerHTML=V.videoMarkup(u,root.querySelector('#tv-vcap').value.trim());V.render(out)};
    root.querySelector('#tv-vfile').addEventListener('change',async e=>{const file=e.target.files[0];if(!file)return;if(file.size>20*1024*1024){status.textContent='File lebih dari 20 MB. Gunakan tautan YouTube.';return}
     status.textContent='Mengunggah '+file.name+'…';try{const asset=await new Promise((resolve,reject)=>document.dispatchEvent(new CustomEvent('tramaverse-rich-upload',{detail:{editor,file,resolve,reject}})));uploaded=asset.url;status.textContent='✓ Terunggah: '+file.name;preview()}catch(error){status.textContent=error.message||'Video belum dapat diunggah.'}});
    root.addEventListener('input',preview);root.addEventListener('change',e=>{if(e.target.id!=='tv-vfile')preview()});preview();root._url=url},
   onSubmit(root){const u=root._url();if(!u)return'Unggah video atau isi tautan terlebih dahulu.';if(!V.videoEmbed(u))return'Tautan video belum dikenali.';
    const markup=V.videoMarkup(u,root.querySelector('#tv-vcap').value.trim());if(target){target.outerHTML=markup}else{restore(editor);document.execCommand('insertHTML',false,markup+'<p><br></p>')}changed(editor)}});
 }
 function insertCallout(editor,kind){
  const label={info:'Info',tips:'Tips',warning:'Peringatan',important:'Penting'}[kind];if(!label)return;
  restore(editor);const selected=getSelection()?.toString().trim();
  document.execCommand('insertHTML',false,`<div class="tv-callout tv-callout-${kind}"><p><b>${label}:</b> ${esc(selected||'Tulis catatan di sini.')}</p></div><p><br></p>`);changed(editor);
 }
 // Double-click a formula or chart inside the editor to edit it.
 document.addEventListener('dblclick',e=>{const editor=e.target.closest?.('[data-rich-editor]');if(!editor)return;const math=e.target.closest('.tv-math'),chart=e.target.closest('.tv-chart'),video=e.target.closest('.tv-video');if(math){e.preventDefault();formulaDialog(editor,math)}else if(chart){e.preventDefault();chartDialog(editor,chart)}else if(video){e.preventDefault();videoDialog(editor,video)}});
 /* ---------- Render formulas/charts wherever they appear in the Studio ---------- */
 let visualsQueued=false;
 function scheduleVisuals(){if(visualsQueued||!window.TramaVisuals)return;visualsQueued=true;requestAnimationFrame(()=>{visualsQueued=false;
  const pending=document.querySelectorAll('.tv-math[data-tex]:not([data-tv-rendered]),.tv-chart[data-chart]:not(:has(> .tv-chart-svg)),.tv-video[data-src]:not(.rendered)');
  const roots=new Set([...pending].map(el=>el.closest('[data-rich-editor]')||el.parentElement));roots.forEach(root=>window.TramaVisuals.render(root,{editable:root.matches?.('[data-rich-editor]')||Boolean(root.closest?.('[data-rich-editor]'))}))})}
 new MutationObserver(scheduleVisuals).observe(document.documentElement,{childList:true,subtree:true});
 window.TramaRichEditor={render,html,clean,serialize};
})();
