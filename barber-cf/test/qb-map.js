const {mkU,openX}=require('./qb-lib');
(async()=>{
  const {page,errors,close}=await openX({user:mkU(3409,'QB Map')});
  await page.evaluate(async()=>{S.me=await api('/me');S.tab='profile';S.stack=[];S.pseg='me';Profile()});await page.waitForTimeout(500);
  await page.evaluate(()=>{push(()=>BarberForm())});await page.waitForTimeout(1500);
  const sec=page.locator('[data-sec="loc"]');await sec.scrollIntoViewIfNeeded();await page.waitForTimeout(600);
  await sec.screenshot({path:'/tmp/shots/qb-map-unset.png'});
  const box=await page.$eval('#bbm',e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}});
  await page.mouse.click(box.x+box.w*0.45,box.y+box.h*0.55);await page.waitForTimeout(900);
  await sec.screenshot({path:'/tmp/shots/qb-map-set.png'});
  console.log('coords',await page.textContent('#bbmc'),'tiles ok class',await page.$eval('#bbm',e=>e.className));
  await page.click('#ms');await page.waitForTimeout(900);await sec.screenshot({path:'/tmp/shots/qb-map-sat.png'});
  await page.click('#gl');await page.waitForTimeout(2000);await sec.screenshot({path:'/tmp/shots/qb-map-geo.png'});
  console.log('coords geo',await page.textContent('#bbmc'));
  console.log('errors',errors);await close();
})();
