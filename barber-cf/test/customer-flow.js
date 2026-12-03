// A soha funksional tekshiruv: Home → Detail → Booking (mock book/report) + Reschedule + waitlist.
// node test/customer-flow.js
const {open}=require('./lib');
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
(async()=>{
  const {page,errors,close}=await open({tab:'home',user:{id:1601,first_name:'Flow'},viewport:{width:390,height:844}});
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

  // ---- HOME
  ok(await page.$('.hm-card')!==null,'home: cards rendered');
  ok((await page.$$('.hm-chips .chip')).length===5,'home: 5 filter chips');
  ok((await page.textContent('.hm-hello h1')).includes('Flow'),'home: greeting uses Telegram first name');
  const n0=(await page.$$('.hm-card')).length;
  await page.click('.hm-chips .chip[data-k=fav]');await page.waitForTimeout(500);
  ok(await page.evaluate(()=>S.filter)==='fav'&&await page.$('.hm-empty')!==null,'home: fav filter -> empty state');
  await page.click('.hm-empty .btn');await page.waitForTimeout(600);
  ok((await page.$$('.hm-card')).length===n0&&await page.evaluate(()=>S.filter)==='near','home: "Barchasini ko\'rsatish" resets');
  await page.click('.hm-chips .chip[data-k=open]');await page.waitForTimeout(500);
  await page.click('.hm-chips .chip[data-k=cheap]');await page.waitForTimeout(500);
  const prices=await page.$$eval('.hm-card .hm-pr .hm-num',e=>e.map(x=>+x.textContent.replace(/\D/g,'')));
  ok(prices.every((p,i)=>!i||prices[i-1]<=p),'home: cheap filter sorts ascending '+prices.join(','));
  await page.click('.hm-chips .chip[data-k=near]');await page.waitForTimeout(400);
  await page.fill('#q','Jasur');await page.waitForTimeout(1200);
  ok((await page.$$('.hm-card')).length===1,'home: search narrows to 1');
  ok(await page.$eval('#qclr',e=>e.classList.contains('on')),'home: clear button visible');
  await page.click('#qclr');await page.waitForTimeout(1000);
  ok((await page.$$('.hm-card')).length===n0,'home: clear restores list');
  // heart
  await page.click('.hm-card .hm-heart');await page.waitForTimeout(500);
  ok(await page.$eval('.hm-card .hm-heart',e=>e.classList.contains('on')),'home: heart toggled on');
  await page.click('.hm-card .hm-heart');await page.waitForTimeout(400);
  // location pill
  ok(await page.$eval('#hmloc',e=>e.classList.contains('on')),'home: loc pill on');

  // ---- DETAIL
  await page.click('.hm-card');await page.waitForTimeout(2200);
  ok(await page.$('.dt-name')!==null,'detail: opened from card');
  ok(await page.$eval('#go',e=>e.disabled),'detail: CTA disabled with no selection');
  const rows=await page.$$('.dt-svc');
  await rows[0].click();await page.waitForTimeout(300);await rows[1].click();await page.waitForTimeout(600);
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
  await page.click('#go');await page.waitForTimeout(3000);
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
  await page.click('#ok');await page.waitForTimeout(1800);
  const bc=calls.find(c=>c.includes('/api/book'));
  ok(!!bc&&bc.includes('"phone":"+998 90 123 45 67"')&&bc.includes('"note":"Qisqa qilib"')&&bc.includes('"services":['),'booking: /book payload '+bc);
  ok(await page.$('.bk-ticket')!==null&&(await page.textContent('.bk-code')).includes('777'),'booking: success ticket with id');
  ok(await page.evaluate(()=>S.tab)==='bookings','booking: S.tab=bookings');
  await page.click('.bk-ok-act .btn:first-child');await page.waitForTimeout(1500);
  ok(await page.$('.bk-ticket')===null,'booking: "Bronlarimga o\'tish" navigates away');

  // ---- WAITLIST (slotlar yo'q)
  await page.route('**/api/slots*',r=>r.fulfill({status:200,contentType:'application/json',body:'{"slots":[],"minutes":30}'}));
  await page.evaluate(()=>{S.stack=[];S.tab='home';render()});await page.waitForTimeout(1200);
  await page.evaluate(()=>push(()=>Detail(1)));await page.waitForTimeout(1800);
  await (await page.$$('.dt-svc'))[0].click();await page.click('#go');await page.waitForTimeout(4500);
  ok(await page.$('#wl')!==null,'waitlist: button shown when no slots');
  await page.screenshot({path:'/tmp/shots/booking-waitlist.png'});
  await page.click('#wl');await page.waitForTimeout(700);
  ok(calls.some(c=>c.includes('/api/waitlist')),'waitlist: API called');
  ok(await page.$eval('#wl',e=>e.classList.contains('done')),'waitlist: joined state');
  await page.screenshot({path:'/tmp/shots/booking-waitlist2.png'});
  await page.unroute('**/api/slots*');

  // ---- RESCHEDULE
  await page.evaluate(()=>{S.stack=[];S.tab='bookings';render()});await page.waitForTimeout(800);
  await page.route('**/api/bookings/99/reschedule',r=>r.fulfill({status:200,contentType:'application/json',body:'{"ok":true}'}));
  await page.evaluate(()=>push(()=>ReschedP({id:99,barber_id:1,date:'2026-12-04',time:'10:00',minutes:60,services:'Soch olish'})));await page.waitForTimeout(3000);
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
  await close();process.exit(fails?1:0);
})().catch(e=>{console.error(e);process.exit(2)});
