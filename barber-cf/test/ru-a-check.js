// A soha (Home, Detail, Booking, chipta, ko'chirish): LANG=ru da o'zbekcha matn qolmaganini tekshiradi.
// node test/ru-a-check.js [ru|uz]   (uz rejimida faqat xato/crash tekshiriladi)
const {open}=require('./lib');
const LANGV=process.argv[2]||'ru';
const ymd=n=>{const d=new Date(Date.now()+n*864e5+5*36e5);return d.toISOString().slice(0,10)};
const SV=[{id:11,name:'Soch olish',price:60000,minutes:30},{id:12,name:'Soqol dizayni',price:40000,minutes:20},{id:13,name:'Kombo',price:90000,minutes:50}];
const BARB=(id,o={})=>({id,name:'Jasur Karimov',shop:'Gentlemen Barbershop',photo:null,address:'Chilonzor 5, Toshkent',lat:41.31,lng:69.28,rating:4.8,reviews:12,promoted:id===1,open_now:id!==2,discount:id===1?20:0,verified:true,price_from:40000,distance:id===1?.02:id===2?.85:12.4,...o});
const LIST=[BARB(1),BARB(2,{name:'Akmal',shop:'',promoted:false,rating:0,reviews:0,price_from:0}),BARB(3,{name:'Bekzod',promoted:false,discount:0})];
const DET=(id)=>({...BARB(id),work_start:'09:00',work_end:'21:00',days:'1111100',phone:'+998901234567',bio:'Yaxshi barber. '.repeat(18),gallery:['https://images.unsplash.com/a','https://images.unsplash.com/b'],services:SV,reviews_count:2,
  reviews:[{client_name:'Sardor',rating:5,text:"Zo'r ish",created_at:'2026-11-28 14:20:00',reply:'Rahmat'},{client_name:'',rating:4,text:'',created_at:'2026-11-20 10:00:00'}]});
