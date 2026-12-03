const {boot}=require('./qb-lib');
(async()=>{
  const {page,errors,close,snap,dash,pushFn}=await boot(3401,{});
  await dash('new');await page.waitForTimeout(1200);
  // OffP: faol bron bor kun -> xato
  await pushFn('OffP');await page.waitForTimeout(1200);
  const iso=(()=>{const d=new Date(Date.now()+5*3600e3+86400e3);return d.toISOString().slice(0,10)})();
  await page.click(`.bb-cd[data-d="${iso}"]`);await page.waitForTimeout(300);
  console.log('btn disabled?',await page.$eval('#oa',e=>e.disabled));
  await page.click('#oa');await page.waitForTimeout(700);
  console.log('toast',await page.textContent('.toast').catch(()=>null),'chips',await page.$$eval('.bb-dchip',e=>e.length));
  await snap('off-conflict',100);
  // prev oy tugmasi bu oyda o'chiq
  console.log('prev disabled',await page.$eval('#cp0',e=>e.disabled));
  // Gallery: rasm bo'lmagan fayl
  await pushFn('GalleryP');await page.waitForTimeout(1100);
  await page.setInputFiles('#gf',{name:'x.jpg',mimeType:'image/jpeg',buffer:Buffer.from('not an image')});await page.waitForTimeout(1500);
  console.log('toast',await page.textContent('.toast').catch(()=>null),'busy tile?',await page.$('.bb-gadd.busy')!==null,'add exists',await page.$('.bb-gadd,.bb-gdrop')!==null);
  console.log('errors',errors);await close();
})();
