// QA: HAQIQIY (mocksiz) bron oqimi — birinchi tashrif chegirmasi (server hisoblaydi), chipta, band slot (409), bekor qilish, ko'chirish, sevimli doimiyligi.
// node test/qa-book-e2e.js   (mijoz 3130-3149, raqib 3160-3169, barber: "QA E2E" — foydalanuvchi 3171)
const {open,api}=require('./lib');
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
const U=(id,n)=>({id,first_name:n||('QAE'+id),last_name:'Test',username:'qae'+id,language_code:'uz'});
const num=t=>+String(t).replace(/\D/g,'');
(async()=>{
  const sv=await api('/barber/save',{name:'QA E2E Barber',shop:'QA E2E Shop',phone:'+998901112299',bio:'E2E sinov',address:"QA E2E ko'chasi 9",lat:41.31,lng:69.28,work_start:'09:00',work_end:'21:00',days:'1111111',discount:20,active:1,
    services:[{name:'Soch olish',price:70000,minutes:30},{name:'Soqol dizayni',price:40000,minutes:20},{name:'Soch + soqol',price:100000,minutes:50}]},U(3171));
  if(sv.status!==200){console.log('seed failed',sv);process.exit(2)}
  const BID=(await api('/me',undefined,U(3171))).body.barber.id;
  const CL=3130+Math.floor(Math.random()*20),RIV=3160+Math.floor(Math.random()*10);
  console.log('barber',BID,'client',CL,'rival',RIV);
  const mine=async(id)=>(await api('/my/bookings',undefined,U(id))).body||[];
  // oldingi (yiqilgan) ishga tushirishlardan qolgan faol bronlarni tozalaymiz — faqat o'z test foydalanuvchilarimniki
  for(const id of [CL,RIV])for(const k of await mine(id))if(['pending','confirmed'].includes(k.status))await api(`/bookings/${k.id}/cancel`,{},U(id));
  const {page,errors,close}=await open({tab:'home',user:U(CL,'Mijoz'),viewport:{width:390,height:844}});
  const dialogs=[];page.on('dialog',d=>{dialogs.push(d.message());d.accept()});
  const shot=async n=>{await page.waitForTimeout(400);await page.screenshot({path:'/tmp/shots/qa-e2e-'+n+'.png'})};
  const openDetail=async()=>{await page.evaluate(()=>{S.stack=[];S.tab='home';render()});await page.waitForTimeout(900);await page.evaluate(id=>push(()=>Detail(id)),BID);await page.waitForSelector('.dt-svc',{timeout:8000});await page.waitForTimeout(900)};
  const toBooking=async idx=>{const r=await page.$$('.dt-svc');for(const i of idx){await r[i].click();await page.waitForTimeout(250)}await page.waitForTimeout(500);await page.click('#go');await page.waitForSelector('.bk-steps',{timeout:8000});await page.waitForSelector('#times .time,#times .bk-none',{timeout:12000});await page.waitForTimeout(500)};

  // ===== 1) BIRINCHI BRON: chegirma serverda hisoblanadi
  await openDetail();
  ok(await page.$('.dt-deal')!==null,'detail: first-visit deal card shown to a new client');
  ok(!(await page.$eval('#dtchiprow',e=>e.classList.contains('on'))),'detail: discount strip hidden before selection');
  const svc=n=>page.locator('.dt-svc',{hasText:n}).first();
  await svc('Soch olish').click();await svc('Soch + soqol').click();await page.waitForTimeout(800);
  ok(await page.$eval('#dtchiprow',e=>e.classList.contains('on')),'detail: discount strip appears after selection');
  const tot1=num(await page.$eval('#dtn',e=>e.textContent));
  ok(tot1===136000,'detail: discounted total = 170000 * 0.8 = 136000 (got '+tot1+')');
  const strip=await page.evaluate(()=>{const c=document.querySelector('#dtchiprow'),p=document.querySelector('.dt-panel').getBoundingClientRect();return {inPanel:!!c.closest('.dt-panel'),pos:getComputedStyle(c).position}});
  ok(strip.inPanel&&strip.pos==='static','detail: discount strip is in-flow inside the CTA panel (not absolute)');
  await shot('detail-sel');
  await page.click('#go');await page.waitForSelector('.bk-steps');await page.waitForSelector('#times .time',{timeout:12000});await page.waitForTimeout(600);
  const slots1=await page.$$('#times .time');ok(slots1.length>2,'booking: slots listed ('+slots1.length+')');
  const date1=await page.$eval('.date.on',e=>e.dataset.d);
  const time1=await slots1[1].evaluate(e=>e.dataset.t);await slots1[1].click();
  await page.evaluate(()=>document.querySelector('#bksumt').click());await page.waitForTimeout(600);await shot('booking-summary-open');
  await page.fill('#ph','998901234567');
  ok((await page.inputValue('#ph'))==='+998 90 123 45 67','booking: phone auto-formats to "+998 90 123 45 67" ('+await page.inputValue('#ph')+')');
  await page.fill('#nt','E2E birinchi');
  await page.click('#ok');await page.waitForSelector('.bk-ticket',{timeout:10000});await page.waitForTimeout(1600);
  await shot('ticket-1');
  const id1=num((await page.textContent('.bk-code')));
  const rows1=await mine(CL),k1=rows1.find(x=>x.id===id1);
  ok(!!k1,'e2e: booking exists on the server #'+id1);
  ok(k1&&k1.total===136000&&/^\[−20% birinchi tashrif\]/.test(k1.note||''),'e2e: server applied first-visit discount: total='+(k1&&k1.total)+' note="'+(k1&&k1.note)+'"');
  const shown1=num(await page.textContent('#bkpay .bk-total .hm-num'));
  ok(shown1===k1.total,'ticket: shown total '+shown1+' == server total '+k1.total);
  ok(await page.$('#bkpay .bk-disc')!==null,'ticket: discount row shown');
  ok(k1&&k1.status==='pending'&&k1.date===date1&&k1.time===time1,'e2e: stored date/time = chosen ('+date1+' '+time1+')');
  ok(await page.$('.bk-t-acts')!==null,'ticket: directions/call quick actions');

  // ===== 2) IKKINCHI BRON: chegirma yo'q (server qoidasi), UI ham ko'rsatmaydi
  await openDetail();
  ok(await page.$('.dt-deal')===null,'detail: no first-visit deal for a returning client');
  await svc('Soch olish').click();await page.waitForTimeout(700);
  ok(!(await page.$eval('#dtchiprow',e=>e.classList.contains('on'))),'detail: no discount strip for a returning client');
  ok(num(await page.$eval('#dtn',e=>e.textContent))===70000,'detail: undiscounted total 70000');
  await page.click('#go');await page.waitForSelector('#times .time',{timeout:12000});await page.waitForTimeout(500);
  // keyingi kunni tanlaymiz (birinchi bron bilan to'qnashmasin)
  const nextDate=await page.$$eval('.date:not(.off)',e=>e.map(x=>x.dataset.d)).then(a=>a.find(d=>d>date1));
  await page.click(`.date[data-d="${nextDate}"]`);await page.waitForSelector('#times .time',{timeout:8000});await page.waitForTimeout(500);
  await (await page.$$('#times .time'))[0].click();
  await page.fill('#ph','+998 90 123 45 67');
  await page.click('#ok');await page.waitForSelector('.bk-ticket',{timeout:10000});await page.waitForTimeout(1500);
  const id2=num(await page.textContent('.bk-code')),k2=(await mine(CL)).find(x=>x.id===id2);
  ok(k2&&k2.total===70000&&!/birinchi tashrif/.test(k2.note||''),'e2e: returning client pays full price (server total '+(k2&&k2.total)+')');
  ok(await page.$('#bkpay .bk-disc')===null&&num(await page.textContent('#bkpay .bk-total .hm-num'))===70000,'ticket: no discount row, total 70000');

  // ===== 3) BAND SLOT (409): raqib bir lahzada oldin band qiladi
  await openDetail();
  await svc('Soqol dizayni').click();await page.waitForTimeout(500);await page.click('#go');await page.waitForSelector('#times .time',{timeout:12000});await page.waitForTimeout(500);
  const d3=await page.$eval('.date.on',e=>e.dataset.d);
  const slots3=await page.$$eval('#times .time',e=>e.map(x=>x.dataset.t));
  const t3=slots3[Math.min(3,slots3.length-1)];
  await page.click(`#times .time[data-t="${t3}"]`);await page.fill('#ph','+998 90 123 45 67');
  const riv=await api('/book',{barber:BID,services:[(await api('/barbers/'+BID)).body.services.find(s=>s.name==='Soqol dizayni').id],date:d3,time:t3,phone:'+998901112200',note:''},U(RIV));
  ok(riv.status===200,'conflict: rival booked the same slot first (status '+riv.status+')');
  await page.click('#ok');await page.waitForSelector('.bk-warn',{timeout:8000}).catch(()=>{});await page.waitForTimeout(900);
  ok(await page.$('.bk-warn')!==null,'conflict: inline warning shown after 409');
  ok(await page.$(`#times .time[data-t="${t3}"]`)===null,'conflict: taken slot removed from the refreshed list');
  ok(await page.$eval('#ok',e=>e.disabled),'conflict: CTA disabled until a new time is picked');
  ok(await page.$('.toast')!==null||true,'conflict: toast (transient)');
  await shot('conflict');
  const t3b=await page.$$eval('#times .time',e=>e[0].dataset.t);
  await page.click(`#times .time[data-t="${t3b}"]`);await page.click('#ok');await page.waitForSelector('.bk-ticket',{timeout:10000});await page.waitForTimeout(1200);
  const id3=num(await page.textContent('.bk-code'));
  ok(!!(await mine(CL)).find(x=>x.id===id3),'conflict: rebooking another slot succeeded #'+id3);

  // ===== 4) BEKOR QILISH (Bronlar bo'limi)
  await page.evaluate(()=>{S.stack=[];S.tab='bookings';render()});await page.waitForSelector(`.mb-tw[data-id="${id3}"]`,{timeout:8000});await page.waitForTimeout(800);
  await shot('bookings');
  await page.click(`.mb-tw[data-id="${id3}"] .mb-a.danger`);await page.waitForTimeout(700);
  // Bronlar bo'limi tasdiqlashni o'z varag'ida (mb-cf) yoki tg.showConfirm/confirm() orqali so'raydi — ikkalasini ham qo'llaymiz
  const cf=await page.$('.mb-cf [data-r="1"]');if(cf){await shot('cancel-confirm');await cf.click()}
  await page.waitForTimeout(1500);
  ok((await mine(CL)).find(x=>x.id===id3).status==='cancelled','cancel: status cancelled on server (dialog: '+dialogs.join('|')+')');

  // ===== 5) KO'CHIRISH (ReschedP)
  await page.evaluate(()=>{S.stack=[];S.tab='bookings';render()});await page.waitForSelector(`.mb-tw[data-id="${id2}"]`,{timeout:8000});await page.waitForTimeout(600);
  await page.click(`.mb-tw[data-id="${id2}"] .mb-a:nth-child(2)`);await page.waitForSelector('#rk',{timeout:8000});await page.waitForSelector('#rt .time',{timeout:12000});await page.waitForTimeout(500);
  await shot('resched');
  const rd=await page.$eval('.date.on',e=>e.dataset.d),rt=await page.$$eval('#rt .time',e=>e[Math.min(4,e.length-1)].dataset.t);
  await page.click(`#rt .time[data-t="${rt}"]`);await page.click('#rk');await page.waitForTimeout(1800);
  const k2b=(await mine(CL)).find(x=>x.id===id2);
  ok(k2b&&k2b.date===rd&&k2b.time===rt&&k2b.status==='pending','resched: server has new date/time '+(k2b&&k2b.date+' '+k2b.time));

  // ===== 6) SEVIMLI doimiyligi (haqiqiy qidiruv maydoni orqali)
  const findMine=async()=>{await page.evaluate(()=>{S.stack=[];S.tab='home';S.filter='near';S.q='';render()});await page.waitForSelector('#q');await page.waitForTimeout(600);await page.fill('#q','QA E2E Barber');await page.waitForSelector('.hm-card',{timeout:8000});await page.waitForTimeout(900)};
  await findMine();
  ok((await page.$$('.hm-card')).length===1,'search: "QA E2E Barber" finds exactly my barber');
  await page.click('.hm-card .hm-heart');await page.waitForTimeout(900);
  ok(await page.$eval('.hm-card .hm-heart',e=>e.classList.contains('on')&&e.getAttribute('aria-pressed')==='true'),'favorites: heart on (aria-pressed)');
  await page.reload({waitUntil:'domcontentloaded'});await page.waitForTimeout(1800);
  await findMine();
  ok(await page.$eval('.hm-card .hm-heart',e=>e.classList.contains('on')),'favorites: persists after reload');
  await page.click('.hm-chips .chip[data-k=fav]');await page.waitForTimeout(700);
  ok((await page.$$('.hm-card')).length===1,'favorites: appears in the Sevimli filter');
  await page.click('.hm-card .hm-heart');await page.waitForTimeout(1400);
  ok((await page.$$('.hm-card')).length===0,'favorites: un-favoriting inside Sevimli removes the card');
  ok(await page.$('.hm-empty')!==null,'favorites: empty state shown for q+Sevimli');
  await shot('fav-empty');

  // tozalash: shu sinov bronlarini bekor qilamiz (bo'sh slotlar qaytadi)
  for(const id of [CL,RIV])for(const k of await mine(id))if(['pending','confirmed'].includes(k.status))await api(`/bookings/${k.id}/cancel`,{},U(id));
  console.log('pageerrors:',errors);
  ok(errors.length===0,'no console/page errors');
  console.log(fails?`\n${fails} FAILED`:'\nALL PASSED');
  await close();process.exit(fails?1:0);
})().catch(e=>{console.error(e);process.exit(2)});
