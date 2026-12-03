// galereya, dam kunlari, qo'lda bron, sharh javobi, e'lon
const {boot,mkU}=require('./qb-lib');const {api}=require('./lib');
const iso=n=>{const d=new Date(Date.now()+5*3600e3+n*86400e3);return d.toISOString().slice(0,10)};
const svg=(c)=>Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="600" height="800"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c}"/><stop offset="1" stop-color="#222"/></linearGradient></defs><rect width="600" height="800" fill="url(#g)"/><circle cx="300" cy="300" r="105" fill="#ccc"/></svg>`);
(async()=>{
  const {page,errors,close,snap,dash,pushFn}=await boot(3403,{});   // bo'sh barber (3403)
  await dash('new');await page.waitForTimeout(1600);
  await snap('e-dash',300,true);
  // --- bo'sh holatlar
  for(const [f,n] of [['StatsP','e-stats'],['ReviewsP','e-reviews'],['GalleryP','e-gallery'],['OffP','e-off'],['ManualP','e-manual']]){await pushFn(f);await snap(n,1300,true)}
  // --- galereya yuklash/o'chirish
  await pushFn('GalleryP');await page.waitForTimeout(900);
  for(let i=0;i<3;i++){await page.setInputFiles('#gf',{name:'a.svg',mimeType:'image/svg+xml',buffer:svg(['#c44','#4c4','#44c'][i])});await page.waitForTimeout(1200)}
  console.log('gallery tiles',await page.$$eval('.bb-gt',e=>e.length));
  await snap('g3',300,true);
  await page.click('.bb-gt-x>>nth=0');await page.waitForTimeout(200);
  console.log('arm?',await page.$eval('.bb-gt-x',e=>e.classList.contains('arm')));
  await snap('g-arm',100);
  await page.click('.bb-gt-x>>nth=0');await page.waitForTimeout(900);
  console.log('after delete',await page.$$eval('.bb-gt',e=>e.length));
  await page.click('.bb-gt>>nth=0',{position:{x:30,y:60}});await page.waitForTimeout(500);await snap('g-lb',200);
  console.log('lightbox',await page.$('.bb-lb')!==null);
  await page.click('.bb-lb');await page.waitForTimeout(400);console.log('lb closed',await page.$('.bb-lb')===null);
  // 8 ga to'ldirish
  for(let i=0;i<6;i++){await page.setInputFiles('#gf',{name:'a.svg',mimeType:'image/svg+xml',buffer:svg('#a84')}).catch(e=>console.log('no input at',i));await page.waitForTimeout(1100)}
  console.log('tiles',await page.$$eval('.bb-gt',e=>e.length),'full note',await page.$('.bb-gfull')!==null,'add tile',await page.$('.bb-gadd')!==null);
  await snap('g8',300,true);
  // --- dam kunlari
  await pushFn('OffP');await page.waitForTimeout(1000);
  await page.click('.bb-cd:not(.past):not(.wo)>>nth=3');await page.waitForTimeout(300);
  await page.click('#oa');await page.waitForTimeout(900);
  console.log('off chips',await page.$$eval('.bb-dchip',e=>e.length));
  await page.click('.bb-cd:not(.past):not(.wo)>>nth=6');await page.click('#oa');await page.waitForTimeout(900);
  console.log('off chips',await page.$$eval('.bb-dchip',e=>e.length));
  await snap('off2',300,true);
  await page.click('#cn0');await page.waitForTimeout(500);await snap('off-next',100);
  await page.click('.bb-dchip-x>>nth=0');await page.waitForTimeout(800);
  console.log('off chips after remove',await page.$$eval('.bb-dchip',e=>e.length));
  // dam kuniga bron qo'yish: faol bron bor kunni dam kuni qilish -> xato
  console.log('errors',errors);await close();
})();
