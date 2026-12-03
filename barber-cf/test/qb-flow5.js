const {boot,mkU,openX}=require('./qb-lib');const {api}=require('./lib');
const svg=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="600" height="800"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#58a"/><stop offset="1" stop-color="#222"/></linearGradient></defs><rect width="600" height="800" fill="url(#g)"/><circle cx="300" cy="300" r="105" fill="#ddd"/></svg>`);
(async()=>{
  // A) leaflet yo'q
  let u=mkU(3406,'QB NoMap');let {page,errors,close}=await openX({user:u,noLeaflet:true});
  await page.evaluate(async()=>{S.me=await api('/me');S.tab='profile';S.stack=[];S.pseg='me';Profile()});await page.waitForTimeout(600);
  await page.evaluate(()=>{push(()=>BarberForm())});await page.waitForTimeout(1300);
  console.log('A map el',await page.$('#bbm')!==null,'coords txt',(await page.textContent('#bbmc')).trim());
  await page.screenshot({path:'/tmp/shots/qb-nomap.png',fullPage:false});
  await page.evaluate(()=>window.scrollTo(0,500));await page.waitForTimeout(400);await page.screenshot({path:'/tmp/shots/qb-nomap2.png'});
  await page.click('#gl');await page.waitForTimeout(1200);
  console.log('A coords after geoloc',(await page.textContent('#bbmc')).trim(),await page.$eval('#bbmc',e=>e.className));
  await page.fill('[data-k="name"]','QB No Map');await page.fill('[data-k="phone"]','+998901230000');
  await page.click('#sv');await page.waitForTimeout(1500);
  const me=(await api('/me',undefined,u)).body.barber;console.log('A saved',me&&[me.lat,me.lng]);
  console.log('A errors',errors);await close();
  // B) geolokatsiya rad
  u=mkU(3407,'QB NoGeo');({page,errors,close}=await openX({user:u,geo:false}));
  await page.evaluate(async()=>{S.me=await api('/me');S.tab='profile';S.stack=[];S.pseg='me';Profile()});await page.waitForTimeout(600);
  await page.evaluate(()=>{push(()=>BarberForm())});await page.waitForTimeout(1300);
  await page.click('#gl');await page.waitForTimeout(1500);
  console.log('B toast',await page.textContent('.toast').catch(()=>null),'btn dis',await page.$eval('#gl',e=>e.disabled),'coords',(await page.textContent('#bbmc')).trim());
  console.log('B errors',errors);await close();
  // C) tahrirlash rejimi: rasm, ko'rinish, chegirma
  ({page,errors,close}=await boot(3402,{}));
  await page.evaluate(async()=>{S.me=await api('/me');S.tab='profile';S.stack=[];S.pseg='panel';BarberDash('new')});await page.waitForTimeout(1200);
  await page.click('.bb-edit');await page.waitForTimeout(1300);
  console.log('C title',await page.textContent('.bb-hd h1'),'name',await page.inputValue('[data-k="name"]'));
  await page.setInputFiles('#pf',{name:'p.svg',mimeType:'image/svg+xml',buffer:svg});await page.waitForTimeout(1500);
  console.log('C photo style',(await page.$eval('#pv',e=>e.style.backgroundImage)).slice(0,40));
  await page.click('#act');console.log('C vis off',await page.$eval('#act',e=>e.getAttribute('aria-checked')));
  await page.screenshot({path:'/tmp/shots/qb-edit-vis.png'});
  await page.evaluate(()=>document.querySelector('#dr').scrollIntoView({block:'center'}));
  await page.evaluate(()=>{const r=document.querySelector('#dr');r.value=25;r.dispatchEvent(new Event('input',{bubbles:true}))});
  console.log('C disc',await page.textContent('#dv'));
  await page.click('#sv');await page.waitForTimeout(1600);
  let me2=(await api('/me',undefined,mkU(3402))).body.barber;console.log('C saved active',me2.active,'disc',me2.discount);
  console.log('C dash chips',await page.$$eval('.bb-chip',e=>e.map(x=>x.textContent.trim())));
  await page.screenshot({path:'/tmp/shots/qb-dash-off.png'});
  // qayta yoqish
  await page.click('.bb-edit');await page.waitForTimeout(1200);await page.click('#act');await page.click('.bb-dpre button[data-v="0"]');await page.click('#sv');await page.waitForTimeout(1500);
  me2=(await api('/me',undefined,mkU(3402))).body.barber;console.log('C restored active',me2.active,'disc',me2.discount);
  console.log('C errors',errors);await close();
})();
