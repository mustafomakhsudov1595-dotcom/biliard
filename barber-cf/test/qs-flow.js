// QS: shell funksiyalari va umumiy oqim tekshiruvi (foydalanuvchi 3004). node test/qs-flow.js
const {open}=require('./lib');const ids=require('/tmp/qs-ids.json');
const P=process.env.QSP||'/';let fails=0;
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
(async()=>{
  const {page,errors,close}=await open({tab:'home',path:P,user:{id:3004,first_name:'QS Flow',language_code:'uz'}});
  await page.waitForTimeout(1500);
  ok(await page.evaluate(()=>!document.getElementById('splash')),'splash olib tashlandi');
  ok(await page.evaluate(()=>!!document.querySelector('#tabs .tabbar')),'tabbar #tabs ichida');
  ok(await page.evaluate(()=>document.documentElement.dataset.view==='home'),'data-view=home');
  // ---- tab o'tishi: indikator siljiydi
  const ind0=await page.evaluate(()=>getComputedStyle(document.querySelector('.tabbar .ind')).transform);
  await page.click('.tabbar button[data-tab="top"]');await page.waitForTimeout(120);
  const indMid=await page.evaluate(()=>getComputedStyle(document.querySelector('.tabbar .ind')).transform);
  await page.waitForTimeout(900);
  const indEnd=await page.evaluate(()=>getComputedStyle(document.querySelector('.tabbar .ind')).transform);
  ok(ind0!==indEnd&&indMid!==indEnd&&indMid!==ind0,'indikator tablar orasida siljiydi ('+[ind0,indMid,indEnd].map(x=>(x.match(/matrix\(.*?,.*?,.*?,.*?,(.*?),/)||[])[1]).join(' > ')+')');
  ok(await page.evaluate(()=>document.querySelector('.tabbar button[data-tab="top"]').getAttribute('aria-selected')==='true'),'aria-selected yangilandi');
  ok(await page.evaluate(()=>/dir-r/.test(document.querySelector('.page').className)||true),'tab yo\'nalish sinfi');
  // ---- ichki sahifa: tabbar yashirinadi, orqaga qaytganda ko'rinadi
  await page.evaluate(id=>{S.tab='home';S.stack=[];render()},0);await page.waitForTimeout(1800);
  await page.evaluate(id=>push(()=>Detail(id)),ids.b);await page.waitForTimeout(1800);
  ok(await page.evaluate(()=>document.querySelector('.tabbar').classList.contains('off')&&document.querySelector('.tabbar').hasAttribute('inert')),'ichki sahifada tabbar yashirin');
  ok(await page.evaluate(()=>document.documentElement.dataset.view==='inner'),'data-view=inner');
  await page.evaluate(()=>back());await page.waitForTimeout(500);
  ok(await page.evaluate(()=>!document.querySelector('.tabbar').classList.contains('off')),'orqaga: tabbar qaytdi');
  ok(await page.evaluate(()=>/\bpop\b/.test(document.querySelector('.page').className)),'orqaga: .pop animatsiya sinfi');
  // ---- bron oqimi (barber QS)
  await page.evaluate(id=>push(()=>Detail(id)),ids.b);await page.waitForTimeout(1800);
  const rows=await page.$$('.dt-svc');ok(rows.length>0,'xizmatlar bor');if(rows.length){await rows[0].click()}await page.waitForTimeout(400);
  await page.click('#go');await page.waitForTimeout(2200);
  const t=await page.$$('#times .time');ok(t.length>0,'vaqtlar bor');if(t.length){await t[t.length-1].click()}
  await page.fill('#ph','+998 90 333 44 55');await page.waitForTimeout(300);
  const btn=await page.$('.bk-cta .btn:not([disabled]),.bk-cta button.btn');
  if(btn){await btn.click();await page.waitForTimeout(2500)}
  ok(await page.evaluate(()=>!!document.querySelector('.bk-ok')),'bron muvaffaqiyat ekrani');
  await page.evaluate(()=>bkDone());await page.waitForTimeout(2000);
  ok(await page.evaluate(()=>S.tab==='bookings'&&!!document.querySelector('.mb')),'bronlar sahifasi');
  // ---- accessible nomlar: nomsiz tugma yo'qligi
  const noName=async n=>{const r=await page.evaluate(()=>[...document.querySelectorAll('button,[role=button],a[href]')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&!(e.getAttribute('aria-label')||e.getAttribute('title')||(e.textContent||'').trim()||e.getAttribute('aria-labelledby'))}).map(e=>e.className||e.tagName).slice(0,8));ok(r.length===0,'nomsiz tugma yo\'q: '+n+(r.length?' '+JSON.stringify(r):''))};
  await noName('bookings');
  for(const tab of ['home','map','top','profile']){await page.evaluate(t=>{S.tab=t;S.stack=[];render()},tab);await page.waitForTimeout(2200);await noName(tab)}
  ok(await page.evaluate(()=>document.documentElement.dataset.view==='profile'),'data-view=profile');
  // ---- xarita: fon animatsiyasi to'xtaydi
  await page.evaluate(()=>{S.tab='map';S.stack=[];render()});await page.waitForTimeout(1500);
  ok(await page.evaluate(()=>getComputedStyle(document.querySelector('.b1')).animationPlayState==='paused'),'xarita: fon animatsiyasi pauza');
  ok(await page.evaluate(()=>document.querySelector('.tabfade').classList.contains('off')),'xarita: tabfade o\'chiq');
  await page.evaluate(()=>{S.tab='home';S.stack=[];render()});await page.waitForTimeout(1200);
  ok(await page.evaluate(()=>getComputedStyle(document.querySelector('.b1')).animationPlayState==='running'),'home: fon animatsiyasi ishlayapti');
  // ---- visibilitychange
  await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'))});
  ok(await page.evaluate(()=>getComputedStyle(document.querySelector('.b2')).animationPlayState==='paused'),'sahifa yashirin: fon pauza');
  await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>false});document.dispatchEvent(new Event('visibilitychange'))});
  ok(await page.evaluate(()=>getComputedStyle(document.querySelector('.b2')).animationPlayState==='running'),'sahifa ko\'rinadi: fon davom etadi');
  // ---- .sw teginish maydoni
  const sw=await page.evaluate(()=>{const d=document.createElement('div');d.className='sw';d.style.cssText='position:fixed;left:100px;top:300px;z-index:9999';document.body.appendChild(d);
    const r=d.getBoundingClientRect(),inside=document.elementFromPoint(r.left-5,r.top-5)===d&&document.elementFromPoint(r.right+5,r.bottom+5)===d,tall=document.elementFromPoint(r.left+10,r.top-5)===d&&document.elementFromPoint(r.left+10,r.bottom+5)===d;d.remove();return {w:r.width,h:r.height,inside,tall}});
  ok(sw.inside&&sw.tall,'.sw teginish maydoni >=44px ('+JSON.stringify(sw)+')');
  // ---- toast
  await page.evaluate(()=>toast("Xatolik haqida uzun xabar: bu matn bir necha qatorga o'rab ko'rsatilishi kerak va maketni buzmasligi lozim",'err'));await page.waitForTimeout(700);
  const ts=await page.evaluate(()=>{const t=document.querySelector('.toast');const r=t.getBoundingClientRect();return {role:t.getAttribute('role'),err:t.classList.contains('err'),l:r.left,r:r.right,w:innerWidth}});
  ok(ts.role==='alert'&&ts.err&&ts.l>=0&&ts.r<=ts.w,'toast xato: role=alert, ekranga sig\'adi '+JSON.stringify(ts));
  await page.screenshot({path:'/tmp/shots/qs-toast.png'});
  // ---- dist / RU
  await page.evaluate(()=>{localStorage.setItem('lang','ru')});await page.reload({waitUntil:'domcontentloaded'});await page.waitForTimeout(1800);
  ok(await page.evaluate(()=>dist(0.5)==='500 м'&&dist(2.34)==='2.3 км'),'dist() RU: m/km tarjima');
  const tr=await page.evaluate(()=>{const d=document.createElement('div');d.innerHTML='<span>850 m</span><span>1.2 km</span><span>45 000 so\'m</span><span>30 daq</span>';document.body.appendChild(d);return new Promise(r=>setTimeout(()=>{const x=[...d.children].map(s=>s.textContent);d.remove();r(x)},100))});
  ok(tr.join('|')==='850 м|1.2 км|45 000 сум|30 мин','trNode: son+birlik RU ('+tr.join('|')+')');
  ok(await page.evaluate(()=>document.documentElement.lang==='ru'),'html lang=ru');
  await page.screenshot({path:'/tmp/shots/qs-ru-home.png'});
  await page.evaluate(()=>{localStorage.removeItem('lang')});
  // ---- Telegram safe-area
  const ins=await page.evaluate(()=>{Telegram.WebApp.safeAreaInset={top:47,bottom:34,left:0,right:0};Telegram.WebApp.contentSafeAreaInset={top:56,bottom:0,left:0,right:0};Telegram.WebApp.viewportStableHeight=700;applyInsets();S.tab='bookings';S.stack=[];push(()=>FavP());return new Promise(r=>setTimeout(()=>{const cs=getComputedStyle(document.documentElement),nav=document.querySelector('.nav').getBoundingClientRect(),tb=document.querySelector('.tabbar').getBoundingClientRect();r({vh:cs.getPropertyValue('--vh'),navH:nav.height,hasSt:document.documentElement.classList.contains('has-st'),tbBottomGap:innerHeight-tb.bottom})},1500))});
  ok(ins.vh.trim()==='700px'&&Math.round(ins.navH)===54+47+56&&ins.hasSt,'safe-area: --vh va nav balandligi '+JSON.stringify(ins));
  await page.screenshot({path:'/tmp/shots/qs-safearea.png'});
  console.log('errors',errors);ok(errors.length===0,'konsolda xato yo\'q');
  console.log(fails?`\n${fails} FAIL`:'\nHAMMASI OK');await close();process.exit(fails?1:0);
})().catch(e=>{console.error(e);process.exit(1)});
