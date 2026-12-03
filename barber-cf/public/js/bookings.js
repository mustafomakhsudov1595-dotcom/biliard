/* =====================================================================
   BRONLARIM — "Obsidian & Gold". Prefiks: `mb-` (bk- prefiksi Agent A ning booking.js/css ida band).
   Bookings(seg) · cancelB(id) · rate(id). Barcha API chaqiruvlari avvalgidek.
   Vaqt hisobi (Bugun/Ertaga/N kun/hisoblagich) — Asia/Tashkent (UTC+5, qat'iy), qurilma vaqt mintaqasidan mustaqil.
   Umumiy yordamchilar (top.js / profile.js ham ishlatadi): mbPh, mbIni, mbT, mbMsg, mbSheet, mbConfirm, mbCount.
   ===================================================================== */
Object.assign(ICONS,{
 'mb-check-circle':'<circle cx="12" cy="12" r="10"/><path d="m8 12.4 2.7 2.7L16 9.4"/>',
 'mb-user-x':'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="m17 8 5 5M22 8l-5 5"/>',
 'mb-resched':'<path d="M21 12V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h7"/><path d="M16 2v4M8 2v4M3 10h18"/><circle cx="18" cy="18" r="4"/><path d="M18 16.2V18l1.2 1.2"/>',
 'mb-repeat':'<path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14M7 22l-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>',
 'mb-ticket':'<path d="M3 8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4z"/><path d="M14 6v2M14 11v2M14 16v2"/>',
 'mb-wifi-off':'<path d="M2 8.8a15 15 0 0 1 4.2-2.6M22 8.8a15 15 0 0 0-8.6-3.7M5 12.9a10 10 0 0 1 3.5-2M19 12.9a10 10 0 0 0-3-2M8.5 16.4a5 5 0 0 1 7 0M12 20h.01M2 2l20 20"/>',
 /* yuzlar (kayfiyat) — emoji o'rniga SVG */
 'mb-f1':'<circle cx="12" cy="12" r="10"/><path d="M9 9.6h.01M15 9.6h.01M8.6 16.4c.9-1.3 2-1.9 3.4-1.9s2.5.6 3.4 1.9"/>',
 'mb-f2':'<circle cx="12" cy="12" r="10"/><path d="M9 9.6h.01M15 9.6h.01M8.8 15.4h6.4"/>',
 'mb-f3':'<circle cx="12" cy="12" r="10"/><path d="M9 9.6h.01M15 9.6h.01M8.6 14.2c.9 1.3 2 1.9 3.4 1.9s2.5-.6 3.4-1.9"/>',
 'mb-f4':'<circle cx="12" cy="12" r="10"/><path d="M9 9.6h.01M15 9.6h.01M7.8 13.4h8.4a4.2 4.2 0 0 1-8.4 0z"/>',
 'mb-f5':'<circle cx="12" cy="12" r="10"/><path d="M7.9 10.4c.4-1.1 1.6-1.1 2 0M14.1 10.4c.4-1.1 1.6-1.1 2 0M7.8 13.4h8.4a4.2 4.2 0 0 1-8.4 0z"/>'
});
Object.assign(RU,{
 'Mening jadvalim':'Моё расписание','Yangi bron':'Новая запись','Keyingi':'Следующая','daq':'мин','soat':'ч',
 "Yo'l":'Маршрут',"Bekor qilish":'Отменить',"Baho berish":'Оценить',"Qayta yozilish":'Записаться снова',"Ko'chirish":'Перенести',
 "so'm":'сум','Jami':'Итого','Yaqin atrofdagi barberni toping va qulay vaqtga yoziling':'Найдите барбера рядом и запишитесь на удобное время',
 'Barber topish':'Найти барбера','Xaritadan qidirish':'Искать на карте',"Bajarilgan va bekor qilingan bronlaringiz shu yerda saqlanadi":'Выполненные и отменённые записи хранятся здесь',
 'Bronlar yuklanmadi':'Не удалось загрузить записи','Qayta urinish':'Повторить',
 'Yulduzni bosing':'Нажмите на звезду','Yomon':'Плохо','Qoniqarli':'Нормально','Yaxshi':'Хорошо','Juda yaxshi':'Очень хорошо','Ajoyib!':'Великолепно!',
 'Rahmat!':'Спасибо!','Bahoyingiz qabul qilindi':'Ваша оценка принята','Bronni bekor qilasizmi?':'Отменить запись?','Bekor qilindi':'Отменено',
 'Yan':'янв','Fev':'фев','Mar':'мар','Apr':'апр','May':'май','Iyn':'июн','Iyl':'июл','Avg':'авг','Sen':'сен','Okt':'окт','Noy':'ноя','Dek':'дек',
 'Yak':'Вс','Dush':'Пн','Sesh':'Вт','Chor':'Ср','Pay':'Чт','Jum':'Пт','Shan':'Сб','Bugun':'Сегодня','Ertaga':'Завтра',
 'Xizmatni baholang':'Оцените услугу','Yuborish':'Отправить','Fikringiz boshqa mijozlarga yordam beradi':'Ваш отзыв поможет другим клиентам',
 'Hozir':'Сейчас',"Vaqti o'tdi":'Время прошло',"Fikringiz (ixtiyoriy)":'Ваш отзыв (необязательно)',
 "Barber xabardor qilinadi va vaqt bo'shatiladi":'Барбер получит уведомление, время освободится',"Ha, bekor qilish":'Да, отменить',"Yo'q, qoldirish":'Нет, оставить',
 "Allaqachon baho bergansiz":'Вы уже оставили оценку',"Internet aloqasi yo'q":'Нет подключения к интернету','Xatolik':'Ошибка','Server xatosi':'Ошибка сервера',
 'Bron topilmadi':'Запись не найдена',"Faqat yakunlangan bronga sharh yoziladi":'Отзыв можно оставить только после завершённой записи','Baho 1-5':'Оценка от 1 до 5','Tasdiqlang':'Подтвердите',
 'Yopish':'Закрыть'
});

