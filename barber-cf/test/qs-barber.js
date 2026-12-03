// QS: barber paneli skrinshotlari (foydalanuvchi 3001). node test/qs-barber.js [W] [H] [suffix]
const {open}=require('./lib');
const W=+process.argv[2]||390,H=+process.argv[3]||844,SUF=process.argv[4]||'';
(async()=>{
  const {page,errors,close}=await open({tab:'profile',path:process.env.QSP||'/',user:{id:3001,first_name:'QS Jasur',language_code:'uz'},viewport:{width:W,height:H}});
  const snap=async(n,wait=900)=>{await page.waitForTimeout(wait);const o=await page.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth}));if(o.sw>o.cw)console.log('OVERFLOW',n,o);await page.screenshot({path:`/tmp/shots/qs-b-${n}${SUF}.png`})};
  await page.evaluate(async()=>{S.me=await api('/me');S.tab='profile';S.stack=[];S.pseg='panel';BarberDash('new')});
  await snap('dash',1700);
  await page.evaluate(()=>window.scrollTo(0,520));await snap('dash2',500);
  await page.evaluate(()=>window.scrollTo(0,0));
  await page.evaluate(()=>promoSheet());await snap('promo',1200);await page.evaluate(()=>{const o=document.querySelector('.bb-ovl');if(o)o.remove();document.body.style.overflow=''});
  const go=async(name,fn,wait=1400)=>{await page.evaluate(async f=>{S.stack=[];push(()=>window[f]())},fn);await snap(name,wait)};
  await go('share','ShareP');await go('gallery','GalleryP');await go('off','OffP');await go('manual','ManualP',1600);await go('stats','StatsP',2000);await go('reviews','ReviewsP');await go('announce','AnnounceP');
  await page.evaluate(()=>{S.stack=[];push(()=>BarberForm(true))});await snap('form',1700);
  await page.evaluate(()=>window.scrollTo(0,99999));await snap('form2',500);
  console.log('errors',errors);await close();
})().catch(e=>{console.error(e);process.exit(1)});
