// qc: 4 o'lcham x uz/ru: bronlar, reyting, profil (mijoz + barber). Overflow + tarjimasiz matn.  node test/qc-sweep.js
const {boot,cl}=require('./qc-lib');
const ok=(c,m)=>{console.log((c?'PASS':'FAIL')+' '+m);if(!c)process.exitCode=1};
const SIZES=process.env.W?process.env.W.split(',').map(w=>[+w,+w*2.1|0]):[[390,844],[320,640],[360,780],[430,932]];
const scan=(page)=>page.evaluate(()=>{const out=[];if(document.documentElement.getAttribute('data-l')==='x')return out;if(typeof LANG!=='undefined'&&LANG!=='ru')return out;const w=document.createTreeWalker(document.getElementById('app'),NodeFilter.SHOW_TEXT);let n;
  while(n=w.nextNode()){const t=n.nodeValue.trim();if(!t||!/[A-Za-z]/.test(t)||/[А-Яа-я]/.test(t))continue;
    if(n.parentElement.closest('script,style,.mb-av,.mb-nm,.mb-sh,.mb-who b,.mb-who small,.mb-in,.tp-ini,.tp-ad-i,.tp-pn,.tp-nm,.tp-in,.tp-ad-b,.pf-in,.pf-name,.pf-chip,.pf-lock,.pf-lt b,.pf-bp-t,.pf-lang,.tp-top,.tp-r,.mb-id,.mb-chip'))continue;
    out.push(t)}return [...new Set(out)]});
(async()=>{
  for(const lang of ['uz','ru'])for(const [w,h] of SIZES){
    const tag=lang+w;
    // --- mijoz: bronlar / reyting / profil
    const c=await boot(3210,{tab:'bookings',w,h,lang,name:'QC Mijoz 0'});
    await c.page.evaluate(()=>{S.tab='bookings';render()});await c.snap('sw-bk-up-'+tag,1500);
    let b=await scan(c.page);ok(b.length===0,tag+' Bronlar/Kelgusi: tarjimasiz yo\'q '+JSON.stringify(b));
    await c.page.click('.mb-seg [data-s="past"]');await c.snap('sw-bk-past-'+tag,1000);
    b=await scan(c.page);ok(b.length===0,tag+' Bronlar/Tarix: tarjimasiz yo\'q '+JSON.stringify(b));
    await c.page.evaluate(()=>{S.tab='top';render()});await c.snap('sw-top-'+tag,2200);
    b=await scan(c.page);ok(b.length===0,tag+' Reyting: tarjimasiz yo\'q '+JSON.stringify(b));
    await c.page.evaluate(()=>scrollTo(0,99999));await c.snap('sw-top-end-'+tag,500);
    await c.page.evaluate(()=>{S.tab='profile';S.stack=[];render()});await c.snap('sw-pf-'+tag,1800,true);
    b=await scan(c.page);ok(b.length===0,tag+' Profil: tarjimasiz yo\'q '+JSON.stringify(b));
    ok(c.errors.length===0,tag+' pageerror yo\'q '+c.errors.join('|'));
    await c.close();
  }
  // barber foydalanuvchi: Profil|Panel
  for(const lang of ['uz','ru']){
    const c=await boot(3201,{tab:'profile',lang,name:'QC Jasur'});await c.page.waitForTimeout(1500);
    await c.snap('sw-pfb-'+lang,500,true);
    const b=await scan(c.page);ok(b.length===0,lang+' Profil(barber): tarjimasiz yo\'q '+JSON.stringify(b));
    await c.close();
  }
})().catch(e=>{console.error(e);process.exit(1)});
