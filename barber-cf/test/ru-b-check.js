// Bronlar / Reyting / Profil: RU (yoki uz) rejimida tarjimasiz matn qolmaganini tekshiradi.
// node test/ru-b-check.js [ru|uz]   (ru: har qanday o'zbekcha matn = xato; uz: faqat sahifa xatolari va shotlar)
const {open}=require('./lib');
const MODE=process.argv[2]||'ru',PART=process.argv[3]||'all',P=k=>PART==='all'||PART===k;
const ALLOW=new Set(['Barber','Book','TOP','AI','QR','Telegram','ID','Jasur','Karimov','Gentlemen','Barbershop','Akmal','Sardor','Bekzod','Shop','Soch','olish','Soqol','dizayni','ali',"O'zbekcha",'Ali','OK','Test']);
const iso=n=>{const d=new Date(Date.now()+5*3600e3+n*864e5);return d.toISOString().slice(0,10)};
const row=(id,o)=>({id,barber_id:1,barber_name:'Jasur Karimov',shop:'Gentlemen Barbershop',photo:null,address:'x',lat:41.3,lng:69.2,services:'Soch olish, Soqol dizayni, Soch olish',total:140000,minutes:50,date:iso(1),time:'14:30',status:'confirmed',rating:null,...o});
const tk=new Date(Date.now()+5*3600e3+150*60e3),HM=d=>String(d.getUTCHours()).padStart(2,'0')+':'+String(d.getUTCMinutes()).padStart(2,'0');
const soon=tk.toISOString().slice(0,10)===iso(0)?HM(tk):'23:59';
const ROWS=[row(1,{status:'pending',date:iso(0),time:soon}),row(2,{date:iso(1)}),row(3,{date:iso(6)}),row(8,{date:iso(21)}),row(9,{date:iso(0),time:'00:01',minutes:1}),row(10,{date:iso(0),time:HM(new Date(Date.now()+5*3600e3+10*60e3))}),
 row(4,{status:'done',date:iso(-3)}),row(5,{status:'done',rating:4,date:iso(-5)}),row(6,{status:'cancelled',date:iso(-7)}),row(7,{status:'noshow',date:iso(-8)})];