const MB_M=['Yan','Fev','Mar','Apr','May','Iyn','Iyl','Avg','Sen','Okt','Noy','Dek'];
const MB_MOOD=[null,['mb-f1','Yomon','#ff6b61','rgba(255,107,97,.2)'],['mb-f2','Qoniqarli','#ff9f43','rgba(255,159,67,.2)'],['mb-f3','Yaxshi','#ffbf3a','rgba(255,191,58,.2)'],['mb-f4','Juda yaxshi','#ffd45e','rgba(255,212,94,.22)'],['mb-f5','Ajoyib!','#ffe9a8','rgba(255,233,168,.26)']];
const mbAct=k=>k.status==='pending'||k.status==='confirmed';
const mbNum=n=>Number(n).toLocaleString('ru-RU').replace(/\s/g,' ');
/* til: atribut matnlari (aria-label) MutationObserver orqali tarjima qilinmaydi — qo'lda */
const mbT=s=>(typeof LANG!=='undefined'&&LANG==='ru'&&RU[s])||s;
/* xato matni: tarmoq xatolari tushunarli bo'lsin */
const mbMsg=e=>{const m=String((e&&e.message)||'').trim(),r=/failed to fetch|networkerror|load failed|network request|aborted/i.test(m)?"Internet aloqasi yo'q":(m||'Xatolik');return typeof trErr==='function'?trErr(r):r};
const mbOff=m=>m==="Internet aloqasi yo'q"||m===mbT("Internet aloqasi yo'q");
const mbRu=()=>typeof LANG!=='undefined'&&LANG==='ru';
/* rus tilida ko'plik: [1, 2-4, 5+] */
const mbPl=(n,a)=>{n=Math.abs(n)%100;const m=n%10;return n>10&&n<20?a[2]:m>1&&m<5?a[1]:m===1?a[0]:a[2]};
/* surrogat juftlarni (emoji) buzmay birinchi harf */
const mbIni=b=>{const s=String((b&&(b.barber_name||b.name))||'?').trim(),c=Array.from(s)[0]||'?';return esc(c.toUpperCase())};
/* foto: faqat CSS o'zgaruvchi (pseudo-element ustida) — rasm yuklanmasa bosh harf ko'rinib turadi */
const mbPh=b=>b&&b.photo?`style="--ph:url('${String(b.photo).replace(/['"()\\\s<>]/g,c=>'%'+c.charCodeAt(0).toString(16).toUpperCase())}')"`:'';
/* raqam animatsiyasi: harakatni kamaytirish rejimida to'g'ridan-to'g'ri qiymat */
const mbCount=(el,to,ms,fmt)=>{if(!el)return;const f=fmt||(v=>Math.round(v).toLocaleString('ru-RU'));
  let rm=false;try{rm=matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){}
  if(rm||!(to>0)){el.textContent=f(to);return}el.textContent=f(0);countUp(el,to,ms,fmt)};

