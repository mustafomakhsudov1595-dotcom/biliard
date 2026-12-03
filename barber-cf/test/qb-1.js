const {boot}=require('./qb-lib');
(async()=>{
  const W=+process.argv[2]||390,H=+process.argv[3]||844,SUF=process.argv[4]||'';
  const {page,errors,close,snap,dash}=await boot(3401,{w:W,h:H});
  await dash('new');
  await snap('dash'+SUF,1800);
  await snap('dash-full'+SUF,300,true);
  await page.click('#bs [data-s="today"]');await snap('dash-today'+SUF,700,true);
  await page.click('#bs [data-s="all"]');await snap('dash-all'+SUF,700,true);
  console.log('errors',errors);
  await close();
})();
