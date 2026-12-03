/* =====================================================================
   DETAIL — barber sahifasi (A soha). Yordamchilar `dt` prefiksi bilan.
   ===================================================================== */
Object.assign(RU,{
  'Orqaga':'Назад','Davom etish':'Продолжить','Jami':'Итого','Xizmat tanlanmagan':'Услуга не выбрана',
  'ta xizmat':'усл.','Reyting':'Рейтинг','Sharhlar':'Отзывы','Ish soatlari':'Часы','Ish soati':'Часы','Masofa':'От вас','Holat':'Статус',
  "Yo'nalish":'Маршрут',"Qo'ng'iroq":'Позвонить','Ulashish':'Переслать',
  'Birinchi tashrifga':'За первый визит',"Birinchi bronda avtomatik hisoblanadi":'Скидка применяется автоматически при первой записи',
  'Tejaysiz':'Экономия',
  'Barber haqida':'О барбере',"Ko'proq":'Ещё','Kamroq':'Свернуть','Manzil':'Адрес','Ish kunlari':'Рабочие дни',
  'Bir nechta xizmatni tanlash mumkin':'Можно выбрать несколько услуг','ta sharh':'отзывов',
  "Hali sharhlar yo'q":'Отзывов пока нет',"Bronni yakunlagach, birinchi bo'lib sharh qoldiring":'После визита оставьте первый отзыв',
  'Barber javobi':'Ответ барбера','Mijoz':'Клиент',"Shikoyat qilish":'Пожаловаться',"Shikoyat sababi":'Причина жалобы',
  "Shikoyat sababini yozing…":'Опишите причину жалобы','Yuborish':'Отправить',
  "Shikoyat yuborildi, rahmat":'Жалоба отправлена, спасибо',"Sababini yozing":'Укажите причину',
  'Yopiq':'Закрыто','Ochiq':'Открыто','Topilmadi':'Не найдено','Telegram orqali oching':'Откройте через Telegram',
  'Xizmatni tanlang':'Выберите услугу','Xizmatlar':'Услуги','Sharhlar ':'Отзывы','Ish namunalari':'Примеры работ',
  'Du':'Пн','Se':'Вт','Ch':'Ср','Pa':'Чт','Ju':'Пт','Sh':'Сб','Ya':'Вс',
  "Barber topilmadi":'Барбер не найден',"Bu barber ro'yxatdan olib tashlangan bo'lishi mumkin":'Возможно, барбер удалён из списка',
  "Xizmatlar hali qo'shilmagan":'Услуги ещё не добавлены',"Barber narxlarni qo'shgach, bron qilish mumkin bo'ladi":'Запись станет доступна, когда барбер добавит цены',
  "Bu sizning profilingiz":'Это ваш профиль'
});

/* .page ning kirish animatsiyasi `both` fill bilan transform'ni saqlab qoladi va position:fixed
   avlodlar (yuqori panel, pastki CTA) uchun containing block yaratadi — tugagach qaytarish uchun 'backwards' */
function dtFixed(){const pg=app.querySelector('.page');if(pg)pg.style.animationFillMode='backwards'}

/* Booking'dan "Orqaga" bilan qaytilganda tanlangan xizmatlar va skroll joyi tiklanadi */
let dtMem=null,dtMemOn=false;
/* Tanlov xotirasi faqat Booking'dan "orqaga" qaytganda kerak: tab bosilsa yoki bron bajarilsa bekor */
function dtMemWatch(){
  if(dtMemOn)return;dtMemOn=true;
  document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('.tabbar button'))dtMem=null},true);
}
/* /my/bookings 5 soniya keshlanadi: birinchi tashrif chegirmasi shu mijozga haqiqatan tegishlimi (serverdagi qoida bilan bir xil) */
const dtMy={t:0,rows:null};
async function dtMyBookings(){
  if(dtMy.rows&&Date.now()-dtMy.t<5000)return dtMy.rows;
  try{dtMy.rows=await api('/my/bookings');dtMy.t=Date.now();return dtMy.rows}catch(e){return null}
}
const dtFirst=(b,rows)=>!Array.isArray(rows)||!rows.some(k=>k.barber_id===b.id&&['pending','confirmed','done'].includes(k.status));

