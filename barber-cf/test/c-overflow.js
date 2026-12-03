// C soha: gorizontal skroll tekshiruvi (320/360/390/430, uz + ru). node test/c-overflow.js
const {open}=require('./lib');
const iso=n=>{const d=new Date();d.setDate(d.getDate()+n);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const row=(id,o)=>({id,barber_id:1,barber_name:'Akmal Yo\'ldoshev Muhammadjonovich',shop:'Barber Kings Premium Lounge Chilonzor Filiali',photo:null,address:'x',lat:41.3,lng:69.2,services:'Soch + soqol, Bolalar sochi, Soqol dizayni, Qosh olish',total:1250000,minutes:110,date:iso(1),time:'14:30',status:'confirmed',rating:null,...o});
const ROWS=[row(1,{status:'pending',date:iso(0)}),row(2,{}),row(4,{status:'done',date:iso(-3)}),row(5,{status:'done',rating:4,date:iso(-5)}),row(6,{status:'cancelled',date:iso(-7)})];
const B=(id,name,r,n,o={})=>({id,name,shop:'Premium Lounge Chilonzor Branch '+id,photo:null,rating:r,reviews:n,promoted:id%2===1,...o});
const RK=[B(1,'Muhammadjonov Abdurahmonjon',4.9,1200),B(2,'Akmal',4.8,90),B(3,'Sardor',4.7,50),B(4,'Bekzod Aliyev Olimjonovich',4.5,30),B(5,'X',4,5)];
(async()=>{
  let bad=0;
  for(const lang of ['uz','ru'])for(const W of [320,360,390,430]){
    const {page,errors,close}=await open({tab:'home',user:{id:1010,first_name:'Aziz Muhammadjonovich Karimov-Abdullayev',language_code:lang},viewport:{width:W,height:W<400?700:880}});
    await page.route('**/api/my/bookings',r=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(ROWS)}));
    await page.route('**/api/top',r=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({ads:[RK[0],RK[2]],ranked:RK})}));
    await page.route('**/api/profile',async r=>{if(r.request().method()!=='GET')return r.continue();const res=await r.fetch();const j=await res.json();r.fulfill({response:res,json:{...j,total:1234,done:999,upcoming:2,favs:12,since:'2026-03-12',username:'very_long_username_for_test_aziz'}})});
    const check=async name=>{await page.waitForTimeout(1900);const m=await page.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,bw:document.body.scrollWidth}));
      const over=m.sw>m.cw||m.bw>m.cw;if(over)bad++;console.log((over?'OVERFLOW ':'ok       ')+lang+' '+W+' '+name+' '+JSON.stringify(m));
      if(over){const w=await page.evaluate(()=>{const cw=document.documentElement.clientWidth;return [...document.querySelectorAll('#app *')].filter(e=>e.getBoundingClientRect().right>cw+1&&!e.closest('.tp-rail,.chips,.tp-rays')).slice(0,5).map(e=>e.className+':'+Math.round(e.getBoundingClientRect().right))});console.log('   ',w)}};
    await page.evaluate(()=>{S.tab='bookings';S.stack=[];S.seg='up';render()});await check('bookings-up');
    await page.click('.mb-seg [data-s="past"]');await check('bookings-past');
    await page.evaluate(()=>rate(4));await check('rate-sheet');await page.evaluate(()=>{document.querySelector('.mb-ovl').remove();document.body.style.overflow=''});
    await page.evaluate(()=>{S.tab='top';S.stack=[];render()});await check('top');
    await page.evaluate(()=>{S.tab='profile';S.stack=[];render()});await check('profile');
    await page.evaluate(()=>{S.stack=[];push(()=>FavP())});await check('fav');
    if(errors.length){bad++;console.log('ERR',errors)}
    await close();
  }
  console.log(bad?'FAILED '+bad:'ALL OK');
})();