/* ---------- Asia/Tashkent (UTC+5, DST yo'q) ---------- */
const MB_P2=n=>String(n).padStart(2,'0');
function mbNow(){const d=new Date(Date.now()+5*3600e3);return{day:Math.floor(d.getTime()/864e5),min:d.getUTCHours()*60+d.getUTCMinutes(),date:`${d.getUTCFullYear()}-${MB_P2(d.getUTCMonth()+1)}-${MB_P2(d.getUTCDate())}`}}
const mbDayN=iso=>{const m=/^(\d{4})-(\d{2})-(\d{2})/.exec(iso||'');return m?Date.UTC(+m[1],+m[2]-1,+m[3])/864e5:NaN};
const mbStart=k=>{if(k.start!=null&&isFinite(+k.start))return +k.start;const m=/^(\d{1,2}):(\d{2})/.exec(k.time||'');return m?+m[1]*60+ +m[2]:0};
/* faza: days(N>1 kun) · tom · today(m daqiqadan keyin) · now · late(bugun, vaqti o'tgan) · past (sana o'tgan) */
function mbPhase(k){
  const n=mbNow(),dd=mbDayN(k.date)-n.day;if(!isFinite(dd))return{t:'past'};
  if(dd>1)return{t:'days',n:dd};if(dd===1)return{t:'tom'};
  if(dd<0)return{t:'past'};
  const st=mbStart(k),en=st+(+k.minutes||30);
  if(n.min<st)return{t:'today',m:st-n.min};if(n.min<en)return{t:'now'};return{t:'late'};
}
/* kelgusi = faol holat va sana o'tib ketmagan; sanasi o'tgan, lekin barber yakunlamagan bronlar — Tarixga */
const mbUp=k=>mbAct(k)&&mbPhase(k).t!=='past';
function mbRel(k){
  const p=mbPhase(k);
  if(p.t==='days')return[`d${p.n}`,mbRu()?`<span class="mb-rel"><span>через</span> <b>${p.n}</b> <span>${mbPl(p.n,['день','дня','дней'])}</span></span>`:`<span class="mb-rel"><b>${p.n}</b> <span>kun qoldi</span></span>`];
  if(p.t==='tom')return['tom',`<span class="mb-rel soon"><span>Ertaga</span></span>`];
  if(p.t==='today'){const h=Math.floor(p.m/60),m=p.m%60,ru=mbRu(),cd=(ru?'<span>через</span> ':'')+(h?`<b>${h}</b> <span>${ru?'ч':'soat'}</span> `:'')+((m||!h)?`<b>${m||1}</b> <span>${ru?'мин':'daq'}</span>`:'');
    return[`t${p.m}`,`<span class="mb-rel today"><i></i>${cd}</span>`]}
  if(p.t==='now')return['now',`<span class="mb-rel live"><i></i><span>Hozir</span></span>`];
  return['late',`<span class="mb-rel late"><span>Vaqti o'tdi</span></span>`];
}