/* masofa (km) — barber detalida server bermaydi, mijoz joylashuvidan hisoblaymiz */
function dtKm(b){
  if(!S.loc||b.lat==null||b.lng==null)return null;
  const R=6371,r=x=>x*Math.PI/180,a=Math.sin(r(b.lat-S.loc.lat)/2)**2+Math.cos(r(S.loc.lat))*Math.cos(r(b.lat))*Math.sin(r(b.lng-S.loc.lng)/2)**2;
  return 2*R*Math.asin(Math.sqrt(a));
}
const dtHrs=(a,b)=>String(a).endsWith(':00')&&String(b).endsWith(':00')?`${String(a).slice(0,2)}–${String(b).slice(0,2)}`:`${a}–${b}`;
/* ish soatlari: to'liq soat bo'lsa "09–21", aks holda ikki qatorda "08:30 / 22:00" (tor katakka sig'adi) */
function dtHrsHTML(a,b){
  if(!a||!b)return '<b>—</b>';
  const f=dtHrs(a,b);
  return f.length<=6?`<b>${f}</b>`:`<b class="two"><span>${esc(a)}</span><span>${esc(b)}</span></b>`;
}
const dtDate=s=>String(s||'').slice(0,10).split('-').reverse().join('.');
const dtTop=(title,right)=>`<div class="dt-top" id="dttop"><button class="dt-btn" onclick="back()" aria-label="Orqaga">${icon('chevron-left',24)}</button><div class="dt-ttl">${esc(title||'')}</div><div class="dt-tr">${right||''}</div></div>`;

