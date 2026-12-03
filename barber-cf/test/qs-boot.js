// QS: boot tajribasi — splash, kechikkan CSS/JS, xato holatlari. node test/qs-boot.js [W] [H] [suffix]
const {chromium}=require('playwright');const lib=require('./lib');
const W=+process.argv[2]||390,H=+process.argv[3]||844,SUF=process.argv[4]||'',P=process.env.QSP||'/';
(async()=>{
  const browser=await chromium.launch();
  const ctx=await browser.newContext({viewport:{width:W,height:H},deviceScaleFactor:2,isMobile:true,hasTouch:true,geolocation:{latitude:41.3111,longitude:69.2797},permissions:['geolocation'],locale:'uz-UZ'});
  const data=lib.initData({id:3003,first_name:'QS Boot',language_code:'uz'});
  await ctx.addInitScript(d=>{window.Telegram={WebApp:{initData:d,initDataUnsafe:{user:JSON.parse(new URLSearchParams(d).get('user'))},ready(){},expand(){},close(){},setHeaderColor(){},setBackgroundColor(){},setBottomBarColor(){},disableVerticalSwipes(){},onEvent(){},openLink(u){window.__opened=u},openTelegramLink(u){window.__opened=u},HapticFeedback:{impactOccurred(){},notificationOccurred(){},selectionChanged(){}},BackButton:{show(){},hide(){},onClick(){},offClick(){}},colorScheme:'dark',platform:'ios',version:'8.0',safeAreaInset:{top:0,bottom:0},contentSafeAreaInset:{top:0,bottom:0}}}},data);
  const page=await ctx.newPage();const errors=[];
  page.on('pageerror',e=>errors.push('pageerror: '+e.message));page.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource/.test(m.text()))errors.push('console: '+m.text())});
  await page.route(/telegram\.org|fonts\.g|unpkg|cdn\./,r=>r.abort());
  await page.route(/images\.unsplash\.com/,r=>r.abort());
  await page.route('**/tiles/**',r=>r.abort());
  // sekin tarmoq: CSS va JS 1.4s kechikadi
  await page.route(/\/(css|js)\/[a-z]+\.(css|js)/,async r=>{await new Promise(x=>setTimeout(x,1400));r.continue()});
  const t0=Date.now();
  await page.goto(lib.BASE+P+'?tab=home',{waitUntil:'commit'});
  await page.waitForTimeout(350);await page.screenshot({path:`/tmp/shots/qs-boot1${SUF}.png`});
  console.log('t',Date.now()-t0,'splash?',await page.evaluate(()=>!!document.getElementById('splash')));
  await page.waitForTimeout(1900);await page.screenshot({path:`/tmp/shots/qs-boot2${SUF}.png`});
  await page.waitForTimeout(2200);await page.screenshot({path:`/tmp/shots/qs-boot3${SUF}.png`});
  console.log('t',Date.now()-t0,'splash?',await page.evaluate(()=>!!document.getElementById('splash')),'bootOK',await page.evaluate(()=>window.__bootOK));
  // render xatosi: Top() ichida xato -> butun ekran xato
  await page.evaluate(()=>{window.__Top=Top;Top=async()=>{throw new Error('Test xatosi 500')};});
  await page.evaluate(()=>{S.tab='top';S.stack=[];render()});await page.waitForTimeout(900);
  await page.screenshot({path:`/tmp/shots/qs-fatal1${SUF}.png`});
  // oflayn xato
  await page.evaluate(()=>{Top=async()=>{setPage('<div class="sk"></div>');throw new TypeError('Failed to fetch')};render()});await page.waitForTimeout(900);
  await page.screenshot({path:`/tmp/shots/qs-fatal2${SUF}.png`});
  // retry: Top tiklanadi
  await page.evaluate(()=>{Top=window.__Top});await page.click('.fatal .btn');await page.waitForTimeout(2000);
  console.log('after retry has .tp?',await page.evaluate(()=>!!document.querySelector('.tp')));
  console.log('errors',errors);
  await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
