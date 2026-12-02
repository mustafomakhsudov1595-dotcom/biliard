const {open}=require('./lib');
(async()=>{
  for(const tab of ['home','map','top','bookings','profile']){
    const {page,errors,close}=await open({tab});
    await page.screenshot({path:`/tmp/shots/smoke-${tab}.png`});
    console.log(tab,errors.slice(0,3));
    await close();
  }
})();
