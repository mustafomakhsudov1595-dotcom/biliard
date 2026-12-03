// qc: hisobni o'chirish oqimi (throwaway user 3212).  node test/qc-del.js
const {boot,mkU,cl,iso}=require('./qc-lib');
const lib=require('./lib');
const ok=(c,m)=>{console.log((c?'PASS':'FAIL')+' '+m);if(!c)process.exitCode=1};
(async()=>{
  const U=mkU(3212,'QC Ochadi');
  const bid=(await lib.api('/me',undefined,mkU(3201,'QC Jasur'))).body.barber.id;
  const bar=(await lib.api('/barbers/'+bid,undefined,U)).body;
  const sv=bar.services[0].id;
  // ma'lumot: telefon, sevimli, faol bron
  
  const fv=(await lib.api('/favorites',undefined,U)).body;if(!fv.includes(bid))await lib.api('/favorites',{barber:bid},U);
  const sl=(await lib.api(`/slots?barber=${bid}&date=${iso(12)}&services=${sv}`,undefined,U)).body.slots||[];
  let bk=null;if(sl.length){const r=await lib.api('/book',{barber:bid,services:[sv],date:iso(12),time:sl[Math.min(5,sl.length-1)],phone:'+998905554433',note:''},U);bk=r.body.id;cl('booking',r.status,bk)}
  await lib.api('/profile',{phone:'+998 90 555 44 33',notify:true},U);
  const {page,errors,snap,close}=await boot(3212,{tab:'profile',name:'QC Ochadi'});
  await page.evaluate(()=>localStorage.setItem('phone','+998 90 555 44 33'));
  await page.reload({waitUntil:'domcontentloaded'});await page.waitForTimeout(1600);
  ok(await page.$eval('#pp',e=>e.value)==='+998 90 555 44 33','Telefon yuklandi');
  await page.evaluate(()=>scrollTo(0,99999));await snap('pf-danger',500);
  // bekor qilish: Orqaga
  await page.click('#pd');await page.waitForTimeout(700);
  ok(await page.$('.mb-ovl .mb-cf')!==null||await page.$('.mb-ovl')!==null,'Tasdiq varag\'i ochildi');
  await page.screenshot({path:'/tmp/shots/qc-del-confirm.png'});
  const focus=await page.evaluate(()=>document.activeElement&&document.activeElement.textContent.trim());
  ok(/Orqaga/.test(focus||''),'Fokus xavfsiz tugmada: '+focus);
  await page.keyboard.press('Escape');await page.waitForTimeout(500);
  ok(await page.$('.mb-ovl')===null&&(await lib.api('/profile',undefined,U)).body.phone==='+998 90 555 44 33','Orqaga: hech narsa o\'chmadi');
  // xato yo'li
  await page.route('**/api/profile/delete',r=>r.fulfill({status:500,contentType:'application/json',body:JSON.stringify({error:'Server xatosi'})}));
  await page.click('#pd');await page.waitForTimeout(600);await page.click('.mb-ovl .btn.danger, .mb-ovl .mb-cf-no, .mb-ovl button.red, .mb-ovl [data-no]').catch(async()=>{await page.evaluate(()=>{const b=[...document.querySelectorAll('.mb-ovl button')];b[b.length-1].click()})});
  await page.waitForTimeout(900);
  ok(await page.$('.toast')!==null,'Xato: toast ko\'rindi');
  ok(await page.$eval('#pd',e=>!e.classList.contains('load')),'Xato: tugma qayta yoqildi');
  ok(await page.$('#pp')!==null,'Xato: profil joyida');
  await snap('pf-del-err',300);
  await page.unroute('**/api/profile/delete');
  // ikki marta bosish
  let posts=0;await page.route('**/api/profile/delete',r=>{posts++;r.continue()});
  await page.click('#pd');await page.waitForTimeout(600);
  await page.evaluate(()=>{const b=[...document.querySelectorAll('.mb-ovl button')];const d=b[b.length-1];d.click();d.click()});
  await page.waitForTimeout(2000);
  ok(posts===1,'Ikki marta bosish: 1 ta so\'rov ('+posts+')');
  ok(await page.evaluate(()=>S.tab)==='home','Muvaffaqiyat: Bosh sahifaga qaytdi');
  ok(await page.evaluate(()=>localStorage.getItem('phone'))===null,'localStorage phone o\'chirildi');
  await page.screenshot({path:'/tmp/shots/qc-del-after.png'});
  const pf=(await lib.api('/profile',undefined,U)).body;
  ok(!pf.phone,'Server: telefon o\'chirilgan ('+pf.phone+')');
  ok((await lib.api('/favorites',undefined,U)).body.length===0,'Server: sevimlilar o\'chirilgan');
  if(bk){const rows=(await lib.api('/my/bookings',undefined,U)).body;const b=rows.find(x=>x.id===bk);cl('booking after delete',b&&b.status);ok(!b||b.status==='cancelled','Faol bron bekor qilindi yoki yo\'q: '+(b&&b.status))}
  ok(errors.length===0,'pageerror yo\'q '+errors.join('|'));
  await close();
})().catch(e=>{console.error(e);process.exit(1)});
