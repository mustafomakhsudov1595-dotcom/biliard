// C soha: RU rejimida tarjima qilinmagan matnlarni topish. node test/c-ru.js
const {open}=require('./lib');
const lat=t=>/[A-Za-z]{3,}/.test(t);
const iso=n=>{const d=new Date();d.setDate(d.getDate()+n);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const row=(id,o)=>({id,barber_id:1,barber_name:'Jasur Karimov',shop:'Gentlemen Barbershop',photo:null,address:'x',lat:41.3,lng:69.2,services:'Soch olish, Soqol dizayni',total:140000,minutes:50,date:iso(1),time:'14:30',status:'confirmed',rating:null,...o});
const ROWS=[row(1,{status:'pending',date:iso(0)}),row(2,{date:iso(1)}),row(3,{date:iso(6)}),row(4,{status:'done',date:iso(-3)}),row(5,{status:'done',rating:4,date:iso(-5)}),row(6,{status:'cancelled',date:iso(-7)}),row(7,{status:'noshow',date:iso(-8)})];
const B=(id,name,r,n,o={})=>({id,name,shop:'Shop '+id,photo:null,rating:r,reviews:n,promoted:false,...o});
const RK=[B(1,'Jasur',4.9,120,{promoted:true}),B(2,'Akmal',4.8,90),B(3,'Sardor',4.7,50),B(4,'Bekzod',4.5,30,{promoted:true})];
async function texts(page){return page.evaluate(()=>{const out=new Set();const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);while(w.nextNode()){const n=w.currentNode,t=n.textContent.trim();if(!t)continue;const p=n.parentElement;if(!p||['SCRIPT','STYLE'].includes(p.tagName))continue;out.add(t)}document.querySelectorAll('[placeholder]').forEach(e=>out.add('[ph] '+e.getAttribute('placeholder')));return [...out]})}
(async()=>{
  const {page,errors,close}=await open({tab:'home',user:{id:1009,first_name:'Али',language_code:'ru'},viewport:{width:390,height:844}});
  await page.route('**/api/my/bookings',r=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(ROWS)}));
  await page.route('**/api/top',r=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({ads:[RK[0]],ranked:RK})}));
  await page.route('**/api/profile',async r=>{if(r.request().method()!=='GET')return r.continue();const res=await r.fetch();const j=await res.json();r.fulfill({response:res,json:{...j,total:5,done:3,upcoming:2,favs:1,since:'2026-03-12',username:'ali'}})});
  console.log('LANG',await page.evaluate(()=>LANG));
  await page.evaluate(()=>{S.tab='bookings';S.stack=[];S.seg='up';render()});await page.waitForTimeout(1800);
  await page.screenshot({path:'/tmp/shots/c-ru-bk.png'});
  console.log('BOOKINGS UP:',(await texts(page)).filter(lat).join(' | '));
  await page.click('.mb-seg [data-s="past"]');await page.waitForTimeout(1200);
  console.log('BOOKINGS PAST:',(await texts(page)).filter(lat).join(' | '));
  await page.evaluate(()=>rate(4));await page.waitForTimeout(800);await page.click('.mb-star[data-i="3"]');await page.waitForTimeout(500);
  await page.screenshot({path:'/tmp/shots/c-ru-rate.png'});
  console.log('RATE:',(await texts(page)).filter(lat).join(' | '));
  await page.evaluate(()=>{document.querySelector('.mb-ovl').remove()});
  await page.evaluate(()=>{S.tab='top';S.stack=[];render()});await page.waitForTimeout(3200);
  await page.screenshot({path:'/tmp/shots/c-ru-top.png'});
  console.log('TOP:',(await texts(page)).filter(lat).join(' | '));
  await page.evaluate(()=>{S.tab='profile';S.stack=[];render()});await page.waitForTimeout(2200);
  await page.screenshot({path:'/tmp/shots/c-ru-pf.png'});
  console.log('PROFILE:',(await texts(page)).filter(lat).join(' | '));
  await page.evaluate(()=>window.scrollTo(0,99999));await page.waitForTimeout(500);
  await page.screenshot({path:'/tmp/shots/c-ru-pf2.png'});
  console.log('PROFILE2:',(await texts(page)).filter(lat).join(' | '));
  await page.evaluate(()=>{S.stack=[];push(()=>FavP())});await page.waitForTimeout(1500);
  console.log('FAV:',(await texts(page)).filter(lat).join(' | '));
  console.log('errors',errors);await close();
})();
