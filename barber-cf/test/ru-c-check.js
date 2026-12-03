// Xarita (qidiruv, filtr, diagnostika xabarlari, kartochka, ro'yxat zaxirasi, mini-xarita): RU/UZ tekshiruv.
// node test/ru-c-check.js [ru|uz]
const {open}=require('./lib');
const MODE=process.argv[2]||'ru';
const ALLOW=new Set(['Barber','Book','TOP','AI','QR','Telegram','ID','Jasur','Akmal','Sardor','Bekzod','Shop','Gentlemen','Barbershop','Karimov','Test','Alisher','OSM','CARTO','Esri','Maxar','OpenStreetMap','Leaflet']);
const J=b=>({status:200,contentType:'application/json',body:JSON.stringify(b)});
const B=(id,name,o={})=>({id,name,shop:'Shop '+id,address:'Test '+id,photo:null,rating:4.5,reviews:10,promoted:false,open_now:true,verified:id%2===1,lat:41.31+id*0.004,lng:69.28+id*0.004,distance:id*0.4,price_from:50000+id*1000,discount:id===2?10:0,...o});
const ROWS=[B(1,'Jasur',{promoted:true}),B(2,'Akmal',{open_now:false}),B(3,'Sardor',{reviews:0,rating:0}),B(4,'Bekzod',{distance:0.35})];
let fails=0;const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function scan(page,label,sel){
  const bad=await page.evaluate(([allow,sel])=>{const root=sel?document.querySelector(sel):null;
    const A=new Set(allow),out=new Set(),vis=e=>e&&e.getClientRects().length>0;
    const chk=(t,tag)=>{const s=t.replace(/[a-z]+:\/\/\S+/g,'');(s.match(/[A-Za-z][A-Za-z']*/g)||[]).forEach(w=>{if(w.length>=2&&!A.has(w))out.add(tag+w+'  <'+t.trim().slice(0,60)+'>')});if(/[ʻʼ‘’`]|o'|g'/i.test(s)&&/[A-Za-z]/.test(s))out.add(tag+'APOS <'+t.trim().slice(0,60)+'>')};
    const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
    while(w.nextNode()){const n=w.currentNode,p=n.parentElement;if(!p||['SCRIPT','STYLE','NOSCRIPT'].includes(p.tagName))continue;if(!n.textContent.trim()||!vis(p)||p.closest('.mp-rl')||(root&&!root.contains(p)))continue;chk(n.textContent,'text:')}
    document.querySelectorAll('[placeholder],[aria-label],[title],[alt]').forEach(e=>{if(!vis(e)||e.closest('.mp-rl')||(root&&!root.contains(e)))return;for(const a of ['placeholder','aria-label','title','alt']){const v=e.getAttribute(a);if(v)chk(v,a+':')}});
    return [...out];
  },[[...ALLOW],sel]);
  if(MODE==='ru'&&bad.length){fails+=bad.length;console.log('FAIL',label,'\n  '+bad.join('\n  '))}else console.log('ok  ',label);
}
(async()=>{
  const {page,errors,close}=await open({tab:'home',user:{id:1011,first_name:'Али',language_code:MODE},viewport:{width:390,height:844}});
  await page.evaluate(m=>localStorage.setItem('lang',m),MODE);
  let rows=ROWS,rowsFail=false;
  await page.route(/\/api\/barbers(\?|$)/,r=>rowsFail?r.fulfill({status:500,contentType:'application/json',body:JSON.stringify({error:'Server xatosi'})}):r.fulfill(J(rows)));
  await page.route('**/api/tilecheck',r=>r.fulfill(J({voyager:{ok:false},dark:{ok:true},sat:{ok:true},overpass:{ok:false}})));
  await page.reload({waitUntil:'domcontentloaded'});await wait(1500);
  console.log('LANG',await page.evaluate(()=>LANG));
  const shot=n=>process.env.SHOTS?page.screenshot({path:`/tmp/shots/ruc-${MODE}-${n}.png`,timeout:8000}).catch(()=>0):0;
  const goMap=async()=>{await page.evaluate(()=>{MP.last=null;S.tab='map';S.stack=[];render()});await wait(2200)};
  await goMap();await shot('map');await scan(page,'map');
  await page.click('#mst');await wait(500);await shot('panel');await scan(page,'style panel');await page.click('#mst');
  await page.click('#mchips [data-f="open"]');await wait(500);await scan(page,'filter open');
  await page.click('#mchips [data-f="top"]');await wait(500);await scan(page,'filter top');
  await page.click('#mchips [data-f="all"]');await wait(300);
  await page.fill('#mq','zzzz');await wait(500);await scan(page,'search no result (suggest)');
  await page.evaluate(()=>document.activeElement.blur());await wait(500);await shot('empty');await scan(page,'search empty state');
  await page.click('#mempty [data-x]');await wait(500);
  await page.fill('#mq','Akm');await wait(500);await shot('sugg');await scan(page,'suggestions');
  await page.click('.mp-sg');await wait(1200);await shot('card');await scan(page,'card (closed barber, discount)');
  await page.evaluate(()=>{S.mapObj&&0});
  // kartochka: boshqa holatlar
  for(const id of [1,3,4]){await page.evaluate(i=>{document.querySelector('#mq').value='';document.querySelector('#mq').dispatchEvent(new Event('input'))},id);
    await page.evaluate(i=>{const e=[...document.querySelectorAll('.mp-pin,.mp-cl')];},id);}
  // uslublar
  await page.evaluate(()=>{MP.last=null;S.tab='map';S.stack=[];render()});await wait(2000);
  await page.click('#mst');await page.click('.mp-st[data-st="vector"]');await wait(1500);await shot('vector');await scan(page,'vector mode');
  // joylashuv (ruxsat yo'q)
  await page.evaluate(()=>{navigator.geolocation.getCurrentPosition=(a,b)=>b&&b({code:1});S.loc=null});
  await page.click('#loc');await wait(800);console.log('  toast:',await page.evaluate(()=>[...document.querySelectorAll('.toast')].map(e=>e.textContent).join('|')));await scan(page,'locate denied toast');
  // plitkalar ishlamasa: xabar + diagnostika
  await page.route('**/tiles/**',r=>r.fulfill({status:500,body:''}));
  await page.evaluate(()=>{localStorage.setItem('mp.style','voyager');MP.last=null;S.tab='map';S.stack=[];render()});await wait(9000);await shot('tilefail');console.log('  note:',await page.evaluate(()=>(document.querySelector('#mnote')||{}).textContent));await scan(page,'tiles failed note + diag');
  await page.evaluate(()=>{MP.last=null;S.tab='map';S.stack=[];S.tab='home';render()});
  // server xatosi
  rowsFail=true;await page.evaluate(()=>{localStorage.setItem('mp.style','vector');MP.last=null;S.tab='map';S.stack=[];render()});await wait(2500);await shot('rowsfail');await scan(page,'rows load error note');
  rowsFail=false;
  // ro'yxat zaxirasi
  await page.evaluate(()=>{MP.lite()});await wait(1500);await shot('lite');await scan(page,'lite list');
  rows=[];await page.evaluate(()=>{MP.lite()});await wait(1500);await scan(page,'lite empty');
  rowsFail=true;await page.evaluate(()=>{MP.lite()});await wait(1500);await scan(page,'lite error');rowsFail=false;rows=ROWS;
  // mini-xarita (batafsil)
  await page.evaluate(()=>{S.tab='home';S.stack=[];push(()=>Detail(1))});await wait(2500);
  await page.evaluate(()=>{const m=document.querySelector('.mp-mini-go');m&&m.scrollIntoView()});await wait(500);await scan(page,'detail mini-map','.mp-mini');
  const ae=errors.filter(e=>!/Failed to load|status of 4|status of 5/.test(e));
  console.log('page errors',ae);
  console.log(MODE==='ru'?(fails?`RESULT: ${fails} untranslated`:'RESULT: CLEAN'):'RESULT: uz run done');
  await close();process.exit(MODE==='ru'&&fails||ae.length?1:0);
})();