const ALLOW=new Set(['Fade','zzz','OpenStreetMap','CARTO','Barber','Book','TOP','AI','QR','Telegram','OK','id']);
async function leftovers(page){
  return page.evaluate(async(AL)=>{const ALLOW=new Set(AL);
    const user=new Set();
    const add=v=>{if(typeof v==='string'&&v.trim().length>1)user.add(v.trim());else if(v&&typeof v==='object')Object.values(v).forEach(add)};
    window.__user.forEach(add);
    const out=[];const bad=t=>{let s=t;[...user].sort((a,b)=>b.length-a.length).forEach(u=>{s=s.split(u).join(' ')});
      s=s.replace(/\+?\d[\d\s\-()]{6,}/g,' ');
      return (s.match(/[A-Za-z][A-Za-z'’ʻ`]*/g)||[]).filter(w=>w.length>1&&!ALLOW.has(w))};
    const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
    while(w.nextNode()){const n=w.currentNode,p=n.parentElement;if(!p||['SCRIPT','STYLE','NOSCRIPT'].includes(p.tagName))continue;
      const t=n.textContent.trim();if(!t)continue;const b=bad(t);if(b.length)out.push('text: '+t)}
    document.querySelectorAll('[placeholder],[aria-label],[title],[alt]').forEach(e=>{for(const a of ['placeholder','aria-label','title','alt']){const v=e.getAttribute(a);if(v&&bad(v).length)out.push(`[${a}] ${v}`)}});
    document.querySelectorAll('input,textarea').forEach(e=>{if(e.value&&bad(e.value).length&&e.id!=='ph')out.push('[value] '+e.value)});
    return out;
  },[...ALLOW]);
}
(async()=>{
  const {page,ctx,errors,close}=await open({tab:'home',user:{id:1007,first_name:'Али',language_code:LANGV},viewport:{width:390,height:844}});
  await ctx.addInitScript(l=>{try{localStorage.setItem('lang',l)}catch(e){}},LANGV);
  const J=o=>({status:200,contentType:'application/json',body:JSON.stringify(o)});
  let mode={list:'ok',det:'ok',slots:'ok',book:'ok',my:[]};
  await page.route(/\/api\/barbers(\?.*)?$/,r=>mode.list==='err'?r.abort():r.fulfill(J(LIST)));
  await page.route(/\/api\/barbers\/(\d+)$/,r=>{const id=+r.request().url().match(/(\d+)$/)[1];
    if(mode.det==='nf')return r.fulfill({status:404,contentType:'application/json',body:'{"error":"Barber topilmadi"}'});
    if(mode.det==='err')return r.abort();
    r.fulfill(J(id===3?{...DET(3),services:[],bio:'',gallery:[],reviews:[],reviews_count:0,lat:null,lng:null,discount:0}:DET(id)))});
  await page.route(/\/api\/favorites/,r=>r.fulfill(J(r.request().method()==='POST'?{fav:true}:[3])));
  await page.route(/\/api\/my\/bookings/,r=>r.fulfill(J(mode.my)));
  await page.route(/\/api\/profile/,r=>r.fulfill(J({phone:''})));
  await page.route(/\/api\/slots/,r=>{
    if(mode.slots==='err')return r.abort();
    const d=new URL(r.request().url()).searchParams.get('date');
    r.fulfill(J({slots:mode.slots==='empty'?[]:['09:00','10:30','13:00','14:30','18:00','19:30']}))});
  await page.route(/\/api\/book$/,r=>mode.book==='conflict'?r.fulfill({status:409,contentType:'application/json',body:JSON.stringify({error:"Bu vaqt band bo'lib qoldi, boshqasini tanlang"})}):mode.book==='limit'?r.fulfill({status:400,contentType:'application/json',body:JSON.stringify({error:'Faol bronlar soni 5 tadan oshmasin'})}):r.fulfill(J({id:5})));
  await page.route(/\/api\/waitlist/,r=>r.fulfill(J({ok:1})));
  await page.route(/\/api\/report/,r=>r.fulfill(J({ok:1})));
  await page.route(/\/api\/bookings\/\d+\/reschedule/,r=>r.fulfill(J({ok:1})));
  await page.evaluate(user=>{window.__user=[user]},[LIST,DET(1),DET(3)]);
  const fails=[];let shot=0;
  const T=async(label,ms=900)=>{await page.waitForTimeout(ms);
    if(LANGV==='ru'){const l=await leftovers(page);if(l.length){fails.push(label+': '+[...new Set(l)].join(' | '))}}
    await page.screenshot({path:`/tmp/shots/ru-a-${String(++shot).padStart(2,'0')}-${label.replace(/\W+/g,'_')}.png`});console.log('ok',label)};
  const home=async()=>{await page.evaluate(()=>{S.stack=[];S.tab='home';S.pickStyle=null;render()})};
  console.log('LANG',await page.evaluate(()=>LANG));

  // ---------- HOME ----------
  await home();await T('home');
  await page.evaluate(()=>{S.loc=null;hmDraw()});await T('home-noloc');
  await page.evaluate(()=>{S.loc={lat:41.3,lng:69.2};hmPill();hmDraw()});await T('home-loc');
  await page.evaluate(()=>{S.pickStyle='Fade';Home()});await T('home-ai-chip',1500);await page.evaluate(()=>{S.pickStyle=null});
  for(const k of ['fav','top','cheap','open','near']){await page.evaluate(k=>hmFilter(k),k);await T('home-filter-'+k,400)}
  await page.fill('#q','zzz');await T('home-search-empty',1200);
  await page.evaluate(()=>{S.filter='fav'});await page.evaluate(()=>hmDraw());await T('home-search-fav-empty',300);
  await page.evaluate(()=>{S.filter='open'});await page.evaluate(()=>hmDraw());await T('home-search-open-empty',300);
  await page.fill('#q','');await page.evaluate(()=>{S.q='';S.filter='fav';S.favs=new Set();Home()});await T('home-fav-empty',1500);
  await page.evaluate(()=>{S.filter='open';hmSt.rows.forEach(b=>b.open_now=false);hmDraw()});await T('home-open-empty',500);
  await page.evaluate(()=>{S.filter='near';hmSt.rows=[];hmDraw()});await T('home-none',500);
  mode.list='err';await page.evaluate(()=>{S.q='';S.filter='near';Home()});await T('home-offline',1800);mode.list='ok';
  await page.evaluate(()=>{$('#list').innerHTML=hmError(new Error('Server xatosi'))});await T('home-server-error',300);

  // ---------- DETAIL ----------
  await home();await page.waitForTimeout(1200);await page.evaluate(()=>{S.loc={lat:41.3,lng:69.2}});
  await page.evaluate(()=>push(()=>Detail(1)));await T('detail',2300);
  await page.evaluate(()=>window.scrollTo(0,900));await T('detail-mid',500);
  await page.evaluate(()=>window.scrollTo(0,99999));await T('detail-bottom',500);
  await page.evaluate(()=>window.scrollTo(0,0));
  await page.click('#dtmore').catch(()=>{});await T('detail-bio-open',400);
  await (await page.$$('.dt-svc'))[0].click();await T('detail-sel-1',500);
  await (await page.$$('.dt-svc'))[1].click();await (await page.$$('.dt-svc'))[2].click();await T('detail-sel-3',700);
  await page.evaluate(()=>window.scrollTo(0,600));
  await page.click('.dt-gal img');await T('detail-lightbox',500);await page.keyboard.press('Escape');await page.waitForTimeout(400);
  await page.click('#rp');await T('detail-report',500);
  await page.click('#rps');await T('detail-report-empty-toast',300);
  await page.fill('#rpt','Yomon');await page.click('#rps');await T('detail-report-sent',500);
  await page.evaluate(()=>{S.loc=null;S.stack=[];push(()=>Detail(3))});await T('detail-no-svc',2300);
  mode.det='nf';await page.evaluate(()=>{S.stack=[];push(()=>Detail(9))});await T('detail-notfound',1800);
  mode.det='err';await page.evaluate(()=>{S.stack=[];push(()=>Detail(1))});await T('detail-offline',1800);mode.det='ok';
  mode.my=[{id:1,barber_id:1,status:'done'}];await page.evaluate(()=>{dtMy.rows=null;S.stack=[];push(()=>Detail(1))});await T('detail-not-first',2300);mode.my=[];
  await page.evaluate(()=>{dtMy.rows=null});

  // ---------- BOOKING ----------
  await page.evaluate(()=>{S.stack=[];push(()=>Detail(1))});await page.waitForTimeout(2200);
  await (await page.$$('.dt-svc'))[0].click();await (await page.$$('.dt-svc'))[1].click();
  await page.click('#go');await T('booking',1500);
  await page.click('#bksumt');await T('booking-sum-open',500);
  await (await page.$$('#times .time'))[2].click();await T('booking-time-picked',400);
  await page.evaluate(()=>window.scrollTo(0,99999));await T('booking-bottom',500);
  await page.evaluate(()=>{$('#ph').value='123'});await page.click('#ok');await T('booking-bad-phone',500);
  await page.fill('#ph','');await page.click('#ok');await T('booking-no-phone',500);
  await page.fill('#ph','+998 90 123 45 67');
  mode.book='conflict';await page.click('#ok');await T('booking-conflict',1200);
  await (await page.$$('#times .time'))[1].click();mode.book='limit';await page.click('#ok');await T('booking-limit',800);mode.book='ok';
  mode.slots='empty';await page.evaluate(()=>{document.querySelectorAll('.date:not(.off)')[2].click()});await T('booking-empty-day',1200);
  await page.click('#wl');await T('booking-waitlist',600);
  mode.slots='err';await page.evaluate(()=>{document.querySelectorAll('.date:not(.off)')[1].click()});await T('booking-slots-offline',1200);mode.slots='ok';
  await page.click('#bkretry');await page.waitForTimeout(800);
  await (await page.$$('#times .time'))[0].click();await page.fill('#ph','+998 90 123 45 67');
  await page.click('#ok');await T('booking-success',2500);

  // ---------- RESCHEDULE ----------
  const k={id:7,barber_id:1,date:ymd(1),time:'14:30',minutes:50};
  await page.evaluate(k=>{S.stack=[];S.tab='bookings';push(()=>ReschedP(k))},k);await T('reschedule',1800);
  await (await page.$$('#rt .time'))[1].click();await T('reschedule-picked',400);
  mode.slots='empty';await page.evaluate(()=>{document.querySelectorAll('.date:not(.off)')[2].click()});await T('reschedule-empty-day',1000);mode.slots='ok';
  await page.evaluate(()=>{document.querySelectorAll('.date:not(.off)')[1].click()});await page.waitForTimeout(800);
  await (await page.$$('#rt .time'))[0].click();await page.click('#rk');await T('reschedule-done-toast',500);

  await page.evaluate(()=>{const d=document.createElement('div');d.textContent="Xato o'zbekcha matn";document.body.appendChild(d)});if(LANGV==='ru'){const l=await leftovers(page);if(!l.length){console.log('DETECTOR BROKEN');process.exit(3)}console.log('detector sanity ok');}
  console.log('page errors:',errors);
  if(fails.length){console.log('\nLEFTOVERS ('+fails.length+' screens):');fails.forEach(f=>console.log(' -',f));}
  await close();
  process.exit(fails.length||errors.length?1:0);
})().catch(e=>{console.error(e);process.exit(2)});
