// qo'lda bron, sharh javobi, e'lon (3402 / 3401 / 3403)
const {boot,mkU}=require('./qb-lib');const {api}=require('./lib');
const iso=n=>{const d=new Date(Date.now()+5*3600e3+n*86400e3);return d.toISOString().slice(0,10)};
(async()=>{
  let {page,errors,close,snap,dash,pushFn}=await boot(3403,{});
  await dash('new');await page.waitForTimeout(1200);
  await pushFn('ManualP');await page.waitForTimeout(1200);
  await page.fill('#mn','QB Qo\'lda Mijoz');await page.fill('#mp','+998901119988');
  console.log('mk disabled at start',await page.$eval('#mk',e=>e.disabled));
  await page.click('.bb-sv-i>>nth=0');await page.waitForTimeout(1200);
  console.log('slots',await page.$$eval('.bb-slot',e=>e.length),'bar',await page.textContent('#msum').then(t=>t.replace(/\s+/g,' ')));
  await snap('man-slots',200,true);
  await page.click('#md .bb-dt>>nth=2');await page.waitForTimeout(900);
  console.log('slots d+2',await page.$$eval('.bb-slot',e=>e.length));
  await page.click('.bb-slot>>nth=3');console.log('mk enabled',!(await page.$eval('#mk',e=>e.disabled)));
  await snap('man-ready',200);
  await page.click('#mk');await page.waitForTimeout(1500);
  console.log('after manual: dash?',await page.$('.bb-dash')!==null);
  await page.click('#bs [data-s="all"]');await page.waitForTimeout(500);
  console.log('all cards',await page.$$eval('#bl .bb-bk',e=>e.map(x=>x.querySelector('.bb-who').textContent.replace(/\s+/g,' ')+' | '+x.querySelector('.bb-note')?.textContent)));
  await snap('man-dash',200,true);
  // sana: dam kunini tanlash -> bo'sh vaqt yo'q? (3403 hamma kun ishlaydi)
  // xizmat 0 ta -> slot yo'q matni
  await pushFn('ManualP');await page.waitForTimeout(1000);
  await page.click('.bb-sv-i>>nth=0');await page.waitForTimeout(700);await page.click('.bb-sv-i>>nth=0');await page.waitForTimeout(500);
  console.log('no-svc msg',await page.textContent('#mt').then(t=>t.trim()));
  console.log('errors',errors);await close();

  // --- sharh javobi (3401)
  ({page,errors,close,snap,dash,pushFn}=await boot(3401,{}));
  await dash('new');await page.waitForTimeout(1000);
  await pushFn('ReviewsP');await page.waitForTimeout(1400);
  await page.click('.bb-rsend>>nth=0');await page.waitForTimeout(400);console.log('empty reply toast',await page.textContent('.toast').catch(()=>null));
  await page.fill('.bb-rin>>nth=0','Rahmat, kutib qolamiz! Yana keling.');await page.keyboard.press('Enter');await page.waitForTimeout(900);
  console.log('reply cards',await page.$$eval('.bb-reply',e=>e.length));
  await snap('rev-after',200,true);
  console.log('errors',errors);await close();

  // --- e'lon (3401): 1 kunda 1 marta
  ({page,errors,close,snap,dash,pushFn}=await boot(3401,{}));
  await dash('new');await page.waitForTimeout(1000);
  await pushFn('AnnounceP');await page.waitForTimeout(900);
  await page.click('.bb-tpl button>>nth=1');await page.waitForTimeout(300);
  console.log('preview',await page.textContent('#pv'),'btn dis',await page.$eval('#as',e=>e.disabled));
  await snap('ann2',200);
  await page.fill('#an','x'.repeat(190));console.log('warn?',await page.$eval('.bb-ring2',e=>e.classList.contains('warn')));
  await page.fill('#an',"Test e'lon QB");await page.click('#as');await page.waitForTimeout(1500);
  console.log('after announce url/dash',await page.$('.bb-dash')!==null,await page.textContent('.toast').catch(()=>null));
  await pushFn('AnnounceP');await page.fill('#an',"Test e'lon QB 2");await page.click('#as');await page.waitForTimeout(900);
  console.log('2nd toast',await page.textContent('.toast').catch(()=>null),'btn enabled',!(await page.$eval('#as',e=>e.disabled)));
  await snap('ann-err',100);
  console.log('errors',errors);await close();
})();
