// BarberForm: ro'yxatdan o'tish, validatsiya, xarita
const {boot,mkU,openX}=require('./qb-lib');const {api}=require('./lib');
(async()=>{
  const ID=+process.argv[2]||3405;const u=mkU(ID,'QB Yangi');
  const {page,errors,close}=await openX({user:u});
  const snap=async(n,w=300)=>{await page.waitForTimeout(w);await page.screenshot({path:`/tmp/shots/qb-${n}.png`})};
  await page.evaluate(async()=>{S.me=await api('/me');S.tab='profile';S.stack=[];S.pseg='me';Profile()});await page.waitForTimeout(800);
  await snap('c-profile');
  await page.evaluate(()=>{push(()=>BarberForm())});await page.waitForTimeout(1500);
  const bad=async()=>page.$$eval('.bad',e=>e.map(x=>x.dataset.f||x.dataset.sec));
  const toast=async()=>page.textContent('.toast').catch(()=>null);
  const save=async()=>{await page.click('#sv');await page.waitForTimeout(900)};
  await save();console.log('1',await toast(),await bad());await snap('c-bad-name',600);
  await page.fill('[data-k="name"]','QB Yangi Barber');await save();console.log('2',await toast(),await bad());
  await page.fill('[data-k="phone"]','+998 90 555 44 33');await save();console.log('3',await toast(),await bad());await snap('c-bad-loc',700);
  // xaritaga bosish
  const box=await page.$eval('#bbm',e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}});
  console.log('map box',box);
  await page.mouse.click(box.x+box.w*0.35,box.y+box.h*0.6);await page.waitForTimeout(700);
  console.log('coords after tap',await page.textContent('#bbmc'),'bad',await bad());
  await snap('c-tap',500);
  // pin sudrash
  const pin=await page.$eval('.bb-pin-b',e=>{const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}});
  await page.mouse.move(pin.x,pin.y);await page.mouse.down();await page.mouse.move(pin.x+40,pin.y-20,{steps:8});await page.waitForTimeout(150);await snap('c-drag',50);await page.mouse.move(pin.x+70,pin.y-30,{steps:6});await page.mouse.up();await page.waitForTimeout(700);
  console.log('coords after drag',await page.textContent('#bbmc'));
  // vaqt: noto'g'ri
  await page.evaluate(()=>{});
  // vaqt tanlagich: boshlanish 21:00, tugash 20:00 -> xato
  await page.click('[data-tm="work_start"]');await page.waitForTimeout(500);await snap('c-time',300);
  await page.click('.bb-tm-g.h [data-h="21"]');await page.click('.bb-tm-g.m [data-m="15"]');console.log('preview',await page.textContent('.bb-tm-v'));
  await page.click('.bb-tm-ok');await page.waitForTimeout(500);
  console.log('time btn',await page.$$eval('[data-tm] b',e=>e.map(x=>x.textContent)));
  await save();console.log('time',await toast(),await bad());await snap('c-bad-time',600);
  await page.click('[data-tm="work_start"]');await page.waitForTimeout(400);await page.click('.bb-tm-g.h [data-h="10"]');await page.click('.bb-tm-g.m [data-m="30"]');await page.click('.bb-tm-ok');await page.waitForTimeout(400);
  console.log('time btn',await page.$$eval('[data-tm] b',e=>e.map(x=>x.textContent)));
  // kunlarni hammasini o'chirish
  for(let i=0;i<6;i++)await page.click(`[data-day="${i}"]`);
  await save();console.log('days',await toast(),await bad());
  for(let i=0;i<6;i++)await page.click(`[data-day="${i}"]`);
  await snap('c-days',300);
  // xizmatlarni o'chirish
  await page.click('[data-del="0"]');await page.waitForTimeout(500);
  console.log('svc rows',await page.$$eval('.bb-svc',e=>e.length));
  await save();console.log('svc',await toast(),await bad());await snap('c-bad-svc',600);
  await page.click('#asv');await page.waitForTimeout(700);
  await page.fill('.bb-svc-name','Soch olish QB');
  await page.fill('.bb-num input[data-f="price"]','65000');
  await page.click('.bb-dpre button[data-v="20"]');
  console.log('disc',await page.textContent('#dv'));
  await save();console.log('final',await toast(),await bad());
  await page.waitForTimeout(1200);
  console.log('dash?',await page.$('.bb-dash')!==null);
  const me=(await api('/me',undefined,u)).body.barber;console.log('saved',me&&{lat:me.lat,lng:me.lng,days:me.days,disc:me.discount,svcs:me.services.map(s=>s.name+':'+s.price)});
  console.log('errors',errors);await close();
})();
