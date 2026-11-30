const {chromium}=require(process.env.TEMP+'/tramaverse-preview-tools/node_modules/playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});const context=await browser.newContext({viewport:{width:1440,height:1000}}),page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 for(const path of ['/masuk','/daftar','/admin-login','/cms-login']){const r=await page.goto('http://localhost:8000'+path,{waitUntil:'domcontentloaded',timeout:60000});await page.waitForTimeout(1800);console.log('login-route',path,r.status(),page.url(),(await page.locator('body').innerText()).slice(0,150));if(r.status()>=400)throw Error('Login route failed '+path)}
 const login=await context.request.post('http://localhost:8000/api/method/login',{form:{usr:process.env.TV_ADMIN_EMAIL,pwd:process.env.TV_ADMIN_PASSWORD}});if(login.status()!==200)throw Error('Admin login failed');
 await page.goto('http://localhost:8000/lms/user/administrator',{waitUntil:'domcontentloaded'});await page.waitForTimeout(1800);
 const frame=page.frames().find(f=>f.url().includes('/admin-panel/index.html'));if(!frame)throw Error('Studio iframe missing');
 for(const view of ['dashboard','kursus','lab','kuis','home-content','konten','videos','peserta','penjualan','notifikasi','admins','profil','pengaturan']){
  await frame.goto('http://localhost:8000/assets/lms/admin-panel/index.html?visit='+Date.now()+'#'+view,{waitUntil:'domcontentloaded'});await frame.waitForFunction(()=>!document.querySelector('#main')?.innerText.includes('Memuat Tramaverse'),{timeout:20000});await frame.waitForTimeout(1600);const text=await frame.locator('#main').innerText();console.log('studio',view,text.slice(0,190), 'alerts',await frame.locator('[role=alert]').allTextContents());
  if(text.includes('tidak dapat diakses')||text.includes('Panel belum dapat dimuat'))throw Error('Studio failed '+view);
  if(view==='dashboard'&&text.includes('Akses cepat'))throw Error('Quick access remains');
  if(view==='konten'){await frame.locator('#extra-content-filter select[name=category]').selectOption('Video');await frame.waitForTimeout(1200);const cats=await frame.locator('tbody tr td:nth-child(2)').allTextContents();console.log('content-filter',cats);if(cats.some(c=>c!=='Video'))throw Error('Content filter failed')}
  if(view==='admins'){await frame.locator('[data-access-new]').click();console.log('new-admin-password',await frame.locator('[data-access-password]').count());if(!await frame.locator('[data-access-password]').count())throw Error('Missing admin password')}
 }
 await page.goto('http://localhost:8000/cms',{waitUntil:'domcontentloaded'});await page.waitForTimeout(1000);await page.locator('[data-view=pages]').click();await page.locator('[data-edit-page=home]').click();await page.locator('[data-field$="typography.title_size"]').first().waitFor({state:'attached',timeout:20000});console.log('cms-typography',await page.locator('[data-field$="typography.title_size"]').count());if(!await page.locator('[data-field$="typography.title_size"]').count())throw Error('Missing typography editor');
 console.log('page-errors',errors);await browser.close();if(errors.length)throw Error('Browser errors');
})().catch(e=>{console.error(e);process.exit(1)});
