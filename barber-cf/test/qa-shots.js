// QA skrinshotlar: node test/qa-shots.js [W] [H] [suffix] [lang]
const {open}=require('./lib');const ids=require('/tmp/qa-ids.json');
const W=+process.argv[2]||390,H=+process.argv[3]||844,SUF=process.argv[4]||'',LANGX=process.argv[5]||'uz';
(async()=>{
  const {page,errors,close}=await open({tab:'home',user:{id:3150,first_name:'Aleksandr',language_code:LANGX},viewport:{width:W,height:H}});
  if(LANGX==='ru'){await page.evaluate(()=>{localStorage.setItem('lang','ru')});await page.reload({waitUntil:'domcontentloaded'});await page.waitForTimeout(1500)}
  const shot=async n=>{await page.waitForTimeout(500);await page.screenshot({path:'/tmp/shots/qa-'+n+SUF+'.png'})};
  await page.evaluate(()=>{S.stack=[];render()});await page.waitForTimeout(2200);
  await shot('home1');
  await page.evaluate(()=>window.scrollTo(0,520));await shot('home2');
  await page.evaluate(()=>window.scrollTo(0,0));
  await page.evaluate(id=>{push(()=>Detail(id))},ids.disc);await page.waitForTimeout(2500);
  await shot('det1');
  await page.evaluate(()=>window.scrollTo(0,700));await shot('det2');
  await page.evaluate(()=>window.scrollTo(0,1400));await shot('det3');
  const rows=await page.$$('.dt-svc');await rows[0].click();await rows[2].click();await page.waitForTimeout(700);
  await page.evaluate(()=>window.scrollTo(0,500));await shot('det-sel');
  await page.evaluate(()=>window.scrollTo(0,99999));await shot('det-end');
  await page.evaluate(()=>window.scrollTo(0,0));
  await page.click('#go');await page.waitForTimeout(3200);
  await shot('bk1');
  await page.evaluate(()=>window.scrollTo(0,520));await shot('bk2');
  const t=await page.$$('#times .time');if(t.length)await t[3].click();
  await page.evaluate(()=>window.scrollTo(0,99999));await shot('bk3');
  await page.fill('#ph','+998 90 111 22 33');await shot('bk4');
  console.log('errors',errors);
  await close();
})();
