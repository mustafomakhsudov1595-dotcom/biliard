// TOP reklama: so'rov -> kutilmoqda -> admin tasdiqlaydi -> faol
const {boot,mkU}=require('./qb-lib');const {api}=require('./lib');const fs=require('fs');
const v=Object.fromEntries(fs.readFileSync('.dev.vars','utf8').split('\n').filter(Boolean).map(l=>{const i=l.indexOf('=');return [l.slice(0,i),l.slice(i+1)]}));
const approve=async(id,ok=true)=>{const r=await fetch('http://127.0.0.1:8787/tg/'+v.WEBHOOK_SECRET,{method:'POST',headers:{'content-type':'application/json','X-Telegram-Bot-Api-Secret-Token':v.WEBHOOK_SECRET},body:JSON.stringify({callback_query:{id:'x',from:{id:3499},data:`pr:${ok?'ok':'no'}:${id}`,message:{chat:{id:3499},message_id:1}}})});return r.status};
(async()=>{
  const ID=+process.argv[2]||3402;
  const {page,errors,close,snap,dash}=await boot(ID,{});
  await dash('new');await page.waitForTimeout(1500);
  const st=await api('/barber/promo',undefined,mkU(ID));console.log('state',st.body);
  if(!st.body.pending&&!st.body.active){
    await page.click('.bb-promo-btn');await page.waitForTimeout(900);
    await page.click('.bb-plan:nth-child(2)');await page.click('#pg');await page.waitForTimeout(1500);
    console.log('toast',await page.textContent('.toast').catch(()=>null));
    console.log('banner',(await page.textContent('.bb-promo')).replace(/\s+/g,' '));
    await snap('promo-pending',500);
  }
  const p2=await api('/barber/promo',undefined,mkU(ID));console.log('state2',p2.body);
  // pending bo'lsa sheet ochilganda xato
  console.log('approve status',await approve(1+(+process.argv[3]||0)));
  await page.evaluate(()=>BarberDash());await page.waitForTimeout(1500);
  console.log('banner after',(await page.textContent('.bb-promo')).replace(/\s+/g,' '),'chips',await page.$$eval('.bb-chip',e=>e.map(x=>x.textContent.trim())));
  await snap('promo-active',500);
  await page.click('.bb-promo-btn');await page.waitForTimeout(900);await snap('promo-extend',200);
  console.log('errors',errors);await close();
})();
