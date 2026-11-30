const {chromium}=require(process.env.TEMP+'/tramaverse-preview-tools/node_modules/playwright');
(async()=>{
 const b=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true}),ctx=await b.newContext({viewport:{width:1440,height:1000}}),p=await ctx.newPage(),errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await ctx.request.post('http://localhost:8000/api/method/login',{form:{usr:'Administrator',pwd:process.env.TV_ADMIN_PASSWORD}});
 const root='http://localhost:8000/lms/courses/demo-cyber-security-modul-kuis-dan-praktik/learn/';
 await p.goto(root+'1-2?preview=1&studentPreview=1');await p.locator('.lesson-lab').waitFor({timeout:45000});
 if(!await p.locator('.learning-community').count())throw Error('Missing discussion groups');
 await p.locator('.lesson-lab input').fill('type events.log');await p.locator('.lesson-lab button').click();await p.locator('.lab-output').getByText('09:00 WIN-DEMO login failed',{exact:false}).waitFor();
 console.log('Windows simulation / discussion / footer',await p.locator('footer').count());
 await p.goto(root+'2-2?preview=1&studentPreview=1');await p.locator('.lesson-lab').waitFor();await p.locator('.lesson-lab input').fill('cat events.log');await p.locator('.lesson-lab button').click();await p.locator('.lab-output').getByText('10:00 kali-demo service started',{exact:false}).waitFor();console.log('Kali Linux simulation OK');
 // UI fixtures only: never submit a real participant attempt from a browser test.
 await p.route('**/api/method/lms.lms.doctype.lms_quiz.lms_quiz.check_answer',r=>r.fulfill({json:{message:[1,0,0,0]}}));
 await p.route('**/api/method/lms.lms.doctype.lms_quiz.lms_quiz.submit_quiz',r=>r.fulfill({json:{message:{percentage:100,score:2,score_out_of:2,pass:true,submission:'ui-test-only'}}}));
 await p.goto(root+'1-3?preview=1&studentPreview=1');await p.locator('.quiz-game').waitFor();await p.locator('.quiz-game .quiz-start').click();await p.locator('.quiz-game .quiz-start').click();
 await p.locator('.quiz-answers button').first().click();await p.locator('.quiz-feedback').getByText('Benar! Kerja bagus.').waitFor();await p.locator('.quiz-game .quiz-start').click();await p.locator('.quiz-answers button').first().click();await p.locator('.quiz-game .quiz-start').click();await p.locator('.quiz-result').waitFor();
 await p.screenshot({path:'tmp/quiz-experience-revised.png',fullPage:true});console.log('Quiz intro / start / questions / feedback / result OK');
 await b.close();if(errors.length)throw Error(errors.join('\n'));
})().catch(e=>{console.error(e);process.exit(1)});
