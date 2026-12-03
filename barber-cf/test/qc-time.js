// Asia/Tashkent hisobi: qurilma vaqt mintaqasidan mustaqilmi? Qat'iy vaqt (Date.now) + 4 xil mintaqa.  node test/qc-time.js
const {boot,cl}=require('./qc-lib');
const ok=(c,m)=>{console.log((c?'PASS':'FAIL')+' '+m);if(!c)process.exitCode=1};
// 2026-12-03T19:30Z = Toshkent 2026-12-04 00:30 (Jum). LA: 12-03 11:30, Kiritimati: 12-04 09:30, UTC: 12-03 19:30
const T0='2026-12-03T19:30:00Z';
const row=(id,date,time,min,st='confirmed',o={})=>({id,barber_id:1,barber_name:'Vaqt Sinov '+id,shop:'Shop',photo:null,address:'x',lat:41.3,lng:69.2,services:'Soch olish',total:70000,minutes:min,date,time,start:+time.slice(0,2)*60+ +time.slice(3),status:st,rating:null,...o});
const ROWS=[
  row(901,'2026-12-04','02:00',30),            // bugun, 1 soat 30 daq
  row(902,'2026-12-04','00:00',60),            // hozir
  row(903,'2026-12-04','00:05',15),            // vaqti o'tdi
  row(904,'2026-12-05','10:00',30,'pending'),  // ertaga
  row(905,'2026-12-08','10:00',30),            // 4 kun
  row(906,'2026-12-03','23:00',30),            // kecha (Toshkent) — faol, lekin sanasi o'tgan → Tarix
  row(907,'2026-12-04','00:40',20,'pending'),  // bugun, 10 daq
];
(async()=>{
  for(const tz of ['Asia/Tashkent','America/Los_Angeles','Pacific/Kiritimati','UTC']){
    const {page,ctx,errors,close}=await boot(3211,{tab:'bookings',tz,w:390,h:844});
    await ctx.clock.setFixedTime(new Date(T0));
    await page.route('**/api/my/bookings',r=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(ROWS)}));
    await page.evaluate(()=>{S.tab='bookings';S.stack=[];S.seg='up';render()});await page.waitForTimeout(1500);
    const info=await page.evaluate(()=>({tz:Intl.DateTimeFormat().resolvedOptions().timeZone,nowLocal:new Date().toString().slice(0,24),
      cards:[...document.querySelectorAll('.mb-tw')].map(e=>({id:+e.dataset.id,rel:(e.querySelector('.mb-sub')?.innerText||'').replace(/\s+/g,' ').trim(),day:e.querySelector('.mb-date')?.innerText.replace(/\s+/g,' ').trim(),today:e.querySelector('.mb-date')?.classList.contains('is-today')})),
      counts:[...document.querySelectorAll('.mb-seg em')].map(e=>e.textContent)}));
    cl('---',tz,info.nowLocal);
    const by=Object.fromEntries(info.cards.map(c=>[c.id,c]));
    ok(info.cards.map(c=>c.id).join()==='902,903,907,901,904,905','['+tz+'] Kelgusi tartibi (sana+vaqt): '+info.cards.map(c=>c.id).join());
    ok(/1\s*soat\s*30\s*daq/.test(by[901].rel),'['+tz+'] 901: "1 soat 30 daq" -> '+by[901].rel);
    ok(by[901].today===true&&/JUM 4 DEK/i.test(by[901].day),'['+tz+'] 901: sana plitkasi bugun/Jum 4 Dek -> '+by[901].day);
    ok(/Hozir/.test(by[902].rel),'['+tz+'] 902: Hozir -> '+by[902].rel);
    ok(/Vaqti o'tdi/.test(by[903].rel),'['+tz+'] 903: Vaqti o\'tdi -> '+by[903].rel);
    ok(/10\s*daq/.test(by[907].rel),'['+tz+'] 907: 10 daq -> '+by[907].rel);
    ok(/Ertaga/.test(by[904].rel),'['+tz+'] 904: Ertaga -> '+by[904].rel);
    ok(/4\s*kun qoldi/.test(by[905].rel),'['+tz+'] 905: 4 kun qoldi -> '+by[905].rel);
    ok(!by[906],'['+tz+'] 906: kechagi faol bron Kelgusida emas');
    ok(info.counts.join()==='6,1','['+tz+'] hisoblagichlar '+info.counts.join());
    await page.click('.mb-seg [data-s="past"]');await page.waitForTimeout(1200);
    const past=await page.$$eval('.mb-tw',els=>els.map(e=>+e.dataset.id));
    ok(past.join()==='906','['+tz+'] Tarixda 906 (sanasi o\'tgan faol bron): '+past.join());
    ok(await page.$$eval('.mb-tw .mb-acts .mb-b',e=>e.length)===1,'['+tz+'] 906: "Qayta yozilish" tugmasi bor');
    if(tz==='Pacific/Kiritimati')await page.screenshot({path:'/tmp/shots/qc-time-past.png'});
    await page.click('.mb-seg [data-s="up"]');await page.waitForTimeout(1200);
    if(tz==='America/Los_Angeles'){await page.screenshot({path:'/tmp/shots/qc-time-up.png'})}
    ok(errors.length===0,'['+tz+'] pageerror yo\'q '+errors.join('|'));
    await close();
  }
})().catch(e=>{console.error(e);process.exit(1)});
