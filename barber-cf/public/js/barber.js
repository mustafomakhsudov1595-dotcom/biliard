async function BarberDash(seg=S.bseg||'new'){
  S.bseg=seg;const b=S.me.barber;
  setPage(`<h1 class="large">Barber paneli</h1>${profSeg('panel')}<div class="list"><div class="li"><div class="photo" ${ph(b)} style="width:56px;height:56px;border-radius:50%;font-size:24px">${initial(b)}</div><div class="grow"><b>${esc(b.name)}</b><div class="muted">${esc(b.shop||'')} · ${b.active?'🟢 Faol':'⚪️ O\'chirilgan'}</div></div><button class="btn sec sm" onclick="push(()=>BarberForm(true))">Tahrirlash</button></div></div>
  <div id="st" class="stat" style="margin-top:14px"></div><div id="pr"></div>
  <div class="list tools">${[['🔗','Havola va QR-kod','ShareP'],['🖼','Ish namunalari','GalleryP'],['🗓','Dam kunlari','OffP'],['➕',"Qo'lda bron qo'shish",'ManualP'],['💬','Sharhlar va javoblar','ReviewsP'],['📣',"E'lon yuborish",'AnnounceP'],['📊','Statistika','StatsP']].map(([i,t,f])=>`<div class="li" onclick="push(()=>${f}())"><span style="font-size:22px">${i}</span><div class="grow">${t}</div><span class="muted">›</span></div>`).join('')}</div>
  <div class="seg"><button class="${seg==='new'?'on':''}" onclick="BarberDash('new')">So'rovlar</button><button class="${seg==='today'?'on':''}" onclick="BarberDash('today')">Bugun</button><button class="${seg==='all'?'on':''}" onclick="BarberDash('all')">Barchasi</button></div><div id="bl"></div>${foot()}`);
  try{
    const r=await api('/barber/bookings'),today=new Date().toISOString().slice(0,10),loc=new Date();const td=`${loc.getFullYear()}-${String(loc.getMonth()+1).padStart(2,'0')}-${String(loc.getDate()).padStart(2,'0')}`;
    api('/barber/promo').then(p=>{$('#pr').innerHTML=`<div class="promo rise"><div style="font-size:13px;font-weight:700;opacity:.7">🚀 REKLAMA</div><div style="font-size:21px;font-weight:800;margin:2px 0">${p.active?'TOP da turibsiz':'TOP ga chiqing'}</div><div style="font-size:14px;opacity:.85">${p.active?'Tugash: '+esc(p.until):'Mijozlar ro\'yxati, xarita va reytingning eng tepasida ko\'rinasiz — 3 baravar ko\'p bron.'}</div>${p.pending?'<div style="margin-top:10px;font-weight:700">⏳ So\'rov ko\'rib chiqilmoqda</div>':`<button class="btn" onclick="promoSheet()">${p.active?'Muddatni uzaytirish':'Reklama berish'}</button>`}</div>`}).catch(()=>{});
    $('#st').innerHTML=`<div><b>${r.month_done}</b><span class="muted">30 kunda mijoz</span></div><div><b style="font-size:17px;line-height:30px">${money(r.month_sum)}</b><span class="muted">30 kunda daromad</span></div>`;
    let rows=r.bookings.filter(k=>!['cancelled'].includes(k.status)||seg==='all');
    if(seg==='new')rows=rows.filter(k=>k.status==='pending');if(seg==='today')rows=rows.filter(k=>k.date===td&&k.status!=='cancelled');
    $('#bl').innerHTML=rows.length?rows.map(k=>`<div class="card" style="cursor:default"><div class="body"><div class="row"><span class="name">${esc(k.client_name)}</span><span class="pill p-${k.status}">${ST[k.status]}</span></div>
    <div class="muted">${esc(k.services)}</div><div style="margin:6px 0"><b>🕐 ${k.date.split('-').reverse().join('.')} · ${k.time}</b> <span class="muted">· ${money(k.total)}</span></div>${k.note?`<div class="muted">💬 ${esc(k.note)}</div>`:''}
    <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap"><a class="btn sec sm" style="text-decoration:none" href="tel:${esc(k.client_phone)}">📞 ${esc(k.client_phone)}</a>
    ${k.status==='pending'?`<button class="btn sm" onclick="setSt(${k.id},'confirmed')">✅ Tasdiqlash</button><button class="btn red sm" onclick="setSt(${k.id},'cancelled')">Rad etish</button>`:''}
    ${k.status==='confirmed'?`<button class="btn sm" onclick="setSt(${k.id},'done')">✔️ Bajarildi</button><button class="btn red sm" onclick="setSt(${k.id},'noshow')">Kelmadi</button>`:''}</div></div></div>`).join(''):`<div class="center"><div class="big">🗓</div><p>Hozircha bron yo'q</p></div>`;
  }catch(e){$('#bl').innerHTML=`<div class="center">${esc(e.message)}</div>`}
}
async function promoSheet(){
  const p=await api('/barber/promo');let sel=Object.keys(p.plans)[0];
  const o=document.createElement('div');o.className='ovl';
  const draw=()=>{o.innerHTML=`<div><div class="grab"></div><h3 style="margin:0 0 4px;text-align:center">🚀 TOP reklama</h3><div class="muted" style="text-align:center;margin-bottom:14px">Ro'yxat, xarita va reytingda birinchi o'rinda + oltin TOP belgisi</div>${Object.entries(p.plans).map(([d,pr])=>`<div class="plan ${sel===d?'on':''}" data-d="${d}"><div><b>${d} kun</b><div class="muted" style="font-size:14px">kuniga ${Math.round(pr/d).toLocaleString('ru-RU')} so'm</div></div><b style="font-size:19px">${money(pr)}</b></div>`).join('')}<div class="muted" style="font-size:13px;margin:4px 4px 14px">To'lov qilgach admin TOP ni yoqadi. Rekvizitlar so'rovdan keyin Telegram'ga yuboriladi.</div><button class="btn" id="pg">So'rov yuborish</button></div>`;o.querySelectorAll('.plan').forEach(x=>x.onclick=()=>{sel=x.dataset.d;haptic();draw()});$('#pg').onclick=async()=>{try{await api('/barber/promo',{days:+sel});o.remove();toast('So\'rov yuborildi. Telegram\'ni tekshiring 💬');BarberDash()}catch(e){toast(e.message)}}};
  o.onclick=e=>{if(e.target===o)o.remove()};document.body.appendChild(o);draw();
}
function ShareP(){
  const b=S.me.barber,link=shareLink(b.id);let svg='';try{const q=qrcode(0,'M');q.addData(link);q.make();svg=q.createSvgTag(6,0)}catch(e){}
  setPage(`<h1 class="large" style="font-size:28px">Havola va QR</h1><div class="muted" style="margin:0 20px">Instagram, salon devori yoki vizitkaga qo'ying — mijoz bevosita sizga bron qiladi.</div><div class="qr">${svg||'QR yuklanmadi'}</div>
  <div class="list"><div class="li"><div class="grow" style="word-break:break-all;font-size:15px">${esc(link)}</div></div></div>
  <div class="wrap" style="margin-top:14px"><button class="btn" id="cp">📋 Nusxa olish</button><button class="btn sec" style="margin-top:10px" id="sd">✈️ Telegram'da ulashish</button></div>`,navbar('Havola'));
  $('#cp').onclick=()=>{navigator.clipboard?.writeText(link);toast('Nusxa olindi ✅')};
  $('#sd').onclick=()=>{const u='https://t.me/share/url?url='+encodeURIComponent(link)+'&text='+encodeURIComponent(b.name+' — onlayn bron');tg?tg.openTelegramLink(u):window.open(u)};
}
async function GalleryP(){
  const b=await api('/barbers/'+S.me.barber.id);
  const draw=()=>{setPage(`<h1 class="large" style="font-size:28px">Ish namunalari</h1><div class="muted" style="margin:0 20px 12px">Eng yaxshi ishlaringiz (8 tagacha). Mijozlar aynan shuni ko'rib tanlaydi.</div>
  <div class="gg">${b.gallery.map(u=>`<div style="background-image:url('${u}')"><button data-u="${u}">✕</button></div>`).join('')}</div>
  <div class="wrap" style="margin-top:14px"><label class="btn ${b.gallery.length>=8?'sec':''}">📷 Rasm qo'shish<input type="file" id="gf" accept="image/*" hidden></label></div>`,navbar('Galereya'));
    document.querySelectorAll('[data-u]').forEach(x=>x.onclick=async()=>{try{await api('/barber/gallery',{delete:+x.dataset.u.split('/').pop()});b.gallery=b.gallery.filter(u=>u!==x.dataset.u);draw()}catch(e){toast(e.message)}});
    $('#gf').onchange=async e=>{try{const r=await shrink2(e.target.files[0],900);const x=await api('/barber/gallery',{image:r.url});b.gallery.unshift(x.url);toast('Qo\'shildi ✅');draw()}catch(x){toast(x.message)}};};
  draw();
}
async function OffP(){
  let days=await api('/barber/daysoff');
  const draw=()=>{const t=new Date(),min=`${t.getFullYear()}-${String(t.getMonth()+1).padStart(2,'0')}-${String(t.getDate()).padStart(2,'0')}`;
  setPage(`<h1 class="large" style="font-size:28px">Dam kunlari</h1><div class="muted" style="margin:0 20px 12px">Bayram, kasallik yoki ta'til — bu kunlarga mijozlar yozila olmaydi.</div>
  <div class="list"><div class="field"><label>Sanani tanlang</label><input type="date" id="od" min="${min}"></div></div><div class="wrap" style="margin:12px 16px"><button class="btn" id="oa">Dam kuni qilish</button></div>
  ${days.length?`<h2>Belgilangan kunlar</h2><div class="list">${days.map(d=>`<div class="li"><div class="grow">${d.split('-').reverse().join('.')}</div><button class="btn red sm" data-d="${d}">Olib tashlash</button></div>`).join('')}</div>`:''}`,navbar('Dam kunlari'));
  $('#oa').onclick=async()=>{const d=$('#od').value;if(!d)return toast('Sanani tanlang');try{await api('/barber/daysoff',{date:d,off:true});days=await api('/barber/daysoff');draw()}catch(e){toast(e.message)}};
  document.querySelectorAll('[data-d]').forEach(x=>x.onclick=async()=>{await api('/barber/daysoff',{date:x.dataset.d,off:false});days=await api('/barber/daysoff');draw()})};
  draw();
}
async function ManualP(){
  const b=await api('/barbers/'+S.me.barber.id);let sel=new Set(),time=null;
  const t=new Date(),today=`${t.getFullYear()}-${String(t.getMonth()+1).padStart(2,'0')}-${String(t.getDate()).padStart(2,'0')}`;
  setPage(`<h1 class="large" style="font-size:28px">Qo'lda bron</h1><div class="muted" style="margin:0 20px 12px">Telefon yoki salonga kelgan mijozni jadvalga qo'shing — vaqt band bo'ladi.</div>
  <div class="list"><div class="field"><label>Mijoz ismi</label><input id="mn"></div><div class="field"><label>Telefon</label><input id="mp" type="tel"></div><div class="field"><label>Sana</label><input id="md" type="date" min="${today}" value="${today}"></div></div>
  <h2>Xizmat</h2><div class="list">${b.services.map(s=>`<div class="li" data-s="${s.id}"><div class="check">✓</div><div class="grow">${esc(s.name)}<div class="muted">${s.minutes} daq</div></div><b>${money(s.price)}</b></div>`).join('')}</div>
  <h2>Vaqt</h2><div id="mt" class="times"></div><div class="wrap" style="margin-top:16px"><button class="btn" id="mk" disabled>Qo'shish</button></div>`,navbar("Qo'lda bron"));
  const load=async()=>{time=null;$('#mk').disabled=true;if(!sel.size){$('#mt').innerHTML='<div class="muted" style="grid-column:1/-1">Avval xizmatni tanlang</div>';return}
    const r=await api(`/slots?barber=${b.id}&date=${$('#md').value}&services=${[...sel].join(',')}`);$('#mt').innerHTML=r.slots.length?r.slots.map(s=>`<button class="time" data-t="${s}">${s}</button>`).join(''):'<div class="muted" style="grid-column:1/-1">Bo\'sh vaqt yo\'q</div>';
    document.querySelectorAll('#mt .time').forEach(x=>x.onclick=()=>{document.querySelectorAll('#mt .on').forEach(y=>y.classList.remove('on'));x.classList.add('on');time=x.dataset.t;$('#mk').disabled=false})};
  document.querySelectorAll('[data-s]').forEach(x=>x.onclick=()=>{const i=+x.dataset.s;sel.has(i)?sel.delete(i):sel.add(i);x.classList.toggle('sel');load()});$('#md').onchange=load;load();
  $('#mk').onclick=async()=>{try{await api('/barber/manual',{name:$('#mn').value,phone:$('#mp').value,date:$('#md').value,time,services:[...sel]});toast('Qo\'shildi ✅');back();BarberDash()}catch(e){toast(e.message)}};
}
async function StatsP(){
  setPage('<div class="sk" style="margin-top:20px"></div>',navbar('Statistika'));
  const s=await api('/barber/stats'),mx=a=>Math.max(1,...a.map(x=>x[1]));
  setPage(`<h1 class="large" style="font-size:28px">Statistika</h1><div class="muted" style="margin:0 20px 10px">So'nggi 90 kun</div>
  <div class="stat"><div><b>${s.total}</b><span class="muted">mijoz</span></div><div><b style="font-size:17px;line-height:30px">${money(s.sum)}</b><span class="muted">daromad</span></div></div>
  <div class="stat"><div><b>${s.repeat_pct}%</b><span class="muted">takroriy mijoz</span></div><div><b>${s.noshow}</b><span class="muted">kelmadi</span></div></div>
  <h2>Eng ko'p so'raladigan xizmatlar</h2><div class="list">${s.services.map(([n,c])=>`<div class="li" style="display:block"><div class="row"><span>${esc(n)}</span><b>${c}</b></div><div class="bar" style="width:${c/mx(s.services)*100}%"></div></div>`).join('')||'<div class="li muted">Hali ma\'lumot yo\'q</div>'}</div>
  <h2>Eng band soatlar</h2><div class="list">${s.hours.map(([n,c])=>`<div class="li" style="display:block"><div class="row"><span>${n}</span><b>${c}</b></div><div class="bar" style="width:${c/mx(s.hours)*100}%"></div></div>`).join('')||'<div class="li muted">Hali ma\'lumot yo\'q</div>'}</div><div style="height:30px"></div>`,navbar('Statistika'));
}
async function ReviewsP(){
  setPage('<div class="sk" style="margin-top:20px"></div>',navbar('Sharhlar'));
  const rows=await api('/barber/reviews');
  setPage(`<h1 class="large" style="font-size:28px">Sharhlar</h1>${rows.length?`<div class="list">${rows.map(r=>`<div class="li" style="display:block"><div class="row"><b>${esc(r.client_name||'Mijoz')}</b>${stars(r.rating)}</div>${r.text?`<div class="muted">${esc(r.text)}</div>`:''}
  ${r.reply?`<div style="margin-top:6px;padding:8px 12px;border-radius:12px;background:var(--fill);font-size:14px"><b>Javobingiz:</b> ${esc(r.reply)}</div>`:`<div style="display:flex;gap:8px;margin-top:8px"><input class="rin" data-r="${r.id}" placeholder="Javob yozing…" style="flex:1;border:0;background:var(--fill);border-radius:10px;padding:8px 12px"><button class="btn sm" data-s="${r.id}">↑</button></div>`}</div>`).join('')}</div>`:`<div class="center"><div class="big">💬</div><p>Hali sharhlar yo'q</p></div>`}`,navbar('Sharhlar'));
  document.querySelectorAll('[data-s]').forEach(b=>b.onclick=async()=>{const t=document.querySelector(`.rin[data-r="${b.dataset.s}"]`).value;try{await api('/barber/reply',{review:+b.dataset.s,text:t});toast('Javob yuborildi ✅');ReviewsP()}catch(e){toast(e.message)}});
}
function AnnounceP(){
  setPage(`<h1 class="large" style="font-size:28px">E'lon yuborish</h1><div class="muted" style="margin:0 20px 12px">Sevimlilariga qo'shgan mijozlaringizga qisqa xabar: bo'sh soat, aksiya yoki yangilik. Kuniga 1 marta.</div>
  <div class="list"><div class="field"><label>Xabar matni</label><textarea id="an" rows="4" maxlength="200" placeholder="Masalan: Bugun 16:00 va 17:30 bo'sh, soch + soqol −15%!"></textarea></div></div>
  <div class="wrap" style="margin-top:14px"><button class="btn" id="as">📣 Yuborish</button></div>`,navbar("E'lon"));
  $('#as').onclick=async()=>{try{const r=await api('/barber/announce',{text:$('#an').value});toast(`Yuborildi: ${r.sent} kishiga ✅`);back()}catch(e){toast(e.message)}};
}
async function setSt(id,s){try{await api(`/barber/bookings/${id}/status`,{status:s});haptic();BarberDash()}catch(e){toast(e.message)}}

function BarberForm(edit){
  const b=edit?S.me.barber:{name:'',shop:'',phone:'',bio:'',address:'',lat:null,lng:null,work_start:'09:00',work_end:'20:00',days:'1111110',active:1,services:[{name:'Soch olish',price:70000,minutes:30}]};
  const f={...b,services:b.services.map(s=>({...s}))};
  const draw=()=>{
    setPage(`<h1 class="large" style="font-size:28px">${edit?'Profilni tahrirlash':'Ro\'yxatdan o\'tish'}</h1>
    <div style="text-align:center;margin:8px 0 14px"><div class="photo" id="pv" ${ph(f)} style="width:110px;height:110px;border-radius:50%;margin:auto;font-size:44px">${initial(f)}</div>${edit?`<label class="btn sec sm" style="margin-top:10px">📷 Rasm yuklash<input type="file" id="pf" accept="image/*" hidden></label>`:'<div class="muted" style="margin-top:8px">Rasmni ro\'yxatdan so\'ng qo\'shasiz</div>'}</div>
    <h2>Asosiy</h2><div class="list">${[['name','Ism *','text'],['shop','Salon nomi','text'],['phone','Telefon *','tel'],['address','Manzil (mo\'ljal)','text']].map(([k,l,t])=>`<div class="field"><label>${l}</label><input data-k="${k}" type="${t}" value="${esc(f[k])}"></div>`).join('')}<div class="field"><label>O'zingiz haqingizda</label><textarea data-k="bio" rows="3" maxlength="500">${esc(f.bio)}</textarea></div></div>
    <h2>Joylashuv *</h2><div class="list"><div class="li"><div class="grow">${f.lat?`📍 ${(+f.lat).toFixed(5)}, ${(+f.lng).toFixed(5)}`:'<span class="muted">Belgilanmagan</span>'}<div class="muted">Salon ichida turib tugmani bosing — mijozlar sizni shu nuqta bo'yicha topadi</div></div><button class="btn sec sm" id="gl">📍 Joylashuvim</button></div></div>
    <h2>Aksiya</h2><div class="list"><div class="field"><label>Birinchi tashrif chegirmasi (0–50 %)</label><input data-k="discount" type="number" inputmode="numeric" min="0" max="50" value="${f.discount||0}"></div></div><h2>Ish vaqti</h2><div class="list"><div class="li"><div class="grow">Boshlanish</div><input type="time" data-k="work_start" value="${f.work_start}"></div><div class="li"><div class="grow">Tugash</div><input type="time" data-k="work_end" value="${f.work_end}"></div></div>
    <div class="days" style="padding-top:12px">${DAYS.map((d,i)=>`<button data-day="${i}" class="${f.days[i]==='1'?'on':''}">${d}</button>`).join('')}</div>
    <h2>Xizmatlar va narxlar *</h2><div class="list"><div class="svcrow muted" style="font-size:12px;padding-bottom:0"><span>Nomi</span><span>Narx (so'm)</span><span>Daqiqa</span><span></span></div>${f.services.map((s,i)=>`<div class="svcrow"><input data-s="${i}" data-f="name" value="${esc(s.name)}" placeholder="Soch olish"><input data-s="${i}" data-f="price" type="number" inputmode="numeric" value="${s.price}"><input data-s="${i}" data-f="minutes" type="number" inputmode="numeric" value="${s.minutes}"><button class="back" style="color:var(--red);background:none;border:0;font-size:20px" data-del="${i}">✕</button></div>`).join('')}<div class="li" onclick="addSvc()" style="color:var(--blue)">＋ Xizmat qo'shish</div></div>
    ${edit?`<h2>Ko'rinish</h2><div class="list"><div class="li"><div class="grow">Mijozlarga ko'rinsin</div><input type="checkbox" id="act" ${f.active?'checked':''} style="width:24px;height:24px"></div></div>`:''}
    <div class="wrap" style="margin-top:22px"><button class="btn" id="sv">${edit?'Saqlash':'Ro\'yxatdan o\'tish'}</button></div><div style="height:30px"></div>`,navbar(edit?'Tahrirlash':'Barber bo\'lish'));
    document.querySelectorAll('[data-k]').forEach(i=>i.oninput=()=>f[i.dataset.k]=i.value);
    document.querySelectorAll('[data-s]').forEach(i=>i.oninput=()=>f.services[i.dataset.s][i.dataset.f]=i.dataset.f==='name'?i.value:+i.value);
    document.querySelectorAll('[data-day]').forEach(x=>x.onclick=()=>{const a=f.days.split('');a[x.dataset.day]=a[x.dataset.day]==='1'?'0':'1';f.days=a.join('');x.classList.toggle('on')});
    document.querySelectorAll('[data-del]').forEach(x=>x.onclick=()=>{f.services.splice(x.dataset.del,1);draw()});
    window.addSvc=()=>{f.services.push({name:'',price:50000,minutes:30});draw()};
    $('#gl').onclick=async()=>{const l=await getLoc();if(!l)return toast('Joylashuvga ruxsat bering');f.lat=l.lat;f.lng=l.lng;draw()};
    const pf=$('#pf');if(pf)pf.onchange=async e=>{try{const img=await shrink(e.target.files[0]);const r=await api('/barber/photo',{image:img});f.photo=r.photo;S.me.barber.photo=r.photo;toast('Rasm yuklandi');draw()}catch(x){toast(x.message)}};
    $('#sv').onclick=async()=>{const a=$('#act');if(a)f.active=a.checked?1:0;
      try{await api('/barber/save',f);toast(edit?'Saqlandi':'Xush kelibsiz! Endi rasm qo\'shing');S.stack=[];S.me=await api('/me');BarberDash()}catch(e){toast(e.message)}};
  };draw();
}
