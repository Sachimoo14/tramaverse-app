const {chromium}=require(process.env.TEMP+'/tramaverse-preview-tools/node_modules/playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{
  const context=await browser.newContext({viewport:{width:1440,height:900}}),page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.clock.install();
  await page.addInitScript(()=>{const Original=window.Audio;window.__quizAudio=[];window.Audio=function(src){const audio=new Original(src);window.__quizAudio.push(audio);return audio}});
  const login=await context.request.post('http://localhost:8000/api/method/login',{form:{usr:'peserta.demo@example.com',pwd:process.env.TV_LEARNER_PASSWORD}});assert(login.ok(),'Student login');
  let correct=0,submitted=false;
  await page.route('**/api/method/lms.lms.doctype.lms_quiz.lms_quiz.submit_quiz',async route=>{submitted=true;const data=route.request().postDataJSON(),rows=JSON.parse(data.results);assert.equal(rows.length,15);await route.fulfill({json:{message:{score:correct,score_out_of:15,percentage:correct/15*100,pass:correct/15*100>=70}}})});
  // Read-only native feedback is real; intercept only final submit to avoid changing student progress.
  await page.goto('http://localhost:8000/lms/courses/demo-cyber-security-modul-kuis-dan-praktik/learn/1-3');
  const launch=page.getByRole('button',{name:'Buka Kuis',exact:true});await launch.waitFor({timeout:60000});await launch.click();
  const modal=page.getByRole('dialog',{name:'Kuis',exact:true});await modal.waitFor();assert.equal(await page.evaluate(()=>document.body.style.overflow),'hidden');
  await page.locator('.intro-mascot').evaluate(img=>img.decode());await page.evaluate(()=>new Promise((resolve,reject)=>{const img=new Image();img.onload=resolve;img.onerror=reject;img.src='/assets/lms/quiz-experience/rays.jpg'}));await page.screenshot({path:'tmp/quiz-purpose.png'});
  const intro=await page.evaluate(()=>window.__quizAudio.map(a=>({src:a.src,loop:a.loop})));assert(intro.some(a=>a.src.endsWith('musik_sebelum_mulai.mp3')&&!a.loop),'Wrong intro music or looping');
  await modal.getByRole('button',{name:'OK',exact:true}).click();
  await page.locator('.countdown>strong').filter({hasText:'1'}).waitFor();
  const timerSize=await page.locator('.sound-time>strong').evaluate(el=>({font:parseFloat(getComputedStyle(el).fontSize),width:el.getBoundingClientRect().width}));assert(timerSize.font<=22&&timerSize.width<100,'Header timer grew during countdown');
  await page.locator('.countdown>strong').filter({hasText:'2'}).waitFor();await page.locator('.countdown>strong').filter({hasText:'3'}).waitFor();
  await page.locator('.question-card').waitFor();assert.match(await page.locator('.timer-line').innerText(),/8[89]|90/);
  for(let i=0;i<15;i++){
   const options=page.locator('.answers button');await options.first().click();await page.locator('.feedback-box').waitFor();
   if(await page.locator('.quiz-modal.right').count())correct++;
   assert.match(await page.locator('.hud strong').innerText(),new RegExp('^'+correct+' poin$'));
   assert(await page.locator('.answer-mark svg').count()>=1);
   if(i===0){await page.screenshot({path:'tmp/quiz-feedback.png'});await page.setViewportSize({width:390,height:844});assert(await modal.evaluate(el=>el.scrollWidth<=el.clientWidth+1),'Mobile overflow');await page.screenshot({path:'tmp/quiz-mobile.png'});await page.setViewportSize({width:1440,height:900})}
   await modal.getByRole('button',{name:'LANJUT',exact:true}).click();
   if(i<14){await page.waitForFunction(n=>document.querySelector('.hud span')?.textContent.includes(`Soal ${n} /`),i+2,{timeout:5000}).catch(async e=>{console.log('After next:',await modal.innerText(),errors);throw e})}
  }
  await modal.getByRole('button',{name:'Lihat hasil',exact:true}).waitFor();assert(submitted);await modal.getByRole('button',{name:'Lihat hasil',exact:true}).click();
  assert.equal(await page.locator('.review').count(),15);assert.equal(await page.locator('.results .stats>div').nth(1).locator('strong').innerText(),String(correct));
  assert(!/Hebat!|dari 3|2x/.test(await modal.innerText()));await page.screenshot({path:'tmp/quiz-results.png'});
  const mascotBounds=await page.locator('.result-mascot').boundingBox();assert(mascotBounds.y<800&&mascotBounds.y>60,'Results mascot displaced below the screen');
  await modal.getByRole('button',{name:'Ulangi Kuis',exact:true}).click();await modal.getByRole('button',{name:'OK',exact:true}).waitFor();
  await modal.getByRole('button',{name:'OK',exact:true}).click();await page.locator('.question-card').waitFor();await page.clock.fastForward(91000);await page.locator('.quiz-modal.timeout .feedback-box').waitFor();assert.match(await page.locator('.feedback-box').innerText(),/Waktu habis/);assert.equal(await page.locator('.hud strong').innerText(),'0 poin');
  await modal.getByRole('button',{name:'Tutup kuis',exact:true}).click();await modal.getByRole('button',{name:'Keluar',exact:true}).click();assert.equal(await page.evaluate(()=>document.body.style.overflow),'');
  for(const file of ['musik_sebelum_mulai.mp3','start.mp3','musik_bermain.mp3','benar.mp3','salah.mp3','go.mp3','tick.mp3','selesai_bagus.mp3','selesai_kurang.mp3','rays.jpg','grid.jpg','trami-quiz.png']){const response=await context.request.get('http://localhost:8000/assets/lms/quiz-experience/'+file);assert(response.ok(),'Missing '+file)}
  correct=0;
  await page.route('**/api/method/lms.lms.utils.get_quiz_with_questions',async route=>{const response=await route.fetch(),data=await response.json();data.message.quiz.duration='1';data.message.presentation.duration_seconds=12;for(const key of Object.keys(data.message.presentation.seconds))data.message.presentation.seconds[key]=37;await route.fulfill({response,json:data})});
  await page.reload();await page.getByRole('button',{name:'Buka Kuis',exact:true}).click();assert.match(await modal.innerText(),/37 detik per soal/);assert.match(await modal.innerText(),/Durasi kuis 00:12/);await modal.getByRole('button',{name:'OK',exact:true}).click();await page.locator('.question-card').waitFor();assert.match(await page.locator('.timer-line').innerText(),/1[12] detik/);await page.clock.fastForward(13000);await modal.getByRole('button',{name:'Lihat hasil',exact:true}).waitFor();assert.equal(await page.locator('.complete-card .stats>div').nth(1).locator('strong').innerText(),'0');assert.match(await page.locator('.complete-card').innerText(),/0 dari 15 soal dijawab/);await modal.getByRole('button',{name:'Tutup kuis',exact:true}).click();
  assert.deepEqual(errors,[]);console.log('PASS: popup, original assets/audio, 1-2-3, normal header timer, 90 seconds, 15 questions, +1 points, ticks/crosses, results/retry, mobile. Final submission mocked; native backend tested separately.');
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exit(1)});