const B=(id,name,r,n,o={})=>({id,name,shop:'Shop '+id,photo:null,rating:r,reviews:n,promoted:false,...o});
const RK=[B(1,'Jasur',4.9,121,{promoted:true}),B(2,'Akmal',4.8,92),B(3,'Sardor',4.7,51),B(4,'Bekzod',4.5,32,{promoted:true})];
const J=b=>({status:200,contentType:'application/json',body:JSON.stringify(b)});
const E=(m,s=400)=>({status:s,contentType:'application/json',body:JSON.stringify({error:m})});
let fails=0;
async function scan(page,label){
  const bad=await page.evaluate(allow=>{
    const A=new Set(allow),out=new Set();
    const vis=e=>e&&(e.getClientRects().length>0);
    const chk=(t,tag)=>{if(t.trim()==="O'zbekcha"||t.trim()==='Til / Язык')return;const s=t.replace(/[a-z]+:\/\/\S+/g,'');(s.match(/[A-Za-z][A-Za-z']*/g)||[]).forEach(w=>{if(w.length>=2&&!A.has(w))out.add(tag+w+'  <'+t.trim().slice(0,60)+'>')});if(/[ʻʼ‘’`]|o'|g'/i.test(s.replace(/[A-Za-z]{0}/,''))&&/[A-Za-z]/.test(s))out.add(tag+'APOS <'+t.trim().slice(0,60)+'>')};
    const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
    while(w.nextNode()){const n=w.currentNode,p=n.parentElement;if(!p||['SCRIPT','STYLE','NOSCRIPT'].includes(p.tagName))continue;if(!n.textContent.trim()||!vis(p))continue;chk(n.textContent,'text:')}
    document.querySelectorAll('[placeholder],[aria-label],[title],[alt]').forEach(e=>{if(!vis(e))return;for(const a of ['placeholder','aria-label','title','alt']){const v=e.getAttribute(a);if(v)chk(v,a+':')}});
    return [...out];
  },[...ALLOW]);
  if((MODE==='ru'||process.env.STRICT)&&bad.length){fails+=bad.length;console.log('FAIL',label,'\n  '+bad.join('\n  '))}else console.log('ok  ',label);
}
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  const {page,errors,close}=await open({tab:'home',user:{id:1007,first_name:'Али',language_code:MODE},viewport:{width:390,height:844}});
  await page.evaluate(m=>{localStorage.setItem('lang',m)},MODE);await page.reload({waitUntil:'domcontentloaded'});await wait(1500);
  console.log('LANG',await page.evaluate(()=>LANG));
  let rows=ROWS,top={ads:[RK[0]],ranked:RK},prof=null,favFail=false,bkFail=null;
  await page.route('**/api/my/bookings',r=>bkFail?r.fulfill(E(bkFail,500)):r.fulfill(J(rows)));
  await page.route('**/api/top',r=>r.fulfill(J(top)));
  await page.route(/\/api\/profile$/,async r=>{if(r.request().method()!=='GET')return r.fulfill(J({ok:true}));const res=await r.fetch();const j=await res.json();r.fulfill({response:res,json:{...j,total:5,done:3,upcoming:prof===0?0:2,favs:1,since:'2026-03-12',username:'ali',...(prof||{})}})});
  await page.route('**/api/profile/delete',r=>r.fulfill(E('Faol bronlar soni 5 tadan oshmasin')));
  await page.route('**/api/bookings/*/cancel',r=>r.fulfill(E('Bron topilmadi',404)));
  await page.route('**/api/review',r=>r.fulfill(J({ok:true})));
  const go=async(tab,ms=1800)=>{await page.evaluate(t=>{S.tab=t;S.stack=[];S.seg='up';render()},tab);await wait(ms)};
  const shot=n=>!process.env.SHOTS?0:page.screenshot({path:`/tmp/shots/rub-${MODE}-${n}.png`,timeout:8000}).catch(e=>console.log("shot skipped",n));
  // BRONLAR
  if(P('bk')){
  await go('bookings');await shot('bk-up');await scan(page,'bookings/up');
  await page.click('.mb-seg [data-s="past"]');await wait(1200);await shot('bk-past');await scan(page,'bookings/past');
  await page.click('.mb-seg [data-s="up"]');await wait(800);
  await page.evaluate(()=>{cancelB(2)});await wait(700);await shot('cancel');await scan(page,'cancel sheet');
  await page.click('[data-r="1"]');await wait(1200);await scan(page,'cancel server error toast');
  await page.evaluate(()=>{S._mbRows=null});await go('bookings');
  await page.evaluate(()=>rate(4));await wait(800);await scan(page,'rate sheet (empty)');
  for(const i of [1,2,3,4,5]){await page.click(`.mb-star[data-i="${i}"]`);await wait(350);await scan(page,'rate mood '+i)}
  await shot('rate');await page.click('#rs');await wait(700);await scan(page,'rate done');await wait(1900);
  await page.evaluate(()=>rate(5));await wait(500);await scan(page,'rate already toast');
  rows=[];await page.evaluate(()=>{S._mbRows=null});await go('bookings');await shot('bk-empty');await scan(page,'bookings/empty up');
  await page.click('.mb-seg [data-s="past"]');await wait(800);await scan(page,'bookings/empty past');
  rows=ROWS;bkFail="Server xatosi";await page.evaluate(()=>{S._mbRows=null});await go('bookings');await shot('bk-err');await scan(page,'bookings/error server');
  bkFail="Failed to fetch";await page.evaluate(()=>{S._mbRows=null});await go('bookings');await scan(page,'bookings/error offline');bkFail=null;
  }
  // REYTING
  if(P('top')){
  await go('top',3200);await shot('top');await scan(page,'top full');
  top={ads:[RK[0]],ranked:RK.slice(0,3)};await go('top',3000);await scan(page,'top 3');
  top={ads:[RK[0]],ranked:[]};await go('top',1800);await shot('top-empty');await scan(page,'top empty+ads');
  top={ads:[],ranked:[]};await go('top',1800);await scan(page,'top empty');
  await page.route('**/api/top',r=>r.fulfill(E('Server xatosi',500)));await go('top',1800);await scan(page,'top error');
  await page.route('**/api/top',r=>r.fulfill(J(top)));
  }
  // PROFIL
  if(P('pf')){
  await go('profile',2400);await shot('pf');await scan(page,'profile (top)');
  await page.evaluate(()=>scrollTo(0,99999));await wait(500);await shot('pf2');await scan(page,'profile (bottom)');
  await page.fill('#pp','abc');await page.dispatchEvent('#pp','change');await wait(500);await scan(page,'profile phone error');
  await page.fill('#pp','+998 90 123 45 67');await page.dispatchEvent('#pp','change');await wait(700);await scan(page,'profile phone saved toast');
  await page.click('#pf-nrow');await wait(500);await scan(page,'profile notify toggled');
  await page.click('#pd');await wait(700);await shot('del');await scan(page,'delete confirm sheet');
  await page.click('[data-r="1"]');await wait(900);await scan(page,'delete server error toast');
  prof=0;await go('profile',2200);await scan(page,'profile no upcoming');
  await page.evaluate(()=>{S.stack=[];push(()=>FavP())});await wait(1800);await shot('fav');await scan(page,'favorites');
  await page.route('**/api/favorites',r=>r.fulfill(J([])));await page.evaluate(()=>{S.stack=[];push(()=>FavP())});await wait(1500);await scan(page,'favorites empty');
  await page.route(/\/api\/me$/,r=>r.fulfill(E('Server xatosi',500)));await go('profile',1800);await shot('pf-err');await scan(page,'profile error');
  }
  const ae=errors.filter(e=>!/Failed to load|status of 4|status of 5/.test(e));
  console.log('page errors',ae);
  console.log(MODE==='ru'?(fails?`RESULT: ${fails} untranslated`:'RESULT: CLEAN'):'RESULT: uz run done');
  await close();process.exit(MODE==='ru'&&fails||ae.length?1:0);
})();
