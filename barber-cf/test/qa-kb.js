// QA: klaviatura ochiq (viewport qisqaradi) + iOS safe-area (--sb/--st). node test/qa-kb.js   -> /tmp/shots/qa-kb-*.png
const {open}=require('./lib');const ids=require('/tmp/qa-ids.json');
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
(async()=>{
  const {page,errors,close}=await open({tab:'home',user:{id:3175,first_name:'Klaviatura',language_code:'uz'},viewport:{width:390,height:844}});
  const shot=async n=>{await page.waitForTimeout(600);await page.screenshot({path:'/tmp/shots/qa-kb-'+n+'.png'})};
  // safe-area: iPhone (notch + home indicator)
  await page.evaluate(()=>{document.documentElement.style.setProperty('--sb','34px');document.documentElement.style.setProperty('--st','47px')});
  await page.evaluate(id=>push(()=>Detail(id)),ids.disc);await page.waitForSelector('.dt-svc',{timeout:8000});await page.waitForTimeout(1500);
  const r=await page.$$('.dt-svc');await r[0].click();await page.waitForTimeout(800);
  const g=await page.evaluate(()=>{const c=document.querySelector('.dt-panel').getBoundingClientRect(),t=document.querySelector('.dt-top').getBoundingClientRect(),b=document.querySelector('.dt-top .dt-btn').getBoundingClientRect();return {ctaBottomGap:Math.round(innerHeight-c.bottom),topBtn:Math.round(b.top)}});
  ok(g.ctaBottomGap>=34,'safe-area: detail CTA sits above the home indicator (gap '+g.ctaBottomGap+'px >= 34)');
  ok(g.topBtn>=47,'safe-area: detail back button below the notch (top '+g.topBtn+'px >= 47)');
  await shot('safe-detail');
  await page.evaluate(()=>window.scrollTo(0,0));
  await page.click('#go');await page.waitForSelector('#times .time',{timeout:12000});await page.waitForTimeout(500);
  await page.waitForTimeout(1300);
  const g2=await page.evaluate(()=>{const c=document.querySelector('.bk-cta-in').getBoundingClientRect(),n=document.querySelector('.bk-nav').getBoundingClientRect();return {gap:Math.round(innerHeight-c.bottom),navH:Math.round(n.height)}});
  ok(g2.gap>=34,'safe-area: booking CTA above home indicator (gap '+g2.gap+'px)');
  ok(g2.navH>=54+47-2,'safe-area: booking nav grows by status inset (h '+g2.navH+'px)');
  await shot('safe-booking');
  await (await page.$$('#times .time'))[2].click();
  // klaviatura: viewport balandligi qisqaradi, telefon maydoniga fokus
  await page.evaluate(()=>window.scrollTo(0,99999));await page.waitForTimeout(400);
  await page.setViewportSize({width:390,height:430});await page.waitForTimeout(300);
  await page.click('#ph');await page.waitForTimeout(900);
  const k=await page.evaluate(()=>{const f=document.querySelector('#ph').getBoundingClientRect(),c=document.querySelector('.bk-cta').getBoundingClientRect(),st=document.querySelector('.bk-stw').getBoundingClientRect();return {fTop:Math.round(f.top),fBot:Math.round(f.bottom),ctaTop:Math.round(c.top),stBot:Math.round(st.bottom),vh:innerHeight,val:document.querySelector('#ph').value}});
  console.log(JSON.stringify(k));
  ok(k.val==='+998 ','keyboard: phone prefilled with "+998 " on focus');
  ok(k.fTop>=k.stBot-2&&k.fBot<=k.vh,'keyboard: focused phone field is inside the visible area (field '+k.fTop+'..'+k.fBot+', vh '+k.vh+')');
  await shot('keyboard-phone');
  await page.keyboard.type('901234567',{delay:20});await page.waitForTimeout(300);
  ok((await page.inputValue('#ph'))==='+998 90 123 45 67','keyboard: typing formats "+998 90 123 45 67" ('+await page.inputValue('#ph')+')');
  const okBtn=await page.evaluate(()=>{const b=document.querySelector('#ok'),r=b.getBoundingClientRect();return {dis:b.disabled,vis:r.bottom<=innerHeight&&r.top>=0}});
  ok(!okBtn.dis&&okBtn.vis,'keyboard: "Bron qilish" enabled and visible while keyboard is open');
  await page.keyboard.press('Enter');await page.waitForTimeout(500);
  ok(await page.evaluate(()=>document.activeElement&&document.activeElement.id==='nt'),'keyboard: Enter moves focus to the note field');
  await shot('keyboard-note');
  await page.keyboard.press('Enter');await page.waitForTimeout(300);
  ok(await page.evaluate(()=>document.activeElement&&document.activeElement.id!=='nt'),'keyboard: Enter in the note field closes the keyboard');
  console.log('pageerrors:',errors);ok(errors.length===0,'no errors');
  console.log(fails?`\n${fails} FAILED`:'\nALL PASSED');await close();process.exit(fails?1:0);
})().catch(e=>{console.error(e);process.exit(2)});