async function Detail(id){
  const mem=dtMem&&dtMem.id===+id?dtMem:null;dtMem=null;
  setPage(`<div class="dt"><div class="dt-hero dt-sk-h"></div><div class="dt-sheet dt-sk-s"><i style="width:62%;height:28px"></i><i style="width:40%"></i><div class="dt-sk-t"><i></i><i></i><i></i><i></i></div></div></div>`,dtTop(''));
  dtFixed();
  let b,my;
  try{[b,my]=await Promise.all([api('/barbers/'+id),dtMyBookings()])}
  catch(e){
    const pg=app.querySelector('.page');if(!pg)return;
    const nf=/topilmadi|not found/i.test(String(e.message)),off=hmOffline(e);
    pg.innerHTML=dtTop('')+`<div class="dt">${nf
      ?hmState('search','Barber topilmadi',"Bu barber ro'yxatdan olib tashlangan bo'lishi mumkin",`<button class="btn sm" onclick="back()">Orqaga</button>`)
      :hmState(off?'hm-wifi':'hm-alert',off?"Internet aloqasi yo'q":'Ulanishda xatolik',off?"Aloqani tekshirib, qayta urinib ko'ring":esc(hmErr(e)),`<button class="btn sm" onclick="Detail(${+id})">Qayta urinish</button>`,'err')}</div>`;
    return;
  }
  b.eligible=dtFirst(b,my);
  const sel=new Set(),km=dtKm(b),disc=b.eligible?(+b.discount||0):0,money2=n=>disc?Math.round(n*(100-disc)/100):n;
  const mine=!!(S.me&&S.me.barber&&S.me.barber.id===b.id);
  const svcs=Array.isArray(b.services)?b.services:[];b.services=svcs;
  const days=String(b.days||'1111111').padEnd(7,'1'),phone=String(b.phone||'').trim();
  const route=b.lat!=null&&b.lng!=null?`https://www.google.com/maps/dir/?api=1&destination=${b.lat},${b.lng}`:'';
  const rc=b.reviews_count||0,rv=b.reviews||[];
  const minPrice=svcs.length?Math.min(...svcs.map(s=>s.price)):0;
  const favIc=()=>icon(S.favs.has(b.id)?'heart-fill':'heart',22);
  if(mem)mem.sel.forEach(i=>{if(svcs.some(s=>s.id===i))sel.add(i)});

  const ratingBlock=()=>{
    if(!rv.length)return `<div class="dt-empty">${icon('star',26)}<div><b>Hali sharhlar yo'q</b><small>Bronni yakunlagach, birinchi bo'lib sharh qoldiring</small></div></div>`;
    const cnt=[5,4,3,2,1].map(n=>rv.filter(r=>Math.round(r.rating)===n).length),mx=Math.max(1,...cnt);
    return `<div class="dt-rsum"><div class="dt-big"><b>${(b.rating||0).toFixed(1)}</b>${stars(b.rating)}<small><span>${rc}</span> <span>ta sharh</span></small></div>
      <div class="dt-bars">${cnt.map((c,i)=>`<div><span>${5-i}</span><i><u style="--w:${Math.round(c/mx*100)}%;--d:${i*70}ms"></u></i></div>`).join('')}</div></div>`+
      `<div class="dt-rvs">${rv.map(r=>`<article class="dt-rv"><div class="dt-rv-h"><span class="dt-av" style="--h:${hmHue(r.client_name||'M')}">${esc((r.client_name||'M').trim()[0]||'M')}</span><div class="grow"><b>${esc(r.client_name||'Mijoz')}</b><small>${dtDate(r.created_at)}</small></div>${stars(r.rating)}</div>${r.text?`<p>${esc(r.text)}</p>`:''}${r.reply?`<div class="dt-reply"><span class="dt-reply-ic">${icon('pole',16)}</span><div><b>Barber javobi</b><p>${esc(r.reply)}</p></div></div>`:''}</article>`).join('')}</div>`;
  };

  const svcHTML=svcs.length
    ?svcs.map((s,i)=>`<div class="dt-svc rise ${sel.has(s.id)?'sel':''}" style="--i:${Math.min(i,8)}" data-id="${s.id}" role="checkbox" aria-checked="${sel.has(s.id)}" tabindex="0"><span class="dt-ck">${icon('check',17)}</span><div class="dt-svc-in"><b>${esc(s.name)}</b><span class="dt-min">${icon('clock',13)}<span>${s.minutes}</span> <span>daq</span></span></div><div class="dt-svc-pr">${hmMoney(s.price)}</div></div>`).join('')
    :`<div class="dt-empty dt-nosvc">${icon('scissors',26)}<div><b>Xizmatlar hali qo'shilmagan</b><small>Barber narxlarni qo'shgach, bron qilish mumkin bo'ladi</small></div></div>`;

  const body=`<div class="dt ${mem?'dt-still':''}">
    <div class="dt-hero" id="dthero"><div class="dt-hmask"><div class="dt-himg" id="dthimg" ${hmBg(b)}></div>${hmIni(b)}<div class="dt-hscrim"></div></div>
      <div class="dt-hb" id="dthb"><span class="badge ${b.open_now?'open':'closed'}">${b.open_now?'Ochiq':'Yopiq'}</span>${b.promoted?`<span class="hm-top">${icon('crown-fill',13)}<span>TOP</span></span>`:''}</div></div>

    <section class="dt-sheet rise" style="--i:0">
      <h1 class="dt-name"><span>${esc(b.name)}</span>${b.verified?hmVer(26):''}</h1>
      ${b.shop?`<div class="dt-shop">${esc(b.shop)}</div>`:''}
      ${b.address?`<div class="dt-addr">${icon('pin',15)}<span>${esc(b.address)}</span></div>`:''}
      <div class="dt-stats">
        <div class="dt-stat"><span class="dt-si">${icon('star-fill',17)}</span><b id="dtrate" data-v="${b.rating||0}">${rc?(b.rating||0).toFixed(1):'—'}</b><small>Reyting</small></div>
        <div class="dt-stat"><span class="dt-si">${icon('message',17)}</span><b id="dtrc" data-v="${rc}">${rc}</b><small>Sharhlar</small></div>
        <div class="dt-stat"><span class="dt-si">${icon('clock',17)}</span>${dtHrsHTML(b.work_start,b.work_end)}<small>Ish soati</small></div>
        ${km!=null?`<div class="dt-stat"><span class="dt-si">${icon('navigation',17)}</span><b class="${hmDistLen(km)>6?'sm':''}">${hmDistT(km)}</b><small>Masofa</small></div>`
          :`<div class="dt-stat"><span class="dt-si ${b.open_now?'ok':''}">${icon('bolt',17)}</span><b class="${b.open_now?'ok':'no'}">${b.open_now?'Ochiq':'Yopiq'}</b><small>Holat</small></div>`}
      </div>
      <div class="dt-acts">
        ${route?`<a class="dt-act" href="${route}" target="_blank" rel="noopener" onclick="openLink(event,this.href)"><span class="dt-ai">${icon('navigation',22)}</span><span>Yo'nalish</span></a>`:`<span class="dt-act off"><span class="dt-ai">${icon('navigation',22)}</span><span>Yo'nalish</span></span>`}
        ${phone?`<a class="dt-act" href="tel:${esc(phone)}"><span class="dt-ai">${icon('phone',22)}</span><span>Qo'ng'iroq</span></a>`:`<span class="dt-act off"><span class="dt-ai">${icon('phone',22)}</span><span>Qo'ng'iroq</span></span>`}
        <button class="dt-act" id="sh"><span class="dt-ai">${icon('share',22)}</span><span>Ulashish</span></button>
        <button class="dt-act" id="fv"><span class="dt-ai ${S.favs.has(b.id)?'on':''}" id="fvi">${favIc()}</span><span>Sevimli</span></button>
      </div>
    </section>

    ${disc?`<div class="dt-deal rise" style="--i:1"><span class="dt-deal-ic">${icon('gift',24)}</span><div class="grow"><b>Birinchi tashrifga</b><small>Birinchi bronda avtomatik hisoblanadi</small></div><span class="dt-deal-pct">−${disc}%</span></div>`:''}

    ${b.bio?`<div class="dt-bio rise" style="--i:2"><div class="dt-bio-h">${icon('user',16)}<span>Barber haqida</span></div><p id="dtbio" class="clamp">${esc(b.bio)}</p><button class="dt-more" id="dtmore"><span>Ko'proq</span></button></div>`:''}

    <div class="hm-sh" id="dtsvc"><span class="hm-sh-ic">${icon('scissors',16)}</span><h2>Xizmatlar</h2><span class="hm-count">${svcs.length}</span></div>
    ${svcs.length?'<div class="dt-hint">Bir nechta xizmatni tanlash mumkin</div>':''}
    <div class="dt-svcs" id="dtsvcs">${svcHTML}</div>

    ${b.gallery&&b.gallery.length?`<div class="hm-sh"><span class="hm-sh-ic">${icon('image',16)}</span><h2>Ish namunalari</h2><span class="hm-count">${b.gallery.length}</span></div><div class="gal dt-gal">${b.gallery.map(u=>`<img loading="lazy" alt="" src="${esc(u)}" onclick="dtView(this.src)">`).join('')}</div>`:''}

    ${b.lat!=null&&b.lng!=null?`<div class="hm-sh"><span class="hm-sh-ic">${icon('map',16)}</span><h2>Manzil</h2></div>
    <div class="dt-map"><div id="dmap"></div></div>`:`<div class="hm-sh"><span class="hm-sh-ic">${icon('map',16)}</span><h2>Manzil</h2></div>`}
    <div class="dt-loc">${b.address?`<div class="dt-loc-a">${icon('pin',16)}<span>${esc(b.address)}</span></div>`:''}<div class="dt-days-h">Ish kunlari</div><div class="dt-days">${days.split('').slice(0,7).map((c,i)=>`<span class="dt-day ${c==='1'?'on':''}">${DAYS[i]}</span>`).join('')}</div></div>

    <div class="hm-sh"><span class="hm-sh-ic">${icon('message',16)}</span><h2>Sharhlar</h2>${rc?`<span class="hm-count">${rc}</span>`:''}</div>
    <div class="dt-rvbox">${ratingBlock()}</div>

    <div class="dt-rp"><button id="rp">${icon('flag',15)}<span>Shikoyat qilish</span></button></div>
    <div class="dt-spacer" aria-hidden="true"></div>

    <div class="sticky dt-cta" id="dtcta"><div class="dt-panel">
      <div class="dt-chip-row ${disc&&sel.size?'on':''}" id="dtchiprow" aria-hidden="true"><div class="dt-chip-clip">${disc?`<div class="dt-chip" id="dtchip"><span class="dt-chip-ic">${icon('percent',14)}</span><span class="dt-chip-t"><span>Birinchi tashrifga</span> <b>−${disc}%</b></span><span class="dt-chip-s"><span>Tejaysiz</span> <b id="dtsave"></b></span></div>`:''}</div></div>
      <div class="dt-cta-in">
        <div class="dt-tot"><small id="dtsm"></small><div id="dttot"></div></div>
        <button class="btn" id="go" disabled><span>Xizmatni tanlang</span></button>
      </div>
    </div></div>
  </div>`;

  const pg=app.querySelector('.page');if(!pg)return;
  pg.innerHTML=dtTop(b.name,`<button class="dt-btn" id="sht" aria-label="Ulashish">${icon('share',21)}</button><button class="dt-btn ${S.favs.has(b.id)?'on':''}" id="fvt" aria-label="Sevimli">${favIc()}</button>`)+body;
  window.scrollTo(0,mem?mem.y:0);

  /* ---- pastki panel balandligi → kontent ostidagi bo'sh joy (katta shrift / chegirma qatorida ham oxirgi qator yopilmaydi) ---- */
  const cta=$('#dtcta'),root=pg.querySelector('.dt');
  if(window.ResizeObserver&&cta&&root){const ro=new ResizeObserver(()=>{if(!document.body.contains(cta)){ro.disconnect();return}root.style.setProperty('--cta-h',cta.offsetHeight+'px')});ro.observe(cta)}

  /* ---- xizmatlarni tanlash (joyida yangilanadi, sahifa qayta chizilmaydi) ---- */
  let shown=0;
  const fmtN=n=>hmNum(Math.round(n));
  const tween=(to)=>{
    const el=$('#dtn');if(!el)return;
    if(hmReduce()){shown=to;el.textContent=fmtN(to);return}
    const from=shown,t0=performance.now();shown=to;
    const f=t=>{const p=Math.min(1,(t-t0)/380),e=1-Math.pow(1-p,3);el.textContent=fmtN(from+(to-from)*e);if(p<1&&document.body.contains(el)&&shown===to)requestAnimationFrame(f);else if(shown===to)el.textContent=fmtN(to)};
    requestAnimationFrame(f);
  };
  function upd(){
    const tot=svcs.filter(s=>sel.has(s.id)),sum=tot.reduce((a,s)=>a+s.price,0),min=tot.reduce((a,s)=>a+s.minutes,0),fin=money2(sum);
    document.querySelectorAll('.dt-svc').forEach(e=>{const on=sel.has(+e.dataset.id);e.classList.toggle('sel',on);e.setAttribute('aria-checked',on)});
    $('#dtsm').innerHTML=sel.size?`<span>${sel.size}</span> <span>ta xizmat</span> · <span>${min}</span> <span>daq</span>`:(svcs.length?"<span>Boshlang'ich narx</span>":'<span>Xizmat tanlanmagan</span>');
    if(!$('#dtn'))$('#dttot').innerHTML=`<b class="hm-num" id="dtn">0</b> <small>so'm</small>`;
    const row=$('#dtchiprow');if(row){const on=!!(sel.size&&disc);row.classList.toggle('on',on);row.setAttribute('aria-hidden',!on);if($('#dtsave'))$('#dtsave').innerHTML=`<span>${fmtN(sum-fin)}</span> <span>so'm</span>`}
    tween(sel.size?fin:minPrice);
    const go=$('#go');go.disabled=!sel.size||mine;
    go.innerHTML=mine?'<span>Bu sizning profilingiz</span>':sel.size?`<span>Davom etish</span>${icon('arrow-right',19)}`:'<span>Xizmatni tanlang</span>';
    $('.dt-cta').classList.toggle('on',!!sel.size);
  }
  const svBox=$('#dtsvcs');
  const toggle=i=>{haptic();sel.has(i)?sel.delete(i):sel.add(i);upd()};
  svBox.onclick=e=>{const r=e.target.closest('.dt-svc');if(r)toggle(+r.dataset.id)};
  svBox.onkeydown=ev=>{if(ev.key===' '||ev.key==='Enter'){const r=ev.target.closest&&ev.target.closest('.dt-svc');if(r){ev.preventDefault();toggle(+r.dataset.id)}}};
  upd();

  $('#go').onclick=()=>{if(!sel.size||mine)return;dtMem={id:b.id,sel:[...sel],y:window.scrollY||0};dtMemWatch();push(()=>Booking(b,[...sel]))};
  if(b.lat!=null&&b.lng!=null)initMini('dmap',b);

  /* ---- sevimli / ulashish / shikoyat (mavjud xatti-harakat saqlangan) ---- */
  const sync=()=>{const on=S.favs.has(b.id),a=$('#fvi'),t=$('#fvt');if(a){a.innerHTML=favIc();a.classList.toggle('on',on)}if(t){t.innerHTML=favIc();t.classList.toggle('on',on)}};
  const toggleFav=async src=>{await fav(b.id,src);sync()};
  $('#fv').onclick=()=>toggleFav($('#fvi'));
  $('#fvt').onclick=()=>toggleFav($('#fvt'));
  const share=()=>{haptic();const u='https://t.me/share/url?url='+encodeURIComponent(shareLink(b.id))+'&text='+encodeURIComponent(b.name+' — onlayn bron');tg?tg.openTelegramLink(u):window.open(u)};
  $('#sh').onclick=share;$('#sht').onclick=share;
  $('#rp').onclick=()=>dtReport(b);
  /* bio: "Ko'proq" faqat matn haqiqatan kesilganda ko'rinadi */
  const bio=$('#dtbio'),more=$('#dtmore');
  if(bio&&more){
    if(bio.scrollHeight<=bio.clientHeight+1){more.remove();bio.classList.remove('clamp')}
    else more.onclick=()=>{const c=bio.classList.toggle('clamp');more.firstChild.textContent=c?"Ko'proq":'Kamroq'};
  }

  /* ---- reyting raqamlari (countUp) ---- */
  if(rc&&!hmReduce()){countUp($('#dtrate'),b.rating||0,900,v=>v.toFixed(1));countUp($('#dtrc'),rc,900)}

  /* ---- parallax + yuqori panel ---- */
  const img=$('#dthimg'),hb=$('#dthb'),top=$('#dttop'),hero=$('#dthero'),still=hmReduce();let tick=false;
  const onScroll=()=>{
    if(!document.body.contains(img)){window.removeEventListener('scroll',onScroll);return}
    if(tick)return;tick=true;
    requestAnimationFrame(()=>{tick=false;const y=window.scrollY||0,h=hero.offsetHeight;
      if(!still){img.style.transform=`translate3d(0,${Math.min(Math.max(0,y)*.36,130)}px,0) scale(${1+Math.max(0,-y)/520})`;hb.style.opacity=Math.max(0,1-y/180)}
      top.classList.toggle('solid',y>h-130)});
  };
  window.addEventListener('scroll',onScroll,{passive:true});
  onScroll();
}

