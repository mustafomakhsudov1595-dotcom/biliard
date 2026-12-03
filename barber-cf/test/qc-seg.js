// Profil|Panel segmenti: ikki ekranda joylashuv bir xilmi? node test/qc-seg.js [w] [h] [tag]
const {boot,cl}=require('./qc-lib');
const W=+process.argv[2]||390,H=+process.argv[3]||844,TAG=process.argv[4]||'a';
(async()=>{
  const {page,errors,snap,close}=await boot(3201,{w:W,h:H,tab:'profile'});
  await page.waitForTimeout(1500);
  const box=async n=>{const b=await page.evaluate(()=>{const e=document.querySelector('.pf-seg');if(!e)return null;const r=e.getBoundingClientRect(),i=document.querySelector('.pf-ind').getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,ix:i.x,iw:i.width,pseg:S.pseg}});cl(n,JSON.stringify(b));return b};
  await page.evaluate(()=>{S.pseg='me';Profile()});await page.waitForTimeout(1800);
  const a=await box('me');await snap(`seg-me-${TAG}`,300);
  await page.click('.pf-seg button:nth-of-type(2)');await page.waitForTimeout(250);
  await page.screenshot({path:`/tmp/shots/qc-seg-mid-${TAG}.png`});
  await page.waitForTimeout(1800);
  const b=await box('panel');await snap(`seg-panel-${TAG}`,300);
  cl('dy',(b&&a)?b.y-a.y:'?','dx',(b&&a)?b.x-a.x:'?','dw',(b&&a)?b.w-a.w:'?','dh',(b&&a)?b.h-a.h:'?');
  await page.click('.pf-seg button:nth-of-type(1)');await page.waitForTimeout(1800);
  const c=await box('me-again');
  cl('errors',errors);await close();
})().catch(e=>{console.error(e);process.exit(1)});
