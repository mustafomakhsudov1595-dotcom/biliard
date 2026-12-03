// A soha (mijoz oqimi) uchun skrinshot skripti. Ishlatish: node test/home-shots.js [w] [h] [suffix]
const {open}=require('./lib');
const W=+process.argv[2]||390,H=+process.argv[3]||844,SUF=process.argv[4]||'';
// Test uchun /api/barbers javobini boyitamiz (DB'ga tegmaymiz): TOP, chegirma, ochiq, tasdiqlangan, reytinglar
function enrich(rows){
  return rows.map((b,i)=>{
    const c={...b};
    if(i===0){c.promoted=true;c.open_now=true;c.rating=4.9;c.reviews=128;c.verified=1;c.discount=20}
    if(i===1){c.promoted=true;c.open_now=true;c.rating=4.7;c.reviews=56;c.verified=1}
    if(i===2){c.open_now=false;c.rating=4.2;c.reviews=9}
    if(i===3){c.open_now=true;c.rating=0;c.reviews=0;c.discount=15}
    return c;
  });
}
(async()=>{
  const {page,errors,close}=await open({tab:'home',user:{id:1001,first_name:'Ali'},viewport:{width:W,height:H}});
  await page.route('**/api/barbers?*',async r=>{const res=await r.fetch();const j=await res.json();r.fulfill({response:res,json:enrich(j)})});
  await page.evaluate(()=>{S.stack=[];render()});
  await page.waitForTimeout(2200);
  await page.screenshot({path:`/tmp/shots/home-top${SUF}.png`});
  await page.evaluate(()=>window.scrollTo(0,520));await page.waitForTimeout(700);
  await page.screenshot({path:`/tmp/shots/home-mid${SUF}.png`});
  await page.evaluate(()=>window.scrollTo(0,1300));await page.waitForTimeout(700);
  await page.screenshot({path:`/tmp/shots/home-bot${SUF}.png`});
  console.log('errors',errors);
  await close();
})();