/* Galereya: to'liq ekran ko'rish (oldingi/keyingi, surish, Esc) */
function dtView(u){
  const list=[...document.querySelectorAll('.dt-gal img')].map(i=>i.src);let i=Math.max(0,list.indexOf(u));
  const o=document.createElement('div');o.className='dt-lb';o.setAttribute('role','dialog');
  const n=list.length>1;
  o.innerHTML=`<img alt="" src="${esc(list[i]||u)}"><button class="dt-lb-x" aria-label="Yopish">${icon('x',22)}</button>${n?`<button class="dt-lb-n prev" aria-label="Oldingi">${icon('chevron-left',26)}</button><button class="dt-lb-n next" aria-label="Keyingi">${icon('chevron-right',26)}</button><div class="dt-lb-c"></div>`:''}`;
  const im=o.querySelector('img'),cnt=o.querySelector('.dt-lb-c');
  const show=d=>{i=(i+d+list.length)%list.length;im.style.animation='none';void im.offsetWidth;im.style.animation='';im.src=list[i];if(cnt)cnt.textContent=(i+1)+' / '+list.length;haptic()};
  if(cnt)cnt.textContent=(i+1)+' / '+list.length;
  const close=()=>{document.removeEventListener('keydown',key);o.classList.add('out');setTimeout(()=>o.remove(),240)};
  const key=e=>{if(e.key==='Escape')close();else if(n&&e.key==='ArrowRight')show(1);else if(n&&e.key==='ArrowLeft')show(-1)};
  o.onclick=e=>{if(e.target.closest('.dt-lb-n')){e.stopPropagation();show(e.target.closest('.prev')?-1:1);return}close()};
  let x0=null;
  o.addEventListener('touchstart',e=>{x0=e.touches[0].clientX},{passive:true});
  o.addEventListener('touchend',e=>{if(x0==null||!n)return;const dx=e.changedTouches[0].clientX-x0;x0=null;if(Math.abs(dx)>50){e.preventDefault();show(dx<0?1:-1)}});
  document.addEventListener('keydown',key);
  document.body.appendChild(o);haptic();
}

