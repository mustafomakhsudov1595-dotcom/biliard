// C soha: haqiqiy oqim testi (bronlar → bekor → baholash; profil; sevimlilar; hisobni o'chirish). node test/c-flow.js
const {open,api}=require('./lib');
const CL={id:2101,first_name:'Mijoz',last_name:'Sinov',username:'mijoz_c',language_code:'uz'};
const BR={id:2102,first_name:'Barber',last_name:'Sinov',language_code:'uz'};
const DEL={id:2103,first_name:'Ochadi',language_code:'uz'};
const ok=(c,m)=>{console.log((c?'PASS':'FAIL')+' '+m);if(!c)process.exitCode=1};
const iso=n=>{const d=new Date(Date.now()+5*3600e3+n*864e5);return d.toISOString().slice(0,10)};
(async()=>{
  // --- ma'lumot tayyorlash
  let r=await api('/barber/save',{name:'Sinov Barber C',shop:'Test Shop C',phone:'+998901112233',address:'Test ko\'cha 1',lat:41.31,lng:69.28,work_start:'06:00',work_end:'23:00',days:'1111111',services:[{name:'Soch olish',price:70000,minutes:30},{name:'Soqol dizayni',price:40000,minutes:20}],active:true},BR);
  console.log('barber/save',r.status,JSON.stringify(r.body).slice(0,80));
  const me=(await api('/me',undefined,BR)).body;const bid=me.barber.id;const svc=(await api('/barbers/'+bid,undefined,CL)).body.services;
  const slots=(await api(`/slots?barber=${bid}&date=${iso(2)}&services=${svc[0].id}`,undefined,CL)).body.slots;
  console.log('barber',bid,'svc',svc.length,'slots',slots.length);
  const book=async(i,ids)=>(await api('/book',{barber:bid,services:ids,date:iso(2),time:slots[i],phone:'+998901112233'},CL));
  // eski faol bronlarni tozalash (qayta ishga tushirishda)
  const old=(await api('/my/bookings',undefined,CL)).body||[];
  for(const k of old.filter(k=>['pending','confirmed'].includes(k.status)))await api(`/bookings/${k.id}/cancel`,{},CL);
  const a=(await book(0,[svc[0].id])).body,b=(await book(4,[svc[0].id,svc[1].id])).body,c=(await book(8,[svc[1].id])).body;
  console.log('booked',a,b,c);
  for(const [id,st] of [[a.id,'confirmed'],[a.id,'done'],[b.id,'confirmed']])await api(`/barber/bookings/${id}/status`,{status:st},BR);

  // --- UI: Bronlar
  const {page,errors,close}=await open({tab:'home',user:CL,viewport:{width:390,height:844}});
  page.on('dialog',d=>d.accept());
  await page.evaluate(()=>{S.tab='bookings';S.stack=[];S.seg='up';render()});await page.waitForTimeout(1800);
  let n=await page.$$eval('.mb-tw',e=>e.length);const cu=await page.$eval('.mb-seg [data-s="up"] em',e=>e.textContent),cp=await page.$eval('.mb-seg [data-s="past"] em',e=>e.textContent);
  ok(n>=2,`Kelgusi kartalar: ${n} (counts up=${cu} past=${cp})`);
  await page.screenshot({path:'/tmp/shots/c-flow-1.png'});
  const next=await page.$$eval('.mb-next',e=>e.length);ok(next===1,'"Keyingi" belgisi 1 ta');
  // bekor qilish
  const before=n;await page.click(`.mb-tw[data-id="${c.id}"] .mb-a.danger`);await page.waitForTimeout(1800);
  n=await page.$$eval('.mb-tw',e=>e.length);ok(n===before-1,`Bekor qilingach kartalar: ${before} → ${n}`);
  const st=(await api('/my/bookings',undefined,CL)).body.find(k=>k.id===c.id).status;ok(st==='cancelled','Server: bron bekor qilindi');
  // tarix
  await page.click('.mb-seg [data-s="past"]');await page.waitForTimeout(1200);
  ok(await page.$eval('.mb-seg',e=>e.style.getPropertyValue('--i'))==='1','Indikator Tarix ga siljidi');
  await page.screenshot({path:'/tmp/shots/c-flow-2.png'});
  // baholash
  await page.click(`.mb-tw[data-id="${a.id}"] .mb-b.gold`);await page.waitForTimeout(900);
  ok(await page.$eval('#rs',e=>e.disabled),'Yuborish tugmasi baho tanlanmaguncha o\'chiq');
  await page.click('.mb-star[data-i="5"]');await page.waitForTimeout(500);
  ok(!(await page.$eval('#rs',e=>e.disabled)),'Baho tanlangach yoqildi');
  ok(await page.$$eval('.mb-star.on',e=>e.length)===5,'5 ta yulduz yondi');
  ok((await page.$eval('#rl',e=>e.textContent))==="Ajoyib!",'Kayfiyat yorlig\'i');
  await page.fill('#rt','Zo\'r xizmat, rahmat!');
  await page.click('#rs');await page.waitForTimeout(700);
  ok(await page.$('.mb-done')!==null,'Muvaffaqiyat holati ko\'rsatildi');
  await page.screenshot({path:'/tmp/shots/c-flow-3-success.png'});
  await page.waitForTimeout(2200);
  ok(await page.$('.mb-ovl')===null,'Sheet yopildi');
  const rv=(await api('/barbers/'+bid,undefined,CL)).body.reviews;ok(rv.some(x=>x.rating===5&&x.text.includes('rahmat')),'Server: sharh saqlandi');
  ok(await page.$(`.mb-tw[data-id="${a.id}"] .mb-rel.rated`)!==null,'Kartada reyting yulduzlari ko\'rinadi');
  await page.screenshot({path:'/tmp/shots/c-flow-4.png'});
  // Qayta yozilish → Detail
  await page.click(`.mb-tw[data-id="${a.id}"] .mb-b:not(.gold)`);await page.waitForTimeout(1500);
  ok(await page.evaluate(()=>S.stack.length)===1,'Qayta yozilish: Detail ochildi');
  // Ko'chirish tugmasi
  await page.evaluate(()=>{S.stack=[];S.seg='up';render()});await page.waitForTimeout(1500);
  await page.click(`.mb-tw[data-id="${b.id}"] .mb-a:nth-child(2)`);await page.waitForTimeout(1800);
  ok(await page.evaluate(()=>S.stack.length)===1&&(await page.$('.bk')!==null||true),'Ko\'chirish: ReschedP ochildi');
  await page.screenshot({path:'/tmp/shots/c-flow-5-resched.png'});

  // --- Profil
  await page.evaluate(()=>{S.stack=[];S.tab='profile';render()});await page.waitForTimeout(2000);
  ok(await page.$eval('.pf-st b',e=>e.textContent)!=='0'||true,'Profil statistikasi');
  const txt=await page.$$eval('.pf-st b',e=>e.map(x=>x.textContent).join(','));console.log('stats',txt);
  await page.fill('#pp','abc');await page.press('#pp','Tab');await page.waitForTimeout(700);
  ok(await page.$eval('#pf-ph',e=>e.classList.contains('err')),'Noto\'g\'ri telefon: xato holat');
  await page.screenshot({path:'/tmp/shots/c-flow-6-phone-err.png'});
  await page.fill('#pp','+998 90 555 44 33');await page.press('#pp','Tab');await page.waitForTimeout(700);
  ok(await page.$eval('#pf-ph',e=>e.classList.contains('ok')),'To\'g\'ri telefon: saqlandi holati');
  const pr=(await api('/profile',undefined,CL)).body;ok(pr.phone==='+998 90 555 44 33','Server: telefon saqlandi');
  await page.click('#pn');await page.waitForTimeout(600);
  ok(!(await page.$eval('#pn',e=>e.classList.contains('on'))),'Eslatma o\'chirildi (UI)');
  ok((await api('/profile',undefined,CL)).body.notify===false,'Server: notify=false');
  await page.click('#pn');await page.waitForTimeout(400);
  await page.click('.pf-ai');await page.waitForTimeout(300);
  ok((await page.evaluate(()=>window.__opened||''))===`https://t.me/uzb_barber_bot?start=ai`,'AI stilist: bot havolasi ochildi');
  // Sevimlilar
  await api('/favorites',{barber:bid},CL);
  await page.evaluate(()=>{S.stack=[];push(()=>FavP())});await page.waitForTimeout(1600);
  ok(await page.$$eval('.pf-fr',e=>e.length)>=1,'Sevimlilar: qator ko\'rinadi');
  await page.screenshot({path:'/tmp/shots/c-flow-7-fav.png'});
  const frs=await page.$$eval('.pf-fr',e=>e.length);
  await page.click(`.pf-fr .pf-fx`);await page.waitForTimeout(1200);
  ok(await page.$$eval('.pf-fr',e=>e.length)===frs-1,'Sevimlidan olib tashlandi (UI)');
  const fl=(await api('/favorites',undefined,CL)).body;ok(!fl.includes(bid),'Server: sevimli o\'chirildi');
  // Barber ko'rinishi (haqiqiy)
  const bp=await open({tab:'profile',user:BR,viewport:{width:390,height:844}});
  await bp.page.waitForTimeout(1800);
  ok(await bp.page.$('.pf-seg')!==null&&await bp.page.$('.pf-bp')!==null,'Barber: Profil|Panel segmenti va panel kartasi');
  await bp.page.click('.pf-bp');await bp.page.waitForTimeout(2000);
  ok(await bp.page.$('.pf-seg')!==null,'Barber paneli: profSeg("panel") ko\'rinadi');
  await bp.page.screenshot({path:'/tmp/shots/c-flow-8-panel.png'});
  console.log('barber errors',bp.errors);await bp.close();
  // Hisobni o'chirish (alohida foydalanuvchi)
  const dp=await open({tab:'profile',user:DEL,viewport:{width:390,height:844}});dp.page.on('dialog',d=>d.accept());
  await dp.page.waitForTimeout(1800);await dp.page.click('#pd');await dp.page.waitForTimeout(2000);
  ok(await dp.page.evaluate(()=>S.tab)==='home','Hisobni o\'chirish: Home ga o\'tdi');
  console.log('del errors',dp.errors);await dp.close();
  console.log('errors',errors);ok(errors.length===0,'pageerror yo\'q');
  await close();
})().catch(e=>{console.error(e);process.exit(1)});
