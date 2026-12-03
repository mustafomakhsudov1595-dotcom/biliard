// element skrinshoti: node test/qb-el.js <userId> <screen-fn|dash:seg> <selector> <out> [w] [h] [nth]
const {boot}=require('./qb-lib');
(async()=>{
  const [id,fn,sel,out,w,h,nth]=process.argv.slice(2);
  const {page,errors,close,dash,pushFn}=await boot(+id,{w:+w||390,h:+h||844});
  if(fn.startsWith('dash')){await dash(fn.split(':')[1]||'new')}else{await dash('new');await page.waitForTimeout(800);const [n,...a]=fn.split(':');await pushFn(n,...a.map(x=>JSON.parse(x)))}
  await page.waitForTimeout(1800);
  const el=page.locator(sel).nth(+nth||0);await el.scrollIntoViewIfNeeded();await page.waitForTimeout(300);
  await el.screenshot({path:`/tmp/shots/qb-${out}.png`});
  console.log('errors',errors);await close();
})();
