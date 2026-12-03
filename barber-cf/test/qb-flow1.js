// dashboard amallari: tasdiqlash / rad / bajarildi / kelmadi
const {boot,mkU}=require('./qb-lib');const {api}=require('./lib');
const iso=n=>{const d=new Date(Date.now()+5*3600e3+n*86400e3);return d.toISOString().slice(0,10)};
(async()=>{
  const A=mkU(3401,'QB Jasur');const ba=(await api('/me',undefined,A)).body.barber,S=ba.services[0].id;
  const day=2,mk=async(cid,nm,pick)=>{const sl=(await api(`/slots?barber=${ba.id}&date=${iso(day)}&services=${S}`,undefined,A)).body.slots;const r=await api('/book',{barber:ba.id,services:[S],date:iso(day),time:sl[pick],phone:'+998907770000',note:'',name:nm},mkU(cid));return r.body.id};
  const ids=[await mk(3430,'QBFlow Bir',0),await mk(3431,'QBFlow Ikki',2),await mk(3432,'QBFlow Uch',4),await mk(3433,'QBFlow Tort',6)];
  console.log('ids',ids);
  const {page,errors,close,snap,dash}=await boot(3401);
  await dash('all');await page.waitForTimeout(1500);
  const card=id=>`.bb-bk[data-id="${id}"]`;
  // 1: tasdiqlash
  await page.click(`${card(ids[0])} .bb-btn.go`);await page.waitForTimeout(900);
  console.log('after confirm: status pill',await page.textContent(`${card(ids[0])} .bb-pill`));
  // 2: rad etish (arm 2 bosish)
  await page.click(`${card(ids[1])} .bb-btn.no`);await page.waitForTimeout(300);
  console.log('arm text',await page.textContent(`${card(ids[1])} .bb-btn.no`));
  await snap('flow-arm',200);
  await page.click(`${card(ids[1])} .bb-btn.no`);await page.waitForTimeout(900);
  console.log('after reject pill',await page.textContent(`${card(ids[1])} .bb-pill`),'acts?',await page.$(`${card(ids[1])} .bb-acts`)!==null);
  // 3: confirm -> done
  await page.click(`${card(ids[2])} .bb-btn.go`);await page.waitForTimeout(900);
  await page.click(`${card(ids[2])} .bb-btn.go`);await page.waitForTimeout(900);
  console.log('after done',await page.textContent(`${card(ids[2])} .bb-pill`));
  // 4: confirm -> noshow
  await page.click(`${card(ids[3])} .bb-btn.go`);await page.waitForTimeout(900);
  await page.click(`${card(ids[3])} .bb-btn.no`);await page.waitForTimeout(250);await page.click(`${card(ids[3])} .bb-btn.no`);await page.waitForTimeout(900);
  console.log('after noshow',await page.textContent(`${card(ids[3])} .bb-pill`));
  // seg 'new': pending bron qolganlarini tekshirish; stats tiles
  console.log('tiles',await page.$$eval('.bb-st',els=>els.map(e=>e.textContent.replace(/\s+/g,' '))));
  console.log('counts',await page.$$eval('.bb-cnt',els=>els.map(e=>e.id+':'+e.textContent)));
  // 'new' segmentda tasdiqlash: kartochka chiqib ketishi
  const id5=await mk(3434,'QBFlow Besh',8);
  await page.evaluate(()=>BarberDash('new'));await page.waitForTimeout(1500);
  console.log('new seg cards',await page.$$eval('#bl .bb-bk',e=>e.length));
  await page.click(`${card(id5)} .bb-btn.go`);await page.waitForTimeout(250);await snap('flow-out',100);await page.waitForTimeout(900);
  console.log('after confirm in new: card exists?',await page.$(card(id5))!==null);
  // xato holati: boshqa bron holati o'zgargan (server rad etadi) -> toast err
  await api(`/barber/bookings/${ids[0]}/status`,{status:'done'},A);
  // kartochka eski holatda ko'rsatiladi (clientda)
  await page.evaluate(()=>{S.bseg='all';BB.rows&&bbList()});
  await page.waitForTimeout(500);
  const hasBtn=await page.$(`${card(ids[0])} .bb-btn.go`);
  console.log('stale go btn exists',!!hasBtn);
  if(hasBtn){await hasBtn.click();await page.waitForTimeout(700);console.log('toast',await page.textContent('.toast').catch(()=>null));await snap('flow-err',100)}
  console.log('errors',errors);await close();
})();