/* Shikoyat: pastki oyna (prompt() Telegram ichida ishonchsiz) */
function dtReport(b){
  const o=document.createElement('div');o.className='ovl dt-ovl';
  o.innerHTML=`<div><div class="grab"></div><div class="dt-rp-h"><span class="hm-sh-ic dt-rp-ic">${icon('flag',16)}</span><h3>Shikoyat sababi</h3></div>
    <textarea id="rpt" rows="4" maxlength="300" placeholder="Shikoyat sababini yozing…"></textarea>
    <button class="btn" id="rps">Yuborish</button><button class="btn sec" id="rpc" style="margin-top:10px">Bekor qilish</button></div>`;
  const close=()=>{o.style.transition='opacity .25s';o.style.opacity=0;setTimeout(()=>o.remove(),250)};
  o.onclick=e=>{if(e.target===o)close()};
  document.body.appendChild(o);
  $('#rpc').onclick=close;
  $('#rps').onclick=async()=>{
    const reason=$('#rpt').value.trim();if(!reason){toast('Sababini yozing','err');return}
    const btn=$('#rps');btn.disabled=true;
    try{await api('/report',{barber:b.id,reason});close();toast('Shikoyat yuborildi, rahmat')}
    catch(x){btn.disabled=false;toast(hmErr(x),'err')}
  };
  setTimeout(()=>{const t=$('#rpt');t&&t.focus()},300);
}
