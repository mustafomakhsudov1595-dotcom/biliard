const {boot}=require('./qb-lib');
(async()=>{
  const {page,errors,close,snap,dash,pushFn}=await boot(3401,{});
  let mode='slow';
  await page.route('**/api/barber/**',async r=>{const u=r.request().url();if(r.request().method()!=='GET')return r.continue();
    if(mode==='slow'){await new Promise(x=>setTimeout(x,2500));return r.continue()}
    if(mode==='fail')return r.fulfill({status:500,contentType:'application/json',body:JSON.stringify({error:'Server xatosi'})});
    r.continue()});
  // yuklanish: dashboard
  await page.evaluate(async()=>{S.me=await api('/me');S.tab='profile';S.stack=[];S.pseg='panel';BarberDash('new')});
  await snap('st-dash-loading',700);
  await page.waitForTimeout(3500);
  for(const [f,n] of [['StatsP','stats'],['GalleryP','gallery'],['ReviewsP','reviews'],['OffP','off']]){
    mode='slow';await pushFn(f);await snap('st-'+n+'-loading',500);await page.waitForTimeout(3300);
  }
  mode='fail';
  await dash('new');await snap('st-dash-fail',1500);
  await pushFn('StatsP');await snap('st-stats-fail',1200);
  await pushFn('ReviewsP');await page.waitForTimeout(1000);
  mode='ok';await page.click('.bb-retry');await page.waitForTimeout(1500);console.log('reviews after retry',await page.$$eval('.bb-rv',e=>e.length));
  mode='fail';await pushFn('OffP');await page.waitForTimeout(1000);mode='ok';await page.click('.bb-retry');await page.waitForTimeout(1200);console.log('off after retry',await page.$('#cg')!==null);
  mode='fail';await pushFn('GalleryP');await page.waitForTimeout(1000);mode='ok';await page.click('.bb-retry');await page.waitForTimeout(1200);console.log('gallery after retry',await page.$('#gbody')!==null);
  mode='fail';await dash('new');await page.waitForTimeout(1200);mode='ok';await page.click('.bb-retry');await page.waitForTimeout(1500);console.log('dash after retry cards',await page.$$eval('#bl .bb-bk',e=>e.length));
  console.log('errors',errors);await close();
})();
