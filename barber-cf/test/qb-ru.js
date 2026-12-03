const {boot}=require('./qb-lib');
(async()=>{
  const {page,errors,close,snap,dash,pushFn}=await boot(3401,{lang:'ru'});
  const untr=async name=>{const r=await page.evaluate(()=>{const out=new Set();const w=document.createTreeWalker(document.querySelector('#app'),NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){const t=n.nodeValue.trim();if(!t||!/[A-Za-z]/.test(t))continue;if(n.parentElement.closest('.bb-cl-n,.bb-who .bb-bsv,.bb-name,.bb-shop,.bb-qrcap b,.bb-tgn,.bb-rv-h b,.bb-rv-t,.bb-reply p,.bb-note,.bb-hb-n,.bb-svc-n,.bb-sv-i b,.bb-linkbox,.bb-call,.bb-av,.bb-tgt,.leaflet-container,.nav>span'))continue;out.add(t)}[...document.querySelectorAll('#app [placeholder]')].forEach(e=>{if(/[A-Za-z]/.test(e.placeholder))out.add('PH:'+e.placeholder)});return [...out]});console.log(name,JSON.stringify(r))};
  await dash('new');await page.waitForTimeout(1600);await untr('dash-new');await snap('ru-dash',200);
  await page.click('#bs [data-s="all"]');await page.waitForTimeout(500);await untr('dash-all');
  await page.click('#bs [data-s="today"]');await page.waitForTimeout(500);
  const card=await page.$('.bb-bk .bb-btn.no');if(card){await card.click();await page.waitForTimeout(300);await untr('armed')}
  await page.evaluate(()=>promoSheet());await page.waitForTimeout(900);await untr('promo');await snap('ru-promo',200);await page.evaluate(()=>{document.querySelector('.bb-ovl').remove();document.body.style.overflow=''});
  for(const f of ['ShareP','GalleryP','OffP','ManualP','StatsP','ReviewsP','AnnounceP']){await pushFn(f);await page.waitForTimeout(1500);await untr(f);if(f==='OffP'){await page.click('.bb-cd:not(.past):not(.wo)>>nth=3');await page.waitForTimeout(300);await untr('OffP-sel');await snap('ru-off',200)}if(f==='ManualP'){await page.click('.bb-sv-i>>nth=0');await page.waitForTimeout(1000);await untr('ManualP-svc');await snap('ru-manual',200)}if(f==='StatsP')await snap('ru-stats',300);if(f==='ReviewsP')await snap('ru-reviews',200)}
  await pushFn('BarberForm',true);await page.waitForTimeout(1500);await untr('form-edit');await snap('ru-form',200);
  await page.click('[data-tm="work_start"]');await page.waitForTimeout(500);await untr('time-sheet');await snap('ru-time',200);
  console.log('errors',errors);await close();
})();
