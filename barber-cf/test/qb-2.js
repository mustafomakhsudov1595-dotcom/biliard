const {boot}=require('./qb-lib');
(async()=>{
  const W=+process.argv[2]||390,H=+process.argv[3]||844,SUF=process.argv[4]||'',ID=+process.argv[5]||3401,ONLY=process.argv[6]||'';
  const {page,errors,close,snap,dash,pushFn}=await boot(ID,{w:W,h:H});
  const want=n=>!ONLY||ONLY.split(',').includes(n);
  await dash('new');await page.waitForTimeout(1500);
  if(want('promo')){await page.evaluate(()=>promoSheet());await snap('promo'+SUF,1300);await page.click('.bb-plan:nth-child(2)');await snap('promo2'+SUF,500);await page.evaluate(()=>{document.querySelector('.bb-ovl').remove();document.body.style.overflow=''})}
  const go=async(name,fn,wait=1400,full=false)=>{if(!want(name))return;await pushFn(fn);await snap(name+SUF,wait,full)};
  await go('share','ShareP');
  await go('gallery','GalleryP');
  await go('off','OffP',1400,true);
  await go('manual','ManualP',1600);
  await go('stats','StatsP',2000,true);
  await go('reviews','ReviewsP',1600,true);
  await go('announce','AnnounceP',900);
  if(want('form')){
    await pushFn('BarberForm',true);await snap('form'+SUF,1700,true);
    await page.evaluate(()=>{S.stack=[];push(()=>BarberForm(false))});await snap('reg'+SUF,1500,true);
  }
  console.log('errors',errors);
  await close();
})();
