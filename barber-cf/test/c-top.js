// C soha: Reyting skrinshotlari. node test/c-top.js [w] [h] [suffix]
const {open}=require('./lib');
const W=+process.argv[2]||390,H=+process.argv[3]||844,SUF=process.argv[4]||'';
const PH=['photo-1585747860715-2ba37e788b70','photo-1503951914875-452162b0f3f1','photo-1599351431202-1e0f0137899a','photo-1621605815971-fbc98d665033'].map(x=>`https://images.unsplash.com/${x}?w=800`);
const B=(id,name,shop,rating,reviews,o={})=>({id,name,shop,photo:PH[id%4],rating,reviews,score:rating,promoted:false,...o});
const RANKED=[B(1,'Jasur Karimov','Gentlemen Barbershop',4.9,128,{promoted:true}),B(2,"Akmal Yo'ldoshev",'Barber Kings',4.8,94),B(3,'Sardor Rahimov','Old School Cut',4.7,56,{promoted:true}),
  B(4,'Bekzod Aliyev','Sharp & Clean',4.5,31),B(5,'Otabek Muhammadjonov Abdurahmonovich','Premium Lounge Chilonzor Branch',4.3,18,{photo:null}),B(6,'Dilshod','Cut',4.0,9),B(7,'Sherzod Nazarov','Fade Lab',3.6,4)];
const ADS=[RANKED[0],RANKED[2],B(8,'Rustam','Fresh Cuts',0,0,{promoted:true})];
(async()=>{
  const {page,errors,close}=await open({tab:'top',user:{id:1001,first_name:'Ali'},viewport:{width:W,height:H}});
  let data={ads:ADS,ranked:RANKED};
  await page.route('**/api/top',r=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(JSON.parse(JSON.stringify(data)))}));
  const show=async(name,wait=3200)=>{await page.evaluate(()=>{S.tab='top';S.stack=[];render()});await page.waitForTimeout(wait);await page.screenshot({path:`/tmp/shots/c-top-${name}${SUF}.png`})};
  await page.evaluate(()=>{S.tab='top';S.stack=[];render()});
  await page.waitForTimeout(700);await page.screenshot({path:`/tmp/shots/c-top-anim${SUF}.png`});
  await page.waitForTimeout(2700);await page.screenshot({path:`/tmp/shots/c-top-full${SUF}.png`});
  await page.evaluate(()=>window.scrollTo(0,560));await page.waitForTimeout(700);await page.screenshot({path:`/tmp/shots/c-top-mid${SUF}.png`});
  await page.evaluate(()=>window.scrollTo(0,1400));await page.waitForTimeout(700);await page.screenshot({path:`/tmp/shots/c-top-bot${SUF}.png`});
  await page.evaluate(()=>window.scrollTo(0,0));
  data={ads:[],ranked:RANKED.slice(0,2)};await show('two');
  data={ads:[],ranked:RANKED.slice(0,1)};await show('one');
  data={ads:ADS,ranked:[]};await show('empty');
  console.log('errors',errors);
  await close();
})();
