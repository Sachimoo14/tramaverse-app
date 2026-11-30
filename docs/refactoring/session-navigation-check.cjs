const{chromium}=require(process.env.TEMP+'/tramaverse-preview-tools/node_modules/playwright');
const{execFileSync}=require('node:child_process');const assert=require('node:assert/strict');
function bench(method,args){const cmd=['compose','-f','compose.local.yaml','exec','-T','-u','frappe','-w','/home/frappe/storage/frappe-bench','app','bench','--site','localhost','execute',method];if(args)cmd.push('--kwargs',JSON.stringify(args));const out=execFileSync('docker',cmd,{encoding:'utf8',timeout:60000});return JSON.parse(out.trim().split('\n').at(-1))}
(async()=>{let account,browser;try{
 account=bench('lms.lms.test_session_navigation.prepare');
 browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});const context=await browser.newContext({viewport:{width:1440,height:1000}}),page=await context.newPage(),errors=[],statuses=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.url().includes('mark_lesson_read'))statuses.push(r.status())});
 const login=await context.request.post('http://localhost:8000/api/method/login',{form:{usr:account.email,pwd:account.password}});assert(login.ok());
 const root='http://localhost:8000/lms/courses/demo-cyber-security-modul-kuis-dan-praktik/learn/';await page.goto(root+'1-1');await page.locator('.lesson-bottom-nav').waitFor({timeout:60000});
 await page.evaluate(()=>{window.csrf_token='deliberately-stale-test-token'});
 await page.locator('.lesson-bottom-nav').getByRole('button',{name:/Selanjutnya/}).click();await page.waitForURL('**/learn/1-2',{timeout:30000});
 assert.deepEqual(statuses,[400,200]);assert(await page.evaluate(()=>window.csrf_token!=='deliberately-stale-test-token'));
 const outline=(await(await context.request.get('http://localhost:8000/api/method/lms.lms.utils.get_course_outline?course=demo-cyber-security-modul-kuis-dan-praktik&progress=1')).json()).message;
 assert(outline[0].learning_steps[0].complete);assert(!outline[0].learning_steps[1].locked);assert(outline[0].learning_steps[2].locked);
 // A changed account must never receive a refreshed token for the previous user.
 const wrong=await context.request.get('http://localhost:8000/api/method/lms.lms.api.refresh_request_token',{params:{expected_user:'another-user@example.com'}});assert(!wrong.ok());
 assert.deepEqual(errors,[]);console.log('PASS: real stale CSRF rejected, refreshed once for same account, read status saved and next lesson unlocked. Different account denied.');
}finally{if(browser)await browser.close();if(account)bench('lms.lms.test_session_navigation.cleanup',{email:account.email})}})().catch(e=>{console.error(e);process.exit(1)});
