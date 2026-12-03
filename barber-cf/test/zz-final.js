const {open}=require('./lib');
(async()=>{
  const {page,errors,close}=await open({});
  await page.waitForTimeout(2500);
  await page.screenshot({path:'/tmp/shots/f-home.png'});
  await page.evaluate(()=>go('map')); await page.waitForTimeout(3500);
  await page.screenshot({path:'/tmp/shots/f-map.png'});
  await page.evaluate(()=>go('top')); await page.waitForTimeout(2500);
  await page.screenshot({path:'/tmp/shots/f-top.png'});
  await page.evaluate(()=>go('profile')); await page.waitForTimeout(2500);
  await page.screenshot({path:'/tmp/shots/f-profile.png'});
  await page.evaluate(()=>go('home')); await page.waitForTimeout(1500);
  await page.evaluate(()=>{const c=document.querySelector('.hm-card, .bc, [onclick*="Detail"]'); if(c) c.click();}); await page.waitForTimeout(2500);
  await page.screenshot({path:'/tmp/shots/f-detail.png'});
  console.log('errs',errors); await close();
})();
