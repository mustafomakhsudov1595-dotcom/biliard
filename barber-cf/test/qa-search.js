// QA: qidiruv + filtr kombinatsiyalari, Enter/tozalash, detaldan orqaga qaytganda skroll/filtr tiklanishi. node test/qa-search.js
const {open}=require('./lib');
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
(async()=>{
  const {page,errors,close}=await open({tab:'home',user:{id:3154,first_name:'Qidiruv',language_code:'uz'},viewport:{width:390,height:844}});
  const cards=()=>page.$$eval('.hm-card',e=>e.length);
  const state=()=>page.evaluate(()=>({filter:S.filter,q:S.q,on:[...document.querySelectorAll('.hm-chips .chip.on')].map(e=>e.dataset.k),rows:hmSt.rows&&hmSt.rows.length,empty:!!document.querySelector('.hm-empty'),title:(document.querySelector('.hm-empty h3')||{}).textContent}));
  await page.evaluate(()=>{S.stack=[];S.tab='home';S.filter='near';S.q='';render()});await page.waitForSelector('.hm-card',{timeout:8000});await page.waitForTimeout(800);
  const all=await cards();ok(all>0,'home: barbers listed ('+all+')');

  await page.fill('#q','QA');await page.waitForTimeout(1500);
  const qa=await cards();ok(qa>0&&qa<=all,'search "QA": '+qa+' cards (<= all '+all+')');
  ok(await page.$eval('#qclr',e=>e.classList.contains('on')),'search: clear button visible');

  for(const k of ['top','cheap','open','near']){
    await page.click(`.hm-chips .chip[data-k=${k}]`);await page.waitForTimeout(700);
    const s=await state();const n=await cards();
    ok(s.on.length===1&&s.on[0]===k&&s.filter===k,`filter "${k}" active together with q="QA" (cards ${n}, rows ${s.rows})`);
    ok(s.empty?n===0:n>0,`filter "${k}": either cards or an empty state, never both`);
  }
  // Reyting va Arzon: tartib (kartochkalar tartibi ma'lumotlarga mos)
  await page.click('.hm-chips .chip[data-k=cheap]');await page.waitForTimeout(700);
  const prices=await page.$$eval('.hm-card',els=>els.map(e=>{const m=(e.querySelector('.hm-price,.hm-pr')||{}).textContent||'';return +m.replace(/\D/g,'')||0}));
  console.log('cheap order',JSON.stringify(prices.slice(0,8)));
  const asc=prices.filter(Boolean).every((v,i,a)=>i===0||a[i-1]<=v);
  ok(asc||prices.every(p=>!p),'filter "cheap": prices ascending');

  // q + Sevimli (hech narsa sevimli emas) -> bo'sh holat matni va ikki amal
  await page.fill('#q','zzzyyy');await page.click('.hm-chips .chip[data-k=fav]');await page.waitForTimeout(1500);
  let s=await state();
  ok(s.empty&&/Sevimlilar orasida/.test(s.title||''),'q + Sevimli: "'+s.title+'"');
  ok((await page.$$('.hm-e-act .btn')).length===2,'empty state: two actions (clear search / show all) with a gap');
  const gap=await page.evaluate(()=>{const b=[...document.querySelectorAll('.hm-e-act .btn')].map(e=>e.getBoundingClientRect());return b.length>1?Math.round(b[1].top-b[0].bottom):-1});
  ok(gap>=8,'empty state: actions are separated by '+gap+'px');
  await page.click('.hm-e-act .btn:last-child');await page.waitForTimeout(1200);
  s=await state();ok(s.filter==='near'&&s.q==='zzzyyy','"Barcha barberlar orasida" resets only the filter and keeps the query ('+s.filter+', "'+s.q+'")');
  await page.click('#qclr');await page.waitForTimeout(1200);
  s=await state();ok(!s.empty&&(await cards())>0,'clearing the query afterwards lists barbers again');

  // Enter qidiruvni darhol bajaradi va klaviaturani yopadi
  await page.fill('#q','QA');await page.press('#q','Enter');await page.waitForTimeout(900);
  ok(await page.evaluate(()=>document.activeElement.id!=='q'),'Enter: search input blurred (keyboard closes)');
  // tozalash tugmasi
  await page.click('#qclr');await page.waitForTimeout(1200);
  s=await state();ok(s.q===''&&(await cards())>=qa,'clear button resets the query');
  // uzun/maxsus belgilar: xato bermasligi kerak
  await page.fill('#q',"%'\"<script>alert(1)</script>_;--");await page.waitForTimeout(1500);
  s=await state();ok(s.empty||(await cards())>=0,'hostile query string handled without errors (empty='+s.empty+')');
  await page.fill('#q','');await page.waitForTimeout(1200);

  // detaldan orqaga: skroll va filtr tiklanadi
  await page.click('.hm-chips .chip[data-k=top]');await page.waitForTimeout(800);
  await page.evaluate(()=>window.scrollTo(0,700));await page.waitForTimeout(300);
  const y0=await page.evaluate(()=>scrollY);
  await page.evaluate(()=>document.querySelectorAll('.hm-card')[2].click());
  await page.waitForSelector('.dt',{timeout:8000});await page.waitForTimeout(1200);
  await page.evaluate(()=>back());await page.waitForSelector('.hm-card',{timeout:8000});await page.waitForTimeout(1200);
  const y1=await page.evaluate(()=>scrollY),f1=await page.evaluate(()=>S.filter);
  ok(Math.abs(y1-y0)<=40,'back from detail restores list scroll ('+y0+' -> '+y1+')');
  ok(f1==='top','back from detail keeps the filter ('+f1+')');

  console.log('pageerrors:',errors);ok(errors.length===0,'no errors');
  console.log(fails?`\n${fails} FAILED`:'\nALL PASSED');await close();process.exit(fails?1:0);
})().catch(e=>{console.error(e);process.exit(2)});
