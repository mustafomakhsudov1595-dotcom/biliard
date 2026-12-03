// qc: countUp + reduced motion.  node test/qc-rm.js
const {boot}=require('./qc-lib');
const ok=(c,m)=>{console.log((c?'PASS':'FAIL')+' '+m);if(!c)process.exitCode=1};
(async()=>{
  const c=await boot(3210,{tab:'profile',name:'QC Mijoz 0'});const {page}=c;
  await page.waitForTimeout(1500);
  // normal: sanoq animatsiyasi tugagach yakuniy qiymat
  const fin=await page.$$eval('.pf-st b',e=>e.map(x=>x.textContent+'/'+x.dataset.to));
  ok(fin.every(s=>{const[a,b]=s.split('/');return a===b}),'Profil raqamlari yakuniy qiymatga yetdi '+fin);
  // oraliq: render va darhol o'qish
  await page.evaluate(()=>{S.tab='profile';S.stack=[];render()});
  const mid=[];for(let i=0;i<4;i++){await page.waitForTimeout(220);mid.push(await page.$$eval('.pf-st b',e=>e[0]?e[0].textContent:'-'))}
  console.log('profil oraliq',mid.join(','));
  // reduced motion
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.evaluate(()=>{S.tab='top';render()});await page.waitForTimeout(350);
  const top=await page.$$eval('.tp-stats b,.tp-ps em',e=>e.map(x=>x.textContent+'/'+x.dataset.to));
  ok(top.length>0&&top.every(s=>{const[a,b]=s.split('/');return Math.abs(parseFloat(a)-parseFloat(b))<0.06}),'Reduced motion: Reyting raqamlari darhol yakuniy '+top.join(' '));
  await page.evaluate(()=>{S.tab='profile';S.stack=[];render()});await page.waitForTimeout(250);
  const pf=await page.$$eval('.pf-st b',e=>e.map(x=>x.textContent+'/'+x.dataset.to));
  ok(pf.every(s=>{const[a,b]=s.split('/');return a===b}),'Reduced motion: Profil raqamlari darhol yakuniy '+pf.join(' '));
  await page.evaluate(()=>{S.tab='bookings';render()});await page.waitForTimeout(500);
  const em=await page.$$eval('.mb-seg em',e=>e.map(x=>x.textContent));
  ok(em[0]&&em[1],'Reduced motion: Bronlar hisoblagichlari '+em);
  ok(c.errors.length===0,'pageerror yo\'q '+c.errors.join('|'));
  await c.close();
})().catch(e=>{console.error(e);process.exit(1)});
