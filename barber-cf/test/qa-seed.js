// QA (mijoz oqimi) test ma'lumotlari: faqat 3100-3199 oralig'idagi foydalanuvchilar, nomlar "QA" prefiksi bilan. node test/qa-seed.js
const {api,open}=require('./lib');
const fs=require('fs');
const U=(id,n)=>({id,first_name:n||('QA'+id),last_name:'Test',username:'qa'+id,language_code:'uz'});
const iso=n=>new Date(Date.now()+5*3600e3+n*86400e3).toISOString().slice(0,10);
async function jpeg(page,seed,w=720,h=900){
  return page.evaluate(([s,w,h])=>{const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');const a=(s*47)%360,b=(a+50)%360;
    const gr=g.createLinearGradient(0,0,w,h);gr.addColorStop(0,`hsl(${a} 38% 30%)`);gr.addColorStop(1,`hsl(${b} 42% 12%)`);g.fillStyle=gr;g.fillRect(0,0,w,h);
    g.fillStyle=`hsl(${a} 25% 66%)`;g.beginPath();g.arc(w/2,h*.36,w*.16,0,7);g.fill();g.fillStyle=`hsl(${b} 30% 42%)`;g.beginPath();g.moveTo(w*.15,h);g.bezierCurveTo(w*.18,h*.62,w*.35,h*.52,w/2,h*.52);g.bezierCurveTo(w*.65,h*.52,w*.82,h*.62,w*.85,h);g.fill();
    return c.toDataURL('image/jpeg',.8)},[seed,w,h]);
}
(async()=>{
  const {page,close}=await open({tab:'home',user:{id:3199}});
  const ids={};
  const svc30=Array.from({length:30},(_,i)=>({name:['Klassik soch olish','Fade (skin fade)','Soqol dizayni va issiq sochiq bilan','Bolalar sochi (10 yoshgacha)','Soch + soqol kombo','Boshni massaj qilish','Yuz tozalash niqobi','Rang berish (yarim)','Keratin parvarishi','Ustara bilan toza qirish'][i%10]+(i>=10?' №'+(i+1):''),price:40000+i*7000,minutes:[20,30,40,50,60][i%5]}));
  const defs=[
    {key:'long',uid:3101,photo:true,gal:4,body:{name:"QA Muhammadabdurahmon Abdulkarimovich-Yo'ldoshev",shop:"QA Premium Gentlemen Grooming & Barber Lounge — Toshkent Markaziy Filiali",phone:'+998901112233',bio:"Men 12 yildan beri klassik va zamonaviy soch turmaklari, soqol dizayni hamda ustara bilan qirish bo'yicha ishlayman. Xalqaro musobaqalar g'olibi, o'quvchilarim bir necha shaharda ishlaydi. Har bir mijozga alohida yondashuv va sifat kafolati.",address:"QA Mirzo Ulug'bek tumani, Yangi Mirobod ko'chasi, 128-uy, 3-qavat, 14-xonadon (Metro Minor yonida)",lat:41.3111,lng:69.2797,work_start:'08:30',work_end:'22:00',days:'1111111',discount:15,services:svc30}},
    {key:'bare',uid:3102,photo:false,gal:0,body:{name:'QA Oddiy',shop:'',phone:'+998901112234',bio:'',address:'',lat:41.3111,lng:69.2797,work_start:'09:00',work_end:'18:00',days:'1111110',discount:0,services:[{name:'Soch olish',price:60000,minutes:30}]}},
    {key:'mon',uid:3103,photo:true,gal:0,body:{name:'QA Dushanba',shop:'QA Faqat dushanba',phone:'+998901112235',bio:'Faqat dushanba kuni ishlaydi',address:'QA Chilonzor, 7-kvartal',lat:41.29,lng:69.21,work_start:'10:00',work_end:'12:00',days:'1000000',discount:20,services:[{name:'Soch olish',price:80000,minutes:30},{name:'Soch + soqol',price:130000,minutes:60}]}},
    {key:'disc',uid:3104,photo:true,gal:2,body:{name:'QA Chegirma',shop:'QA Disc Barbershop',phone:'+998901112236',bio:'Birinchi tashrifga chegirma',address:'QA Yunusobod, 4-kvartal',lat:41.364,lng:69.289,work_start:'09:00',work_end:'21:00',days:'1111110',discount:20,services:[{name:'Soch olish',price:70000,minutes:30},{name:'Soqol dizayni',price:40000,minutes:20},{name:'Soch + soqol',price:100000,minutes:50}]}},
  ];
  for(const d of defs){
    const r=await api('/barber/save',{...d.body,active:1},U(d.uid));console.log('save',d.key,r.status,r.body);
    const me=(await api('/me',undefined,U(d.uid))).body.barber;ids[d.key]=me.id;
    if(d.photo&&!me.photo){const p=await api('/barber/photo',{image:await jpeg(page,d.uid)},U(d.uid));console.log(' photo',p.status)}
    const have=(await api('/barbers/'+me.id,undefined,U(3199))).body.gallery.length;
    for(let i=have;i<d.gal;i++){const g=await api('/barber/gallery',{image:await jpeg(page,d.uid*10+i,600,800)},U(d.uid));console.log(' gal',g.status)}
  }
  // sharhlar (long va disc uchun): mijoz bron -> barber confirm -> done -> review
  const texts=["Juda yaxshi usta! Soch uslubi zo'r chiqdi, albatta yana kelaman. Xizmat sifati va muhit a'lo darajada, narxlar ham hamyonbop.","",'Yaxshi, lekin biroz kutdim.','Ajoyib!!! 👌',"A".repeat(120)+" uzunsozuzunsozuzunsozuzunsozuzunsozuzunsozuzunsozuzunsozuzunsoz"];
  for(const key of ['long','disc']){
    const bid=ids[key],uid=defs.find(d=>d.key===key).uid;
    const bc=(await api('/barbers/'+bid,undefined,U(3199))).body;
    if(bc.reviews.length>=3)continue;
    for(let i=0;i<5;i++){
      const cid=3110+i+(key==='disc'?10:0);
      const day=(i%6)+1,svcId=bc.services[0].id;
      const sl=(await api(`/slots?barber=${bid}&date=${iso(day)}&services=${svcId}`,undefined,U(cid))).body.slots;
      if(!sl.length){console.log('no slots',key,day);continue}
      const x=await api('/book',{barber:bid,services:[svcId],date:iso(day),time:sl[i%sl.length],phone:'+99890'+String(2000000+cid).slice(-7),note:''},U(cid,['Sardor','Dilnoza','Aziz','Madina','Jasur'][i]));
      if(!x.body.id){console.log('book fail',x.body);continue}
      await api(`/barber/bookings/${x.body.id}/status`,{status:'confirmed'},U(uid));
      await api(`/barber/bookings/${x.body.id}/status`,{status:'done'},U(uid));
      const rv=await api('/review',{booking:x.body.id,rating:[5,4,5,3,5][i],text:texts[i]},U(cid,['Sardor','Dilnoza','Aziz','Madina','Jasur'][i]));
      console.log('review',key,i,rv.status);
      if(i===0){const rr=(await api('/barber/reviews',undefined,U(uid))).body;if(rr[0])await api('/barber/reply',{review:rr[0].id,text:'Rahmat! Sizni yana kutamiz.'},U(uid))}
    }
  }
  fs.writeFileSync('/tmp/qa-ids.json',JSON.stringify(ids));
  console.log('IDS',ids);
  await close();
})().catch(e=>{console.error(e);process.exit(1)});
