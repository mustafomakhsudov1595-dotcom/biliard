// QS (shell dizayn) test ma'lumotlari: faqat 3000-3099 oralig'idagi foydalanuvchilar, nomlar "QS" prefiksi. node test/qs-seed.js
const {api,open}=require('./lib');
const fs=require('fs');
const U=(id,n)=>({id,first_name:n||('QS'+id),last_name:'Test',username:'qs'+id,language_code:'uz'});
const iso=n=>new Date(Date.now()+5*3600e3+n*86400e3).toISOString().slice(0,10);
async function jpeg(page,seed,w=720,h=900){
  return page.evaluate(([s,w,h])=>{const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');const a=(s*47)%360,b=(a+50)%360;
    const gr=g.createLinearGradient(0,0,w,h);gr.addColorStop(0,`hsl(${a} 38% 30%)`);gr.addColorStop(1,`hsl(${b} 42% 12%)`);g.fillStyle=gr;g.fillRect(0,0,w,h);
    g.fillStyle=`hsl(${a} 25% 66%)`;g.beginPath();g.arc(w/2,h*.36,w*.16,0,7);g.fill();g.fillStyle=`hsl(${b} 30% 42%)`;g.beginPath();g.moveTo(w*.15,h);g.bezierCurveTo(w*.18,h*.62,w*.35,h*.52,w/2,h*.52);g.bezierCurveTo(w*.65,h*.52,w*.82,h*.62,w*.85,h);g.fill();
    return c.toDataURL('image/jpeg',.8)},[seed,w,h]);
}
(async()=>{
  const {page,close}=await open({tab:'home',user:{id:3099}});
  const ids={};
  const body={name:'QS Jasur Usta',shop:'QS Gold Barbershop',phone:'+998901234567',bio:"Klassik va zamonaviy soch turmaklari, soqol dizayni. 8 yillik tajriba.",address:"QS Amir Temur ko'chasi 12, Toshkent",lat:41.3111,lng:69.2797,work_start:'09:00',work_end:'21:00',days:'1111110',discount:10,services:[{name:'Klassik soch olish',price:70000,minutes:30},{name:'Fade (skin fade)',price:90000,minutes:45},{name:'Soqol dizayni',price:50000,minutes:20},{name:'Soch + soqol',price:120000,minutes:60}]};
  const r=await api('/barber/save',{...body,active:1},U(3001));console.log('save',r.status,r.body);
  const me=(await api('/me',undefined,U(3001))).body.barber;ids.b=me.id;
  if(!me.photo){const p=await api('/barber/photo',{image:await jpeg(page,3001)},U(3001));console.log('photo',p.status)}
  const have=(await api('/barbers/'+me.id,undefined,U(3099))).body.gallery.length;
  for(let i=have;i<3;i++){const g=await api('/barber/gallery',{image:await jpeg(page,30010+i,600,800)},U(3001));console.log('gal',g.status)}
  // mijoz 3002: har xil holatdagi bronlar (barber 11 = QA Chegirma, 8 = QA Muhammad..)
  const C=U(3002,'QS Sardor');
  const bb=ids.b;
  const bc=(await api('/barbers/'+bb,undefined,C)).body;const svc=bc.services[0].id;
  const out=[];
  for(const [day,idx,st] of [[1,2,'pending'],[2,4,'confirmed'],[-1,1,'done'],[3,3,'cancel']]){
    const date=iso(day<0?1:day);
    const sl=(await api(`/slots?barber=${bb}&date=${date}&services=${svc}`,undefined,C)).body.slots;
    if(!sl.length){console.log('no slots',date);continue}
    const x=await api('/book',{barber:bb,services:[svc],date,time:sl[idx%sl.length],phone:'+998901112299',note:'QS test'},C);
    console.log('book',st,x.status,x.body);
    if(!x.body.id)continue;
    if(st==='confirmed'||st==='done')await api(`/barber/bookings/${x.body.id}/status`,{status:'confirmed'},U(3001));
    if(st==='done')await api(`/barber/bookings/${x.body.id}/status`,{status:'done'},U(3001));
    if(st==='cancel')await api(`/bookings/${x.body.id}/cancel`,{},C);
    out.push([st,x.body.id]);
  }
  // sevimli
  await api('/favorites',{barber:bb},C);await api('/favorites',{barber:11},C);
  fs.writeFileSync('/tmp/qs-ids.json',JSON.stringify(ids));
  console.log('IDS',ids,out);
  await close();
})().catch(e=>{console.error(e);process.exit(1)});
