// Top(): 0/1/2/3/4/12 barber, tenglik, uzun ismlar, fotosiz, promoted. /api/top ni mock qiladi (DB'ga tegmaydi).
// node test/qc-top.js [w] [h] [tag] [lang]
const {boot,cl}=require('./qc-lib');
const W=+process.argv[2]||390,H=+process.argv[3]||844,TAG=process.argv[4]||'a',LANG=process.argv[5]||'';
const PH=n=>`data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='300' height='300'><defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='hsl(${n*47%360} 40% 36%)'/><stop offset='1' stop-color='hsl(${(n*47+50)%360} 45% 12%)'/></linearGradient></defs><rect width='300' height='300' fill='url(#g)'/><circle cx='150' cy='120' r='55' fill='hsl(${n*47%360} 30% 66%)'/><path d='M40 300c8-90 50-130 110-130s102 40 110 130z' fill='hsl(${(n*47+50)%360} 30% 42%)'/></svg>`)}`;
const NAMES=["Jasur Karimov","Akmal Yo'ldoshev Muhammadjonovich Abdurahmonov","A. Rahimov","Sardor","Bekzod Aliyev","Dilshod Nazarov","Ali","Muhammadali Qodirov-Sultonov","Otabek","Javohir Tursunov","Shaxzod","Farrux Ibragimov","Sanjar","Нурбек Абдуллаев","💈 Barber King"];
const mk=(i,o={})=>({id:100+i,name:NAMES[i%NAMES.length],shop:i%3===2?'':'Gentlemen Barbershop №'+(i+1)+(i===1?' Premium Lounge Chilonzor filiali':''),photo:(i%4===1||i%5===2)?null:PH(i+1),rating:+(4.9-i*.07).toFixed(1),reviews:Math.max(1,30-i*2),score:4.8-i*.06,promoted:i===4||i===7,...o});
const sets={
  n0:{ranked:[],ads:[]},
  n0ads:{ranked:[],ads:[mk(3,{promoted:true}),mk(5,{promoted:true,photo:null,rating:null,shop:''})]},
  n1:{ranked:[mk(0)],ads:[]},
  n2:{ranked:[mk(0),mk(1)],ads:[mk(4,{promoted:true})]},
  n3:{ranked:[mk(0),mk(1),mk(2)],ads:[]},
  n4:{ranked:[mk(0),mk(1),mk(2),mk(3)],ads:[]},
  tie:{ranked:[mk(0,{rating:4.5,reviews:7,score:4.4}),mk(1,{rating:4.5,reviews:7,score:4.4}),mk(2,{rating:4.5,reviews:7,score:4.4}),mk(3,{rating:4.5,reviews:7,score:4.4}),mk(4,{rating:4.5,reviews:7,score:4.4})],ads:[]},
  n12:{ranked:Array.from({length:12},(_,i)=>mk(i)),ads:[mk(4,{promoted:true}),mk(7,{promoted:true}),mk(2,{promoted:true})]},
  odd:{ranked:[mk(1,{name:'  ',photo:null}),mk(14),mk(13,{rating:5,reviews:1000}),mk(7,{rating:0,reviews:0})],ads:[]},
};
(async()=>{
  const {page,errors,snap,close}=await boot(3211,{w:W,h:H,tab:'top',lang:LANG});
  let cur='n3';
  await page.route('**/api/top',r=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(sets[cur])}));
  const only=process.argv[6]?process.argv[6].split(','):Object.keys(sets);
  for(const k of only){cur=k;await page.evaluate(()=>{S.tab='top';S.stack=[];render()});await snap(`top-${k}-${TAG}`,k==='n12'?3400:3000,false);
    if(k==='n12'||k==='odd'||k==='tie'){await page.evaluate(()=>scrollTo(0,640));await snap(`top-${k}-b-${TAG}`,500)}}
  // xato holati
  await page.unroute('**/api/top');await page.route('**/api/top',r=>r.fulfill({status:500,contentType:'application/json',body:JSON.stringify({error:'Server xatosi'})}));
  await page.evaluate(()=>{S.tab='top';S.stack=[];render()});await snap(`top-err-${TAG}`,1200);
  cl('errors',errors);await close();
})().catch(e=>{console.error(e);process.exit(1)});
