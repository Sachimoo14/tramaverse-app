/* Only integration behavior is added; the supplied export remains the artboard. */
(() => {
  const canvas = document.querySelector('.landing');
  const viewport = document.createElement('main');
  viewport.className = 'artboard-viewport';
  canvas.before(viewport);
  viewport.append(canvas);
  const heroBleed = document.createElement('div');
  heroBleed.className = 'hero-bleed';
  const headerBleed = document.createElement('div');
  headerBleed.className = 'header-bleed';
  if (new URLSearchParams(location.search).get('externalNav') === '1') headerBleed.style.display = 'none';
  viewport.prepend(heroBleed,headerBleed);
  const edgeNodes = [...canvas.querySelectorAll('.analist-1,.roket-1,.rocket-small,.ellipse-128')];
  const originalEdgeLeft = new Map();
  let base = '/lms/courses';
  function fragment(x, y, width, height) {
    const node = document.createElement('div');
    node.className = 'reference-fragment';
    Object.assign(node.style, { left: `${x}px`, top: `${y}px`, width: `${width}px`, height: `${height}px`, backgroundPosition: `${-x}px ${-y}px` });
    canvas.append(node);
  }
  // Empty SVGs in the supplied ZIP are filled from the user's reference,
  // without inventing replacement artwork. Replace these fragments when originals arrive.
  // The first banner is now live text and the supplied Tara artwork.
  document.querySelector('.tramaverse').style.visibility = 'hidden';
  const empty = ['group-4520.svg', 'group-4870.svg', 'group-4860.svg', 'group-4770.svg', 'mask-group0.svg', 'mask-group1.svg', 'mask-group2.svg', 'mask-group3.svg', 'mask-group4.svg', 'mask-group5.svg', 'mask-group6.svg', 'group-570.svg', 'rectangle-1070.svg'];
  for (const img of canvas.querySelectorAll('img')) {
    if (!empty.includes(img.getAttribute('src'))) continue;
    const rect = img.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0 && !img.classList.contains('group-452')) {
      fragment(rect.x, rect.y, rect.width, rect.height);
    }
    img.hidden = true;
  }
  // Side decoration removed at the user's request.
  // Side decoration removed at the user's request.
  // Side decoration removed at the user's request.
  // Give the feature rows breathing room while preserving each original
  // illustration and the relative positions of its exported elements.
  for (const node of canvas.querySelectorAll('*')) {
    if (node.offsetParent !== canvas || getComputedStyle(node).position !== 'absolute') continue;
    const top = parseFloat(getComputedStyle(node).top);
    if (top >= 9000 && node.classList.contains('reference-fragment')) node.style.top = `${top + 220}px`;
    if (top >= 6480 && top < 9000) {
      node.style.top = `${top + (top >= 7900 ? 220 : top >= 7100 ? 180 : 100)}px`;
    }
  }
  function link(x, y, width, height, label, target) {
    const a = document.createElement('a');
    a.className = 'action-overlay';
    a.setAttribute('aria-label', label);
    a.href = target;
    a.target = '_top';
    Object.assign(a.style, { left: `${x}px`, top: `${y}px`, width: `${width}px`, height: `${height}px` });
    canvas.append(a);
    return a;
  }
  const catalogLinks = [];
  const catalog = (x,y,w,h,label,category) => {
    const a = link(x,y,w,h,label,base+'?catalog=1');
    catalogLinks.push({ a, category });
  };
  // One menu definition supplies both navigation areas.
  const menu = [
    { label: 'Home', href: '#home', x: 620, width: 110 },
    { label: 'Courses', text:'Other Courses', href: base+'?catalog=1', x: 755, width: 155, catalog: true },
    { label: 'Roadmap', href: '#features', x: 950, width: 150 },
    { label: 'Blog', text: 'Artikel & Event', href: '/lms/news-events', x: 1110, width: 110 },
  ];
  link(115, 25, 235, 80, 'Home', '#home');
  for (const item of menu) {
    const top = link(item.x,30,item.width,70,item.text||item.label,item.href);
    top.classList.add('top-menu-link');
    top.textContent = item.text||item.label;
    top.dataset.menu = item.label;
    const foot = document.querySelector('[data-menu="'+item.label+'"]');
    foot.href = item.href;
    if (item.catalog) catalogLinks.push({a: top}, {a: foot});
  }
  const reveals = [];
  for (const node of canvas.querySelectorAll('*')) {
    if (node.offsetParent !== canvas || getComputedStyle(node).position !== 'absolute' || node.tagName === 'A') continue;
    const top = parseFloat(getComputedStyle(node).top);
    if (top >= 1117 && top < 9220) reveals.push(node);
  }
  reveals.push(...canvas.querySelectorAll('.home-faq,.home-footer-grid,.footer-mascots,.footer-decoration,.footer-books,.footer-cap'));
  for (const node of reveals) node.classList.add('section-reveal');
  // Keep edge illustrations within the artboard without replacing their assets.
  for (const node of canvas.querySelectorAll('.analist-1,.roket-1')) {
    const rect = node.getBoundingClientRect();
    const delta = rect.left < 12 ? 12 - rect.left : rect.right > 1908 ? 1908 - rect.right : 0;
    if (delta) { node.style.left = (node.offsetLeft + delta)+'px'; node.style.right = 'auto'; }
  }
  function visibleSection(top, bottom) {
    const scale = Math.min(document.documentElement.clientWidth,1320) / 1920;
    const focus = (top - (typeof heroOffset === "number" ? heroOffset : 0)) / scale + 350;
    const active = focus >= 9220 ? null : focus >= 8160 ? 'Blog' : focus >= 5600 ? 'Roadmap' : focus >= 3500 ? 'About Us' : focus >= 2400 ? 'Courses' : 'Home';
    for (const node of viewport.querySelectorAll('[data-menu]')) {
      if (node.dataset.menu === active) node.setAttribute('aria-current','location');
      else node.removeAttribute('aria-current');
    }
    for (const node of reveals) {
      const rect = node.getBoundingClientRect();
      const viewTop = rect.top + window.scrollY;
      if (viewTop < bottom - 24 && viewTop + rect.height > top) node.classList.add('is-revealed');
    }
  }
  link(1438,32,160,64,'Login','/login');
  link(1623,32,160,64,'Sign Up','/login#signup');
  const headerLinks = [...canvas.querySelectorAll('.top-menu-link,.action-overlay[aria-label="Login"],.action-overlay[aria-label="Sign Up"]')];
  const headerPositions = new Map(headerLinks.map(node=>[node,{x:parseFloat(node.style.left),y:parseFloat(node.style.top),width:parseFloat(node.style.width),height:parseFloat(node.style.height)}]));
  for (const node of headerLinks) {
    if (!node.classList.contains('top-menu-link')) {
      node.textContent = node.getAttribute('aria-label');
      node.classList.add('header-account');
    }
    headerBleed.append(node);
  }
  const headerLogo = document.createElement('a');
  headerLogo.href = '#home';
  headerLogo.setAttribute('aria-label','TRAMAVERSE Home');
  headerLogo.innerHTML = '<img src="tramaverse0.png" alt="TRAMAVERSE">';
  headerBleed.append(headerLogo);
  link(105,847,285,84,'Mulai Belajar Gratis','/login#signup');
  catalog(416,847,285,84,'Jelajahi Kursus');
  catalog(975,845,200,50,'Lihat Kursus');
  catalog(152,3188,272,64,'Lihat Semua Course');
  catalog(330,2140,190,80,'Lihat Cyber Security','Cyber Security');
  catalog(840,2140,190,80,'Lihat Data Analist','Data Analist');
  catalog(1350,2140,190,80,'Lihat AI & Automation','AI & Automation');
  for (const [id, top] of [['home',0],['features',5600],['community',8160],['benefits',3500]]) {
    const marker = document.createElement('span');
    marker.id = id;
    Object.assign(marker.style,{position:'absolute',top:`${top}px`});
    canvas.append(marker);
  }
  // Hash targets live inside the iframe. Scroll its parent container rather
  // than navigating the outer app to a hash that does not exist there.
  viewport.addEventListener('click', (event) => {
    const signup = event.target.closest('a[href="/login#signup"]');
    if (signup) {
      event.preventDefault();
      if (parent !== window) parent.postMessage({type:'tramaverse:signup'},location.origin);
      else location.href = base+'?signup=1';
      return;
    }
    const login = event.target.closest('a[href="/login"]');
    if (login) {
      event.preventDefault();
      if (parent !== window) parent.postMessage({type:'tramaverse:login'},location.origin);
      else location.href = base+'?login=1';
      return;
    }
    const a = event.target.closest('a[href^="#"]');
    if (!a) return;
    const target = document.getElementById(a.getAttribute('href').slice(1));
    if (!target) return;
    event.preventDefault();
    const top = target.id === "home" ? 0 : target.offsetTop * Math.min(document.documentElement.clientWidth,1320) / 1920 + heroOffset;
    if (parent !== window) parent.postMessage({type:'tramaverse:scroll',top},location.origin);
    else window.scrollTo({top,behavior:'smooth'});
  });
  const hero = document.createElement('section');
  hero.className = 'tara-hero';hero.setAttribute('aria-labelledby','tara-hero-heading');
  hero.innerHTML = '<div class="tara-hero-design"><h1 id="tara-hero-heading">Kembangkan Skill Baru,<br>Tingkatkan Peluang Karier!</h1><p class="tara-hero-description">Kembangkan skill Anda bersama <strong>TRAMAVERSE</strong> melalui kursus online yang fleksibel, terstruktur, dan relevan dengan kebutuhan dunia kerja, untuk meningkatkan kompetensi dan membuka peluang karier yang lebih luas.</p><div class="tara-hero-actions"><a href="/login#signup">Mulai Belajar Gratis</a><a class="tara-explore" href="/lms/courses?catalog=1" target="_top">Jelajahi Kursus</a></div><div class="tara-glass"></div><img class="tara-hero-mascot" src="home-trami.png" alt="Trami, maskot TRAMAVERSE"><div class="tara-tip tara-tip-start"><span aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 5v15M12 5C8 2 3 3 3 3v15s5-1 9 2c4-3 9-2 9-2V3s-5-1-9 2Z"/></svg></span><div><strong>Belajar dari Nol</strong><small>Ramah untuk Pemula</small></div></div><div class="tara-tip tara-tip-upgrade"><span aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 14v-3a8 8 0 0 1 16 0v3M7 12H4v7h3zm10 0h3v7h-3zM20 19c0 3-5 3-7 3"/></svg></span><div><strong>Upgrade Skill</strong><small>Belajar Sesuai Targetmu</small></div></div></div>';
  viewport.append(hero);
  // Keep the original sections below the replaced first banner untouched.
  for(const node of [...canvas.children]){const top=parseFloat(getComputedStyle(node).top);if(getComputedStyle(node).position==='absolute'&&top<1117)node.style.visibility='hidden'}
  let heroOffset=0;
  const categoryScale = document.createElement('div');
  categoryScale.className = 'category-scale';
  canvas.querySelectorAll('.section-2,.group-239187,.action-overlay[aria-label="Lihat Cyber Security"],.action-overlay[aria-label="Lihat Data Analist"],.action-overlay[aria-label="Lihat AI & Automation"]').forEach(node=>node.remove());
  categoryScale.append(document.getElementById('home-category-template').content.cloneNode(true));
  canvas.append(categoryScale);
  const categorySection=categoryScale.querySelector('.home-category-reference');
  const categoryTrack=categorySection.querySelector(':scope > div');
  categoryTrack.classList.add('home-category-track');
  for(const card of categoryTrack.children){
    card.classList.add('home-category-card');
    card.firstElementChild.firstElementChild.remove();
    card.firstElementChild.querySelectorAll('span').forEach(badge=>badge.remove());
    card.firstElementChild.classList.add('home-category-art');
    card.classList.add(card.querySelector('h3').textContent==='Cyber Security'?'category-cyber':card.querySelector('h3').textContent==='Data Analyst'?'category-data':'category-ai');
    const body=card.lastElementChild;body.classList.add('home-category-body');
    body.querySelector(':scope > span').classList.add('home-category-path-chip');
    body.querySelector(':scope > div').classList.add('home-category-tags');
  }
  const controls=document.createElement('div');controls.className='home-category-controls';
  controls.innerHTML='<button type="button" aria-label="Kategori sebelumnya">&#8592;</button><span aria-live="polite">Kategori kelas</span><button type="button" aria-label="Kategori berikutnya">&#8594;</button>';
  categorySection.append(controls);
  let categorySliding=false;
  async function slideCategory(direction){
    if(categorySliding)return;categorySliding=true;
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const distance=categoryTrack.firstElementChild.offsetWidth+24;
    const cards=[...categoryTrack.children];
    if(direction<0){categoryTrack.prepend(categoryTrack.lastElementChild)}
    const animations=[...categoryTrack.children].map(card=>card.animate(direction>0?[{transform:'translateX(0)'},{transform:'translateX(-'+distance+'px)'}]:[{transform:'translateX(-'+distance+'px)'},{transform:'translateX(0)'}],{duration:reduced?0:360,easing:'cubic-bezier(.22,.7,.3,1)'}));
    await Promise.all(animations.map(a=>a.finished));
    if(direction>0)categoryTrack.append(cards[0]);
    categorySliding=false;
    controls.querySelector('span').textContent=categoryTrack.firstElementChild.querySelector('h3').textContent;
  }
  controls.firstElementChild.onclick=()=>slideCategory(-1);controls.lastElementChild.onclick=()=>slideCategory(1);
  categoryTrack.tabIndex=0;categoryTrack.setAttribute('aria-label','Kategori kelas, gunakan panah kiri atau kanan untuk menggeser');
  categoryTrack.addEventListener('keydown',event=>{if(event.key==='ArrowLeft'||event.key==='ArrowRight'){event.preventDefault();slideCategory(event.key==='ArrowRight'?1:-1)}});
  let categoryPointer;
  categoryTrack.addEventListener('pointerdown',event=>{if(event.target.closest('a'))return;categoryPointer={x:event.clientX,y:event.clientY}});
  categoryTrack.addEventListener('pointerup',event=>{if(!categoryPointer)return;const dx=event.clientX-categoryPointer.x,dy=event.clientY-categoryPointer.y;categoryPointer=null;if(Math.abs(dx)>35&&Math.abs(dx)>Math.abs(dy))slideCategory(dx<0?1:-1)});
  categoryTrack.addEventListener('pointercancel',()=>categoryPointer=null);
  for(const a of categoryScale.querySelectorAll('[data-home-category]')) catalogLinks.push({a,category:a.dataset.homeCategory});
  fetch('/api/method/lms.lms.utils.get_course_categories').then(r=>r.json()).then(data=>{
    const normalize=value=>value.toLowerCase().replace(/analist/g,'analyst').replace(/[^a-z0-9]/g,'');
    for(const entry of catalogLinks){if(!entry.a.hasAttribute('data-home-category'))continue;const match=(data.message||[]).find(c=>c.value&&normalize(c.label)===normalize(entry.category));if(match)entry.category=match.value;entry.a.href=base+'?catalog=1&category='+encodeURIComponent(entry.category)}
  }).catch(()=>{});
  const cardGrid = canvas.querySelector('.div-rec');
  let latestCourses = null;
  let backendCourses = null;
  const renderCards = () => { if ((backendCourses || latestCourses) && window.tramaverseRenderCourseCards) window.tramaverseRenderCourseCards(cardGrid, backendCourses || latestCourses, base); };
  window.addEventListener('tramaverse:card-renderer-ready', renderCards);
  function receive(event) {
    if (event.source !== parent || event.origin !== location.origin) return;
    if (event.data?.type === 'tramaverse:auth-closed' || event.data?.type === 'tramaverse:signup-closed') {
      headerBleed.querySelector(event.data.mode === 'login' ? '[aria-label="Login"]' : '[aria-label="Sign Up"]')?.focus();
      return;
    }
    if (event.data?.type === 'tramaverse:viewport' && Number.isFinite(event.data.top) && Number.isFinite(event.data.bottom)) {
      visibleSection(event.data.top,event.data.bottom);
      return;
    }
    if (event.data?.type !== 'tramaverse:courses') return;
    if (typeof event.data.base === 'string' && event.data.base.startsWith('/') && !event.data.base.startsWith('//')) base = event.data.base;
    for (const {a,category} of catalogLinks) a.href = `${base}?catalog=1${category ? '&category='+encodeURIComponent(category) : ''}`;
    const courses = Array.isArray(event.data.courses) ? event.data.courses : [];
    latestCourses = courses;
    renderCards();
  }
  window.addEventListener('message',receive);
  function resize() {
    const width = document.documentElement.clientWidth;
    const scale = Math.min(width,1320) / 1920;
    const gutter = (width - 1920*scale)/2;
    const extra = gutter/scale;
    canvas.style.transform = `scale(${scale})`;
    canvas.style.left = gutter+'px';
    const heroScale=width/1920;
    const sublineSize=parseFloat(getComputedStyle(viewport).getPropertyValue('--home-subline-size'))||24;
    viewport.style.setProperty('--home-hero-subline-size',(sublineSize*scale/(heroScale*.9))+'px');
    const heroHeight=hero.hidden?0:910*heroScale;
    heroOffset=heroHeight-1117*scale;
    canvas.style.top=heroOffset+'px';
    hero.style.height=heroHeight+'px';
    Object.assign(hero.querySelector('.tara-hero-design').style,{transform:'scale('+(heroScale*.9)+')',left:'0px',top:'0px'});
    heroBleed.style.height = (1117*scale)+'px';
    heroBleed.style.clipPath = `ellipse(${2054.4*scale}px ${1117*scale}px at 50% 0%)`;
    heroBleed.style.borderRadius = '0';
    const navWidth=1416*heroScale;
    Object.assign(headerBleed.style,{top:(27*heroScale)+'px',left:((width-navWidth)/2)+'px',right:'auto',width:navWidth+'px',height:(80*heroScale)+'px'});
    const positions={Home:[318,100],Courses:[480,170],Roadmap:[700,130],Blog:[880,180],Login:[1086,133],'Sign Up':[1228,134]};
    for(const node of headerLinks){const pos=positions[node.dataset.menu||node.getAttribute('aria-label')];Object.assign(node.style,{left:(pos[0]*heroScale)+'px',top:(20*heroScale)+'px',width:(pos[1]*heroScale)+'px',height:(44*heroScale)+'px',fontSize:(16*heroScale)+'px'})}
    Object.assign(headerLogo.style,{left:(82*heroScale)+'px',top:(19*heroScale)+'px',width:(160*heroScale)+'px',height:(46*heroScale)+'px'});
    const footer = canvas.querySelector('.home-footer');
    const footerRatio = width/(1920*scale)*.80;
    Object.assign(footer.style,{width:(width/scale)+'px',marginLeft:-extra+'px',padding:'0',height:(1056*footerRatio)+'px'});
    const footerLayout = footer.querySelector('.footer-reference-layout');
    footerLayout.style.transform = `scale(${footerRatio})`;
    footerLayout.style.top = (48*footerRatio)+'px';
    footer.style.setProperty('--footer-background-offset',(48*footerRatio)+'px');
    const footerInset = (width/scale - 1920*footerRatio)/2;
    footerLayout.style.left = footerInset+'px';
    footerLayout.querySelector('.footer-calendar').style.left = (31-footerInset/footerRatio)+'px';
    footerLayout.querySelector('.footer-cap').style.right = (100-footerInset/footerRatio)+'px';
    for (const node of edgeNodes) {
      if (!originalEdgeLeft.has(node)) originalEdgeLeft.set(node,node.offsetLeft);
      node.style.left = (originalEdgeLeft.get(node)+(node.classList.contains('roket-1')||node.classList.contains('ellipse-128')?-extra:extra))+'px';
    }
    for (const node of canvas.querySelectorAll('.reference-fragment')) {
      const sourceX = -parseFloat(node.style.backgroundPositionX);
      if (sourceX === 0 && parseFloat(node.style.top)>1100) node.style.left = -extra+'px';
      else if (sourceX === 1616) node.style.left = (1616+extra)+'px';
    }
    const tail = document.querySelector('.landing-tail');
    const artboardHeight = tail.offsetTop + tail.offsetHeight;
    canvas.style.height = artboardHeight+'px';
    viewport.style.height = (artboardHeight*scale+heroOffset)+'px';
    document.body.style.height = (artboardHeight*scale+heroOffset)+'px';
    if (parent !== window) parent.postMessage({type:'tramaverse:height',height:artboardHeight*scale+heroOffset},location.origin);
  }
  // Remove Our Features and its exported fragments, then close its former space.
  canvas.querySelector('.group-494')?.remove();
  for(const node of canvas.querySelectorAll('*')){
    if(node.offsetParent!==canvas||getComputedStyle(node).position!=='absolute')continue;
    const top=parseFloat(getComputedStyle(node).top);
    if(top>=5585&&top<8000)node.remove();
  }
  // Reserve space for the new Home sections without changing existing artwork.
  for(const node of canvas.querySelectorAll('*')){
    if(node.offsetParent!==canvas||getComputedStyle(node).position!=='absolute')continue;
    const top=parseFloat(getComputedStyle(node).top);
    if(top>=3500)node.style.top=(top+800+(top>=9150?1100:0))+'px';
  }
  for(const node of canvas.querySelectorAll('*')){
    if(node.offsetParent===canvas&&getComputedStyle(node).position==='absolute'){
      const top=parseFloat(getComputedStyle(node).top);if(top>=8800)node.style.top=(top-2415)+'px';
    }
  }
  function homeImageSection(className,src,alt,content){
    const section=document.createElement('section');section.className=className;
    const img=document.createElement('img');img.src=src;img.alt=alt;img.width=1470;img.addEventListener('load',resize);section.append(img);
    section.insertAdjacentHTML('beforeend',content);return section;
  }
  const freeCta=homeImageSection('home-added-section home-free-cta','cta/free-class.png','Daftar gratis, dapat kelas gratis! Buat akun TRAMAVERSE sekarang dan dapatkan akses Basic Cyber Security GRATIS. Mulai perjalanan belajar keamanan siber kamu dari nol!','<a class="free-cta-register" href="/login#signup">DAFTAR SEKARANG</a><a class="free-cta-claim" href="/lms/courses?catalog=1&price=free#catalog-top" target="_top">Klaim Kelas Gratis</a>');
  freeCta.style.top='3516px';canvas.append(freeCta);
  const insights=document.createElement('section');insights.className='home-added-section home-live-insights';insights.style.top='7542px';
  insights.innerHTML='<header><h2>Update Terbaru, Insight Menarik &amp; Banyak Hal Seru!</h2><p>Jelajahi berita teknologi terbaru, artikel edukatif, event menarik, promo spesial, hingga video inspiratif. Temukan informasi dan insight yang bikin kamu terus update bersama TramaVerse!</p></header><div class="home-posts" role="status">Memuat posting terbaru...</div><a class="home-posts-more" href="/lms/news-events" target="_top">Lihat Semua Blog <span aria-hidden="true">&#8594;</span></a>';
  canvas.append(insights);
  const safeImage=value=>{try{const url=new URL(value,location.origin);return ['http:','https:'].includes(url.protocol)?url.href:''}catch{return ''}};
  const oldVideo=canvas.querySelector('.captre-1');
  const videoSection=document.createElement('section');videoSection.className='home-video-showcase';videoSection.style.top=oldVideo.style.top||getComputedStyle(oldVideo).top;
  oldVideo.replaceWith(videoSection);
  function videoId(url){try{const parsed=new URL(url);const id=parsed.hostname==='youtu.be'?parsed.pathname.slice(1):parsed.searchParams.get('v');return /^[a-zA-Z0-9_-]{11}$/.test(id||'')?id:null}catch{return null}}
  function renderHomeVideo(config){
    videoSection.replaceChildren();const ids=config.video_urls.map(videoId);if(!ids.length||ids.some(id=>!id)){videoSection.textContent='Belum ada video terbit yang dipilih.';return;}
    const mainUrl='https://www.youtube.com/watch?v='+ids[0];
    const backdrop=document.createElement('a');backdrop.className='home-video-backdrop';backdrop.href=mainUrl;backdrop.target='_blank';backdrop.rel='noopener noreferrer';backdrop.setAttribute('aria-label','Tonton video utama di YouTube');
    const image=document.createElement('img');image.src='https://i.ytimg.com/vi/'+ids[0]+'/maxresdefault.jpg';image.onerror=()=>{image.onerror=null;image.src='https://i.ytimg.com/vi/'+ids[0]+'/hqdefault.jpg'};image.onload=()=>{if(image.naturalWidth<400&&!image.src.endsWith('/hqdefault.jpg'))image.src='https://i.ytimg.com/vi/'+ids[0]+'/hqdefault.jpg'};image.alt='';backdrop.append(image);
    const copy=document.createElement('div');copy.className='home-video-copy';const title=document.createElement('h2');title.textContent=config.video_title;const description=document.createElement('p');description.textContent=config.video_description;
    const actions=document.createElement('div');actions.className='home-video-actions';const play=document.createElement('button');play.type='button';play.textContent=config.video_button;const more=document.createElement('a');more.href='/lms/news-events/category/Video';more.target='_top';more.textContent=config.video_more_button;actions.append(play,more);
    const thumbnails=document.createElement('div');thumbnails.className='home-video-thumbnails';
    ids.forEach((id,index)=>{const a=document.createElement('a');a.href='https://www.youtube.com/watch?v='+id;a.target='_blank';a.rel='noopener noreferrer';a.setAttribute('aria-label',index?'Tonton video terbaru '+index+' di YouTube':'Tonton video utama di YouTube');const img=document.createElement('img');img.src='https://i.ytimg.com/vi/'+id+'/mqdefault.jpg';img.alt=index?'Video terbaru '+index:'Video utama';const icon=document.createElement('span');icon.className='home-youtube-play';icon.innerHTML='<svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M5 3L14 9L5 15Z" fill="white"/></svg>';a.append(img,icon);thumbnails.append(a)});
    const player=document.createElement('div');player.className='home-video-player';player.hidden=true;
    play.onclick=()=>{player.hidden=false;const iframe=document.createElement('iframe');iframe.src='https://www.youtube.com/embed/'+ids[0]+'?autoplay=1&rel=0';iframe.title=config.video_title;iframe.allow='accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';iframe.allowFullscreen=true;iframe.referrerPolicy='strict-origin-when-cross-origin';const close=document.createElement('button');close.type='button';close.className='home-video-close';close.textContent='Tutup video';close.onclick=()=>{player.replaceChildren();player.hidden=true;play.focus()};const youtube=document.createElement('a');youtube.href=mainUrl;youtube.target='_blank';youtube.rel='noopener noreferrer';youtube.textContent='Buka di YouTube';youtube.className='home-video-youtube';player.append(iframe,close,youtube);close.focus()};
    copy.append(title,description,actions,thumbnails);videoSection.append(backdrop,copy,player);
  }
  function applyHomeAppearance(config){
    for(const [selector,key] of [['.tara-hero h1','hero_title'],['.tara-hero-description','hero_description'],['.home-category-reference h2','category_title'],['.home-category-reference>header>p','category_description'],['.temukan-course-yang-cocok-untuk-mulai-belajar-di-tramaverse','courses_title'],['.pilih-kelas-sesuai-cara-belajar-kamu','courses_description']]){const el=viewport.querySelector(selector);if(el&&config[key])el.textContent=config[key]}
    insights.querySelector('h2').textContent=config.updates_title;insights.querySelector('header p').textContent=config.updates_description;
    viewport.style.setProperty('--home-subline-size',config.subline_size+'px');renderHomeVideo(config);
  }
  let cmsLayoutRefresh=null;
  const fitUpdates=()=>{if(cmsLayoutRefresh){cmsLayoutRefresh();return;}const tail=canvas.querySelector('.landing-tail');tail.style.top=Math.max(8705,insights.offsetTop+insights.offsetHeight+180)+'px';resize()};
  new ResizeObserver(fitUpdates).observe(insights);
  fetch('/api/method/lms.lms.admin_content.get_home_feed?preview='+(new URLSearchParams(location.search).get('cmsPreview')==='1'?'1':'0')).then(async response=>{if(!response.ok)throw Error('Feed gagal dimuat');return response.json()}).then(async data=>{
    if(!data.message)throw Error('Feed tidak tersedia');applyHomeAppearance(data.message.appearance);backendCourses=data.message.courses||[];renderCards();
    const grid=insights.querySelector('.home-posts');grid.removeAttribute('role');grid.replaceChildren();
    for(const post of data.message.posts||[]){
      const article=document.createElement('article'),link=document.createElement('a');link.href='/lms/news-events/'+encodeURIComponent(post.name);link.target='_top';
      const cover=document.createElement('div');cover.className='home-post-cover';const image=post.image&&safeImage(post.image);
      if(image){const img=document.createElement('img');img.src=image;img.alt='';img.addEventListener('error',()=>{cover.textContent=post.category||'Blog';resize()});img.addEventListener('load',resize);cover.append(img)}else cover.textContent=post.category||'Blog';
      const date=document.createElement('time');date.dateTime=post.published_on||'';date.textContent=post.published_on?new Intl.DateTimeFormat('id-ID',{day:'numeric',month:'long',year:'numeric'}).format(new Date(post.published_on+'T00:00:00')):'';
      const category=document.createElement('span');category.className='home-post-category';category.textContent=post.category;const title=document.createElement('h3');title.textContent=post.title;link.append(cover,category,date,title);article.append(link);grid.append(article);
    }
    if(!grid.children.length)grid.textContent='Belum ada posting terbit.';
    resize();
    try{
      const cms=await import('/assets/lms/cms/public.js?v=3'),preview=new URLSearchParams(location.search).get('cmsPreview')==='1';
      const [page,global]=await Promise.all([cms.getPage('home',preview),cms.getPage('global',preview)]);
      cms.applyFaq(canvas.querySelector('.home-faq'),global);cms.applyFooter(canvas.querySelector('.home-footer'),global);cms.applySeo(page);
      const heroFields=cms.fields(page,'hero');if(heroFields.image)hero.querySelector('.tara-hero-mascot').src=heroFields.image;
      cms.applyStyles(hero,heroFields.typography||{});
      cms.applyExtras(hero,{floating_cards:heroFields.floating_cards});
      const heroButtons=hero.querySelectorAll('.tara-hero-actions a');if(heroFields.button)heroButtons[0].textContent=heroFields.button;if(heroFields.secondary_button)heroButtons[1].textContent=heroFields.secondary_button;
      if(heroFields.link)heroButtons[0].href=heroFields.link;
      for(const[id,node]of [['free-cta',freeCta],['account-cta',accountCta],['benefits',canvas.querySelector('.benefits-original')]]){const f=cms.fields(page,id);const image=node.tagName==='IMG'?node:node.querySelector('img');if(f.image&&image)image.src=f.image;const buttons=node.querySelectorAll('a');if(f.button&&buttons[0])buttons[0].textContent=f.button;if(f.secondary_button&&buttons[1])buttons[1].textContent=f.secondary_button;}
      for(const[id,node,original]of [['free-cta',freeCta,'DAFTAR GRATIS, DAPAT KELAS GRATIS!'],['account-cta',accountCta,'Mulai Membangun Keahlian Cyber Security Kamu hari ini!']]){const f=cms.fields(page,id);if(f.title&&f.title!==original||f.rich_text||f.paragraph||f.subtitle&&(id==='account-cta'||f.subtitle!=='Buat akun TRAMAVERSE sekarang dan dapatkan akses Basic Cyber Security GRATIS. Mulai perjalanan belajar keamanan siber kamu dari nol!')){const copy=document.createElement('div');copy.className='cms-cta-live-copy';Object.assign(copy.style,{position:'absolute',boxSizing:'border-box',padding:'8px',left:id==='free-cta'?'45%':'7%',top:id==='free-cta'?'16%':'33%',width:id==='free-cta'?'54%':'49%',height:id==='free-cta'?'49%':'25%',background:id==='free-cta'?'#3555ff':'#e7e7fb',color:id==='free-cta'?'white':'#194899',fontFamily:'Arial,sans-serif'});const title=document.createElement('h2');title.textContent=f.title;Object.assign(title.style,{fontSize:id==='free-cta'?'56px':'32px',lineHeight:'1.25',margin:'0 0 20px',fontWeight:'700'});copy.append(title);if(f.subtitle){const p=document.createElement('p');p.textContent=f.subtitle;Object.assign(p.style,{fontSize:'22px',lineHeight:'1.6',margin:0});copy.append(p)}node.append(copy)}}
      await Promise.all([canvas.querySelector('.benefits-original'),freeCta.querySelector('img'),accountCta.querySelector('img')].map(img=>img?.decode().catch(()=>{})));
      const tail=canvas.querySelector('.landing-tail'),faq=tail.querySelector('.home-faq'),footer=tail.querySelector('.home-footer');
      const all=[...canvas.querySelectorAll('*')].filter(n=>n.offsetParent===canvas&&getComputedStyle(n).position==='absolute');
      const recommendations=all.filter(n=>{const top=parseFloat(getComputedStyle(n).top);return top>=2400&&top<3500});
      const groups={categories:[categoryScale],recommendations,'free-cta':[freeCta],benefits:[canvas.querySelector('.benefits-original')],videos:[videoSection],updates:[insights],faq:[faq],'account-cta':[accountCta],footer:[footer]};
      const wrappers=new Map();
      for(const[id,nodes]of Object.entries(groups)){
        const wrapper=document.createElement('section');wrapper.className='cms-home-section';wrapper.dataset.cmsSection=id;Object.assign(wrapper.style,{position:'absolute',left:'0px',width:'1920px'});
        const absolute=!['faq','account-cta','footer'].includes(id);
        const baseTop=absolute?Math.min(...nodes.map(n=>parseFloat(getComputedStyle(n).top)||0)):0;
        for(const node of nodes){if(absolute)node.style.top=((parseFloat(getComputedStyle(node).top)||0)-baseTop)+'px';wrapper.append(node)}canvas.append(wrapper);
        const f=cms.fields(page,id);
        cms.applyStyles(wrapper,f.typography||{});
        if(f.paragraph||f.rich_text||f.label||f.floating_cards){
          const extra=document.createElement('div');extra.className='cms-home-editorial';Object.assign(extra.style,{boxSizing:'border-box',width:'1480px',margin:'20px auto',font:'26px/1.7 Arial,sans-serif',color:'#20284f'});cms.applyExtras(extra,f);
          if(absolute){extra.style.position='absolute';extra.style.left='220px';extra.style.margin='20px 0';extra.style.top=Math.max(...nodes.map(n=>(parseFloat(n.style.top)||0)+n.offsetHeight))+'px'}
          wrapper.append(extra);nodes.push(extra);
        }
        if(f.link){const button=wrapper.querySelector('a');if(button)button.href=f.link}
        wrappers.set(id,{wrapper,nodes,absolute});
      }
      canvas.querySelectorAll('.reference-fragment').forEach(n=>n.remove());tail.style.height='1px';
      const heroSection=page.sections.find(s=>s.id==='hero');hero.hidden=heroSection?.enabled===false;
      cmsLayoutRefresh=()=>{
        let top=1117;
        for(const section of page.sections){if(section.id==='hero')continue;const group=wrappers.get(section.id);if(!group)continue;group.wrapper.hidden=section.enabled===false;if(group.wrapper.hidden)continue;
          const height=group.absolute?Math.max(...group.nodes.map(n=>(parseFloat(n.style.top)||0)+n.offsetHeight)):group.nodes.reduce((sum,n)=>{const style=getComputedStyle(n);return sum+n.offsetHeight+(parseFloat(style.marginTop)||0)+(parseFloat(style.marginBottom)||0)},0);
          group.wrapper.style.top=top+'px';group.wrapper.style.height=height+'px';top+=height+(section.id==='footer'?0:120);
        }
        tail.style.top=top+'px';resize();
      };
      const observe=new ResizeObserver(()=>cmsLayoutRefresh());for(const group of wrappers.values())for(const node of group.nodes)observe.observe(node);
      cmsLayoutRefresh();
    }catch(error){console.warn('CMS presentation uses the existing layout:',error.message)}

  }).catch(()=>{insights.querySelector('.home-posts').textContent='Posting terbaru belum dapat dimuat. Silakan buka Blog untuk melihat informasi terbaru.'});
  const accountCta=homeImageSection('home-account-cta','cta/create-account.png','Mulai Membangun Keahlian Cyber Security Kamu hari ini!','<a class="account-cta-register" href="/login#signup">Buat Akun Sekarang</a>');
  canvas.querySelector('.home-faq').after(accountCta);
  new ResizeObserver(resize).observe(document.querySelector('.landing-tail'));
  window.addEventListener('resize',resize);
  resize();
  // The iframe spans the entire page; its own height is not the visible screen.
  // Wait for the parent's viewport message before revealing offscreen sections.
  visibleSection(0,parent === window ? window.innerHeight : 0);
})();
