const {chromium}=require(process.env.TEMP+'/tramaverse-preview-tools/node_modules/playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 for(const account of [null,['Administrator',process.env.TV_ADMIN_PASSWORD],['peserta.demo@example.com',process.env.TV_LEARNER_PASSWORD]]){
  const ctx=await browser.newContext(),page=await ctx.newPage();
  if(account){const r=await ctx.request.post('http://localhost:8000/api/method/login',{form:{usr:account[0],pwd:account[1]}});if(!r.ok())throw Error('Login failed')}
  for(const width of [1440,390]){
   await page.setViewportSize({width,height:900});
   for(const path of ['/lms/courses?catalog=1','/lms/roadmap']){
    await page.goto('http://localhost:8000'+path);
    const learnerCatalog=Boolean(account)&&path.includes('catalog');
    if(!learnerCatalog)await page.locator('.tramaverse-topnav').waitFor();
    if(width===1440){if(learnerCatalog)await page.locator('.techverse-sidebar-frame').waitFor();else if(await page.locator('.techverse-sidebar-frame').count())throw Error('Public sidebar '+path)}
    await page.locator(path.includes('catalog')?'.catalog-reference-hero':'.roadmap-hero-character').waitFor();
    if(path.includes('catalog')&&await page.locator('.techverse-course-hero').count())throw Error('Legacy catalogue hero');
    if(!path.includes('catalog')&&await page.locator('.member-hero').count())throw Error('Member roadmap hero');
    console.log(account?.[0]||'Guest',width,path,'shared design OK',learnerCatalog?'participant navigation':'public navigation');
   }
  }
  if(account){await page.setViewportSize({width:1440,height:900});await page.goto('http://localhost:8000/lms/dashboard');await page.locator('.techverse-sidebar-frame').waitFor();console.log('participant dashboard sidebar retained')}
  await ctx.close();
 }
 await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
