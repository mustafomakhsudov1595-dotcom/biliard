// Barber paneli (dashboard, promo, share, gallery, days-off, manual, stats, reviews, announce, form, time sheet, map) + toast/xato:
// RU rejimida o'zbekcha matn qolmaganini tekshiradi.  node test/ru-d-check.js [ru|uz]
const {open}=require('./lib');
const MODE=process.argv[2]||'ru';
const ALLOW=new Set(['Barber','Book','TOP','AI','QR','Telegram','ID','Jasur','Karimov','Gentlemen','Barbershop','Akmal','Sardor','Bekzod','Shop','Ali','OK','Test','Test2','Mijoz1','Dilshod','Aziz','Salon','Xalq','Nodir','Soch','olish','Soqol','dizayni','Ustoz','Salim','Alisher','Lola','Bobur','Zafar','Alisa','Tel','Abdulla','Qodiriy','Navoiy','Iltimos','tezroq','Bolalar','soch','olishi',"Zo'r",'Rahmat','Yaxshi','Chilonzor','Instagram','Zo','Mijoz1']);
const SKIP_TXT=new Set(["O'zbekcha",'Til / Язык']);
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const pad=n=>String(n).padStart(2,'0');
const tk=new Date(Date.now()+5*3600e3);
const iso=n=>new Date(tk.getTime()+n*864e5).toISOString().slice(0,10);
const HM=m=>pad(Math.floor(m/60)%24)+':'+pad(m%60);
const nowMin=tk.getUTCHours()*60+tk.getUTCMinutes();
const J=b=>({status:200,contentType:'application/json',body:JSON.stringify(b)});
const E=(m,s=400)=>({status:s,contentType:'application/json',body:JSON.stringify({error:m})});
const ME={id:1,barber:{id:1,name:'Jasur Karimov',shop:'Gentlemen Barbershop',phone:'+998901234567',bio:'Test',address:'Chilonzor',lat:41.31,lng:69.28,work_start:'09:00',work_end:'20:00',days:'1111110',active:1,promoted:0,open_now:1,rating:4.8,reviews_count:3,discount:10,photo:null,
  services:[{id:1,name:'Soch olish',price:70000,minutes:30},{id:2,name:'Soqol dizayni',price:40000,minutes:20}]}};
