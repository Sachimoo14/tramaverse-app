// Local, read-only browser smoke test. Supply TV_LEARNER_EMAIL / TV_LEARNER_PASSWORD.
const { chromium } = require(process.env.TEMP+'/tramaverse-preview-tools/node_modules/playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 const context=await browser.newContext(),page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 const login=await context.request.post('http://localhost:8000/api/method/login',{form:{usr:process.env.TV_LEARNER_EMAIL,pwd:process.env.TV_LEARNER_PASSWORD}});
 if(login.status()!==200)throw Error('Learner login failed: '+login.status());
 for(const width of [1440,390]){
  await page.setViewportSize({width,height:900});
  for(const path of ['/lms/dashboard','/lms/progres-belajar','/lms/ruang-belajar','/lms/sertifikat','/lms/riwayat-pembelian','/lms/diskusi-kelas','/lms/courses?catalog=1']){
   await page.goto('http://localhost:8000'+path,{waitUntil:'domcontentloaded'});await page.waitForTimeout(1500);
   const result=await page.evaluate(()=>({overflow:document.documentElement.scrollWidth>innerWidth+2,text:document.body.innerText.slice(0,220),alerts:[...document.querySelectorAll('[role=alert]')].map(n=>n.innerText)}));
   console.log(JSON.stringify({width,path,...result}));
   if(result.overflow)throw Error('Horizontal page overflow: '+path);
   if(path==='/lms/dashboard'){
    await page.locator('#performance').waitFor();
    const order=await page.locator('.dashboard-content>section').evaluateAll(nodes=>nodes.map(n=>n.id||n.className));
    if(!(order.indexOf('performance')>order.findIndex(s=>s.includes('summary-grid'))&&order.indexOf('performance')<order.indexOf('my-classes')&&order.indexOf('my-classes')<order.indexOf('recommended-courses')))throw Error('Dashboard section order');
    if(width===1440&&!await page.getByRole('button',{name:'Progres Belajar',exact:true}).locator('svg').count())throw Error('Progress statistics icon missing');
    console.log('dashboard-order',order);
    await page.screenshot({path:process.env.TEMP+'/refactor-learner-'+width+'.png'});
   }
  }
 }
 for(const path of ['/cms','/lms/user/administrator']){const r=await context.request.get('http://localhost:8000'+path);console.log('learner-staff-route',path,r.status(),(await r.text()).includes('cms-main'))}
 const r=await context.request.get('http://localhost:8000/api/method/lms.lms.access.session_access');const csrf=(await r.json()).message.csrf;
 const forbidden=await context.request.post('http://localhost:8000/api/method/lms.lms.access.overview',{headers:{'X-Frappe-CSRF-Token':csrf},data:{}});console.log('learner-admin-api',forbidden.status());
 console.log('page-errors',errors);if(errors.length)throw Error('Browser errors');
 await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
