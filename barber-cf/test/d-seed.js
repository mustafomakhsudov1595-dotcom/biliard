// D soha: barber paneli test ma'lumotlari. node test/d-seed.js
const {api}=require('./lib');
const U=id=>({id,first_name:'Mijoz'+id,last_name:'Test',username:'m'+id,language_code:'uz'});
const iso=n=>{const d=new Date(Date.now()+5*3600e3+n*86400e3);return d.toISOString().slice(0,10)};
(async()=>{
  const B1=U(7001),B2=U(7002);
  let r=await api('/barber/save',{name:'Jasur Karimov',shop:'Gentlemen Barbershop',phone:'+998901234567',bio:'10 yillik tajriba. Klassik va zamonaviy soch turmaklari.',address:'Amir Temur ko\'chasi 15, Toshkent',lat:41.3111,lng:69.2797,work_start:'09:00',work_end:'20:00',days:'1111110',discount:15,active:1,
    services:[{name:'Soch olish',price:70000,minutes:30},{name:'Soqol dizayni',price:50000,minutes:30},{name:'Soch + soqol',price:110000,minutes:60},{name:'Bolalar sochi',price:45000,minutes:30}]},B1);
  console.log('save1',r.status,r.body);
  r=await api('/barber/save',{name:'Akmal Yo\'ldoshev Muhammadjonovich',shop:'Barber Kings Premium Lounge Chilonzor Filiali',phone:'+998909998877',bio:'',address:'',lat:41.28,lng:69.20,work_start:'10:00',work_end:'19:00',days:'1111100',discount:0,active:1,
    services:[{name:'Soch olish',price:90000,minutes:30}]},B2);
  console.log('save2',r.status,r.body);
  const me=(await api('/me',undefined,B1)).body;const b=me.barber;console.log('barber id',b.id,'svc',b.services.map(s=>s.id));
  const S=b.services.map(s=>s.id);
  const mk=async(cid,svc,day,pick,note)=>{
    const sl=(await api(`/slots?barber=${b.id}&date=${iso(day)}&services=${svc.join(',')}`,undefined,B1)).body.slots;
    if(!sl.length){console.log('no slots',day);return null}
    const t=sl[Math.min(pick,sl.length-1)];
    const x=await api('/book',{barber:b.id,services:svc,date:iso(day),time:t,phone:'+99890'+String(1000000+cid).slice(-7),note:note||'',name:'Mijoz'+cid},U(cid));
    console.log('book',cid,iso(day),t,x.status,x.body.error||x.body.id);return x.body.id;
  };
  const ids={};
  ids.p1=await mk(7101,[S[0]],0,6,'Iltimos, 5 daqiqa oldinroq chaqiring');
  ids.p2=await mk(7102,[S[2]],1,1);
  ids.p3=await mk(7103,[S[1],S[0]],0,9);
  ids.c1=await mk(7104,[S[0]],0,3);
  ids.c2=await mk(7105,[S[3]],1,5,'Bola 6 yoshda');
  ids.c3=await mk(7106,[S[2]],0,0);
  ids.d1=await mk(7107,[S[0]],0,1);
  ids.d2=await mk(7108,[S[1]],0,2);
  for(const k of ['c1','c2','c3','d1','d2'])if(ids[k])console.log('confirm',k,(await api(`/barber/bookings/${ids[k]}/status`,{status:'confirmed'},B1)).status);
  for(const k of ['d1','d2'])if(ids[k])console.log('done',k,(await api(`/barber/bookings/${ids[k]}/status`,{status:'done'},B1)).status);
  const n=await mk(7109,[S[0]],0,4);if(n){await api(`/barber/bookings/${n}/status`,{status:'confirmed'},B1);console.log('noshow',(await api(`/barber/bookings/${n}/status`,{status:'noshow'},B1)).status)}
  const cx=await mk(7110,[S[0]],1,8);if(cx)await api(`/barber/bookings/${cx}/status`,{status:'cancelled'},B1);
  // sharhlar (done bronlar uchun)
  if(ids.d1)console.log('rev1',(await api('/review',{booking:ids.d1,rating:5,text:'Juda yaxshi usta! Soch uslubi zo\'r chiqdi, albatta yana kelaman.'},U(7107))).status);
  if(ids.d2)console.log('rev2',(await api('/review',{booking:ids.d2,rating:4,text:''},U(7108))).status);
  console.log('reviews',(await api('/barber/reviews',undefined,B1)).body);
  const rv=(await api('/barber/reviews',undefined,B1)).body;
  if(rv[0])console.log('reply',(await api('/barber/reply',{review:rv[rv.length-1].id,text:'Rahmat! Sizni yana kutamiz.'},B1)).status);
})();
