// qc yordamchi (3200-3299): kirish, skrinshot, overflow tekshiruvi
const lib=require('./lib');
const mkU=(id,n)=>({id,first_name:n||'QC Mijoz '+(id-3210),last_name:'T',username:'qc'+id,language_code:'uz'});
const DEF={3201:'QC Jasur',3202:'QC Long',3203:'QC Ali',3211:'QC Bosh',3212:'QC Ochadi'};
const cl=(...a)=>console.log(...a);
const {chromium}=require('playwright');
async function openTz({user,w,h,scale,tab,tz,lang}){
  const browser=await chromium.launch();
  const ctx=await browser.newContext({viewport:{width:w,height:h},deviceScaleFactor:scale,isMobile:true,hasTouch:true,geolocation:{latitude:41.3111,longitude:69.2797},permissions:['geolocation'],locale:'uz-UZ',timezoneId:tz});
  const data=lib.initData(user);
  await ctx.addInitScript(d=>{window.Telegram={WebApp:{initData:d,initDataUnsafe:{user:JSON.parse(new URLSearchParams(d).get('user'))},ready(){},expand(){},close(){},setHeaderColor(){},setBackgroundColor(){},setBottomBarColor(){},disableVerticalSwipes(){},openLink(u){window.__opened=u},openTelegramLink(u){window.__opened=u},HapticFeedback:{impactOccurred(){},notificationOccurred(){},selectionChanged(){}},BackButton:{show(){},hide(){},onClick(){},offClick(){}},MainButton:{show(){},hide(){},setText(){},onClick(){}},colorScheme:'dark',platform:'ios',version:'8.0'}}},data);
  const page=await ctx.newPage();const errors=[];
  page.on('pageerror',e=>errors.push('pageerror: '+e.message));page.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource/.test(m.text()))errors.push('console: '+m.text())});
  await page.route(/telegram\.org|fonts\.g|unpkg|cdn\./,r=>r.abort());
  await page.route(/images\.unsplash\.com/,r=>r.abort());
  await page.route('**/tiles/**',r=>r.fulfill({status:200,contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="#e8e2d6"/></svg>'}));
  if(lang==='ru')await ctx.addInitScript(()=>{try{localStorage.setItem('lang','ru')}catch(e){}});
  await page.goto(lib.BASE+'/?tab='+tab,{waitUntil:'domcontentloaded'});await page.waitForTimeout(1200);
  return {page,ctx,errors,close:()=>browser.close()};
}
async function boot(id,{w=390,h=844,lang,tab='profile',name,scale=2,tz}={}){
  const user=mkU(id,name||DEF[id]);
  const o=tz?await openTz({user,w,h,scale,tab,tz,lang}):await lib.open({tab,user,viewport:{width:w,height:h},scale});
  const {page}=o;
  if(lang==='ru'&&!tz){await page.evaluate(()=>{localStorage.setItem('lang','ru')});await page.reload({waitUntil:'domcontentloaded'});await page.waitForTimeout(1100)}
  const ovf=async n=>{const r=await page.evaluate(()=>{const W=document.documentElement.clientWidth;return {sw:document.documentElement.scrollWidth,cw:W,
    bad:[...document.querySelectorAll('#app *')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&(r.right>W+1||r.left<-1)&&!e.closest('.tp-rail,.chips,.leaflet-container')&&!/aura|shine|stripes|rays|ill-g|tp-sp|\brip\b|pf-ai-bd|pf-ring|tp-ring|tp-crown/.test(String(e.className&&e.className.baseVal!==undefined?e.className.baseVal:e.className))}).slice(0,6).map(e=>(e.className&&e.className.baseVal!==undefined?'svg':e.className||e.tagName)+'|L'+Math.round(e.getBoundingClientRect().left)+'R'+Math.round(e.getBoundingClientRect().right))}});
    if(r.sw>r.cw||r.bad.length)cl('OVERFLOW',n,JSON.stringify(r));return r};
  const snap=async(n,wait=900,full=false)=>{await page.waitForTimeout(wait);const r=await ovf(n);await page.screenshot({path:`/tmp/shots/qc-${n}.png`,fullPage:full});return r};
  const go=async(tab,stack)=>{await page.evaluate(([t,s])=>{S.tab=t;S.stack=[];if(s)S.seg=s;render()},[tab,null])};
  return {...o,snap,ovf,go,user};
}
module.exports={boot,mkU,cl,iso:n=>new Date(Date.now()+5*3600e3+n*864e5).toISOString().slice(0,10)};
