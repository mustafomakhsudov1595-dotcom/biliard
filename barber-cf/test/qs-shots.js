// QS: butun mahsulot skrinshotlari. node test/qs-shots.js [W] [H] [suffix] [only,comma] [lang]
const {open}=require('./lib');const ids=require('/tmp/qs-ids.json');
const W=+process.argv[2]||390,H=+process.argv[3]||844,SUF=process.argv[4]||'',ONLY=process.argv[5]||'',LG=process.argv[6]||'uz';
const want=n=>!ONLY||ONLY.split(',').includes(n);
(async()=>{
  const {page,errors,close}=await open({tab:'home',path:process.env.QSP||'/',user:{id:3002,first_name:'Sardor',language_code:LG},viewport:{width:W,height:H}});
  if(LG==='ru'){await page.evaluate(()=>{localStorage.setItem('lang','ru')});await page.reload({waitUntil:'domcontentloaded'});await page.waitForTimeout(1500)}
  const ovf=async n=>{const o=await page.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth}));if(o.sw>o.cw)console.log('OVERFLOW',n,o)};
  const shot=async(n,wait=600)=>{await page.waitForTimeout(wait);await ovf(n);await page.screenshot({path:`/tmp/shots/qs-${n}${SUF}.png`})};
  const reset=async(tab)=>{await page.evaluate(t=>{S.tab=t;S.stack=[];render()},tab)};
  if(want('home')){await reset('home');await shot('home1',2200);await page.evaluate(()=>window.scrollTo(0,560));await shot('home2',500);await page.evaluate(()=>window.scrollTo(0,0))}
  if(want('detail')){await page.evaluate(id=>{S.tab='home';S.stack=[];push(()=>Detail(id))},ids.b);await shot('det1',2200);await page.evaluate(()=>window.scrollTo(0,640));await shot('det2',500);await page.evaluate(()=>window.scrollTo(0,99999));await shot('det3',500);await page.evaluate(()=>window.scrollTo(0,0))}
  if(want('booking')){
    await page.evaluate(id=>{S.tab='home';S.stack=[];push(()=>Detail(id))},ids.b);await page.waitForTimeout(1800);
    const rows=await page.$$('.dt-svc');if(rows.length){await rows[0].click();await rows[2].click()}await page.waitForTimeout(500);
    await page.click('#go').catch(e=>console.log('no #go'));await shot('bk1',2400);
    await page.evaluate(()=>window.scrollTo(0,520));await shot('bk2',500);
    const t=await page.$$('#times .time');if(t.length)await t[2].click();
    await page.evaluate(()=>window.scrollTo(0,99999));await shot('bk3',500);
    await page.fill('#ph','+998 90 111 22 33').catch(()=>{});await shot('bk4',400);
  }
  if(want('bookings')){await reset('bookings');await shot('bookings1',2000);await page.evaluate(()=>{S.seg='past';Bookings('past')});await shot('bookings2',1600);
    await page.evaluate(()=>{const k=(S._mbRows||[]).find(x=>x.status==='done'&&!x.rating);if(k)rate(k.id)});await shot('rate',900);await page.keyboard.press('Escape');await page.waitForTimeout(400)}
  if(want('top')){await reset('top');await shot('top1',2600);await page.evaluate(()=>window.scrollTo(0,99999));await shot('top2',500);await page.evaluate(()=>window.scrollTo(0,0))}
  if(want('profile')){await reset('profile');await shot('profile1',2000);await page.evaluate(()=>window.scrollTo(0,600));await shot('profile2',500);await page.evaluate(()=>window.scrollTo(0,99999));await shot('profile3',500);await page.evaluate(()=>window.scrollTo(0,0));
    await page.evaluate(()=>{S.tab='profile';S.stack=[];push(()=>FavP())});await shot('fav',1800)}
  if(want('map')){await reset('map');await shot('map1',3000);
    await page.evaluate(()=>{const m=document.querySelector('.leaflet-marker-icon');if(m)m.click()});await shot('map2',1200)}
  console.log('errors',errors);await close();
})().catch(e=>{console.error(e);process.exit(1)});
