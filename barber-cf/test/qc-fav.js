// qc: sevimlilar — ko'p / bo'sh / olib tashlash animatsiyasi / xato.  node test/qc-fav.js  (user 3213 ko'p, 3211 bo'sh)
const {boot,mkU,cl}=require('./qc-lib');
const lib=require('./lib');
const ok=(c,m)=>{console.log((c?'PASS':'FAIL')+' '+m);if(!c)process.exitCode=1};
(async()=>{
  const U=mkU(3213,'QC Mijoz 3');
  // tayyorgarlik: 3213 uchun ko'p sevimli (faqat o'z foydalanuvchimning ma'lumoti)
  const all=(await lib.api('/barbers',undefined,U)).body;
  const have=new Set((await lib.api('/favorites',undefined,U)).body);
  const want=all.slice(0,14).map(b=>b.id);
  for(const id of want)if(!have.has(id))await lib.api('/favorites',{barber:id},U);
  cl('barbers total',all.length,'fav want',want.length);

  for(const [w,h] of [[390,844],[320,640]]){
    const {page,errors,snap,close}=await boot(3213,{tab:'profile',w,h,name:'QC Mijoz 3'});
    await page.waitForTimeout(1200);
    await page.evaluate(()=>push(()=>FavP()));await page.waitForTimeout(1600);
    const n=await page.$$eval('.pf-fr',e=>e.length);
    ok(n>=3,w+': sevimlilar ro\'yxati: '+n+' ta');
    await snap('fav-many-'+w,300);
    ok(+(await page.$eval('#pf-fc',e=>e.textContent))===n,w+': sarlavha hisoblagichi = qatorlar');
    if(w===390){
      await page.evaluate(()=>scrollTo(0,99999));await snap('fav-many-end',500);await page.evaluate(()=>scrollTo(0,0));
      // olib tashlash: ikki marta tez bosish -> 1 ta so'rov
      let posts=0;await page.route('**/api/favorites',r=>{if(r.request().method()==='POST')posts++;r.continue()});
      const first=await page.$('.pf-fr .pf-fx');
      await first.click();await first.click({force:true}).catch(()=>{});
      await page.waitForTimeout(150);
      ok(await page.$eval('.pf-fr.out',e=>1).catch(()=>0)===1,'Olib tashlash: .out animatsiyasi boshlandi');
      await page.screenshot({path:'/tmp/shots/qc-fav-unfav-mid.png'});
      await page.waitForTimeout(900);
      ok(posts===1,'Ikki marta bosish: 1 ta so\'rov ('+posts+')');
      ok(await page.$$eval('.pf-fr',e=>e.length)===n-1&&+(await page.$eval('#pf-fc',e=>e.textContent))===n-1,'Qator o\'chdi, hisoblagich '+(n-1));
      await page.unroute('**/api/favorites');
      // xato: abort -> qator qoladi, tugma qayta yoqiladi
      await page.route('**/api/favorites',r=>{if(r.request().method()==='POST')r.abort();else r.continue()});
      const btn=await page.$('.pf-fr .pf-fx');await btn.click();await page.waitForTimeout(900);
      ok(await page.$$eval('.pf-fr',e=>e.length)===n-1,'Tarmoq xatosi: qator joyida');
      ok(await page.$eval('.pf-fx',e=>!e.disabled),'Tarmoq xatosi: tugma qayta yoqildi');
      ok(await page.$('.toast')!==null,'Tarmoq xatosi: toast');
      await page.unroute('**/api/favorites');
      // ochirish: hammasini (faqat o'z ro'yxatim)
      let left=await page.$$eval('.pf-fr',e=>e.length);
      while(left>0){await page.click('.pf-fr .pf-fx');await page.waitForTimeout(650);left=await page.$$eval('.pf-fr',e=>e.length)}
      await page.waitForTimeout(400);
      ok(await page.$('.pf-empty')!==null&&await page.$('.pf-fcount')===null,'Hammasi olib tashlandi: bo\'sh holat, hisoblagich yo\'q');
      await snap('fav-empty-after',500);
      ok((await lib.api('/favorites',undefined,U)).body.length===0,'Server: sevimlilar bo\'sh');
      // orqaga qaytib profil hisoblagichi 0
      await page.evaluate(()=>back());await page.waitForTimeout(1200);
    }
    ok(errors.length===0,w+': pageerror yo\'q '+errors.join('|'));
    await close();
    if(w===390)for(const id of want)await lib.api('/favorites',{barber:id},U);   // keyingi o'lchov uchun qayta to'ldirish
  }
  // bo'sh foydalanuvchi (hech qachon sevimli qo'shmagan)
  const e=await boot(3211,{tab:'profile',name:'QC Bosh'});await e.page.waitForTimeout(1000);
  await e.page.evaluate(()=>push(()=>FavP()));await e.snap('fav-empty',1400);
  ok(await e.page.$('.pf-empty h3')!==null,'Bo\'sh foydalanuvchi: bo\'sh holat');
  await e.page.click('.pf-empty .btn');await e.page.waitForTimeout(900);
  ok(await e.page.evaluate(()=>S.tab)==='home','Bo\'sh holat tugmasi: Bosh sahifa');
  // RU
  const r=await boot(3213,{tab:'profile',lang:'ru',name:'QC Mijoz 3'});await r.page.waitForTimeout(1000);
  await r.page.evaluate(()=>push(()=>FavP()));await r.snap('fav-ru',1500);
  const bad=await r.page.evaluate(()=>{const out=[];const w=document.createTreeWalker(document.getElementById('app'),NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){const t=n.nodeValue.trim();if(t&&/[A-Za-z]/.test(t)&&!/[А-Яа-я]/.test(t)&&!n.parentElement.closest('.pf-fb b,.pf-in,.pf-fb small'))out.push(t)}return [...new Set(out)]});
  ok(bad.length===0,'Sevimlilar RU: tarjimasiz matn yo\'q '+JSON.stringify(bad));
  const al=await r.page.$$eval('[aria-label]',e=>e.map(x=>x.getAttribute('aria-label')).filter(t=>/[A-Za-z]/.test(t)&&!/[А-Яа-я]/.test(t)));
  ok(al.length===0,'Sevimlilar RU: aria-label tarjima '+JSON.stringify(al));
  await e.close();await r.close();
})().catch(e=>{console.error(e);process.exit(1)});
