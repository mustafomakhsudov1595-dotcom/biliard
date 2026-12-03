const {open}=require('./lib');
(async()=>{
  const {page,errors,close}=await open({});
  await page.evaluate(()=>go('map'));
  await page.waitForTimeout(3500);
  await page.screenshot({path:'/tmp/shots/zz-map-raster.png'});
  console.log('raster errs',errors);
  await close();
  // vector rejimi: plitkalarni bloklab (tiles:false -> route yo'q, real worker stub)
  const o=await open({tiles:false});
  await o.page.route('**/tiles/**',r=>r.abort());
  await o.page.evaluate(()=>go('map'));
  await o.page.waitForTimeout(9000);
  await o.page.screenshot({path:'/tmp/shots/zz-map-vector.png'});
  console.log('vector errs',o.errors);
  await o.close();
})();
