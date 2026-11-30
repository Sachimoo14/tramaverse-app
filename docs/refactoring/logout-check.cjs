const {chromium}=require(process.env.TEMP+'/tramaverse-preview-tools/node_modules/playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 const ctx=await browser.newContext(),page=await ctx.newPage();
 const response=await ctx.request.post('http://localhost:8000/api/method/login',{form:{usr:'peserta.demo@example.com',pwd:process.env.TV_LEARNER_PASSWORD}});if(!response.ok())throw Error('Login failed');
 for(const n of [5,6]){const r=await ctx.request.get('http://localhost:8000/assets/lms/course-overview/mascots/study-'+n+'.png');if(!r.ok()||!r.headers()['content-type'].includes('image/png'))throw Error('Mascot missing');console.log('mascot',n,r.status())}
 await page.goto('http://localhost:8000/lms/dashboard');
 await page.locator('.techverse-sidebar button').filter({hasText:'TRAMAVERSE'}).first().click();
 await page.getByText('Log out',{exact:true}).click();
 await page.waitForURL('**/lms/courses',{timeout:30000});await page.locator('.tramaverse-topnav').waitFor();
 const user=await ctx.request.get('http://localhost:8000/api/method/frappe.auth.get_logged_user');
 if(user.ok()&&(await user.json()).message!=='Guest')throw Error('Session still logged in');
 if(await page.locator('dialog[open],.techverse-sidebar-frame').count())throw Error('Logout returned to protected UI');
 await page.reload();await page.locator('.tramaverse-topnav').waitFor();
 console.log('logout returned to public Home and remains Guest after reload');await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
