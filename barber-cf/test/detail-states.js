// Detail yuklanish va xato holatlari. node test/detail-states.js
const {open}=require('./lib');
(async()=>{
  const {page,errors,close}=await open({tab:'home',user:{id:1005,first_name:'Ali'},viewport:{width:390,height:844}});
  let mode='slow';
  await page.route(/\/api\/barbers\/\d+$/,async r=>{
    if(mode==='slow'){await new Promise(x=>setTimeout(x,2500));return r.continue()}
    if(mode==='fail')return r.fulfill({status:500,contentType:'application/json',body:'{"error":"Server xatosi"}'});
    r.continue();
  });
  await page.evaluate(()=>{push(()=>Detail(1))});
  await page.waitForTimeout(700);
  await page.screenshot({path:'/tmp/shots/detail-skel.png'});
  await page.waitForTimeout(2600);
  mode='fail';
  await page.evaluate(()=>{S.stack=[];S.tab='home';render()});await page.waitForTimeout(800);
  await page.evaluate(()=>{push(()=>Detail(1))});
  await page.waitForTimeout(1500);
  await page.screenshot({path:'/tmp/shots/detail-err.png'});
  console.log('retry btn:',await page.$('.dt .hm-empty .btn')!==null);
  mode='ok';
  const rb=await page.$('.dt .hm-empty .btn');
  if(rb){await rb.click();await page.waitForTimeout(2200);console.log('after retry name:',await page.$('.dt-name')!==null)}
  console.log('errors',errors);
  await close();
})();
