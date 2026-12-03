// qb yordamchi: barber sifatida kirish, skrinshot, overflow tekshiruvi
const lib=require('./lib');const {initData}=lib;const {chromium}=require('playwright');
const open=lib.open;
const mkU=(id,n)=>({id,first_name:n||'QBMijoz'+id,last_name:'T',username:'qb'+id,language_code:'uz'});
async function boot(id,{w=390,h=844,lang,tab='profile'}={}){
  const user=mkU(id,{3401:'QB Jasur',3402:'QB Long',3403:'QB Empty'}[id]);
  const o=await open({tab,user,viewport:{width:w,height:h}});
  const {page}=o;
  if(lang==='ru')await page.evaluate(()=>{localStorage.setItem('lang','ru')}).then(()=>page.reload({waitUntil:'domcontentloaded'})).then(()=>page.waitForTimeout(900));
  const ovf=async n=>{const r=await page.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,bad:[...document.querySelectorAll('#app *')].filter(e=>{const r=e.getBoundingClientRect();return r.right>innerWidth+1&&r.width>0&&!e.closest('.bb-ds,.chips,.dates,.leaflet-container,.bb-aura,.bb-promo-shine,.bb-stripes,.bb-qrf-spin')&&!/aura|shine|stripes|qrf-spin|bb-scan|\brip\b/.test(e.className)}).slice(0,5).map(e=>(e.className||e.tagName)+'|'+Math.round(e.getBoundingClientRect().right))}));if(r.sw>r.cw||r.bad.length)console.log('OVERFLOW',n,JSON.stringify(r))};
  const snap=async(n,wait=800,full=false)=>{await page.waitForTimeout(wait);await ovf(n);await page.screenshot({path:`/tmp/shots/qb-${n}.png`,fullPage:full})};
  const dash=async(seg='new')=>{await page.evaluate(async s=>{S.me=await api('/me');S.tab='profile';S.stack=[];S.pseg='panel';BarberDash(s)},seg)};
  const pushFn=async(f,...a)=>{await page.evaluate(([f,a])=>{S.stack=[];push(()=>window[f](...a))},[f,a])};
  return {...o,snap,dash,pushFn,ovf};
}
module.exports={boot,mkU};

// leaflet yo'q / geolokatsiya rad etilgan variantlar uchun: o'z kontekstimiz
async function openX({user,w=390,h=844,noLeaflet=false,geo=true,tab='profile',tilesFail=false}){
  const browser=await chromium.launch();
  const ctx=await browser.newContext({viewport:{width:w,height:h},deviceScaleFactor:2,isMobile:true,hasTouch:true,geolocation:geo?{latitude:41.3111,longitude:69.2797}:undefined,permissions:geo?['geolocation']:[],locale:'uz-UZ'});
  const data=initData(user);
  await ctx.addInitScript(d=>{window.Telegram={WebApp:{initData:d,initDataUnsafe:{user:JSON.parse(new URLSearchParams(d).get('user'))},ready(){},expand(){},close(){},setHeaderColor(){},setBackgroundColor(){},setBottomBarColor(){},disableVerticalSwipes(){},openLink(u){window.__opened=u},openTelegramLink(u){window.__opened=u},HapticFeedback:{impactOccurred(){},notificationOccurred(){},selectionChanged(){}},BackButton:{show(){},hide(){},onClick(){},offClick(){}}}}},data);
  const page=await ctx.newPage();const errors=[];
  page.on('pageerror',e=>errors.push('pageerror: '+e.message));page.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource/.test(m.text()))errors.push('console: '+m.text())});
  await page.route(/telegram\.org|fonts\.g|unpkg|cdn\./,r=>r.abort());
  if(noLeaflet)await page.route('**/vendor/leaflet.js',r=>r.abort());
  await page.route('**/tiles/**',r=>{if(tilesFail)return r.fulfill({status:502,body:'x'});r.fulfill({status:200,contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="#e8e2d6"/><path d="M0 100H256M120 0V256" stroke="#fbd98a" stroke-width="14"/></svg>'})});
  await page.goto(lib.BASE+'/?tab='+tab,{waitUntil:'domcontentloaded'});await page.waitForTimeout(1200);
  return {page,ctx,errors,close:()=>browser.close()};
}
module.exports.openX=openX;
