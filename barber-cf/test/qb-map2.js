const {mkU,openX}=require('./qb-lib');
(async()=>{
  const {page,errors,close}=await openX({user:mkU(3410,'QB Map2'),tilesFail:true});
  await page.evaluate(async()=>{S.me=await api('/me');S.tab='profile';S.stack=[];S.pseg='me';Profile()});await page.waitForTimeout(500);
  await page.evaluate(()=>{push(()=>BarberForm())});await page.waitForTimeout(1500);
  const sec=page.locator('[data-sec="loc"]');await sec.scrollIntoViewIfNeeded();await page.waitForTimeout(8500);
  await sec.screenshot({path:'/tmp/shots/qb-map-vec.png'});
  console.log('classes',await page.$eval('#bbm',e=>e.className));
  const box=await page.$eval('#bbm',e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}});
  await page.mouse.click(box.x+box.w*0.5,box.y+box.h*0.5);await page.waitForTimeout(700);
  console.log('coords',await page.textContent('#bbmc'));
  console.log('errors',errors);await close();
})();