/* ---------- Skeleton / bo'sh / xato ---------- */
const mbSkel=()=>[0,1].map(i=>`<div class="mb-sk" style="--i:${i}"><div class="mb-sk-a"><i class="mb-sk-pill"></i><div class="mb-sk-r"><i class="mb-sk-av"></i><div class="mb-sk-l"><i></i><i></i></div></div></div><div class="mb-sk-b"><i class="mb-sk-d"></i><div class="mb-sk-l"><i></i><i></i></div></div></div>`).join('');
function mbEmpty(seg){
  const up=seg==='up';
  return `<div class="mb-empty rise"><div class="mb-ill"><i class="mb-ill-g"></i><div class="mb-ill-t"><span class="mb-ill-ic">${icon(up?'mb-ticket':'calendar-check',34)}</span><i class="mb-ill-l"></i><i class="mb-ill-l s"></i></div><span class="mb-ill-s a">${icon('sparkles',18)}</span><span class="mb-ill-s b">${icon('star-fill',12)}</span><span class="mb-ill-s c">${icon('scissors',16)}</span></div>
  <h3>${up?"Kelgusi bronlar yo'q":"Tarix bo'sh"}</h3>
  <p>${up?'Yaqin atrofdagi barberni toping va qulay vaqtga yoziling':"Bajarilgan va bekor qilingan bronlaringiz shu yerda saqlanadi"}</p>
  <div class="mb-ecta"><button class="btn" onclick="go('home')">${icon('search',18)}<span>Barber topish</span></button>${up?`<button class="btn sec" onclick="go('map')">${icon('map',18)}<span>Xaritadan qidirish</span></button>`:''}</div></div>`;
}
const mbError=m=>{const off=mbOff(m);return `<div class="mb-empty err rise"><div class="mb-ill"><i class="mb-ill-g"></i><div class="mb-ill-t"><span class="mb-ill-ic">${icon(off?'mb-wifi-off':'info',34)}</span><i class="mb-ill-l"></i><i class="mb-ill-l s"></i></div></div><h3>Bronlar yuklanmadi</h3><p>${esc(m||'Xatolik')}</p><div class="mb-ecta"><button class="btn sec" onclick="Bookings(S.seg,true)">${icon('refresh',18)}<span>Qayta urinish</span></button></div></div>`};