const bk=(id,o)=>({id,barber_id:1,client_id:5,client_name:'Dilshod',client_phone:'+998901112233',services:'Soch olish, Soqol dizayni',total:110000,minutes:50,date:iso(0),time:HM(Math.min(nowMin+90,1430)),status:'confirmed',note:'',...o});
const ROWS=()=>[bk(1,{status:'pending',note:'[-10% birinchi tashrif] Iltimos tezroq'}),bk(2,{status:'confirmed',time:HM(Math.min(nowMin+30,1430)),note:"Qo'lda qo'shilgan"}),bk(3,{status:'done',date:iso(0),time:'08:00'}),bk(4,{status:'confirmed',date:iso(1),time:'10:00'}),bk(5,{status:'cancelled',date:iso(2)}),bk(6,{status:'noshow',date:iso(-1)}),bk(7,{status:'pending',date:iso(5)})];
let fails=0;
async function scan(page,label){
  const bad=await page.evaluate(([allow,skip])=>{
    const A=new Set(allow),S=new Set(skip),out=new Set();
    const vis=e=>e&&e.getClientRects().length>0;
    const chk=(t,tag)=>{if(S.has(t.trim()))return;const s=t.replace(/[a-z]+:\/\/\S+/g,'').replace(/\b[A-Za-z0-9._-]+_[a-z]+\b/g,'');
      (s.match(/[A-Za-z][A-Za-z']*/g)||[]).forEach(w=>{if(w.length>=2&&!A.has(w))out.add(tag+w+'  <'+t.trim().slice(0,70)+'>')});
      if(/[ʻʼ‘’`]/.test(s)&&/[A-Za-z]/.test(s))out.add(tag+'APOS <'+t.trim().slice(0,70)+'>')};
    const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
    while(w.nextNode()){const n=w.currentNode,p=n.parentElement;if(!p||['SCRIPT','STYLE','NOSCRIPT'].includes(p.tagName))continue;if(!n.textContent.trim()||!vis(p))continue;chk(n.textContent,'text:')}
    document.querySelectorAll('input,textarea').forEach(e=>{if(vis(e)&&e.type!=='hidden'&&e.dataset.k!=='name'&&e.dataset.k!=='shop'&&e.value&&e.dataset.f==='name')chk(e.value,'value:')});
    document.querySelectorAll('[placeholder],[aria-label],[title],[alt]').forEach(e=>{if(!vis(e)&&!e.closest('.bb-ovl,.bb-lb'))return;for(const a of ['placeholder','aria-label','title','alt']){const v=e.getAttribute(a);if(v)chk(v,a+':')}});
    return [...out];
  },[[...ALLOW],[...SKIP_TXT]]);
  if(MODE==='ru'&&bad.length){fails+=bad.length;console.log('FAIL',label,'\n  '+bad.join('\n  '))}else console.log('ok  ',label);
}
(async()=>{
  const {page,errors,close}=await open({tab:'home',user:{id:1011,first_name:'Али',language_code:MODE},viewport:{width:390,height:844}});
  await page.evaluate(m=>{localStorage.setItem('lang',m)},MODE);await page.reload({waitUntil:'domcontentloaded'});await wait(1500);
  console.log('LANG',await page.evaluate(()=>LANG));
  const st={rows:ROWS(),promo:{plans:{7:99000,30:299000,90:690000},until:null,active:false,pending:false},gal:['/gal/1','/gal/2'],days:[iso(3),iso(10)],stats:null,reviews:null,fail:null,failBk:false,slots:['10:00','10:30','11:00']};
  const R=(pat,fn)=>page.route(pat,async r=>{if(st.fail&&!/\/api\/me$/.test(r.request().url())){const f=st.fail;return r.fulfill(E(f.m,f.s||400))}return fn(r)});
  await R('**/api/barber/bookings',r=>st.failBk?r.fulfill(E('Server xatosi',500)):r.fulfill(J({bookings:st.rows,month_done:12,month_sum:2450000})));
  await R('**/api/barber/bookings/*/status',r=>r.fulfill(J({ok:true})));
  await R('**/api/barber/promo',r=>r.request().method()==='GET'?r.fulfill(J(st.promo)):r.fulfill(J({id:1})));
  await R(/\/api\/barbers\/1$/,r=>r.fulfill(J({...ME.barber,gallery:st.gal,reviews:[]})));
  await R('**/api/barber/gallery',r=>r.fulfill(J({ok:true,url:'/gal/9'})));
  await R('**/api/barber/daysoff',r=>r.request().method()==='GET'?r.fulfill(J(st.days)):r.fulfill(J({ok:true})));
  await R(/\/api\/slots/,r=>r.fulfill(J({slots:st.slots})));
  await R('**/api/barber/manual',r=>r.fulfill(J({id:1})));
  await R('**/api/barber/stats',r=>r.fulfill(J(st.stats)));
  await R('**/api/barber/reviews',r=>r.fulfill(J(st.reviews)));
  await R('**/api/barber/reply',r=>r.fulfill(J({ok:true})));
  await R('**/api/barber/announce',r=>r.fulfill(J({sent:7})));
  await R('**/api/barber/save',r=>r.fulfill(J({id:1})));
  await R('**/api/barber/photo',r=>r.fulfill(J({photo:'/gal/1'})));
  await page.route(/\/api\/me$/,r=>r.fulfill(J(ME)));
  await page.evaluate(me=>{S.me=me},ME);
  const shot=n=>!process.env.SHOTS?0:page.screenshot({path:`/tmp/shots/rud-${MODE}-${n}.png`,timeout:8000}).catch(()=>{});
  const T=async(label,fn,ms=1300,sh)=>{try{await fn()}catch(e){console.log('STEP ERR',label,e.message.split('\n')[0])}await wait(ms);if(sh)await shot(sh);await scan(page,label)};
  const nav=(fn)=>page.evaluate(f=>{S.stack=[];S.tab='profile';eval(f)},fn);
  const toastOf=()=>page.evaluate(()=>(document.querySelector('.toast')||{}).textContent);
  const clean=()=>page.evaluate(()=>{document.querySelectorAll('.ovl,.bb-lb,.toast').forEach(x=>x.remove());document.body.style.overflow=''});

  // ---- DASHBOARD
  await T('dash new',()=>nav('BarberDash("new")'),2200,'dash');
  await T('dash today',()=>page.click('#bs [data-s="today"]'),900);
  await T('dash all',()=>page.click('#bs [data-s="all"]'),900,'dash-all');
  await page.evaluate(()=>window.scrollTo(0,99999));await T('dash bottom (tools)',()=>wait(300),300,'dash-tools');
  st.promo={plans:{7:99000,30:299000,90:690000},until:iso(20)+'T00:00:00',active:true,pending:false};
  await T('dash promo active',()=>nav('BarberDash("new")'),2000);
  st.promo={...st.promo,active:false,pending:true};
  await T('dash promo pending',()=>nav('BarberDash("new")'),2000);
  st.promo={plans:{7:99000,30:299000,90:690000},active:false,pending:false};
  st.rows=[];await T('dash empty new',()=>nav('BarberDash("new")'),1800,'dash-empty');
  await T('dash empty today',()=>page.click('#bs [data-s="today"]'),800);
  await T('dash empty all',()=>page.click('#bs [data-s="all"]'),800);
  st.rows=ROWS();
  // arm confirm + status toasts
  await T('dash confirm armed',async()=>{await nav('BarberDash("new")');await wait(1800);await page.click('.bb-btn.no')},700);
  await T('dash status toast',async()=>{await page.evaluate(()=>setSt(1,'confirmed'))},800);
  for(const s of ['cancelled','done','noshow'])await T('dash toast '+s,()=>page.evaluate(x=>setSt(2,x),s),700);
  st.fail={m:'Bu amal mumkin emas'};await T('dash status error toast',()=>page.evaluate(()=>setSt(2,'done')),900);
  console.log('   toast:',await toastOf());st.fail=null;
  st.failBk=true;await T('dash load error',()=>nav('BarberDash("new")'),1800,'dash-err');st.failBk=false;
  // promo sheet
  await T('promo sheet',async()=>{await nav('BarberDash("new")');await wait(1500);await page.evaluate(()=>promoSheet())},900,'promo');
  await T('promo sheet sent',async()=>{await page.click('#pg')},900);
  await clean();
  st.fail={m:"Oldingi so'rovingiz ko'rib chiqilmoqda"};await T('promo sheet error',async()=>{await page.evaluate(()=>promoSheet())},500);
  await T('promo send error toast',async()=>{st.fail=null;await page.evaluate(()=>promoSheet());await wait(500);st.fail={m:"Oldingi so'rovingiz ko'rib chiqilmoqda"};await page.click('#pg')},900);
  st.fail=null;await clean();
  // ---- SHARE
  await T('share',()=>nav('push(()=>ShareP())'),1300,'share');
  await T('share copied',()=>page.click('#cp'),800);
  // ---- GALLERY
  await T('gallery',()=>nav('push(()=>GalleryP())'),1500,'gal');
  await T('gallery delete armed',()=>page.click('.bb-gt-x'),500);
  await T('gallery lightbox',()=>page.click('.bb-gt'),500);await clean();
  st.gal=[];await T('gallery empty',()=>nav('push(()=>GalleryP())'),1500,'gal-empty');
  st.gal=Array.from({length:8},(_,i)=>'/gal/'+(i+1));await T('gallery full',()=>nav('push(()=>GalleryP())'),1500);
  st.gal=['/gal/1'];
  st.fail={m:'Server xatosi',s:500};await T('gallery error',()=>nav('push(()=>GalleryP())'),1500);
  await page.evaluate(()=>{S.me.barber.active=0});await T('gallery hidden profile',()=>nav('push(()=>GalleryP())'),1500,'gal-hidden');
  await page.evaluate(()=>{S.me.barber.active=1});st.fail=null;
  await T('gallery upload error',async()=>{await nav('push(()=>GalleryP())');await wait(1400);st.fail={m:"Ko'pi bilan 8 ta rasm"};
    await page.setInputFiles('#gf',{name:'a.png',mimeType:'image/png',buffer:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==','base64')})},1500);
  st.fail=null;
  await T('gallery upload ok',async()=>{await nav('push(()=>GalleryP())');await wait(1400);
    await page.setInputFiles('#gf',{name:'a.png',mimeType:'image/png',buffer:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==','base64')})},1500);
  await T('gallery bad file',async()=>{await nav('push(()=>GalleryP())');await wait(1400);
    await page.setInputFiles('#gf',{name:'a.png',mimeType:'image/png',buffer:Buffer.from('notanimage')})},1500);
  // ---- DAYS OFF
  await T('daysoff',()=>nav('push(()=>OffP())'),1500,'off');
  await T('daysoff select',()=>page.click('.bb-cd:not(.past):not(.off)'),600,'off-sel');
  await T('daysoff off day sel',()=>page.click('.bb-dchip'),700);
  await T('daysoff next month',()=>page.click('#cn0'),600);
  await T('daysoff mark toast',async()=>{await page.click('.bb-cd:not(.past):not(.off)');await page.click('#oa')},900);
  st.fail={m:'Bu kunda 3 ta faol bron bor. Avval ularni bekor qiling',s:409};
  await T('daysoff clash toast',async()=>{await page.click('.bb-cd:not(.past):not(.off)');await page.click('#oa')},900);
  console.log('   toast:',await toastOf());
  st.fail={m:'Bu kunda 1 ta faol bron bor. Avval ularni bekor qiling',s:409};
  await T('daysoff clash 1',async()=>{await page.click('#oa')},900);console.log('   toast:',await toastOf());
  st.fail={m:'Bu kunda 5 ta faol bron bor. Avval ularni bekor qiling',s:409};
  await T('daysoff clash 5',async()=>{await page.click('#oa')},900);console.log('   toast:',await toastOf());
  st.fail=null;
  st.days=[];await T('daysoff none',()=>nav('push(()=>OffP())'),1500);
  st.fail={m:'Server xatosi',s:500};await T('daysoff error',()=>nav('push(()=>OffP())'),1500);st.fail=null;
  // ---- MANUAL
  await T('manual',()=>nav('push(()=>ManualP())'),1500,'man');
  await T('manual service',()=>page.click('.bb-sv-i'),1200,'man-sel');
  await T('manual slot',()=>page.click('#mt .bb-slot'),500);
  await T('manual submit ok',async()=>{await page.fill('#mn','Aziz');await page.fill('#mp','+998901112233');await page.click('#mk')},1200);
  st.slots=[];await T('manual no slots',async()=>{await nav('push(()=>ManualP())');await wait(1400);await page.click('.bb-sv-i')},1200);st.slots=['10:00','10:30'];
  await T('manual submit error',async()=>{await nav('push(()=>ManualP())');await wait(1400);await page.click('.bb-sv-i');await wait(800);await page.click('#mt .bb-slot');st.fail={m:'Bu vaqt band bo\'lib qoldi',s:409};await page.click('#mk')},1000);
  st.fail=null;
  st.fail={m:'Bu vaqt band yoki ish vaqtidan tashqarida',s:409};
  await T('manual slots error',async()=>{await nav('push(()=>ManualP())');await wait(1400);await page.click('.bb-sv-i')},1200);st.fail=null;
  // ---- STATS
  st.stats={total:12,sum:2450000,avg:204000,services:[['Soch olish',9],['Soqol dizayni',5],['Bolalar soch olishi',2]],hours:[['10:00',6],['14:00',4],['16:00',3]],repeat_pct:42,noshow:2};
  await T('stats',()=>nav('push(()=>StatsP())'),2000,'stats');
  st.stats={total:0,sum:0,avg:0,services:[],hours:[],repeat_pct:0,noshow:0};await T('stats empty',()=>nav('push(()=>StatsP())'),1800,'stats-empty');
  st.fail={m:'Server xatosi',s:500};await T('stats error',()=>nav('push(()=>StatsP())'),1500);st.fail=null;
  // ---- REVIEWS
  st.reviews=[{id:1,client_name:'Dilshod',rating:5,text:'Zo\'r',created_at:'2026-05-01 10:00',reply:null},{id:2,client_name:null,rating:3,text:'',created_at:'2026-05-02 10:00',reply:'Rahmat'},{id:3,client_name:'Aziz',rating:4,text:'Yaxshi',created_at:'2026-05-03',reply:null}];
  await T('reviews',()=>nav('push(()=>ReviewsP())'),1800,'rev');
  await T('reviews empty reply toast',()=>page.click('.bb-rsend'),700);
  await T('reviews reply sent',async()=>{await page.fill('.bb-rin','Rahmat');await page.click('.bb-rsend')},900);
  await T('reviews reply error',async()=>{st.fail={m:'Javob yozing'};await page.fill('.bb-rin','x');await page.click('.bb-rsend')},900);st.fail=null;
  st.reviews=[];await T('reviews empty',()=>nav('push(()=>ReviewsP())'),1500,'rev-empty');
  st.fail={m:'Server xatosi',s:500};await T('reviews error',()=>nav('push(()=>ReviewsP())'),1500);st.fail=null;
  // ---- ANNOUNCE
  await T('announce',()=>nav('push(()=>AnnounceP())'),1200,'ann');
  await T('announce tpl 1',()=>page.click('.bb-tpl button:nth-child(1)'),500,'ann-tpl');
  console.log('   tpl value:',await page.inputValue('#an'));
  for(const i of [2,3]){await T('announce tpl '+i,()=>page.click(`.bb-tpl button:nth-child(${i})`),400);console.log('   tpl value:',await page.inputValue('#an'))}
  await T('announce error toast',async()=>{st.fail={m:"Bugun e'lon allaqachon yuborilgan (kuniga 1 marta)",s:429};await page.click('#as')},900);st.fail=null;
  await T('announce sent toast',async()=>{await page.click('#as')},900);console.log('   toast:',await toastOf());
  // ---- FORM
  await T('form edit',()=>nav('push(()=>BarberForm(true))'),1800,'form');
  await page.evaluate(()=>window.scrollTo(0,500));await T('form mid',()=>wait(300),300,'form2');
  await page.evaluate(()=>window.scrollTo(0,99999));await T('form bottom',()=>wait(300),300,'form3');
  await T('time sheet start',()=>page.evaluate(()=>document.querySelector('[data-tm="work_start"]').click()),700,'time');
  await T('time sheet pick',async()=>{await page.click('.bb-sheet.tm [data-h="10"]');await page.click('.bb-tm-ok')},600);
  await T('time sheet end',()=>page.evaluate(()=>document.querySelector('[data-tm="work_end"]').click()),700);await clean();
  await T('form add service',()=>page.click('#asv'),700);
  await T('form remove services',async()=>{for(let i=0;i<3;i++){await page.evaluate(()=>{const x=document.querySelector('.bb-svc-del');x&&x.click()});await wait(450)}},300,'form-nosvc');
  await T('form loc button',()=>page.evaluate(()=>{const b=document.getElementById('gl');b&&b.click()}),1500);
  await T('form sat toggle',()=>page.evaluate(()=>{const b=document.getElementById('ms');b&&b.click()}),800);
  for(const m of ["Kamida bitta xizmat qo'shing (nom, narx, vaqt)","Ismingizni kiriting","Telefon raqamini to'g'ri kiriting","Joylashuvni belgilang ('Joylashuvim' tugmasi)","Ish vaqti noto'g'ri","Kamida bitta ish kunini tanlang"]){
    await T('form save error: '+m,async()=>{st.fail={m,s:400};await page.evaluate(()=>document.getElementById('sv').click())},900);console.log('   toast:',await toastOf());st.fail=null}
  st.fail=null;
  await T('form new (register)',()=>nav('push(()=>BarberForm(false))'),1800,'form-new');
  await page.evaluate(()=>window.scrollTo(0,99999));await T('form new bottom',()=>wait(300),300,'form-new2');
  await T('form new save ok',async()=>{await page.evaluate(()=>{document.querySelector('[data-k="name"]').value='Test';document.querySelector('[data-k="name"]').dispatchEvent(new Event('input',{bubbles:true}))});await page.evaluate(()=>document.getElementById('sv').click())},1500);
  // ---- fatal / offline / toasts
  await T('fatal offline',()=>page.evaluate(()=>fatal(new TypeError('Failed to fetch'))),500,'fatal');
  await T('fatal server',()=>page.evaluate(()=>fatal(new Error('Server xatosi'))),500);
  await T('fatal unknown',()=>page.evaluate(()=>fatal(new Error('Xatolik'))),500);
  await T('toast ok',()=>page.evaluate(()=>toast('Saqlandi')),300);
  await T('toast err 500',()=>page.evaluate(()=>pageFail(new Error('x'))),300);
  await T('toast shrink',()=>page.evaluate(()=>shrink(null).catch(e=>toast(trErr(e.message),'err'))),400);
  await T('splash visible',async()=>{await page.evaluate(()=>{const s=document.createElement('div');s.innerHTML=document.documentElement.outerHTML.includes('id="splash"')?'':'';});},100);
  // splash (static HTML) check on a fresh load
  await page.goto(page.url().split('?')[0]+'?x=1',{waitUntil:'commit'});
  await T('splash early',async()=>{await page.evaluate(()=>{const s=document.getElementById('splash');if(s){s.classList.remove('off');s.classList.add('slow');s.style.display='flex'}})},100);
  const ae=errors.filter(e=>!/Failed to load|status of 4|status of 5|Error: (Server xatosi|Xatolik)/.test(e));
  console.log('page errors',ae);
  console.log(MODE==='ru'?(fails?`RESULT: ${fails} untranslated`:'RESULT: CLEAN'):'RESULT: uz run done');
  await close();process.exit(MODE==='ru'&&fails||ae.length?1:0);
})();
