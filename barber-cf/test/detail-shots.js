// Detail sahifa skrinshotlari. node test/detail-shots.js [w] [h] [suffix] [variant]
const {open}=require('./lib');
const W=+process.argv[2]||390,H=+process.argv[3]||844,SUF=process.argv[4]||'',VAR=process.argv[5]||'rich';
const U=n=>`https://images.unsplash.com/photo-${n}?w=600`;
function enrich(b){
  if(VAR==='bare')return {...b,photo:null,bio:'',reviews:[],gallery:[],discount:0,verified:false};
  return {...b,verified:true,discount:20,promoted:true,open_now:true,rating:4.8,reviews_count:23,
    bio:"8 yillik tajriba. Klassik va zamonaviy soch turmaklari, soqol dizayni. Har bir mijozga alohida yondashuv, issiq sochiq va premium vositalar bilan xizmat ko'rsatamiz.",
    gallery:[U('1585747860715'),U('1503951914875'),U('1599351431202'),U('1621605815971')],
    reviews:[
      {client_name:'Sardor Aliyev',rating:5,text:"Juda yaxshi usta, sifatli xizmat. Albatta yana kelaman! Fade juda zo'r chiqdi.",created_at:'2026-11-28 14:20:00',reply:'Rahmat, Sardor! Sizni yana kutamiz.'},
      {client_name:'Dilshod',rating:5,text:"Zo'r!",created_at:'2026-11-20 10:00:00'},
      {client_name:'Aziz Karimov',rating:4,text:"Yaxshi, lekin biroz kutishga to'g'ri keldi.",created_at:'2026-11-12 18:45:00'},
      {client_name:'Jahongir',rating:5,created_at:'2026-10-30 12:00:00'}]};
}
(async()=>{
  const {page,errors,close}=await open({tab:'home',user:{id:1003,first_name:'Ali'},viewport:{width:W,height:H}});
  await page.route(/\/api\/barbers\/\d+$/,async r=>{const res=await r.fetch();const j=await res.json();r.fulfill({response:res,json:enrich(j)})});
  await page.evaluate(()=>{push(()=>Detail(1))});
  await page.waitForTimeout(2600);
  await page.screenshot({path:`/tmp/shots/detail-top${SUF}.png`});
  await page.evaluate(()=>window.scrollTo(0,640));await page.waitForTimeout(800);
  await page.screenshot({path:`/tmp/shots/detail-svc${SUF}.png`});
  const rows=await page.$$('.dt-svc');
  if(rows.length>2){await rows[1].click();await page.waitForTimeout(250);await rows[2].click();await page.waitForTimeout(700)}
  await page.screenshot({path:`/tmp/shots/detail-sel${SUF}.png`});
  await page.evaluate(()=>window.scrollTo(0,1450));await page.waitForTimeout(800);
  await page.screenshot({path:`/tmp/shots/detail-mid${SUF}.png`});
  await page.evaluate(()=>window.scrollTo(0,99999));await page.waitForTimeout(900);
  await page.screenshot({path:`/tmp/shots/detail-bot${SUF}.png`});
  console.log('errors',errors);
  await close();
})();