/* ---------- Chipta (ticket) kartasi ---------- */
function mbCard(k,i,next){
  const act=mbUp(k),st=k.status,dn=mbDayN(k.date),dt=new Date(dn*864e5),d=dt.getUTCDate(),mo=dt.getUTCMonth()+1;
  const svc=(k.services||'').split(', ').filter(Boolean);
  const chips=svc.slice(0,2).map(s=>`<span class="mb-chip">${icon('scissors',12)}<em>${esc(s)}</em></span>`).join('')+(svc.length>2?`<span class="mb-chip more">+${svc.length-2}</span>`:'');
  const dur=k.minutes?`<span class="mb-dur"><b>${+k.minutes}</b> <span>daq</span></span>`:'';
  const pill={pending:'clock',confirmed:'mb-check-circle',done:'check',cancelled:'x',noshow:'mb-user-x'}[st]||'info';
  let rel='',rk='';
  if(mbAct(k)){[rk,rel]=mbRel(k)}
  else if(k.rating)rel=`<span class="mb-rel rated">${stars(k.rating)}<b>${+k.rating}</b></span>`;
  const rs=JSON.stringify({id:k.id,barber_id:k.barber_id,minutes:k.minutes,date:k.date,time:k.time});
  const loc=k.shop||k.address||'',lat=+k.lat,lng=+k.lng,hasLoc=isFinite(lat)&&isFinite(lng)&&(lat||lng);
  let acts='',kind='';
  if(act){kind='three';acts=`${hasLoc?`<a class="mb-a" href="https://www.google.com/maps/search/?api=1&query=${lat},${lng}" onclick="openLink(event,this.href)">${icon('navigation',19)}<span>Yo'l</span></a>`:`<span class="mb-a off">${icon('navigation',19)}<span>Yo'l</span></span>`}<button class="mb-a" onclick='push(()=>ReschedP(${rs}))'>${icon('mb-resched',19)}<span>Ko'chirish</span></button><button class="mb-a danger" onclick="cancelB(${k.id})">${icon('x',19)}<span>Bekor qilish</span></button>`}
  else{kind='two';acts=`${st==='done'&&!k.rating?`<button class="mb-b gold" onclick="rate(${k.id})">${icon('star-fill',17)}<span>Baho berish</span></button>`:''}<button class="mb-b" onclick="push(()=>Detail(${k.barber_id}))">${icon('mb-repeat',17)}<span>Qayta yozilish</span></button>`}
  const ph0=!act?'':mbPhase(k).t;
  return `<div class="mb-tw st-${st} rise" style="--i:${Math.min(i,8)}" data-id="${k.id}"><article class="mb-t ${acts?'has-acts':''}">
    <div class="mb-main"><div class="mb-strip"><span class="mb-pill">${icon(pill,14)}<span>${esc(ST[st]||st)}</span></span>${next?`<span class="mb-next">${icon('sparkles',13)}<span>Keyingi</span></span>`:`<span class="mb-id">#${k.id}</span>`}</div>
      <div class="mb-who" role="button" tabindex="0" onclick="push(()=>Detail(${k.barber_id}))" onkeydown="if(event.key==='Enter')this.click()"><div class="mb-av" ${mbPh(k)}><span class="mb-in">${mbIni(k)}</span></div><div class="mb-nm"><b>${esc(k.barber_name)}</b>${loc?`<span>${icon('pin',13)}<em>${esc(loc)}</em></span>`:''}</div><span class="mb-go">${icon('chevron-right',18)}</span></div>
      <div class="mb-chips">${chips}</div></div>
    <i class="mb-perf"></i>
    <div class="mb-stub"><div class="mb-date ${ph0==='today'||ph0==='now'?'is-today':''}"><small>${DAYL[dt.getUTCDay()]}</small><b>${d}</b><small>${MB_M[mo-1]}</small></div>
      <div class="mb-when"><div class="mb-time">${icon('clock',18)}<b>${esc(k.time)}</b></div><div class="mb-sub" ${rk?`data-rk="${rk}"`:''}>${rel}${dur&&!k.rating&&!/^(t|now)/.test(rk)?dur:''}</div></div>
      <div class="mb-price"><small>Jami</small><b>${mbNum(k.total)}</b><span>so'm</span></div></div>
    ${acts?`<div class="mb-acts ${kind}">${acts}</div>`:''}</article></div>`;
}

/* ---------- Ekran ---------- */
const mbShell=seg=>`<div class="mb"><div class="mb-head"><div><span class="eyebrow">Mening jadvalim</span><h1>Bronlarim</h1></div><button class="mb-add" onclick="go('home')" aria-label="${esc(mbT('Yangi bron'))}">${icon('plus',22)}</button></div>
  <div class="mb-seg" style="--i:${seg==='past'?1:0}"><i class="mb-ind"></i><button class="${seg==='up'?'on':''}" data-s="up" onclick="Bookings('up')">${icon('calendar-check',18)}<span>Kelgusi</span><em></em></button><button class="${seg==='past'?'on':''}" data-s="past" onclick="Bookings('past')">${icon('clock',18)}<span>Tarix</span><em></em></button></div>
  <div class="mb-list" id="mb-list">${mbSkel()}</div></div>`;
const mbSig=r=>JSON.stringify((r||[]).map(x=>[x.id,x.status,x.date,x.time,x.rating]));

function mbRender(seg,dir,still){
  const root=app.querySelector('.mb'),list=$('#mb-list');if(!root||!list)return;
  const all=S._mbRows||[],ups=all.filter(mbUp).sort((a,b)=>(a.date+a.time<b.date+b.time?-1:a.date+a.time>b.date+b.time?1:a.id-b.id)),past=all.filter(k=>!mbUp(k));
  const set=(s,n)=>{const e=root.querySelector(`.mb-seg [data-s="${s}"] em`);if(e&&e.textContent!==String(n||'')){e.textContent=n||'';e.classList.remove('pop');void e.offsetWidth;e.classList.add('pop')}};
  set('up',ups.length);set('past',past.length);
  const rows=seg==='up'?ups:past;
  list.className='mb-list'+(still?' still':'');list.style.setProperty('--dx',(dir||0)*28+'px');
  list.innerHTML=rows.length?rows.map((k,i)=>mbCard(k,i,seg==='up'&&i===0&&rows.length>1)).join(''):mbEmpty(seg);
}
async function Bookings(seg,fresh){
  const given=seg!=null,want=S._mbWant;S._mbWant=null;
  seg=seg||want||'up';          // tab orqali kirish (yoki bron yaratilgandan keyin) — doim "Kelgusi"
  if(!given)fresh=true;
  const prev=S.seg;S.seg=seg;const tok=S._mbTok=(S._mbTok||0)+1;
  const root=app.querySelector('.mb'),inplace=!!root&&S.tab==='bookings'&&!S.stack.length;
  let dir=0,still=false;
  if(inplace){
    dir=seg===prev?0:seg==='past'?1:-1;
    const sg=root.querySelector('.mb-seg');sg.style.setProperty('--i',seg==='past'?1:0);
    sg.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.s===seg));
    still=!!fresh&&seg===prev;
  }else{setPage(mbShell(seg));fresh=true}
  if(!S._mbRows||fresh||Date.now()-(S._mbAt||0)>30000){
    if(inplace&&!still&&!S._mbRows)$('#mb-list').innerHTML=mbSkel();
    try{const r=await api('/my/bookings');if(tok!==S._mbTok)return;S._mbRows=Array.isArray(r)?r:[];S._mbAt=Date.now();S._mbSig=mbSig(S._mbRows)}
    catch(e){if(tok!==S._mbTok)return;const l=$('#mb-list');if(l)l.innerHTML=mbError(mbMsg(e));return}
  }
  if(tok!==S._mbTok||!app.querySelector('.mb'))return;
  mbRender(seg,dir,still);
}
/* jimgina yangilash: ilovaga qaytganda (barber tasdiqlagan bo'lishi mumkin) — faqat o'zgargan bo'lsa qayta chizadi */
async function mbSilent(){
  if(S.tab!=='bookings'||S.stack.length||S._mbBusy||!app.querySelector('.mb .mb-tw,.mb .mb-empty'))return;
  if(Date.now()-(S._mbAt||0)<15000)return;
  const tok=S._mbTok;
  try{const r=await api('/my/bookings');if(tok!==S._mbTok||!app.querySelector('.mb')||!Array.isArray(r))return;S._mbAt=Date.now();
    const sg=mbSig(r);if(sg!==S._mbSig){S._mbRows=r;S._mbSig=sg;const y=scrollY;mbRender(S.seg,0,true);scrollTo(0,y)}}catch(e){}
}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')mbSilent()});
/* hisoblagich: har 30 soniyada "Bugun · 2 soat 15 daq qoldi" matnini yangilaydi */
function mbTick(){
  const rows=S._mbRows;if(!rows||!app.querySelector('.mb-list'))return;
  app.querySelectorAll('.mb-tw[data-id]').forEach(el=>{const k=rows.find(x=>x.id===+el.dataset.id),box=el.querySelector('.mb-sub[data-rk]');
    if(!k||!box||!mbAct(k))return;
    if(S.seg==='up'&&mbPhase(k).t==='past'){mbRender(S.seg,0,true);return}   // yarim tundan keyin: Kelgusi → Tarix
    const[rk,html]=mbRel(k);if(box.dataset.rk===rk)return;
    const old=box.querySelector('.mb-rel');if(old){old.outerHTML=html;box.dataset.rk=rk}});
}
setInterval(mbTick,30000);

/* ---------- Bottom sheet (umumiy): tortib yopish, Escape, scroll-lock ---------- */
function mbClose(o,res){if(!o||o._c)return;o._c=1;o.classList.add('out');document.body.style.overflow=o._ov||'';document.removeEventListener('keydown',o._kd);setTimeout(()=>o.remove(),300);if(o._done)o._done(res)}
function mbSheet(inner,{cls='',label='',onDone}={}){
  const o=document.createElement('div');o.className='mb-ovl';o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');if(label)o.setAttribute('aria-label',label);o._ov=document.body.style.overflow;o._done=onDone;
  o.innerHTML=`<div class="mb-sheet ${cls}"><div class="mb-gz"><div class="grab"></div></div>${inner}</div>`;
  o.addEventListener('pointerdown',e=>{o._dn=e.target===o});
  o.addEventListener('click',e=>{if(e.target===o&&o._dn)mbClose(o,false)});
  o._kd=e=>{if(e.key==='Escape')mbClose(o,false)};document.addEventListener('keydown',o._kd);
  document.body.style.overflow='hidden';document.body.appendChild(o);
  const sheet=o.querySelector('.mb-sheet'),gz=o.querySelector('.mb-gz');let y0=null,dy=0;
  gz.addEventListener('pointerdown',e=>{y0=e.clientY;dy=0;sheet.style.transition='none';try{gz.setPointerCapture(e.pointerId)}catch(_){}});
  gz.addEventListener('pointermove',e=>{if(y0==null)return;dy=Math.max(0,e.clientY-y0);sheet.style.transform=`translateY(${dy}px)`});
  const end=()=>{if(y0==null)return;y0=null;sheet.style.transition='transform .35s var(--ease)';if(dy>90)mbClose(o,false);else sheet.style.transform=''};
  gz.addEventListener('pointerup',end);gz.addEventListener('pointercancel',end);
  return{o,sheet};
}
/* tasdiqlash varag'i: Promise<boolean>. Xavfsiz tugma (oltin) birinchi, xavfli (qizil) ikkinchi. */
function mbConfirm({ic='info',title,text='',ok,no,danger=true,meta=''}){
  return new Promise(res=>{
    const{o}=mbSheet(`<div class="mb-cf-h"><span class="mb-cf-ic ${danger?'red':''}">${icon(ic,30)}</span><h3>${title}</h3>${text?`<p>${text}</p>`:''}${meta}</div>
      <div class="mb-cf-b"><button class="btn" data-r="0">${icon('check',19)}<span>${no}</span></button><button class="btn ${danger?'red':'sec'}" data-r="1">${icon(danger?'trash':'check',18)}<span>${ok}</span></button></div>`,{cls:'mb-cf',label:title.replace(/<[^>]+>/g,''),onDone:res});
    o.querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>mbClose(o,b.dataset.r==='1'));
    setTimeout(()=>{const f=o.querySelector('[data-r="0"]');f&&f.focus&&f.focus({preventScroll:true})},60);
  });
}

async function cancelB(id){
  if(S._mbBusy)return;
  const k=(S._mbRows||[]).find(x=>x.id===id),dn=k?mbDayN(k.date):NaN;
  const meta=k?`<div class="mb-cf-m"><div class="mb-av sm" ${mbPh(k)}><span class="mb-in">${mbIni(k)}</span></div><div><b>${esc(k.barber_name)}</b><span>${isFinite(dn)?`${new Date(dn*864e5).getUTCDate()} <span>${MB_M[new Date(dn*864e5).getUTCMonth()]}</span> · ${esc(k.time)}`:esc(k.time)}</span></div></div>`:'';
  const ok=await mbConfirm({ic:'mb-resched',title:'Bronni bekor qilasizmi?',text:"Barber xabardor qilinadi va vaqt bo'shatiladi",ok:'Ha, bekor qilish',no:"Yo'q, qoldirish",meta});
  if(!ok)return;
  S._mbBusy=1;
  const el=document.querySelector(`.mb-tw[data-id="${id}"]`);if(el)el.classList.add('busy');
  try{
    await api(`/bookings/${id}/cancel`,{});haptic('medium');toast('Bekor qilindi');
    if(k){k.status='cancelled';S._mbSig=mbSig(S._mbRows)}
    if(el&&el.isConnected){el.style.height=el.offsetHeight+'px';void el.offsetHeight;el.classList.remove('busy');el.classList.add('out');await new Promise(r=>setTimeout(r,420))}
    S._mbBusy=0;if(S.tab==='bookings'&&app.querySelector('.mb'))Bookings(S.seg,true);
  }catch(e){
    S._mbBusy=0;if(el)el.classList.remove('busy');toast(mbMsg(e),'err');
    if(/topilmadi/i.test(e.message||''))Bookings(S.seg,true);   // allaqachon bekor qilingan / boshqa qurilmada
  }
}

/* ---------- Baholash (bottom sheet) ---------- */
function rate(id){
  const k=(S._mbRows||[]).find(x=>x.id===id)||{};
  if(k.rating){toast('Allaqachon baho bergansiz');Bookings(S.seg,true);return}
  if(document.querySelector('.mb-ovl'))return;
  let r=0,sending=false;
  const{o,sheet}=mbSheet(`<div class="mb-rh">${k.barber_name?`<div class="mb-av lg" ${mbPh(k)}><span class="mb-in">${mbIni(k)}</span><span class="mb-rb">${icon('star-fill',12)}</span></div>`:`<div class="mb-rbig">${icon('star-fill',30)}</div>`}
      <h3>Xizmatni baholang</h3><p>Fikringiz boshqa mijozlarga yordam beradi</p>${k.barber_name?`<div class="mb-rn">${esc(k.barber_name)}</div>`:''}</div>
    <div class="mb-mood" id="rm"><span class="mb-face" id="re">${icon('star',34)}</span><div class="mb-ml" id="rl" aria-live="polite">Yulduzni bosing</div></div>
    <div class="mb-stars" id="bs" role="radiogroup">${[1,2,3,4,5].map(i=>`<button type="button" class="mb-star" role="radio" aria-checked="false" data-i="${i}" style="--i:${i}" aria-label="${i} / 5">${icon('star-fill',46)}</button>`).join('')}</div>
    <div class="mb-note"><textarea id="rt" rows="3" maxlength="400" placeholder="Fikringiz (ixtiyoriy)"></textarea><small id="rc">0/400</small></div>
    <button class="btn" id="rs" disabled>${icon('check',19)}<span>Yuborish</span></button>`,{label:mbT('Xizmatni baholang')});
  const bs=o.querySelector('#bs'),btn=o.querySelector('#rs'),set=n=>{
    if(n===r||sending)return;r=n;haptic('medium');
    bs.querySelectorAll('.mb-star').forEach(x=>{const on=+x.dataset.i<=r;x.classList.remove('on');x.setAttribute('aria-checked',+x.dataset.i===r);if(on){void x.offsetWidth;x.classList.add('on')}});
    const m=MB_MOOD[r],mood=o.querySelector('#rm'),face=o.querySelector('#re');
    mood.style.setProperty('--mc',m[2]);mood.style.setProperty('--mcs',m[3]);
    face.innerHTML=icon(m[0],38);face.classList.remove('swap');void face.offsetWidth;face.classList.add('swap');
    const l=o.querySelector('#rl');l.textContent=m[1];l.classList.remove('swap');void l.offsetWidth;l.classList.add('swap');
    btn.disabled=false};
  const at=e=>{const rc=bs.getBoundingClientRect();return Math.max(1,Math.min(5,Math.ceil((e.clientX-rc.left)/rc.width*5)))};
  let down=false;
  bs.addEventListener('pointerdown',e=>{down=true;try{bs.setPointerCapture(e.pointerId)}catch(_){}set(at(e))});
  bs.addEventListener('pointermove',e=>{if(down)set(at(e))});
  const up=()=>{down=false};bs.addEventListener('pointerup',up);bs.addEventListener('pointercancel',up);
  bs.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowUp'){e.preventDefault();set(Math.min(5,(r||0)+1))}else if(e.key==='ArrowLeft'||e.key==='ArrowDown'){e.preventDefault();set(Math.max(1,(r||2)-1))}});
  bs.querySelectorAll('.mb-star').forEach(x=>x.addEventListener('click',e=>{if(e.detail===0)set(+x.dataset.i)}));   // klaviatura (Enter/Space)
  o.querySelector('#rt').oninput=e=>{o.querySelector('#rc').textContent=e.target.value.length+'/400'};
  btn.onclick=async()=>{
    if(sending||!r)return;sending=true;btn.disabled=true;btn.classList.add('load');
    try{
      await api('/review',{booking:id,rating:r,text:o.querySelector('#rt').value.trim()});
      if(k.id!==undefined){k.rating=r;S._mbSig=mbSig(S._mbRows)}
      sheet.style.minHeight=sheet.offsetHeight+'px';sheet.classList.add('done');
      sheet.innerHTML=`<div class="mb-done"><div class="check-anim">${icon('check',52)}</div><h3>Rahmat!</h3><p>Bahoyingiz qabul qilindi</p><div class="mb-dst">${[1,2,3,4,5].map(i=>`<span class="${i<=r?'on':''}" style="--i:${i}">${icon('star-fill',24)}</span>`).join('')}</div></div>`;
      if(r>=4)confetti();haptic('medium');
      const fin=()=>{mbClose(o);if(S.tab==='bookings'&&app.querySelector('.mb'))Bookings(S.seg,true)};
      o._to=setTimeout(fin,1700);sheet.onclick=()=>{clearTimeout(o._to);fin()};
    }catch(e){sending=false;btn.disabled=false;btn.classList.remove('load');toast(mbMsg(e),'err');
      if(/yakunlangan|topilmadi/i.test(e.message||''))mbClose(o)}
  };
}
