// C soha: Profil / Sevimlilar skrinshotlari. node test/c-profile.js [w] [h] [suffix]
const {open,api}=require('./lib');
const W=+process.argv[2]||390,H=+process.argv[3]||844,SUF=process.argv[4]||'';
const USER={id:1007,first_name:'Aziz',last_name:'Karimov',username:'aziz_k',language_code:'uz'};
(async()=>{
  const {page,errors,close}=await open({tab:'profile',user:USER,viewport:{width:W,height:H}});
  let mode='client';
  await page.route('**/api/profile',async r=>{if(r.request().method()!=='GET')return r.continue();const res=await r.fetch();const j=await res.json();r.fulfill({response:res,json:{...j,total:14,done:9,upcoming:2,favs:3,since:'2026-03-12'}})});
  await page.route('**/api/me',async r=>{const res=await r.fetch();const j=await res.json();r.fulfill({response:res,json:mode==='barber'?{...j,barber:{id:1,name:'Jasur Karimov',shop:'Gentlemen Barbershop',photo:'https://images.unsplash.com/photo-1585747860715-2ba37e788b70?w=800',rating:4.9}}:j})});
  const go=async(name,wait=2200)=>{await page.evaluate(()=>{S.tab='profile';S.stack=[];S.pseg='me';render()});await page.waitForTimeout(wait);await page.screenshot({path:`/tmp/shots/c-pf-${name}${SUF}.png`})};
  await go('top');
  await page.evaluate(()=>window.scrollTo(0,560));await page.waitForTimeout(600);await page.screenshot({path:`/tmp/shots/c-pf-mid${SUF}.png`});
  await page.evaluate(()=>window.scrollTo(0,1200));await page.waitForTimeout(600);await page.screenshot({path:`/tmp/shots/c-pf-mid2${SUF}.png`});
  await page.evaluate(()=>window.scrollTo(0,99999));await page.waitForTimeout(600);await page.screenshot({path:`/tmp/shots/c-pf-bot${SUF}.png`});
  mode='barber';await go('barber');
  await page.evaluate(()=>window.scrollTo(0,520));await page.waitForTimeout(600);await page.screenshot({path:`/tmp/shots/c-pf-barber2${SUF}.png`});
  // sevimlilar (bo'sh)
  await page.evaluate(()=>{S.tab='profile';S.stack=[];push(()=>FavP())});await page.waitForTimeout(1500);await page.screenshot({path:`/tmp/shots/c-pf-fav-empty${SUF}.png`});
  console.log('errors',errors);
  await close();
})();
