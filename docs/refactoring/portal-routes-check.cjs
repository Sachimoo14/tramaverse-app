const {chromium}=require(process.env.TEMP+'/tramaverse-preview-tools/node_modules/playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 const context=await browser.newContext(),page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 // A privileged account entering through the participant form must stay a learner.
 await page.goto('http://localhost:8000/lms/courses');
 const homeUrl=page.url();
 await page.locator('.tramaverse-topnav-actions a').filter({hasText:'Sign Up'}).click();
 await page.locator('dialog[open] [name=given-name]').waitFor();
 if(page.url()!==homeUrl)throw Error('Signup reloaded Home');
 await page.locator('dialog[open] button.signup-close').click();
 await page.locator('.tramaverse-topnav-actions a').filter({hasText:'Login'}).click();
 if(page.url()!==homeUrl)throw Error('Login reloaded Home');
 await page.locator('dialog[open] input[name=email]').fill('Administrator');
 await page.locator('dialog[open] input[name=current-password]').fill(process.env.TV_ADMIN_PASSWORD);
 await page.locator('dialog[open] button[type=submit]').click();
 await page.waitForURL('**/lms/dashboard',{timeout:30000});
 await page.getByText('Kelas Saya',{exact:true}).first().waitFor();
 console.log('multi-role-participant-login',page.url());
 for(const path of ['/student','/lms/courses?catalog=1','/lms/courses?website=1','/lms/user/administrator','/cms']){
  await page.goto('http://localhost:8000'+path);await page.waitForTimeout(1500);
  if(path==='/student'&&!page.url().includes('/lms/dashboard'))throw Error('Student redirect');
  if(path.includes('catalog=1')){if(!page.url().includes('catalog=1'))throw Error('Catalogue redirect');await page.getByText('All Courses',{exact:true}).waitFor();if(await page.getByText('Create',{exact:true}).count())throw Error('Admin controls in catalogue')}
  console.log('route',path,page.url());
 }
 // Verify the existing signup form continues directly to the learner dashboard.
 const student=await browser.newContext(),signup=await student.newPage();
 await signup.route('**/api/method/lms.lms.user.sign_up',r=>r.fulfill({json:{message:[1,'Created']}}));
 await signup.goto('http://localhost:8000/daftar');
 await signup.locator('[name=given-name]').fill('Peserta');
 await signup.locator('[name=email]').fill('peserta.demo@example.com');
 await signup.locator('[name=new-password]').fill(process.env.TV_LEARNER_PASSWORD);
 await signup.locator('[name=confirm-password]').fill(process.env.TV_LEARNER_PASSWORD);
 await signup.locator('dialog input[type=checkbox]').check();await signup.locator('dialog button[type=submit]').click();
 await signup.waitForURL('**/lms/dashboard',{timeout:30000});console.log('signup-flow',signup.url());
 if(errors.length)throw Error(errors.join('\n'));
 for(const [url,email,password,target] of [
  ['/admin-login','admin.lms.demo@example.com','LmsDemo!2026','/lms/user/administrator'],
  ['/cms-login','admin.cms.demo@example.com','CmsDemo!2026','/cms'],
 ]){
  const staff=await browser.newContext(),form=await staff.newPage();await form.goto('http://localhost:8000'+url);
  await form.locator('input[name=usr]').fill(email);await form.locator('input[name=pwd]').fill(password);
  await form.locator('button[type=submit]').click();await form.waitForURL('**'+target,{timeout:30000});
  console.log('dedicated-login',email,form.url());await staff.close();
 }
 await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
