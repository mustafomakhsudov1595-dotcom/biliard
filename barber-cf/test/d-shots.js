// D soha: barber paneli skrinshotlari. node test/d-shots.js [w] [h] [suffix] [only]
const {open}=require('./lib');
const W=+process.argv[2]||390,H=+process.argv[3]||844,SUF=process.argv[4]||'',ONLY=process.argv[5]||'';
const USER={id:7001,first_name:'Mijoz7001',language_code:'uz'};
const sh=n=>`/tmp/shots/d-${n}${SUF}.png`;
(async()=>{
  const {page,errors,close}=await open({tab:'profile',user:USER,viewport:{width:W,height:H}});
  const ovf=async n=>{const o=await page.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,bad:[...document.querySelectorAll('#app *')].filter(e=>{const r=e.getBoundingClientRect();return r.right>innerWidth+1&&r.width>0&&!e.closest('.bb-ds,.chips,.dates,.leaflet-container,.bb-aura,.bb-promo-shine,.bb-stripes')&&!/aura|shine|stripes|qrf-spin/.test(e.className)}).slice(0,4).map(e=>e.className+'|'+Math.round(e.getBoundingClientRect().right))}));if(o.sw>o.cw||o.bad.length)console.log('OVERFLOW',n,o)};
  const snap=async(n,wait=900,full=false)=>{await page.waitForTimeout(wait);await ovf(n);await page.screenshot({path:sh(n),fullPage:full})};
  const want=n=>!ONLY||ONLY.split(',').includes(n);
  await page.evaluate(async()=>{S.me=await api('/me');S.tab='profile';S.stack=[];S.pseg='panel';BarberDash('new')});
  if(want('dash')){
    await snap('dash',1700);
    await page.evaluate(()=>window.scrollTo(0,520));await snap('dash2',500);
    await page.evaluate(()=>window.scrollTo(0,1200));await snap('dash3',500);
    await page.evaluate(()=>window.scrollTo(0,0));
    await page.click('#bs [data-s="today"]');await snap('dash-today',700,true);
    await page.click('#bs [data-s="all"]');await snap('dash-all',700,true);
    await page.click('#bs [data-s="new"]');await page.waitForTimeout(300);
  }
  if(want('promo')){await page.evaluate(()=>promoSheet());await snap('promo',1200);await page.click('.bb-plan:nth-child(2)');await snap('promo2',500);await page.evaluate(()=>{document.querySelector('.bb-ovl').remove();document.body.style.overflow=''})}
  const go=async(name,fn,wait=1400,full=false)=>{if(!want(name))return;await page.evaluate(async f=>{S.stack=[];push(()=>window[f]())},fn);await snap(name,wait,full)};
  await go('share','ShareP');
  await go('gallery','GalleryP');
  await go('off','OffP',1400,true);
  if(want('off')){await page.click('.bb-cd:not(.past):not(.off)>>nth=5');await snap('off-sel',500);}
  await go('manual','ManualP',1600);
  if(want('manual')){await page.click('.bb-sv-i:nth-child(1)');await page.waitForTimeout(900);await page.click('.bb-sv-i:nth-child(3)');await page.waitForTimeout(900);await page.click('.bb-slot>>nth=2').catch(()=>{});await snap('manual2',600,true)}
  await go('stats','StatsP',2000,true);
  await go('reviews','ReviewsP',1600,true);
  await go('announce','AnnounceP',900);
  if(want('announce')){await page.fill('#an',"Bugun 16:00 va 17:30 bo'sh, soch + soqol −15%!");await snap('announce2',400)}
  if(want('form')){
    await page.evaluate(()=>{S.stack=[];push(()=>BarberForm(true))});await snap('form',1700);
    await page.evaluate(()=>window.scrollTo(0,640));await snap('form2',500);
    await page.evaluate(()=>window.scrollTo(0,1400));await snap('form3',500);
    await page.evaluate(()=>window.scrollTo(0,2200));await snap('form4',500);
    await page.evaluate(()=>{S.stack=[];push(()=>BarberForm(false))});await snap('reg',1500,true);
  }
  console.log('errors',errors);
  await close();
})();
