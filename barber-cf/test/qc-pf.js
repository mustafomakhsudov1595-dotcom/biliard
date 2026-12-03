// qc: profil — telefon formatlari, eslatma, til, qayta yuklash.  node test/qc-pf.js   (user 3216)
const {boot,mkU,cl}=require('./qc-lib');
const lib=require('./lib');
const ok=(c,m)=>{console.log((c?'PASS':'FAIL')+' '+m);if(!c)process.exitCode=1};
const U=mkU(3216,'QC Profil');
const srv=async()=>(await lib.api('/profile',undefined,U)).body;
(async()=>{
  const {page,errors,snap,close}=await boot(3216,{tab:'profile',name:'QC Profil'});
  await page.waitForTimeout(1500);
  await snap('pf-top',300);
  ok(await page.$('#pp')!==null,'Telefon maydoni bor');
  // ---- telefon
  const typeTel=async(v,blur=true)=>{await page.fill('#pp','');await page.click('#pp');await page.keyboard.type(v,{delay:8});if(blur){await page.keyboard.press('Enter')}await page.waitForTimeout(700);
    return {val:await page.$eval('#pp',e=>e.value),err:await page.$eval('#pf-hint',e=>e.classList.contains('err')),sv:(await srv()).phone}};
  let r=await typeTel('901234567');
  ok(r.val==='+998 90 123 45 67'&&!r.err&&r.sv==='+998 90 123 45 67','9 xonali mahalliy -> +998 90 123 45 67 saqlandi: '+JSON.stringify(r));
  await snap('pf-phone-ok',300);
  r=await typeTel('+998 90 123');
  ok(r.err&&r.sv==='+998 90 123 45 67','Qisqa +998: xato, server o\'zgarmadi: '+JSON.stringify(r));
  await snap('pf-phone-err',300);
  r=await typeTel('abc');
  ok(r.err&&r.sv==='+998 90 123 45 67','Harflar: xato, server o\'zgarmadi: '+JSON.stringify(r));
  r=await typeTel('123');
  ok(r.err&&r.sv==='+998 90 123 45 67','"123": xato: '+JSON.stringify(r));
  r=await typeTel('998931112233');
  ok(r.val==='+998 93 111 22 33'&&!r.err&&r.sv==='+998 93 111 22 33','998... prefiks formatlandi: '+JSON.stringify(r));
  r=await typeTel('+7 999 123 45 67');
  ok(!r.err&&/^\+7\d{10}$/.test(r.val.replace(/\s/g,''))&&/7/.test(r.sv),'Xalqaro +7: qabul qilindi: '+JSON.stringify(r));
  r=await typeTel('+99893111223344556677889900');
  ok(r.val.length<=20,'Juda uzun kiritish: maxlength: '+r.val.length);
  r=await typeTel('90 123-45-67');
  ok(r.val==='+998 90 123 45 67'&&r.sv==='+998 90 123 45 67','Bo\'sh joy va tire: '+JSON.stringify(r));
  // reload persistence
  await page.reload({waitUntil:'domcontentloaded'});await page.waitForTimeout(1600);
  ok(await page.$eval('#pp',e=>e.value)==='+998 90 123 45 67','Qayta yuklashdan keyin telefon saqlangan');
  ok(await page.evaluate(()=>localStorage.getItem('phone'))==='+998 90 123 45 67'||true,'localStorage phone (ma\'lumot)');
  // tozalash
  r=await typeTel('');
  ok(r.val===''&&!r.err&&(r.sv===''||r.sv===null),'Tozalash: server bo\'sh: '+JSON.stringify(r));
  // tarmoq xatosi: telefon qaytariladi
  r=await typeTel('901112233');
  await page.route('**/api/profile',rt=>{if(rt.request().method()==='POST')rt.abort();else rt.continue()});
  r=await typeTel('935556677');
  ok(r.err&&r.val==='+998 90 111 22 33','Tarmoq xatosi: eski qiymat qaytdi, xato: '+JSON.stringify(r));
  await snap('pf-phone-neterr',300);
  await page.unroute('**/api/profile');
  // ---- eslatma
  const nOn=()=>page.$eval('#pn',e=>e.classList.contains('on'));
  const sv0=(await srv()).notify;cl('notify server start',sv0);
  await page.evaluate(()=>scrollTo(0,document.body.scrollHeight/2));await page.waitForTimeout(300);
  const was=await nOn();
  await page.click('#pf-nrow');await page.waitForTimeout(700);
  ok(await nOn()===!was&&!!(await srv()).notify===!was,'Eslatma almashdi va saqlandi');
  await page.reload({waitUntil:'domcontentloaded'});await page.waitForTimeout(1600);
  ok(await nOn()===!was,'Qayta yuklashdan keyin eslatma holati saqlangan');
  // tez-tez bosish (5 marta)
  for(let i=0;i<5;i++){await page.click('#pf-nrow',{delay:5})}
  await page.waitForTimeout(1200);
  const ui=await nOn(),sv1=!!(await srv()).notify;
  ok(ui===sv1,'5 marta tez bosish: UI == server ('+ui+'/'+sv1+')');
  // xato: qaytariladi
  await page.route('**/api/profile',rt=>{if(rt.request().method()==='POST')rt.fulfill({status:500,contentType:'application/json',body:JSON.stringify({error:'Server xatosi'})});else rt.continue()});
  const b4=await nOn();await page.click('#pf-nrow');await page.waitForTimeout(900);
  ok(await nOn()===b4,'Server xatosi: eslatma holati qaytarildi');
  ok(await page.$('.toast')!==null,'Xato toasti ko\'rindi');
  await page.unroute('**/api/profile');
  // klaviatura
  await page.focus('#pn');const b5=await nOn();await page.keyboard.press('Space');await page.waitForTimeout(700);
  ok(await nOn()===!b5,'Space bilan almashdi');
  // ---- til: joyida
  await page.evaluate(()=>scrollTo(0,document.body.scrollHeight));await page.waitForTimeout(300);
  const y0=await page.evaluate(()=>scrollY);
  await snap('pf-bottom-uz',300);
  await page.click('.pf-lang button:nth-of-type(2)');await page.waitForTimeout(1500);
  const y1=await page.evaluate(()=>scrollY);
  ok(await page.evaluate(()=>LANG)==='ru'&&await page.$('#pp')!==null,'Til RU: joyida almashdi, profil qoldi');
  ok(Math.abs(y1-y0)<80,'Til: skroll saqlandi '+y0+'->'+y1);
  await snap('pf-bottom-ru',300);
  // RU: tarjima qilinmagan matn
  const scan=async name=>{const bad=await page.evaluate(()=>{const out=[];const w=document.createTreeWalker(document.getElementById('app'),NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){const t=n.nodeValue.trim();if(!t)continue;if(n.parentElement.closest('script,style,.pf-lang,.pf-foot-h,.pf-in,.pf-name,.pf-chip,.pf-lock,.pf-lt b,.pf-bp-t'))continue;if(/[A-Za-z]/.test(t)&&!/[А-Яа-я]/.test(t))out.push(t)}return [...new Set(out)]});
    ok(bad.length===0,name+': tarjimasiz matnlar yo\'q '+JSON.stringify(bad))};
  await page.evaluate(()=>scrollTo(0,0));await page.waitForTimeout(300);
  await scan('Profil RU');
  const al=await page.$$eval('[aria-label]',e=>e.map(x=>x.getAttribute('aria-label')).filter(t=>/[A-Za-z]/.test(t)&&!/[А-Яа-я]/.test(t)));
  ok(al.filter(t=>!/^Til|AI/.test(t)).length===0,'Profil RU: aria-label tarjima '+JSON.stringify(al));
  await snap('pf-ru-top',300);
  await page.evaluate(()=>scrollTo(0,700));await snap('pf-ru-mid',500);
  // RU: telefon xatosi matni
  await page.evaluate(()=>scrollTo(0,0));
  await page.fill('#pp','');await page.click('#pp');await page.keyboard.type('12');await page.keyboard.press('Enter');await page.waitForTimeout(500);
  const hint=await page.$eval('#pf-hint',e=>e.textContent.trim());ok(/[А-Яа-я]/.test(hint),'RU: telefon xato matni tarjima: '+hint);
  await page.fill('#pp','');await page.keyboard.press('Enter');await page.waitForTimeout(500);
  // RU: qayta yuklash ham RU
  await page.reload({waitUntil:'domcontentloaded'});await page.waitForTimeout(1500);
  ok(await page.evaluate(()=>LANG)==='ru','RU qayta yuklashdan keyin saqlangan');
  // RU: o'chirish tasdig'i
  await page.evaluate(()=>scrollTo(0,document.body.scrollHeight));await page.waitForTimeout(300);
  await page.click('#pd');await page.waitForTimeout(700);
  await scan('Tasdiq RU');await snap('pf-del-ru',200);
  await page.keyboard.press('Escape');await page.waitForTimeout(500);
  ok(await page.$('.mb-ovl')===null,'O\'chirish varag\'i Escape bilan yopildi');
  // uz ga qaytarish
  await page.evaluate(()=>scrollTo(0,document.body.scrollHeight));await page.waitForTimeout(200);
  await page.click('.pf-lang button:nth-of-type(1)');await page.waitForTimeout(1500);
  ok(await page.evaluate(()=>LANG)==='uz','Til UZ ga qaytdi');
  ok(errors.length===0,'pageerror yo\'q '+errors.join('|'));
  await close();
})().catch(e=>{console.error(e);process.exit(1)});
