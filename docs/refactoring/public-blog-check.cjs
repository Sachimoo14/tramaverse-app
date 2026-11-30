const {chromium}=require(process.env.TEMP+'/tramaverse-preview-tools/node_modules/playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 for(const member of [false,true]){
  const ctx=await browser.newContext(),page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  if(member){const r=await ctx.request.post('http://localhost:8000/api/method/login',{form:{usr:'peserta.demo@example.com',pwd:process.env.TV_LEARNER_PASSWORD}});if(!r.ok())throw Error('Login failed')}
  for(const width of [1440,390]){
   await page.setViewportSize({width,height:900});
   await page.goto('http://localhost:8000/lms/news-events');await page.locator('.tramaverse-topnav').waitFor();
   if(await page.locator('.techverse-sidebar-frame,.digital-hero-member').count())throw Error('Member layout in public Blog');
   await page.goto('http://localhost:8000/lms/news-events/category/Artikel');await page.locator('.tramaverse-topnav').waitFor();
   if(await page.locator('.techverse-sidebar-frame').count())throw Error('Sidebar in public category');
   const detail=await page.locator('a[href*="/news-events/"]').evaluateAll(links=>links.map(a=>a.href).find(h=>!h.includes('/category/')));
   if(detail){await page.goto(detail);await page.locator('.tramaverse-topnav').waitFor();if(await page.locator('.techverse-sidebar-frame').count())throw Error('Sidebar in public article')}
   console.log(member?'Active participant session':'Guest',width,'Blog, category, detail OK');
  }
  if(errors.length)throw Error(errors.join('\n'));await ctx.close();
 }
 await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
