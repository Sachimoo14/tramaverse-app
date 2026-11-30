const {chromium}=require(process.env.TEMP+'/tramaverse-preview-tools/node_modules/playwright');
const assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});try{
 const ctx=await browser.newContext({viewport:{width:1440,height:1000}});
 assert((await ctx.request.post('http://localhost:8000/api/method/login',{form:{usr:'peserta.demo@example.com',pwd:process.env.TV_LEARNER_PASSWORD}})).ok());
 await ctx.addInitScript(()=>localStorage.setItem('theme','dark'));
 const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 const dashboard=await (await ctx.request.get('http://localhost:8000/api/method/lms.lms.participant_dashboard.get_dashboard')).json(); const course=dashboard.message.courses[0].name; const paths=['courses/'+course,'courses/'+course+'/learn/1-1','dashboard','ruang-belajar','sertifikat','progres-belajar','riwayat-pembelian','diskusi-kelas','news-events?learner=1','notifikasi','courses?catalog=1'];
 for(const path of paths){await page.goto('http://localhost:8000/lms/'+path);await page.locator('.participant-theme-scope').waitFor();await page.waitForTimeout(1400);
 assert.equal(await page.evaluate(()=>getComputedStyle(document.querySelector('.techverse-main')).backgroundColor),'rgb(16, 20, 35)',path);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,path);
 if(path.includes('/learn/')) { await page.locator('.learning-outline').waitFor(); for(const selector of ['.learning-outline','.learning-progress']) assert.equal(await page.locator(selector).evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(25, 33, 56)'); } await page.screenshot({path:'tmp/theme-'+path.split('?')[0].replaceAll('/','-')+'.png'});
 }
 await page.setViewportSize({width:390,height:844});await page.goto('http://localhost:8000/lms/ruang-belajar');await page.locator('.participant-theme-scope').waitFor();assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 assert.deepEqual(errors,[]);console.log('PASS: eleven participant routes keep dark theme across navigation, mobile scope, no horizontal overflow or JavaScript errors.');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exit(1)});
