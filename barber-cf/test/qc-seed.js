// qc (bronlar/reyting/profil, 3200-3299): test ma'lumotlari. node test/qc-seed.js  (idempotent)
const {api}=require('./lib');
const {chromium}=require('playwright');
const U=(id,n)=>({id,first_name:n||'QCMijoz'+id,last_name:'T',username:'qc'+id,language_code:'uz'});
const iso=n=>{const d=new Date(Date.now()+5*3600e3+n*86400e3);return d.toISOString().slice(0,10)};
const B1=U(3201,'QC Jasur'),B2=U(3202,'QC Long'),B3=U(3203,'QC Ali');
const C=n=>U(3210+n,'QC Mijoz '+n);
async function jpeg(h,txt){
  const br=await chromium.launch();const p=await br.newPage();
  const d=await p.evaluate(([h,txt])=>{const c=document.createElement('canvas');c.width=500;c.height=600;const x=c.getContext('2d');
    const g=x.createLinearGradient(0,0,500,600);g.addColorStop(0,`hsl(${h} 40% 34%)`);g.addColorStop(1,`hsl(${(h+50)%360} 45% 12%)`);x.fillStyle=g;x.fillRect(0,0,500,600);
    x.fillStyle=`hsl(${h} 30% 66%)`;x.beginPath();x.arc(250,230,95,0,7);x.fill();x.fillStyle=`hsl(${(h+50)%360} 30% 42%)`;x.beginPath();x.ellipse(250,600,190,250,0,0,7);x.fill();
    x.fillStyle='rgba(255,255,255,.8)';x.font='700 54px sans-serif';x.textAlign='center';x.fillText(txt,250,540);return c.toDataURL('image/jpeg',.8)},[h,txt]);
  await br.close();return d;
}
(async()=>{
  const save=async(u,body)=>{const m=(await api('/me',undefined,u)).body;if(m.barber){console.log('exists',u.id,m.barber.id);return m.barber.id}
    const r=await api('/barber/save',body,u);console.log('save',u.id,r.status,r.body);return r.body.id};
  const id1=await save(B1,{name:'QC Jasur Karimov',shop:'Gentlemen Barbershop',phone:'+998901234567',bio:'QC test',address:"Amir Temur ko'chasi 15",lat:41.3111,lng:69.2797,work_start:'06:00',work_end:'23:00',days:'1111111',discount:0,active:1,
    services:[{name:'Soch olish',price:70000,minutes:30},{name:'Soqol dizayni',price:50000,minutes:30},{name:'Soch + soqol',price:110000,minutes:60}]});
  const id2=await save(B2,{name:"QC Akmal Yo'ldoshev Muhammadjonovich Abdurahmonov",shop:'Barber Kings Premium Lounge Chilonzor Filiali Katta Zal',phone:'+998909998877',bio:'',address:'Chilonzor 9-kvartal, juda uzun manzil nomi bu yerda',lat:41.28,lng:69.20,work_start:'06:00',work_end:'23:00',days:'1111111',discount:0,active:1,
    services:[{name:'Soch olish va soqolni tekislash premium paket',price:1190000,minutes:60},{name:'Qosh olish',price:20000,minutes:15}]});
  const id3=await save(B3,{name:'QC Ali',shop:'',phone:'+998901112233',bio:'',address:'',lat:41.30,lng:69.25,work_start:'06:00',work_end:'23:00',days:'1111111',discount:0,active:1,
    services:[{name:'Soch olish',price:60000,minutes:30},{name:'Soqol',price:30000,minutes:20}]});
  // rasmlar: B1 va B2 ga (B3 fotosuz)
  for(const [u,h,t] of [[B1,30,'JK'],[B2,260,'AY']]){const b=(await api('/me',undefined,u)).body.barber;if(!b.photo){const r=await api('/barber/photo',{image:await jpeg(h,t)},u);console.log('photo',u.id,r.status)}}
  const bs={1:id1,2:id2,3:id3};
  const sv={};for(const k of [1,2,3]){sv[k]=(await api('/barbers/'+bs[k],undefined,C(0))).body.services}
  const bu={1:B1,2:B2,3:B3};
  let slotCache={};
  const take=async(k,day,svc,pick)=>{const key=k+'|'+day;const sl=(await api(`/slots?barber=${bs[k]}&date=${iso(day)}&services=${svc.map(s=>sv[k][s].id).join(',')}`,undefined,C(0))).body.slots||[];
    return sl[Math.min(pick,sl.length-1)]};
  const mk=async(who,k,day,svc,pick,st,note)=>{
    const t=await take(k,day,svc,pick);if(!t){console.log('no slot',k,day);return null}
    const x=await api('/book',{barber:bs[k],services:svc.map(s=>sv[k][s].id),date:iso(day),time:t,phone:'+99890'+String(1000000+who.id).slice(-7),note:note||''},who);
    if(x.status!==200){console.log('book fail',who.id,iso(day),t,x.body.error);return null}
    const id=x.body.id;
    const seq={confirmed:['confirmed'],done:['confirmed','done'],noshow:['confirmed','noshow'],pending:[]}[st]||[];
    for(const s of seq)await api(`/barber/bookings/${id}/status`,{status:s},bu[k]);
    if(st==='cancelled')await api(`/bookings/${id}/cancel`,{},who);
    return id;
  };
  // --- 3210: hamma holatlar
  const c0=(await api('/my/bookings',undefined,C(0))).body||[];
  if(c0.length<8){
    const ids={};
    ids.d1=await mk(C(0),3,20,[0],2,'done');
    ids.d2=await mk(C(0),1,21,[0,1],3,'done');
    ids.d3=await mk(C(0),2,22,[0],4,'done');
    ids.x1=await mk(C(0),1,23,[1],5,'cancelled');
    ids.x2=await mk(C(0),3,24,[0],6,'cancelled');
    ids.n1=await mk(C(0),2,25,[1],7,'noshow');
    ids.a1=await mk(C(0),1,0,[0],20,'pending');
    ids.a2=await mk(C(0),2,1,[0,1],4,'confirmed');
    ids.a3=await mk(C(0),3,2,[0,1],8,'confirmed');
    ids.a4=await mk(C(0),1,5,[2],9,'pending');
    ids.a5=await mk(C(0),3,9,[0],12,'confirmed');
    console.log('3210',ids);
    if(ids.d3)await api('/review',{booking:ids.d3,rating:4,text:'QC yaxshi'},C(0));
  } else console.log('3210 exists',c0.length);
  // --- 3214: ko'p tarix (30 ta)
  const c4=(await api('/my/bookings',undefined,C(4))).body||[];
  if(c4.length<20){
    for(let i=0;i<30;i++){const day=30+Math.floor(i/10),k=1+(i%3);await mk(C(4),k,day,[0],i%12*2+2,i%7===3?'cancelled':i%7===5?'noshow':'done')}
    console.log('3214 many seeded');
  } else console.log('3214 exists',c4.length);
  // --- 3213: reyting uchun alohida 4 ta done
  const c3=(await api('/my/bookings',undefined,C(3))).body||[];
  if(c3.length<4){for(let i=0;i<4;i++)await mk(C(3),1+(i%3),40+i,[0],i*3+2,'done');console.log('3213 seeded')} else console.log('3213 exists',c3.length);
  // 3211 — bo'sh (hech narsa), 3212 — o'chirish sinovi uchun (alohida, profil+sevimli+bron)
  console.log('barbers',bs);
})().catch(e=>{console.error(e);process.exit(1)});
