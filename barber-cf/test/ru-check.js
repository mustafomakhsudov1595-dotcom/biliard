// RU rejimi: tarjima qilinmagan matnlarni topish + skrinshotlar. node test/ru-check.js
const {open}=require('./lib');
const lat=t=>/[A-Za-z]{3,}/.test(t);
async function texts(page){
  return page.evaluate(()=>{
    const out=new Set();const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
    while(w.nextNode()){const n=w.currentNode;const t=n.textContent.trim();if(!t)continue;const p=n.parentElement;if(!p||['SCRIPT','STYLE'].includes(p.tagName))continue;out.add(t)}
    document.querySelectorAll('[placeholder]').forEach(e=>out.add('[ph] '+e.getAttribute('placeholder')));
    return [...out];
  });
}
(async()=>{
  const {page,errors,close}=await open({tab:'home',user:{id:1006,first_name:'Али',language_code:'ru'},viewport:{width:390,height:844}});
  await page.route(/\/api\/barbers\/\d+$/,async r=>{const res=await r.fetch();const j=await res.json();r.fulfill({response:res,json:{...j,verified:true,discount:20,open_now:true,rating:4.8,reviews_count:3,bio:'Тест',reviews:[{client_name:'Sardor',rating:5,text:'Zo\'r',created_at:'2026-11-28 14:20:00',reply:'Rahmat'}]}})});
  await page.route('**/api/book',r=>r.fulfill({status:200,contentType:'application/json',body:'{"id":5}'}));
  console.log('LANG',await page.evaluate(()=>LANG));
  await page.evaluate(()=>{S.stack=[];render()});await page.waitForTimeout(1800);
  await page.screenshot({path:'/tmp/shots/ru-home.png'});
  console.log('HOME:',(await texts(page)).filter(lat).join(' | '));
  await page.click('.hm-card');await page.waitForTimeout(2200);
  await page.screenshot({path:'/tmp/shots/ru-detail.png'});
  console.log('DETAIL:',(await texts(page)).filter(lat).join(' | '));
  await (await page.$$('.dt-svc'))[0].click();await page.waitForTimeout(400);
  await page.click('#go');await page.waitForTimeout(3000);
  await page.screenshot({path:'/tmp/shots/ru-booking.png'});
  console.log('BOOKING:',(await texts(page)).filter(lat).join(' | '));
  await (await page.$$('#times .time'))[2].click();await page.fill('#ph','+998 90 123 45 67');await page.waitForTimeout(300);
  await page.click('#ok');await page.waitForTimeout(2200);
  await page.screenshot({path:'/tmp/shots/ru-ok.png'});
  console.log('SUCCESS:',(await texts(page)).filter(lat).join(' | '));
  console.log('errors',errors);
  await close();
})();
