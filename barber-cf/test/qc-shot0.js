// baseline skrinshotlar (hozirgi holat). node test/qc-shot0.js [w] [h] [tag]
const {boot,cl}=require('./qc-lib');
const W=+process.argv[2]||390,H=+process.argv[3]||844,TAG=process.argv[4]||'0';
(async()=>{
  const {page,errors,snap,close}=await boot(3210,{w:W,h:H,tab:'bookings'});
  await page.evaluate(()=>{S.tab='bookings';S.seg='up';render()});
  await snap(`bk-up-${TAG}`,1800);
  await page.evaluate(()=>window.scrollTo(0,640));await snap(`bk-up2-${TAG}`,500);
  await page.evaluate(()=>window.scrollTo(0,0));
  await page.click('.mb-seg [data-s="past"]');await snap(`bk-past-${TAG}`,1400);
  await page.evaluate(()=>{S.tab='profile';S.stack=[];render()});await snap(`pf-${TAG}`,2000);
  await page.evaluate(()=>window.scrollTo(0,700));await snap(`pf2-${TAG}`,500);
  await page.evaluate(()=>window.scrollTo(0,1500));await snap(`pf3-${TAG}`,500);
  await page.evaluate(()=>{S.tab='top';S.stack=[];render()});await snap(`top-${TAG}`,3200);
  await page.evaluate(()=>window.scrollTo(0,700));await snap(`top2-${TAG}`,600);
  await page.evaluate(()=>{S.stack=[];S.tab='profile';push(()=>FavP())});await snap(`fav-${TAG}`,1500);
  cl('errors',errors);await close();
})().catch(e=>{console.error(e);process.exit(1)});
