// Home holatlari: bo'sh, xato, qidiruv, joylashuvsiz banner, AI uslub, skeleton
const {open}=require('./lib');
const W=+process.argv[2]||390,H=+process.argv[3]||844,SUF=process.argv[4]||'';
function enrich(rows){return rows.map((b,i)=>{const c={...b};if(i===0){c.promoted=true;c.open_now=true;c.rating=4.9;c.reviews=128;c.verified=1;c.discount=20}if(i===1){c.promoted=true;c.open_now=true;c.rating=4.7;c.reviews=56;c.verified=1}if(i===2){c.rating=4.2;c.reviews=9}return c})}
(async()=>{
  const {page,errors,close}=await open({tab:'home',user:{id:1002,first_name:'Aleksandr-Maksimilian'},viewport:{width:W,height:H}});
  await page.route('**/api/barbers?*',async r=>{const res=await r.fetch();const j=await res.json();r.fulfill({response:res,json:enrich(j)})});
  // 1) joylashuvsiz + AI uslub banner
  await page.evaluate(()=>{S.loc=null;S.locAsked=1;S.stack=[];S.pickStyle='Fade (skin fade)';render()});
  await page.waitForTimeout(1800);
  await page.screenshot({path:`/tmp/shots/home-noloc${SUF}.png`});
  // 2) skeleton (sekin javob)
  await page.unroute('**/api/barbers?*');
  await page.route('**/api/barbers?*',async r=>{await new Promise(x=>setTimeout(x,2500));const res=await r.fetch();r.fulfill({response:res})});
  await page.evaluate(()=>{S.pickStyle=null;S.loc={lat:41.31,lng:69.28};render()});
  await page.waitForTimeout(900);
  await page.screenshot({path:`/tmp/shots/home-skel${SUF}.png`});
  await page.unroute('**/api/barbers?*');
  // 3) sevimli bo'sh
  await page.evaluate(()=>{S.filter='fav';render()});await page.waitForTimeout(3600);
  await page.screenshot({path:`/tmp/shots/home-favempty${SUF}.png`});
  // 4) qidiruv natijasiz
  await page.evaluate(()=>{S.filter='near';render()});await page.waitForTimeout(1500);
  await page.fill('#q','zzzz');await page.waitForTimeout(1500);
  await page.screenshot({path:`/tmp/shots/home-nosearch${SUF}.png`});
  // 5) xato
  await page.route('**/api/barbers?*',r=>r.fulfill({status:500,contentType:'application/json',body:JSON.stringify({error:'Server xatosi'})}));
  await page.evaluate(()=>{S.q='';render()});await page.waitForTimeout(1800);
  await page.screenshot({path:`/tmp/shots/home-error${SUF}.png`});
  console.log('errors',errors);
  await close();
})();
