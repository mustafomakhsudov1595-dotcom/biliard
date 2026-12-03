// QA: prefers-reduced-motion — maxsus animatsiyalar (hmspin, hmdot, konfetti, spinner) o'chadi. node test/qa-reduce.js
const {open}=require('./lib');const ids=require('/tmp/qa-ids.json');
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
(async()=>{
  for(const reduce of [false,true]){
    const {page,errors,close}=await open({tab:'home',user:{id:3153,first_name:'Harakat',language_code:'uz'},viewport:{width:390,height:844}});
    await page.emulateMedia({reducedMotion:reduce?'reduce':'no-preference'});
    await page.evaluate(()=>{S.stack=[];S.tab='home';render()});await page.waitForSelector('.hm-card',{timeout:8000});await page.waitForTimeout(1200);
    const home=await page.evaluate(()=>{const dot=document.querySelector('.hm-card .badge.open'),tc=document.querySelector('.hm-tc');
      const an=(e,p)=>e?getComputedStyle(e,p).animationName:'(yoq)';
      return {reduce:hmReduce(),dot:an(dot,'::before'),tc:an(tc,'::before'),
        anyInfinite:[...document.querySelectorAll('#app *')].filter(e=>{const s=getComputedStyle(e);return s.animationIterationCount==='infinite'&&s.animationName!=='none'&&parseFloat(s.animationDuration)>0.05}).map(e=>e.className&&String(e.className).split(' ')[0]).slice(0,6)}});
    console.log(reduce?'[reduce]':'[normal]',JSON.stringify(home));
    ok(home.reduce===reduce,'hmReduce() = '+reduce);
    if(reduce){ok(home.dot==='none','reduce: open-dot pulse (hmdot) disabled');ok(home.tc==='none'||home.tc==='(yoq)','reduce: rotating border (hmspin) disabled')}
    else ok(/hmdot/.test(home.dot),'normal: hmdot pulse runs');
    // muvaffaqiyat chiptasi: konfetti
    await page.evaluate(()=>bkSuccess({id:1,name:'QA Harakat',shop:'QA',phone:'+998901112233',lat:41.3,lng:69.2},[{name:'Soch olish',price:70000,minutes:30}],{id:0,date:'2026-12-04',time:'10:00',mins:30,fin:70000,sum:70000,disc:0}));
    await page.waitForTimeout(900);
    const cf=await page.evaluate(()=>document.querySelectorAll('.cf').length);
    ok(reduce?cf===0:cf>0,(reduce?'reduce: no confetti pieces':'normal: confetti shown')+' ('+cf+')');
    // detail: CTA summa tweeni darhol, parallaks yo'q
    await page.evaluate(()=>{S.stack=[];S.tab='home';render()});await page.waitForTimeout(700);
    await page.evaluate(id=>push(()=>Detail(id)),ids.disc);await page.waitForSelector('.dt-svc',{timeout:8000});await page.waitForTimeout(1200);
    await (await page.$$('.dt-svc'))[2].click();
    const t0=await page.evaluate(()=>document.querySelector('#dtn').textContent);
    await page.waitForTimeout(60);
    const t1=await page.evaluate(()=>document.querySelector('#dtn').textContent);
    console.log(reduce?'[reduce]':'[normal]','tween',t0,'->',t1);
    if(reduce)ok(t1===t0&&t1.replace(/\D/g,'')!=='0','reduce: price jumps to the final value without counting');
    console.log('pageerrors:',errors);ok(errors.length===0,'no errors');
    await close();
  }
  console.log(fails?`\n${fails} FAILED`:'\nALL PASSED');process.exit(fails?1:0);
})().catch(e=>{console.error(e);process.exit(2)});
