const {chromium}=require(process.env.TEMP+'/tramaverse-preview-tools/node_modules/playwright');
const assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});try{
 const context=await browser.newContext({viewport:{width:1440,height:1000}});const login=await context.request.post('http://localhost:8000/api/method/login',{form:{usr:'admin.lms.demo@example.com',pwd:process.env.TV_ADMIN_PASSWORD}});assert(login.ok());
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://localhost:8000/admin-studio?section=kuis&quiz=demo-cyber-security-modul-praktik-quiz-1');
 const frame=page.frameLocator('iframe');await frame.locator('.qed').first().waitFor({timeout:60000});assert.equal(await frame.locator('.qed').count(),15);
 assert.equal(await frame.locator('#qz-duration').getAttribute('data-bind'),'durationMinutes');assert.equal(await frame.locator('.qed input[aria-label="Waktu soal"]').count(),15);
 assert.equal(await frame.locator('.qed [data-rich-editor]').count(),30);assert.equal(await frame.locator('.qed input[type=radio]:checked').count(),15);
 assert.equal(await frame.locator('.qed [data-rich-command=image]').count(),30);assert.equal(await frame.locator('.qed [data-rich-command=table]').count(),30);
 const explanations=await frame.locator('[data-bind$=".explanation"]').allTextContents();assert(explanations.every(t=>t.trim()));
 assert.deepEqual(errors,[]);await page.screenshot({path:'tmp/quiz-admin-editor.png'});console.log('PASS: admin course quiz has 15 questions, answer keys, explanations and image/GIF/table rich editing. No writes performed.');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exit(1)});
