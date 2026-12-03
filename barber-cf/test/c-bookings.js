// C soha: Bronlar ekrani skrinshotlari. node test/c-bookings.js [w] [h] [suffix]
const {open}=require('./lib');
const W=+process.argv[2]||390,H=+process.argv[3]||844,SUF=process.argv[4]||'';
const iso=n=>{const d=new Date();d.setDate(d.getDate()+n);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const PH=['photo-1585747860715-2ba37e788b70','photo-1503951914875-452162b0f3f1','photo-1599351431202-1e0f0137899a','photo-1621605815971-fbc98d665033'].map(x=>`https://images.unsplash.com/${x}?w=800`);
const row=(id,o)=>({id,barber_id:1+id%4,barber_name:'Jasur Karimov',shop:'Gentlemen Barbershop',photo:PH[id%4],address:'Amir Temur ko\'chasi 15',lat:41.31,lng:69.27,barber_phone:'+998901234567',services:'Soch olish, Soqol dizayni',total:140000,minutes:50,date:iso(1),time:'14:30',status:'confirmed',rating:null,...o});
const ROWS=[
  row(11,{status:'pending',date:iso(0),time:'18:00',services:'Soch olish',total:70000,minutes:30}),
  row(12,{status:'confirmed',date:iso(1),time:'10:30',barber_name:'Akmal Yo\'ldoshev Muhammadjonovich',shop:'Barber Kings Premium Lounge Chilonzor',services:'Soch + soqol, Bolalar sochi, Soqol dizayni, Qosh olish',total:1250000,minutes:110}),
  row(13,{status:'confirmed',date:iso(6),time:'09:00',barber_name:'Sardor Rahimov',shop:'Old School Cut',photo:null}),
  row(14,{status:'done',date:iso(-3),time:'16:00',rating:null}),
  row(15,{status:'done',date:iso(-9),time:'12:30',rating:5,barber_name:'Bekzod Aliyev',shop:'Sharp & Clean'}),
  row(16,{status:'cancelled',date:iso(-12),time:'11:00'}),
  row(17,{status:'noshow',date:iso(-20),time:'15:30',barber_name:'Sardor Rahimov',shop:'Old School Cut'}),
];
(async()=>{
  const {page,errors,close}=await open({tab:'bookings',user:{id:1001,first_name:'Ali'},viewport:{width:W,height:H}});
  let mode='full';
  await page.route('**/api/my/bookings',r=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(mode==='empty'?[]:ROWS)}));
  await page.evaluate(()=>{S.tab='bookings';S.stack=[];S.seg='up';render()});
  await page.waitForTimeout(2000);
  await page.screenshot({path:`/tmp/shots/c-bk-up${SUF}.png`});
  await page.evaluate(()=>window.scrollTo(0,520));await page.waitForTimeout(500);
  await page.screenshot({path:`/tmp/shots/c-bk-up2${SUF}.png`});
  await page.evaluate(()=>window.scrollTo(0,0));
  await page.click('.mb-seg [data-s="past"]');await page.waitForTimeout(1600);
  await page.screenshot({path:`/tmp/shots/c-bk-past${SUF}.png`});
  await page.evaluate(()=>window.scrollTo(0,560));await page.waitForTimeout(500);
  await page.screenshot({path:`/tmp/shots/c-bk-past2${SUF}.png`});
  await page.evaluate(()=>window.scrollTo(0,0));
  // rating sheet
  await page.evaluate(()=>rate(14));await page.waitForTimeout(900);
  await page.screenshot({path:`/tmp/shots/c-bk-rate0${SUF}.png`});
  await page.click('.mb-star[data-i="4"]');await page.waitForTimeout(900);
  await page.fill('#rt','Juda yaxshi xizmat, rahmat!');
  await page.screenshot({path:`/tmp/shots/c-bk-rate4${SUF}.png`});
  await page.click('.mb-star[data-i="2"]');await page.waitForTimeout(700);
  await page.screenshot({path:`/tmp/shots/c-bk-rate2${SUF}.png`});
  await page.evaluate(()=>{document.querySelector('.mb-ovl').remove();document.body.style.overflow=''});
  // empty
  mode='empty';await page.evaluate(()=>{Bookings('past',true)});await page.waitForTimeout(1300);
  await page.screenshot({path:`/tmp/shots/c-bk-empty-past${SUF}.png`});
  await page.click('.mb-seg [data-s="up"]');await page.waitForTimeout(300);
  await page.evaluate(()=>Bookings('up',true));await page.waitForTimeout(1500);
  await page.screenshot({path:`/tmp/shots/c-bk-empty-up${SUF}.png`});
  console.log('errors',errors);
  await close();
})();
