// qb (barber paneli, 3400-3499): test ma'lumotlari. node test/qb-seed.js
const {api}=require('./lib');
const U=(id,n)=>({id,first_name:n||'QBMijoz'+id,last_name:'T',username:'qb'+id,language_code:'uz'});
const iso=n=>{const d=new Date(Date.now()+5*3600e3+n*86400e3);return d.toISOString().slice(0,10)};
const A=U(3401,'QB Jasur'),B=U(3402,'QB Long'),C=U(3403,'QB Empty');
(async()=>{
  let me=(await api('/me',undefined,A)).body;
  if(me.barber){console.log('already seeded',me.barber.id);return}
  let r=await api('/barber/save',{name:'QB Jasur Karimov',shop:'Gentlemen Barbershop',phone:'+998901234567',bio:'10 yillik tajriba. Klassik va zamonaviy soch turmaklari.',address:"Amir Temur ko'chasi 15, Toshkent",lat:41.3111,lng:69.2797,work_start:'09:00',work_end:'20:00',days:'1111110',discount:15,active:1,
    services:[{name:'Soch olish',price:70000,minutes:30},{name:'Soqol dizayni',price:50000,minutes:30},{name:'Soch + soqol',price:110000,minutes:60},{name:'Bolalar sochi',price:45000,minutes:30}]},A);
  console.log('A',r.status,r.body);
  r=await api('/barber/save',{name:"QB Akmal Yo'ldoshev Muhammadjonovich",shop:'Barber Kings Premium Lounge Chilonzor Filiali Katta',phone:'+998909998877',bio:'',address:'',lat:41.28,lng:69.20,work_start:'10:00',work_end:'19:00',days:'1111100',discount:0,active:1,
    services:[{name:'Soch olish va soqolni tekislash premium paket',price:190000,minutes:60}]},B);
  console.log('B',r.status,r.body);
  r=await api('/barber/save',{name:'QB Bo\'sh',shop:'',phone:'+998901112233',bio:'',address:'',lat:41.30,lng:69.25,work_start:'09:00',work_end:'20:00',days:'1111111',discount:0,active:1,
    services:[{name:'Soch olish',price:60000,minutes:30}]},C);
  console.log('C',r.status,r.body);
  const ba=(await api('/me',undefined,A)).body.barber,S=ba.services.map(s=>s.id);
  const mk=async(who,svc,day,pick,note,nm)=>{
    const sl=(await api(`/slots?barber=${ba.id}&date=${iso(day)}&services=${svc.join(',')}`,undefined,A)).body.slots;
    if(!sl.length){console.log('no slots',day);return null}
    const t=sl[Math.min(pick,sl.length-1)];
    const x=await api('/book',{barber:ba.id,services:svc,date:iso(day),time:t,phone:'+99890'+String(1000000+who.id).slice(-7),note:note||'',name:nm||who.first_name},who);
    console.log('book',who.id,iso(day),t,x.status,x.body.error||x.body.id);return x.body.id;
  };
  const st=async(id,s)=>id&&(await api(`/barber/bookings/${id}/status`,{status:s},A)).status;
  const c=n=>U(3410+n);
  const ids={};
  ids.p1=await mk(c(1),[S[0]],0,6,'Iltimos, 5 daqiqa oldinroq chaqiring','Ali Valiyev');
  ids.p2=await mk(c(2),[S[2]],1,1,'','Bobur');
  ids.p3=await mk(c(3),[S[1],S[0]],0,9,'','Sardor Rahimov');
  ids.c1=await mk(c(4),[S[0]],0,3,'','Dilshod');
  ids.c2=await mk(c(5),[S[3]],1,5,'Bola 6 yoshda','Otabek');
  ids.c3=await mk(c(6),[S[2]],0,0,'','Jahongir Abdullayev');
  // done (statistika/sharh uchun): takroriy mijoz c(7) 2 marta
  ids.d1=await mk(c(7),[S[0]],0,1);
  ids.d2=await mk(c(8),[S[1]],0,2);
  ids.d3=await mk(c(7),[S[2]],0,4);
  ids.d4=await mk(c(9),[S[0]],0,5);
  ids.n1=await mk(c(10),[S[0]],0,7);
  ids.x1=await mk(c(11),[S[0]],1,8);
  for(const k of ['c1','c2','c3','d1','d2','d3','d4','n1'])console.log('confirm',k,await st(ids[k],'confirmed'));
  for(const k of ['d1','d2','d3','d4'])console.log('done',k,await st(ids[k],'done'));
  console.log('noshow',await st(ids.n1,'noshow'));
  console.log('cancel',await st(ids.x1,'cancelled'));
  const rv=async(id,who,rating,text)=>id&&console.log('rev',(await api('/review',{booking:id,rating,text},who)).status);
  await rv(ids.d1,c(7),5,"Juda yaxshi usta! Soch uslubi zo'r chiqdi, albatta yana kelaman. Narx ham hamyonbop, salon ichi toza va shinam, musiqa ham yaxshi.");
  await rv(ids.d2,c(8),4,'');
  await rv(ids.d4,c(9),3,'Yomon emas, lekin kutishga to\'g\'ri keldi.');
  const rows=(await api('/barber/reviews',undefined,A)).body;
  const first=rows.find(x=>x.rating===5);
  if(first)console.log('reply',(await api('/barber/reply',{review:first.id,text:'Rahmat! Sizni yana kutamiz.'},A)).status);
  // B: bitta uzun nomli kutilayotgan bron
  const bb=(await api('/me',undefined,B)).body.barber;
  const sl=(await api(`/slots?barber=${bb.id}&date=${iso(1)}&services=${bb.services[0].id}`,undefined,B)).body.slots;
  const x=await api('/book',{barber:bb.id,services:[bb.services[0].id],date:iso(1),time:sl[0],phone:'+998901112299',note:"Juda uzun izoh: iltimos mashinani eshik oldiga qo'yib turmang, chunki qo'shnilar shikoyat qilishadi va yo'l tor.",name:'Muhammadmuhammadjon Abdurahmonovich Karimov-Yo\'ldoshev'},U(3420));
  console.log('B book',x.status,x.body);
  console.log('done');
})();
