const {chromium}=require(process.env.TEMP+'/tramaverse-preview-tools/node_modules/playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 const ctx=await browser.newContext({viewport:{width:1440,height:1000}}),page=await ctx.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 const login=await ctx.request.post('http://localhost:8000/api/method/login',{form:{usr:'Administrator',pwd:process.env.TV_ADMIN_PASSWORD}});if(!login.ok())throw Error('Login failed');
 const course='demo-cyber-security-modul-kuis-dan-praktik';
 const r=await ctx.request.get('http://localhost:8000/api/method/lms.lms.utils.get_course_outline?course='+course);
 const outline=(await r.json()).message;
 if(outline.length!==5||outline.flatMap(m=>m.lessons).length!==15)throw Error('Course outline mismatch');
 for(const m of outline){const kinds=m.lessons.flatMap(l=>l.activities||[]).map(a=>a.kind);if(!['quiz','task','lab'].every(k=>kinds.includes(k)))throw Error('Missing assessment in '+m.title)}
 await page.goto('http://localhost:8000/lms/courses/'+course+'/learn/1-1?preview=1&studentPreview=1');
 await page.locator('.outline-module').nth(4).waitFor();
 await page.locator('.module-toggle').first().click();
 await page.locator('.module-activities a').filter({hasText:'Lab Task'}).first().waitFor();
 await page.locator('.module-activities a').filter({hasText:'Quiz'}).first().waitFor();
 await page.goto('http://localhost:8000/lms/courses/'+course+'/learn/1-2?preview=1&studentPreview=1');
 await page.frameLocator('#editor iframe').first().getByText('Mini Task Modul 1: Ringkasan Temuan',{exact:false}).first().waitFor();
 await page.frameLocator('#editor iframe').nth(1).getByText('Lab Task Windows Modul 1',{exact:false}).first().waitFor();
 await page.goto('http://localhost:8000/lms/courses/'+course+'/learn/1-3?preview=1&studentPreview=1');
 await page.getByText('Demo - Kuis Modul 1: Fondasi Keamanan Digital',{exact:false}).first().waitFor();
 await page.goto('http://localhost:8000/lms/user/administrator?section=editor&course=demo-cyber-security-modul-praktik');
 await page.waitForTimeout(2000);const frame=page.frames().find(f=>f.url().includes('/admin-panel/'));if(!frame)throw Error('Admin editor missing');
 await frame.getByText('Fondasi Keamanan Digital',{exact:false}).first().waitFor();
 console.log('Native dummy: 5 modules, 15 lessons, 5 quizzes, 5 Mini Tasks, 5 Lab Tasks; learner preview and admin editor OK');
 if(errors.length)throw Error(errors.join('\n'));await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
