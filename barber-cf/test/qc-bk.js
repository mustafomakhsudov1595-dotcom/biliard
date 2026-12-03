// Bronlar: cancel (tasdiqlash varag'i, xato yo'li, ikki marta bosish), baholash (ikki marta yuborish, allaqachon, xato), ko'chirish, qayta yozilish,
// bo'sh/xato/ko'p holatlar, jimgina yangilash.  node test/qc-bk.js   (foydalanuvchi 3215/3211/3214, barber 3201/3203)
const {boot,mkU,cl,iso}=require('./qc-lib');
const {api}=require('./lib');
const ok=(c,m)=>{console.log((c?'PASS':'FAIL')+' '+m);if(!c)process.exitCode=1};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const CL=mkU(3215),B1=mkU(3201,'QC Jasur'),B3=mkU(3203,'QC Ali');
(async()=>{
  // ---- tayyorlash
  const my0=(await api('/my/bookings',undefined,CL)).body||[];
  for(const k of my0.filter(k=>['pending','confirmed'].includes(k.status)))await api(`/bookings/${k.id}/cancel`,{},CL);
  const bid1=(await api('/me',undefined,B1)).body.barber.id,bid3=(await api('/me',undefined,B3)).body.barber.id;
  const sv1=(await api('/barbers/'+bid1,undefined,CL)).body.services,sv3=(await api('/barbers/'+bid3,undefined,CL)).body.services;
  let day=50+Math.floor(Math.random()*20),pick=0;
  const mk=async(bid,sv,bu,st)=>{for(let t=0;t<12;t++){const d=iso(day+Math.floor(t/4)),sl=(await api(`/slots?barber=${bid}&date=${d}&services=${sv[0].id}`,undefined,CL)).body.slots||[];const tm=sl[(pick*3+t)%Math.max(1,sl.length)];if(!tm)continue;
    const x=await api('/book',{barber:bid,services:[sv[0].id],date:d,time:tm,phone:'+998901003215'},CL);if(x.status!==200)continue;pick++;
    for(const s of {done:['confirmed','done'],pending:[],confirmed:['confirmed']}[st])await api(`/barber/bookings/${x.body.id}/status`,{status:s},bu);return x.body.id}throw new Error('slot yo\'q')};
  const dA=await mk(bid1,sv1,B1,'done'),dB=await mk(bid3,sv3,B3,'done');
  const pA=await mk(bid1,sv1,B1,'pending'),pB=await mk(bid3,sv3,B3,'confirmed');
  cl('ids',{dA,dB,pA,pB});

  const {page,errors,snap,close}=await boot(3215,{tab:'bookings',w:390,h:844});
  const reqs=[];page.on('request',r=>{const u=r.url();if(/\/api\/(review|bookings\/\d+\/cancel)/.test(u))reqs.push(r.method()+' '+u.replace(/^.*\/api/,''))});
  await page.evaluate(()=>{S.tab='bookings';S.stack=[];S.seg='up';render()});await page.waitForTimeout(1500);
  ok(await page.$$eval('.mb-tw',e=>e.length)===2,'Kelgusi: 2 ta karta');
  ok(await page.$$eval('.mb-next',e=>e.length)===1,'"Keyingi" belgisi 1 ta');
  await snap('bk-flow-up',200);

  // ---- bekor qilish: tasdiqlash varag'i
  await page.click(`.mb-tw[data-id="${pA}"] .mb-a.danger`);await page.waitForTimeout(700);
  ok(await page.$('.mb-ovl .mb-cf')!==null,'Tasdiqlash varag\'i ochildi');
  ok((await page.$eval('.mb-cf-m',e=>e.innerText)).includes('QC Jasur'),'Varaqda barber ismi/sana ko\'rinadi');
  await snap('bk-flow-confirm',100);
  ok(await page.evaluate(()=>document.activeElement&&document.activeElement.dataset.r)==='0','Fokus xavfsiz tugmada ("Yo\'q, qoldirish")');
  await page.click('.mb-cf [data-r="0"]');await page.waitForTimeout(500);
  ok(await page.$('.mb-ovl')===null,'"Yo\'q" — varaq yopildi');
  ok(reqs.filter(x=>x.includes('cancel')).length===0&&await page.$(`.mb-tw[data-id="${pA}"]`)!==null,'Bekor qilish yuborilmadi, karta joyida');
  // Escape va overlay bosish
  await page.click(`.mb-tw[data-id="${pA}"] .mb-a.danger`);await page.waitForTimeout(500);await page.keyboard.press('Escape');await page.waitForTimeout(450);
  ok(await page.$('.mb-ovl')===null,'Escape varaqni yopdi');
  await page.click(`.mb-tw[data-id="${pA}"] .mb-a.danger`);await page.waitForTimeout(500);await page.mouse.click(190,60);await page.waitForTimeout(450);
  ok(await page.$('.mb-ovl')===null,'Overlay bosish varaqni yopdi');
  // tarmoq xatosi
  await page.route('**/api/bookings/*/cancel',r=>r.abort());
  await page.click(`.mb-tw[data-id="${pA}"] .mb-a.danger`);await page.waitForTimeout(500);await page.click('.mb-cf [data-r="1"]');await page.waitForTimeout(900);
  ok((await page.$eval('.toast',e=>e.innerText).catch(()=>'')).includes("Internet aloqasi yo'q"),'Tarmoq xatosi: do\'stona xabar');
  ok(await page.$(`.mb-tw[data-id="${pA}"]`)!==null&&!(await page.$eval(`.mb-tw[data-id="${pA}"]`,e=>e.classList.contains('busy'))),'Xatodan keyin karta qaytdi (busy emas)');
  await snap('bk-flow-cancel-err',100);
  await page.unroute('**/api/bookings/*/cancel');
  // server xatosi 500
  await page.route('**/api/bookings/*/cancel',r=>r.fulfill({status:500,contentType:'application/json',body:JSON.stringify({error:'Server xatosi'})}));
  await page.click(`.mb-tw[data-id="${pA}"] .mb-a.danger`);await page.waitForTimeout(500);await page.click('.mb-cf [data-r="1"]');await page.waitForTimeout(900);
  ok((await page.$eval('.toast',e=>e.innerText).catch(()=>'')).includes('Server xatosi'),'Server xatosi toast');
  await page.unroute('**/api/bookings/*/cancel');
  // sekin so'rov + ikki marta bosish
  reqs.length=0;
  await page.route('**/api/bookings/*/cancel',async r=>{await sleep(900);r.continue()});
  await page.click(`.mb-tw[data-id="${pA}"] .mb-a.danger`);await page.waitForTimeout(500);await page.click('.mb-cf [data-r="1"]');await page.waitForTimeout(250);
  ok(await page.$eval(`.mb-tw[data-id="${pA}"]`,e=>e.classList.contains('busy')),'Yuborilayotganda karta busy');
  await page.evaluate(id=>cancelB(id),pA);await page.evaluate(id=>cancelB(id),pA);await page.waitForTimeout(1900);
  ok(reqs.filter(x=>x.includes('cancel')).length===1,'Ikki marta bosish: 1 ta so\'rov ('+reqs.filter(x=>x.includes('cancel')).length+')');
  await page.unroute('**/api/bookings/*/cancel');
  ok(await page.$(`.mb-tw[data-id="${pA}"]`)===null,'Bekor qilingan karta Kelgusidan ketdi');
  ok((await api('/my/bookings',undefined,CL)).body.find(k=>k.id===pA).status==='cancelled','Server: cancelled');
  {const c=await page.$$eval('.mb-seg em',e=>e.map(x=>+x.textContent));ok(c[0]===1&&c[1]>=3,'Hisoblagichlar Kelgusi=1, Tarix>=3: '+c.join())}
  // allaqachon bekor qilingan (boshqa qurilma): 404 → ro'yxat yangilanadi
  await api(`/bookings/${pB}/cancel`,{},CL);
  await page.click(`.mb-tw[data-id="${pB}"] .mb-a.danger`);await page.waitForTimeout(500);await page.click('.mb-cf [data-r="1"]');await page.waitForTimeout(1600);
  ok(await page.$(`.mb-tw[data-id="${pB}"]`)===null&&(await page.$eval('.mb-empty h3',e=>e.textContent).catch(()=>''))==="Kelgusi bronlar yo'q",'404: ro\'yxat yangilandi, bo\'sh holat ko\'rinadi');
  await snap('bk-flow-empty-up',300);

  // ---- Tarix + baholash
  await page.click('.mb-seg [data-s="past"]');await page.waitForTimeout(1200);
  await snap('bk-flow-past',200);
  ok(await page.$(`.mb-tw[data-id="${dA}"] .mb-b.gold`)!==null,'Baho berish tugmasi bor (done, bahosiz)');
  ok(await page.$(`.mb-tw.st-cancelled .mb-b:not(.gold)`)!==null,'Bekor qilingan kartada ham "Qayta yozilish" bor');
  await page.click(`.mb-tw[data-id="${dA}"] .mb-b.gold`);await page.waitForTimeout(900);
  ok(await page.$eval('#rs',e=>e.disabled),'Yuborish baho tanlanmaguncha o\'chiq');
  await snap('bk-flow-rate0',100);
  await page.click('.mb-star[data-i="3"]');await page.waitForTimeout(600);
  ok((await page.$eval('#rl',e=>e.textContent))==='Yaxshi','3 yulduz: "Yaxshi"');
  ok(await page.$$eval('.mb-star.on',e=>e.length)===3,'3 yulduz yondi');
  await page.fill('#rt','Test sharh '+'x'.repeat(30));
  ok((await page.$eval('#rc',e=>e.textContent)).startsWith('41/'),'Belgi hisoblagichi: '+await page.$eval('#rc',e=>e.textContent));
  await snap('bk-flow-rate3',100);
  // klaviatura: ArrowRight
  await page.focus('.mb-star[data-i="3"]');await page.keyboard.press('ArrowRight');await page.waitForTimeout(300);
  ok(await page.$$eval('.mb-star.on',e=>e.length)===4,'ArrowRight: 4 yulduz');
  // ikki marta yuborish
  reqs.length=0;
  await page.route('**/api/review',async r=>{await sleep(700);r.continue()});
  await page.evaluate(()=>{const b=document.querySelector('#rs');b.click();b.click();b.click()});await page.waitForTimeout(1200);
  ok(reqs.filter(x=>x.includes('/review')).length===1,'Ikki/uch marta yuborish: 1 ta so\'rov');
  ok(await page.$('.mb-done')!==null,'Muvaffaqiyat ko\'rinishi');
  await page.unroute('**/api/review');
  await page.click('.mb-sheet.done');await page.waitForTimeout(900);
  ok(await page.$('.mb-ovl')===null,'Muvaffaqiyat varag\'ini bosib yopish');
  ok(await page.$(`.mb-tw[data-id="${dA}"] .mb-rel.rated`)!==null&&await page.$(`.mb-tw[data-id="${dA}"] .mb-b.gold`)===null,'Kartada reyting, "Baho berish" yo\'q');
  const rv=(await api('/barbers/'+bid1,undefined,CL)).body.reviews;
  ok(rv.some(x=>x.rating===4&&x.text.startsWith('Test sharh')),'Server: sharh 4 yulduz');
  // allaqachon baholangan
  await page.evaluate(id=>rate(id),dA);await page.waitForTimeout(500);
  ok(await page.$('.mb-ovl')===null&&(await page.$eval('.toast',e=>e.innerText).catch(()=>'')).includes('Allaqachon'),'Allaqachon baholangan: toast, varaq yo\'q');
  // xato yo'li: tarmoq
  await page.click(`.mb-tw[data-id="${dB}"] .mb-b.gold`);await page.waitForTimeout(800);
  await page.click('.mb-star[data-i="5"]');await page.waitForTimeout(300);
  await page.route('**/api/review',r=>r.abort());
  await page.click('#rs');await page.waitForTimeout(900);
  ok(await page.$('.mb-ovl')!==null&&!(await page.$eval('#rs',e=>e.disabled)),'Tarmoq xatosi: varaq ochiq, tugma qayta yoqildi');
  ok((await page.$eval('.toast',e=>e.innerText).catch(()=>'')).includes("Internet"),'Tarmoq xatosi toast');
  await page.unroute('**/api/review');
  await page.route('**/api/review',r=>r.fulfill({status:400,contentType:'application/json',body:JSON.stringify({error:'Faqat yakunlangan bronga sharh yoziladi'})}));
  await page.click('#rs');await page.waitForTimeout(1000);
  ok(await page.$('.mb-ovl')===null,'400 (yakunlanmagan): varaq yopildi');
  await page.unroute('**/api/review');
  // sheetni pastga tortib yopish
  await page.click(`.mb-tw[data-id="${dB}"] .mb-b.gold`);await page.waitForTimeout(800);
  const gb=await page.$eval('.mb-gz',e=>{const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+10}});
  await page.mouse.move(gb.x,gb.y);await page.mouse.down();await page.mouse.move(gb.x,gb.y+60,{steps:4});await page.mouse.move(gb.x,gb.y+160,{steps:6});await page.mouse.up();await page.waitForTimeout(600);
  ok(await page.$('.mb-ovl')===null,'Tortib yopish');
  // 5 yulduz → konfetti, muvaffaqiyat
  await page.click(`.mb-tw[data-id="${dB}"] .mb-b.gold`);await page.waitForTimeout(800);await page.click('.mb-star[data-i="5"]');await page.click('#rs');await page.waitForTimeout(900);
  ok(await page.$('.cf')!==null,'5 yulduz: konfetti');await page.screenshot({path:'/tmp/shots/qc-bk-flow-rate-ok.png'});await page.waitForTimeout(2200);
  ok(await page.$('.mb-ovl')===null,'Avto-yopilish');

  // ---- qayta yozilish → Detail
  await page.click(`.mb-tw[data-id="${dA}"] .mb-b:not(.gold)`);await page.waitForTimeout(1500);
  ok(await page.evaluate(()=>S.stack.length)===1&&await page.$('.dt')!==null,'Qayta yozilish: Detail ochildi');
  await page.evaluate(()=>{S.stack=[];S.tab='bookings';render()});await page.waitForTimeout(1200);
  ok(await page.$eval('.mb-seg',e=>e.style.getPropertyValue('--i'))==='0','Tab orqali qaytish: doim "Kelgusi"');

  // ---- ko'chirish tugmasi (yangi faol bron)
  const pC=await mk(bid3,sv3,B3,'confirmed');
  await page.evaluate(()=>Bookings('up',true));await page.waitForTimeout(1300);
  await page.click(`.mb-tw[data-id="${pC}"] .mb-a:nth-child(2)`);await page.waitForTimeout(1800);
  ok(await page.evaluate(()=>S.stack.length)===1,'Ko\'chirish: ReschedP ochildi');
  await snap('bk-flow-resched',200);
  await page.evaluate(()=>{S.stack=[];S.tab='bookings';render()});await page.waitForTimeout(1000);

  // ---- jimgina yangilash: barber tasdiqlaydi → ilovaga qaytganda yangilanadi
  const pD=await mk(bid1,sv1,B1,'pending');
  await page.evaluate(()=>Bookings('up',true));await page.waitForTimeout(1300);
  ok((await page.$eval(`.mb-tw[data-id="${pD}"] .mb-pill`,e=>e.innerText))==='Kutilmoqda','pD: Kutilmoqda');
  await api(`/barber/bookings/${pD}/status`,{status:'confirmed'},B1);
  await page.evaluate(()=>{S._mbAt=0;document.dispatchEvent(new Event('visibilitychange'))});await page.waitForTimeout(1200);
  ok((await page.$eval(`.mb-tw[data-id="${pD}"] .mb-pill`,e=>e.innerText))==='Tasdiqlangan','visibilitychange: holat yangilandi (Tasdiqlangan)');
  // tozalash
  for(const id of [pC,pD])await api(`/bookings/${id}/cancel`,{},CL);

  cl('errors',errors);ok(errors.length===0,'pageerror yo\'q');await close();

  // ---- bo'sh foydalanuvchi + xato holati + ko'p tarix
  const e1=await boot(3211,{tab:'bookings'});
  await e1.page.evaluate(()=>{S.tab='bookings';S.seg='up';render()});await e1.snap('bk-empty-up',1500);
  await e1.page.click('.mb-seg [data-s="past"]');await e1.snap('bk-empty-past',900);
  ok(await e1.page.$eval('.mb-empty h3',e=>e.textContent)==="Tarix bo'sh",'Bo\'sh Tarix matni');
  await e1.page.route('**/api/my/bookings',r=>r.fulfill({status:500,contentType:'application/json',body:JSON.stringify({error:'Server xatosi'})}));
  await e1.page.evaluate(()=>{S.tab='bookings';S._mbRows=null;render()});await e1.snap('bk-error',1300);
  ok(await e1.page.$('.mb-empty.err')!==null,'Xato holati');
  await e1.page.unroute('**/api/my/bookings');await e1.page.click('.mb-empty.err .btn');await e1.page.waitForTimeout(1300);
  ok(await e1.page.$('.mb-empty.err')===null&&await e1.page.$('.mb-empty')!==null,'Qayta urinish ishladi');
  await e1.page.route('**/api/my/bookings',r=>r.abort());
  await e1.page.evaluate(()=>{S.tab='bookings';S._mbRows=null;render()});await e1.snap('bk-error-net',1300);
  ok((await e1.page.$eval('.mb-empty.err p',e=>e.textContent))==="Internet aloqasi yo'q",'Tarmoq yo\'q: xabar');
  ok(e1.errors.length===0,'pageerror yo\'q (bo\'sh/xato) '+e1.errors.join('|'));
  await e1.close();

  const m1=await boot(3214,{tab:'bookings'});
  const t0=Date.now();await m1.page.evaluate(()=>{S.tab='bookings';render()});await m1.page.waitForTimeout(1200);await m1.page.click('.mb-seg [data-s="past"]');await m1.page.waitForTimeout(1500);
  const n=await m1.page.$$eval('.mb-tw',e=>e.length);ok(n>=25,'Ko\'p tarix: '+n+' ta karta');
  cl('past render+wait ms',Date.now()-t0);
  await m1.snap('bk-many-past',300);await m1.page.evaluate(()=>scrollTo(0,document.body.scrollHeight));await m1.snap('bk-many-end',600);
  ok(m1.errors.length===0,'pageerror yo\'q (ko\'p) '+m1.errors.join('|'));
  await m1.close();
})().catch(e=>{console.error(e);process.exit(1)});
