// A soha funksional tekshiruv: Home → Detail → Booking (mock book/report) + Reschedule + waitlist.
// node test/customer-flow.js
// Ma'lumotga bog'liq emas: sinov o'zining noyob barberini yaratadi (foydalanuvchi 3181, nom — har yurishda yangi token)
// va faqat shu barber bilan ishlaydi; boshqa agentlar bazaga barber qo'shsa ham natija o'zgarmaydi.
const {open,api}=require('./lib');
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
const U=id=>({id,first_name:'QAFlow'+id,last_name:'Test',username:'qaflow'+id,language_code:'uz'});
(async()=>{
  const TOKEN='QAFLOW'+Date.now().toString(36).toUpperCase();
  const BODY={name:TOKEN+' Barber',shop:'QA Flow Shop',phone:'+998901112200',bio:'Sinov barberi',address:"QA Flow ko'chasi 1",lat:41.3111,lng:69.2797,work_start:'09:00',work_end:'21:00',days:'1111111',discount:0,active:1,
    services:[{name:'Soch olish',price:55000,minutes:30},{name:'Soqol dizayni',price:35000,minutes:20},{name:'Soch + soqol',price:80000,minutes:50}]};
  const sv=await api('/barber/save',BODY,U(3181));
  if(sv.status!==200){console.log('seed barber failed',sv);process.exit(2)}
  const BID=(await api('/me',undefined,U(3181))).body.barber.id;
  const {page,errors,close}=await open({tab:'home',user:{id:3180,first_name:'Flow'},viewport:{width:390,height:844}});
  const calls=[];
  page.on('request',r=>{if(r.url().includes('/api/')&&r.method()==='POST')calls.push(r.method()+' '+new URL(r.url()).pathname+' '+(r.postData()||''))});
  await page.route('**/api/report',r=>r.fulfill({status:200,contentType:'application/json',body:'{"ok":true}'}));
  await page.route('**/api/book',r=>r.fulfill({status:200,contentType:'application/json',body:'{"id":777}'}));
  await page.route('**/api/waitlist',r=>r.fulfill({status:200,contentType:'application/json',body:'{"ok":true}'}));
  await page.route('**/api/favorites',async r=>{ // sevimlini DB'ga yozmaymiz
    if(r.request().method()==='POST'){const b=JSON.parse(r.request().postData());global.FAV=global.FAV||new Set();global.FAV.has(b.barber)?global.FAV.delete(b.barber):global.FAV.add(b.barber);return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({fav:global.FAV.has(b.barber)})})}
    r.fulfill({status:200,contentType:'application/json',body:JSON.stringify([...(global.FAV||[])])});
  });
  await page.evaluate(()=>{S.stack=[];render()});await page.waitForTimeout(1800);
  await page.waitForFunction(()=>typeof hmSt!=='undefined'&&hmSt.rows&&hmSt.rows.length>0,null,{timeout:8000});
  const cards=async()=>(await page.$$('.hm-card')).length,total=()=>page.evaluate(()=>hmSt.rows.length);

  // ---- HOME
  ok(await page.$('.hm-card')!==null,'home: cards rendered');
  ok((await page.$$('.hm-chips .chip')).length===5,'home: 5 filter chips');
  ok((await page.textContent('.hm-hello h1')).includes('Flow'),'home: greeting uses Telegram first name');
  await page.click('.hm-chips .chip[data-k=fav]');await page.waitForTimeout(500);
  ok(await page.evaluate(()=>S.filter)==='fav'&&await page.$('.hm-empty')!==null,'home: fav filter -> empty state');
  await page.click('.hm-empty .btn');await page.waitForTimeout(600);
  ok(await cards()===await total()&&await page.evaluate(()=>S.filter)==='near','home: "Barchasini ko\'rsatish" resets (cards == rows)');
  await page.click('.hm-chips .chip[data-k=open]');await page.waitForTimeout(500);
  await page.click('.hm-chips .chip[data-k=cheap]');await page.waitForTimeout(500);
  const prices=await page.$$eval('.hm-card .hm-pr .hm-num',e=>e.map(x=>+x.textContent.replace(/\D/g,'')));
  ok(prices.every((p,i)=>!i||prices[i-1]<=p),'home: cheap filter sorts ascending ('+prices.length+' cards)');
  await page.click('.hm-chips .chip[data-k=near]');await page.waitForTimeout(400);
  await page.fill('#q',TOKEN);
  await page.waitForFunction(()=>hmSt.rows&&hmSt.rows.length===1,null,{timeout:6000}).catch(()=>{});await page.waitForTimeout(500);
  ok(await cards()===1,'home: search narrows to the unique barber (1 card)');
  ok(await page.$eval('#qclr',e=>e.classList.contains('on')),'home: clear button visible');
  await page.click('#qclr');
  await page.waitForFunction(()=>hmSt.rows&&hmSt.rows.length>1,null,{timeout:6000}).catch(()=>{});await page.waitForTimeout(600);
  ok(await cards()===await total()&&await cards()>1&&await page.evaluate(()=>S.q)==='','home: clear restores list (cards == rows > 1)');
  await page.fill('#q',TOKEN);
  await page.waitForFunction(()=>hmSt.rows&&hmSt.rows.length===1,null,{timeout:6000}).catch(()=>{});await page.waitForTimeout(500);
  // heart
  await page.click('.hm-card .hm-heart');await page.waitForTimeout(500);
  ok(await page.$eval('.hm-card .hm-heart',e=>e.classList.contains('on')),'home: heart toggled on');
  await page.click('.hm-card .hm-heart');await page.waitForTimeout(400);
  ok(!(await page.$eval('.hm-card .hm-heart',e=>e.classList.contains('on'))),'home: heart toggled off');
  // location pill
  ok(await page.$eval('#hmloc',e=>e.classList.contains('on')),'home: loc pill on');
  ok((await page.textContent('.hm-card .hm-dist')).trim()==='Yonida','home: exact position shows "Yonida" (not "0 m")');

  // ---- DETAIL
  await page.click('.hm-card');await page.waitForSelector('.dt-name',{timeout:6000}).catch(()=>{});await page.waitForTimeout(1500);
  ok(await page.$('.dt-name')!==null&&(await page.textContent('.dt-name')).includes(TOKEN),'detail: opened from card (own barber)');
  ok((await page.$$('.dt-svc')).length===3,'detail: 3 services');
  ok(await page.$eval('#go',e=>e.disabled),'detail: CTA disabled with no selection');
  ok((await page.textContent('.dt-stats')).includes('Yonida')&&!/\b0 m\b/.test(await page.textContent('.dt-stats')),'detail: distance stat says "Yonida" at the exact spot');
  const rows=await page.$$('.dt-svc');
  await rows[0].click();await page.waitForTimeout(300);await rows[1].click();await page.waitForTimeout(700);
  ok(!(await page.$eval('#go',e=>e.disabled)),'detail: CTA enabled after select');
  const tot=await page.$eval('#dtn',e=>+e.textContent.replace(/\D/g,''));
  const svcs=await page.$$eval('.dt-svc.sel .dt-svc-pr .hm-num',e=>e.map(x=>+x.textContent.replace(/\D/g,'')));
  ok(tot===svcs.reduce((a,b)=>a+b,0),'detail: live total = '+tot);
  await rows[0].click();await page.waitForTimeout(500);
  ok((await page.$$('.dt-svc.sel')).length===1,'detail: deselect works');
  await rows[0].click();await page.waitForTimeout(300);
  await page.click('#fv');await page.waitForTimeout(500);
  ok(await page.$eval('#fvt',e=>e.classList.contains('on'))&&await page.$eval('#fvi',e=>e.classList.contains('on')),'detail: fav syncs both buttons');
  await page.click('#fvt');await page.waitForTimeout(500);
  ok(!(await page.$eval('#fvi',e=>e.classList.contains('on'))),'detail: fav toggles off');
  await page.click('#sh');await page.waitForTimeout(200);
  ok((await page.evaluate(()=>window.__opened||'')).includes('t.me/share/url'),'detail: share opens telegram share');
  await page.click('.dt-act:first-child');await page.waitForTimeout(200);
  ok((await page.evaluate(()=>window.__opened||'')).includes('maps/dir'),'detail: route link');
  await page.evaluate(()=>document.querySelector('#rp').scrollIntoView());await page.waitForTimeout(300);
  await page.click('#rp');await page.waitForTimeout(500);
  ok(await page.$('.dt-ovl')!==null,'detail: report sheet opens');
  await page.click('#rps');await page.waitForTimeout(300);
  ok(await page.$('.dt-ovl')!==null,'detail: empty reason rejected');
  await page.fill('#rpt','Test shikoyat');await page.click('#rps');await page.waitForTimeout(700);
  ok(await page.$('.dt-ovl')===null&&calls.some(c=>c.includes('/api/report')&&c.includes('Test shikoyat')),'detail: report submitted');
  await page.evaluate(()=>window.scrollTo(0,0));await page.waitForTimeout(300);

  // ---- BOOKING
  await page.click('#go');await page.waitForSelector('.bk-steps',{timeout:6000}).catch(()=>{});await page.waitForTimeout(2500);
  ok(await page.$('.bk-steps')!==null,'booking: opened');
  ok(await page.$eval('#ok',e=>e.disabled),'booking: confirm disabled until time');
  const dsel=await page.$eval('.date.on',e=>e.dataset.d);
  ok(!!dsel,'booking: date preselected '+dsel);
  const times=await page.$$('#times .time');ok(times.length>0,'booking: slots listed '+times.length);
  await times[2].click();await page.waitForTimeout(400);
  ok(!(await page.$eval('#ok',e=>e.disabled)),'booking: confirm enabled after time');
  // noto'g'ri telefon -> so'rov yuborilmaydi
  await page.fill('#ph','12');const before=calls.length;await page.click('#ok');await page.waitForTimeout(500);
  ok(calls.length===before&&await page.$('.toast')!==null,'booking: invalid phone blocked client-side with toast');
  await page.fill('#ph','+998 90 123 45 67');await page.waitForTimeout(300);
  await page.fill('#nt','Qisqa qilib');
  await page.click('#ok');await page.waitForSelector('.bk-ticket',{timeout:6000}).catch(()=>{});await page.waitForTimeout(800);
  const bc=calls.find(c=>c.includes('/api/book'));
  ok(!!bc&&bc.includes('"phone":"+998 90 123 45 67"')&&bc.includes('"note":"Qisqa qilib"')&&bc.includes('"services":['),'booking: /book payload '+bc);
  ok(await page.$('.bk-ticket')!==null&&(await page.textContent('.bk-code')).includes('777'),'booking: success ticket with id');
  ok(await page.evaluate(()=>S.tab)==='bookings','booking: S.tab=bookings');
  await page.click('.bk-ok-act .btn:first-child');await page.waitForTimeout(1500);
  ok(await page.$('.bk-ticket')===null,'booking: "Bronlarimga o\'tish" navigates away');

  // ---- WAITLIST (slotlar yo'q)
  await page.route('**/api/slots*',r=>r.fulfill({status:200,contentType:'application/json',body:'{"slots":[],"minutes":30}'}));
  await page.evaluate(()=>{S.stack=[];S.tab='home';render()});await page.waitForTimeout(1200);
  await page.evaluate(id=>push(()=>Detail(id)),BID);await page.waitForTimeout(1800);
  await (await page.$$('.dt-svc'))[0].click();await page.click('#go');await page.waitForSelector('#wl',{timeout:9000}).catch(()=>{});
  ok(await page.$('#wl')!==null,'waitlist: button shown when no slots (after parallel next-day search)');
  await page.screenshot({path:'/tmp/shots/booking-waitlist.png'});
  await page.click('#wl');await page.waitForTimeout(700);
  ok(calls.some(c=>c.includes('/api/waitlist')),'waitlist: API called');
  ok(await page.$eval('#wl',e=>e.classList.contains('done')),'waitlist: joined state');
  await page.screenshot({path:'/tmp/shots/booking-waitlist2.png'});
  await page.unroute('**/api/slots*');

  // ---- RESCHEDULE
  await page.evaluate(()=>{S.stack=[];S.tab='bookings';render()});await page.waitForTimeout(800);
  await page.route('**/api/bookings/99/reschedule',r=>r.fulfill({status:200,contentType:'application/json',body:'{"ok":true}'}));
  await page.evaluate(b=>push(()=>ReschedP({id:99,barber_id:b,date:'2026-12-04',time:'10:00',minutes:60,services:'Soch olish'})),BID);await page.waitForSelector('#rk',{timeout:6000}).catch(()=>{});await page.waitForTimeout(2000);
  ok(await page.$('#rk')!==null&&await page.$eval('#rk',e=>e.disabled),'resched: opened, CTA disabled');
  await page.screenshot({path:'/tmp/shots/resched-1.png'});
  const rt=await page.$$('#rt .time');ok(rt.length>0,'resched: slots '+rt.length);
  await rt[1].click();await page.waitForTimeout(300);
  ok(!(await page.$eval('#rk',e=>e.disabled)),'resched: enabled after pick');
  await page.screenshot({path:'/tmp/shots/resched-2.png'});
  await page.click('#rk');await page.waitForTimeout(1500);
  ok(calls.some(c=>c.includes('/bookings/99/reschedule')),'resched: API called');

  console.log('pageerrors:',errors);
  ok(errors.length===0,'no console/page errors');
  console.log(fails?`\n${fails} FAILED`:'\nALL PASSED');
  await api('/barber/save',{...BODY,active:0},U(3181)).catch(()=>{}); // har yurishdagi vaqtinchalik barberni ro'yxatdan yashiramiz (umumiy bazani to'ldirmaslik uchun)
  await close();process.exit(fails?1:0);
})().catch(e=>{console.error(e);process.exit(2)});
