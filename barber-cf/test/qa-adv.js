// QA adversarial ekranlar: uzun nomlar, bo'sh barber, 30 ta xizmat, slotsiz (navbat), offline, joylashuv rad etilgan, RU rejimi.
// node test/qa-adv.js [W] [H] [suffix] [lang]    — skrinshotlar /tmp/shots/qa-adv-<nom><suffix>.png ; foydalanuvchi 3151, barber 3105 ("QA Ko'p Xizmat")
const {open,api}=require('./lib');const ids=require('/tmp/qa-ids.json');
const W=+process.argv[2]||390,H=+process.argv[3]||844,SUF=process.argv[4]||'',LANGX=process.argv[5]||'uz';
let bad=0;
(async()=>{
  const MU={id:3105,first_name:'QAMany',language_code:'uz'};
  const svcs=Array.from({length:30},(_,i)=>({name:`Xizmat ${i+1} — juda uzun nomli sinov xizmati`,price:20000+i*5000,minutes:15+(i%6)*10}));
  const sv=await api('/barber/save',{name:"QA Ko'p Xizmat",shop:'QA Many',phone:'+998901112233',bio:'30 ta xizmat sinovi',address:'QA manzil',lat:41.31,lng:69.28,work_start:'09:00',work_end:'21:00',days:'1111111',discount:0,active:1,services:svcs},MU);
  console.log('many save',sv.status,sv.body&&sv.body.error||'');
  const many=(await api('/me',undefined,MU)).body.barber.id;
  const {page,errors,close}=await open({tab:'home',user:{id:3151,first_name:'Aleksandr Konstantinovich Veryveryverylongname',language_code:LANGX},viewport:{width:W,height:H}});
  if(LANGX==='ru'){await page.evaluate(()=>{localStorage.setItem('lang','ru')});await page.reload({waitUntil:'domcontentloaded'});await page.waitForTimeout(1500)}
  const seen=new Set();
  // RU rejimida tarjima qilinmay qolgan (lotin harfli) matn tugunlarini yig'amiz
  const latin=async()=>{if(LANGX!=='ru')return;const a=await page.evaluate(()=>{const o=[],w=document.createTreeWalker(document.querySelector('#app')||document.body,NodeFilter.SHOW_TEXT);for(let n;n=w.nextNode();){const t=n.textContent.trim();if(/[A-Za-z]{3,}/.test(t)&&n.parentElement&&getComputedStyle(n.parentElement).display!=='none')o.push(t)}return o});for(const t of a)if(!/^QA|^QAFLOW|^Aleksandr|CARTO|OpenStreetMap|BARBER BOOK|^Xizmat \d+/.test(t))seen.add(t)};
  const shot=async n=>{await page.waitForTimeout(550);await latin();await page.screenshot({path:'/tmp/shots/qa-adv-'+n+SUF+'.png'})};
  // gorizontal toshib ketishni tekshirish (skroll konteynerlari tashqarida)
  const ovf=async n=>{const r=await page.evaluate(()=>{const w=innerWidth,out=[];
    const scr=e=>{for(let p=e.parentElement;p&&p!==document.body;p=p.parentElement){const o=getComputedStyle(p).overflowX;if(o==='auto'||o==='scroll'||o==='hidden'||o==='clip')return true}return false};
    for(const e of document.querySelectorAll('#app *')){const b=e.getBoundingClientRect();if(!b.width||!b.height)continue;if((b.right>w+1||b.left<-1)&&!scr(e)&&getComputedStyle(e).position!=='fixed')out.push((e.className&&e.className.baseVal===undefined?'.'+String(e.className).split(' ')[0]:e.tagName)+' '+Math.round(b.left)+'..'+Math.round(b.right))}
    return {sw:document.documentElement.scrollWidth,w,out:out.slice(0,6)}});
    if(r.sw>r.w||r.out.length){bad++;console.log('OVERFLOW',n,JSON.stringify(r))}};
  const det=async id=>{await page.evaluate(()=>{S.stack=[];S.tab='home';render()});await page.waitForTimeout(700);await page.evaluate(i=>push(()=>Detail(i)),id);await page.waitForTimeout(2200)};

  // --- Home: QA qidiruvi (uzun nom, rasmsiz, xizmatsiz) ---
  await page.evaluate(()=>{S.stack=[];S.tab='home';render()});await page.waitForSelector('#q');await page.fill('#q','QA');await page.waitForTimeout(1600);
  await shot('home-qa');await ovf('home-qa');
  await page.evaluate(()=>window.scrollTo(0,640));await shot('home-qa2');await ovf('home-qa2');
  await page.fill('#q','zzzyyyxxx');await page.waitForTimeout(1400);await shot('home-empty');
  await page.fill('#q','');await page.waitForTimeout(900);

  // --- Uzun nomli barber ---
  await det(ids.long);await shot('long1');await ovf('long1');
  await page.evaluate(()=>window.scrollTo(0,640));await shot('long2');await ovf('long2');
  await page.evaluate(()=>window.scrollTo(0,1500));await shot('long3');await ovf('long3');
  await page.evaluate(()=>window.scrollTo(0,99999));await shot('long4');await ovf('long4');

  // --- Bo'sh barber (rasm/bio/manzil yo'q, 1 xizmat) ---
  await det(ids.bare);await shot('bare1');await ovf('bare1');
  await page.evaluate(()=>window.scrollTo(0,99999));await shot('bare2');await ovf('bare2');
  const bs=await page.$$('.dt-svc');if(bs.length){await bs[0].click();await page.waitForTimeout(700);await shot('bare-sel');}

  // --- 30 ta xizmat ---
  await det(many);await shot('many1');await ovf('many1');
  await page.evaluate(()=>window.scrollTo(0,900));await shot('many2');
  const ms=await page.$$('.dt-svc');console.log('many services shown',ms.length);
  for(const i of [0,5,12,20,29])if(ms[i]){await ms[i].scrollIntoViewIfNeeded();await ms[i].click();await page.waitForTimeout(160)}
  await page.waitForTimeout(700);await shot('many-sel');await ovf('many-sel');
  await page.click('#go');await page.waitForTimeout(3200);await shot('many-bk1');await ovf('many-bk1');
  await page.click('#bksumt').catch(()=>{});await page.waitForTimeout(700);await shot('many-bk-sum');await ovf('many-bk-sum');

  // --- Haqiqatan slotsiz barber (ish vaqti 30 daqiqa, xizmat 90 daqiqa) -> navbat (waitlist) ---
  const ZU={id:3106,first_name:'QAZero',language_code:'uz'};
  await api('/barber/save',{name:'QA Slotsiz',shop:'QA Zero',phone:'+998901112244',bio:'',address:'QA',lat:41.31,lng:69.28,work_start:'09:00',work_end:'09:30',days:'1111111',discount:10,active:1,services:[{name:'Uzoq xizmat',price:90000,minutes:90}]},ZU);
  const zero=(await api('/me',undefined,ZU)).body.barber.id;
  await det(zero);const zs=await page.$$('.dt-svc');if(zs.length){await zs[0].click();await page.waitForTimeout(600);await page.click('#go');await page.waitForTimeout(5200);await shot('zero-bk');await ovf('zero-bk');
    await page.evaluate(()=>window.scrollTo(0,99999));await shot('zero-bk2');
    const w=await page.$('#wl,.bk-wl,[onclick*="waitlist"],button:has-text("Navbat")');console.log('waitlist control',!!w)}

  // --- Faqat dushanba ishlaydigan barber ---
  await det(ids.mon);const mb=await page.$$('.dt-svc');if(mb.length){await mb[0].click();await page.waitForTimeout(600);await page.click('#go');await page.waitForTimeout(4200);await shot('mon-bk');await ovf('mon-bk');
    await page.evaluate(()=>window.scrollTo(0,99999));await shot('mon-bk2')}

  // --- Offline: API ishlamaydi ---
  await page.evaluate(()=>{S.stack=[];S.tab='home';render()});await page.waitForTimeout(1500);
  await page.route(/\/api\//,r=>r.abort('internetdisconnected'));
  await page.evaluate(()=>loadList());await page.waitForTimeout(1500);await shot('off-home');await ovf('off-home');
  await page.evaluate(i=>push(()=>Detail(i)),ids.disc);await page.waitForTimeout(1800);await shot('off-detail');await ovf('off-detail');
  // server xatosi (500)
  await page.unroute(/\/api\//);
  await page.route(/\/api\/barbers\/\d+$/,r=>r.fulfill({status:500,contentType:'application/json',body:JSON.stringify({error:'Server xatosi: ichki xatolik yuz berdi'})}));
  await page.evaluate(()=>{S.stack=[];S.tab='home';render()});await page.waitForTimeout(1200);
  await page.evaluate(i=>push(()=>Detail(i)),ids.disc);await page.waitForTimeout(1800);await shot('err500-detail');await ovf('err500-detail');
  await page.unroute(/\/api\/barbers\/\d+$/);

  // --- Joylashuv rad etilgan ---
  await page.evaluate(()=>{navigator.geolocation.getCurrentPosition=(ok,er)=>er({code:1,message:'denied'})});
  await page.evaluate(()=>{S.stack=[];S.tab='home';S.loc=null;render()});await page.waitForTimeout(1800);
  await page.click('#hmloc');await page.waitForTimeout(900);await shot('loc-denied-toast');
  await page.waitForTimeout(3200);await shot('loc-denied');await ovf('loc-denied');

  if(seen.size)console.log('UNTRANSLATED (RU):\n  '+[...seen].join('\n  '));
  console.log('errors',errors,'overflows',bad);
  await close();
})().catch(e=>{console.error(e);process.exit(2)});
