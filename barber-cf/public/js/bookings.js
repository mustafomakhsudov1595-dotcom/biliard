/* =====================================================================
   BRONLARIM — "Obsidian & Gold". Prefiks: `mb-` (bk- prefiksi Agent A ning booking.js/css ida band).
   Bookings(seg) · cancelB(id) · rate(id). Barcha API chaqiruvlari avvalgidek.
   ===================================================================== */
Object.assign(ICONS,{
 'mb-check-circle':'<circle cx="12" cy="12" r="10"/><path d="m8 12.4 2.7 2.7L16 9.4"/>',
 'mb-user-x':'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="m17 8 5 5M22 8l-5 5"/>',
 'mb-resched':'<path d="M21 12V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h7"/><path d="M16 2v4M8 2v4M3 10h18"/><circle cx="18" cy="18" r="4"/><path d="M18 16.2V18l1.2 1.2"/>',
 'mb-repeat':'<path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14M7 22l-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>',
 'mb-ticket':'<path d="M3 8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4z"/><path d="M14 6v2M14 11v2M14 16v2"/>',
 /* yuzlar (kayfiyat) — emoji o'rniga SVG */
 'mb-f1':'<circle cx="12" cy="12" r="10"/><path d="M9 9.6h.01M15 9.6h.01M8.6 16.4c.9-1.3 2-1.9 3.4-1.9s2.5.6 3.4 1.9"/>',
 'mb-f2':'<circle cx="12" cy="12" r="10"/><path d="M9 9.6h.01M15 9.6h.01M8.8 15.4h6.4"/>',
 'mb-f3':'<circle cx="12" cy="12" r="10"/><path d="M9 9.6h.01M15 9.6h.01M8.6 14.2c.9 1.3 2 1.9 3.4 1.9s2.5-.6 3.4-1.9"/>',
 'mb-f4':'<circle cx="12" cy="12" r="10"/><path d="M9 9.6h.01M15 9.6h.01M7.8 13.4h8.4a4.2 4.2 0 0 1-8.4 0z"/>',
 'mb-f5':'<circle cx="12" cy="12" r="10"/><path d="M7.9 10.4c.4-1.1 1.6-1.1 2 0M14.1 10.4c.4-1.1 1.6-1.1 2 0M7.8 13.4h8.4a4.2 4.2 0 0 1-8.4 0z"/>'
});
Object.assign(RU,{
 'Mening jadvalim':'Моё расписание','Yangi bron':'Новая запись','Keyingi':'Следующая','kun qoldi':'дн. осталось','daq':'мин',
 "Yo'l":'Маршрут',"Bekor qilish":'Отменить',"Baho berish":'Оценить',"Qayta yozilish":'Записаться снова',"Ko'chirish":'Перенести',
 "so'm":'сум','Jami':'Итого','Yaqin atrofdagi barberni toping va qulay vaqtga yoziling':'Найдите барбера рядом и запишитесь на удобное время',
 'Barber topish':'Найти барбера','Xaritadan qidirish':'Искать на карте',"Bajarilgan va bekor qilingan bronlaringiz shu yerda saqlanadi":'Выполненные и отменённые записи хранятся здесь',
 'Bronlar yuklanmadi':'Не удалось загрузить записи','Qayta urinish':'Повторить',
 'Yulduzni bosing':'Нажмите на звезду','Yomon':'Плохо','Qoniqarli':'Нормально','Yaxshi':'Хорошо','Juda yaxshi':'Очень хорошо','Ajoyib!':'Великолепно!',
 'Rahmat!':'Спасибо!','Bahoyingiz qabul qilindi':'Ваша оценка принята','Bronni bekor qilasizmi?':'Отменить запись?','Bekor qilindi':'Отменено',
 'Yan':'янв','Fev':'фев','Mar':'мар','Apr':'апр','May':'май','Iyn':'июн','Iyl':'июл','Avg':'авг','Sen':'сен','Okt':'окт','Noy':'ноя','Dek':'дек',
 'Yak':'Вс','Dush':'Пн','Sesh':'Вт','Chor':'Ср','Pay':'Чт','Jum':'Пт','Shan':'Сб','Bugun':'Сегодня','Ertaga':'Завтра',
 'Xizmatni baholang':'Оцените услугу','Yuborish':'Отправить','Fikringiz boshqa mijozlarga yordam beradi':'Ваш отзыв поможет другим клиентам'
});

const MB_M=['Yan','Fev','Mar','Apr','May','Iyn','Iyl','Avg','Sen','Okt','Noy','Dek'];
const MB_MOOD=[null,['mb-f1','Yomon','#ff6b61','rgba(255,107,97,.2)'],['mb-f2','Qoniqarli','#ff9f43','rgba(255,159,67,.2)'],['mb-f3','Yaxshi','#ffbf3a','rgba(255,191,58,.2)'],['mb-f4','Juda yaxshi','#ffd45e','rgba(255,212,94,.22)'],['mb-f5','Ajoyib!','#ffe9a8','rgba(255,233,168,.26)']];
const mbAct=k=>k.status==='pending'||k.status==='confirmed';
const mbNum=n=>Number(n).toLocaleString('ru-RU').replace(/\s/g,' ');
const mbDays=iso=>{const [y,m,d]=iso.split('-').map(Number),t=new Date();return Math.round((new Date(y,m-1,d)-new Date(t.getFullYear(),t.getMonth(),t.getDate()))/864e5)};
const mbIni=k=>k.photo?'':esc(((k.barber_name||'?').trim()[0]||'?').toUpperCase());

/* ---------- Skeleton / bo'sh / xato ---------- */
const mbSkel=()=>[0,1].map(i=>`<div class="mb-sk" style="--i:${i}"><div class="mb-sk-a"><i class="mb-sk-pill"></i><div class="mb-sk-r"><i class="mb-sk-av"></i><div class="mb-sk-l"><i></i><i></i></div></div></div><div class="mb-sk-b"><i class="mb-sk-d"></i><div class="mb-sk-l"><i></i><i></i></div></div></div>`).join('');
function mbEmpty(seg){
  const up=seg==='up';
  return `<div class="mb-empty rise"><div class="mb-ill"><i class="mb-ill-g"></i><div class="mb-ill-t"><span class="mb-ill-ic">${icon(up?'mb-ticket':'calendar-check',34)}</span><i class="mb-ill-l"></i><i class="mb-ill-l s"></i></div><span class="mb-ill-s a">${icon('sparkles',18)}</span><span class="mb-ill-s b">${icon('star-fill',12)}</span><span class="mb-ill-s c">${icon('scissors',16)}</span></div>
  <h3>${up?"Kelgusi bronlar yo'q":"Tarix bo'sh"}</h3>
  <p>${up?'Yaqin atrofdagi barberni toping va qulay vaqtga yoziling':"Bajarilgan va bekor qilingan bronlaringiz shu yerda saqlanadi"}</p>
  <div class="mb-ecta"><button class="btn" onclick="go('home')">${icon('search',18)}<span>Barber topish</span></button>${up?`<button class="btn sec" onclick="go('map')">${icon('map',18)}<span>Xaritadan qidirish</span></button>`:''}</div></div>`;
}
const mbError=m=>`<div class="mb-empty err rise"><div class="mb-ill"><i class="mb-ill-g"></i><div class="mb-ill-t"><span class="mb-ill-ic">${icon('info',34)}</span><i class="mb-ill-l"></i><i class="mb-ill-l s"></i></div></div><h3>Bronlar yuklanmadi</h3><p>${esc(m||'Xatolik')}</p><div class="mb-ecta"><button class="btn sec" onclick="Bookings(S.seg,true)">${icon('refresh',18)}<span>Qayta urinish</span></button></div></div>`;

/* ---------- Chipta (ticket) kartasi ---------- */
function mbCard(k,i,next){
  const act=mbAct(k),st=k.status,[y,mo,d]=k.date.split('-').map(Number),dt=new Date(y,mo-1,d),diff=mbDays(k.date);
  const svc=(k.services||'').split(', ').filter(Boolean);
  const chips=svc.slice(0,2).map(s=>`<span class="mb-chip">${icon('scissors',12)}<em>${esc(s)}</em></span>`).join('')+(svc.length>2?`<span class="mb-chip more">+${svc.length-2}</span>`:'');
  const dur=k.minutes?`<span class="mb-dur"><b>${+k.minutes}</b> <span>daq</span></span>`:'';
  const pill={pending:'clock',confirmed:'mb-check-circle',done:'check',cancelled:'x',noshow:'mb-user-x'}[st]||'info';
  const rel=act?(diff===0?`<span class="mb-rel today"><i></i><span>Bugun</span></span>`:diff===1?`<span class="mb-rel soon"><span>Ertaga</span></span>`:diff>1?`<span class="mb-rel"><b>${diff}</b> <span>kun qoldi</span></span>`:''):(k.rating?`<span class="mb-rel rated">${stars(k.rating)}<b>${k.rating}</b></span>`:dur?`<span class="mb-rel">${dur}</span>`:'');
  const rs=JSON.stringify({id:k.id,barber_id:k.barber_id,minutes:k.minutes,date:k.date,time:k.time});
  let acts='',kind='';
  if(act){kind='three';acts=`<a class="mb-a" href="https://www.google.com/maps/search/?api=1&query=${k.lat},${k.lng}" onclick="openLink(event,this.href)">${icon('navigation',19)}<span>Yo'l</span></a><button class="mb-a" onclick='push(()=>ReschedP(${rs}))'>${icon('mb-resched',19)}<span>Ko'chirish</span></button><button class="mb-a danger" onclick="cancelB(${k.id})">${icon('x',19)}<span>Bekor qilish</span></button>`}
  else if(st==='done'||st==='noshow'){kind='two';acts=`${st==='done'&&!k.rating?`<button class="mb-b gold" onclick="rate(${k.id})">${icon('star-fill',17)}<span>Baho berish</span></button>`:''}<button class="mb-b" onclick="push(()=>Detail(${k.barber_id}))">${icon('mb-repeat',17)}<span>Qayta yozilish</span></button>`}
  return `<div class="mb-tw st-${st} rise" style="--i:${Math.min(i,8)}" data-id="${k.id}"><article class="mb-t ${acts?'has-acts':''}">
    <div class="mb-main"><div class="mb-strip"><span class="mb-pill">${icon(pill,14)}<span>${esc(ST[st]||st)}</span></span>${next?`<span class="mb-next">${icon('sparkles',13)}<span>Keyingi</span></span>`:`<span class="mb-id">#${k.id}</span>`}</div>
      <div class="mb-who" onclick="push(()=>Detail(${k.barber_id}))"><div class="mb-av" ${ph(k)}>${mbIni(k)}</div><div class="mb-nm"><b>${esc(k.barber_name)}</b><span>${icon('pin',13)}<em>${esc(k.shop||k.address||'')}</em></span></div><span class="mb-go">${icon('chevron-right',18)}</span></div>
      <div class="mb-chips">${chips}</div></div>
    <i class="mb-perf"></i>
    <div class="mb-stub"><div class="mb-date"><small>${DAYL[dt.getDay()]}</small><b>${d}</b><small>${MB_M[mo-1]}</small></div>
      <div class="mb-when"><div class="mb-time">${icon('clock',18)}<b>${esc(k.time)}</b>${act?dur:''}</div>${rel}</div>
      <div class="mb-price"><small>Jami</small><b>${mbNum(k.total)}</b><span>so'm</span></div></div>
    ${acts?`<div class="mb-acts ${kind}">${acts}</div>`:''}</article></div>`;
}

/* ---------- Ekran ---------- */
const mbShell=seg=>`<div class="mb"><div class="mb-head"><div><span class="eyebrow">Mening jadvalim</span><h1>Bronlarim</h1></div><button class="mb-add" onclick="go('home')" aria-label="Yangi bron">${icon('plus',22)}</button></div>
  <div class="mb-seg" style="--i:${seg==='past'?1:0}"><i class="mb-ind"></i><button class="${seg==='up'?'on':''}" data-s="up" onclick="Bookings('up')">${icon('calendar-check',18)}<span>Kelgusi</span><em></em></button><button class="${seg==='past'?'on':''}" data-s="past" onclick="Bookings('past')">${icon('clock',18)}<span>Tarix</span><em></em></button></div>
  <div class="mb-list" id="mb-list">${mbSkel()}</div></div>`;

function mbRender(seg,dir,still){
  const root=app.querySelector('.mb'),list=$('#mb-list');if(!root||!list)return;
  const all=S._mbRows||[],ups=all.filter(mbAct).sort((a,b)=>(a.date+a.time<b.date+b.time?-1:1)),past=all.filter(k=>!mbAct(k));
  const set=(s,n)=>{const e=root.querySelector(`.mb-seg [data-s="${s}"] em`);if(e&&e.textContent!==String(n||'')){e.textContent=n||'';e.classList.remove('pop');void e.offsetWidth;e.classList.add('pop')}};
  set('up',ups.length);set('past',past.length);
  const rows=seg==='up'?ups:past;
  list.className='mb-list'+(still?' still':'');list.style.setProperty('--dx',(dir||0)*28+'px');
  list.innerHTML=rows.length?rows.map((k,i)=>mbCard(k,i,seg==='up'&&i===0&&rows.length>1)).join(''):mbEmpty(seg);
}
async function Bookings(seg,fresh){
  seg=seg||S.seg||'up';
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
    try{const r=await api('/my/bookings');if(tok!==S._mbTok)return;S._mbRows=r;S._mbAt=Date.now()}
    catch(e){if(tok!==S._mbTok)return;const l=$('#mb-list');if(l)l.innerHTML=mbError(e.message);return}
  }
  if(tok!==S._mbTok||!app.querySelector('.mb'))return;
  mbRender(seg,dir,still);
}
async function cancelB(id){
  const q='Bronni bekor qilasizmi?',ok=tg?.showConfirm?await new Promise(r=>tg.showConfirm(q,r)):confirm(q);if(!ok)return;
  try{
    await api(`/bookings/${id}/cancel`,{});haptic('medium');toast('Bekor qilindi');
    const el=document.querySelector(`.mb-tw[data-id="${id}"]`);
    if(el){el.style.height=el.offsetHeight+'px';el.classList.add('out');await new Promise(r=>setTimeout(r,420))}
    Bookings(S.seg,true);
  }catch(e){toast(e.message,'err')}
}

/* ---------- Baholash (bottom sheet) ---------- */
function mbClose(o){if(!o||o._c)return;o._c=1;o.classList.add('out');document.body.style.overflow=o._ov||'';setTimeout(()=>o.remove(),300)}
function rate(id){
  const k=(S._mbRows||[]).find(x=>x.id===id)||{};let r=0;
  const o=document.createElement('div');o.className='mb-ovl';o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');o._ov=document.body.style.overflow;
  o.innerHTML=`<div class="mb-sheet"><div class="mb-gz"><div class="grab"></div></div>
    <div class="mb-rh">${k.barber_name?`<div class="mb-av lg" ${ph(k)}>${mbIni(k)}<span class="mb-rb">${icon('star-fill',12)}</span></div>`:`<div class="mb-rbig">${icon('star-fill',30)}</div>`}
      <h3>Xizmatni baholang</h3><p>Fikringiz boshqa mijozlarga yordam beradi</p>${k.barber_name?`<div class="mb-rn">${esc(k.barber_name)}</div>`:''}</div>
    <div class="mb-mood" id="rm"><span class="mb-face" id="re">${icon('star',34)}</span><div class="mb-ml" id="rl">Yulduzni bosing</div></div>
    <div class="mb-stars" id="bs">${[1,2,3,4,5].map(i=>`<button type="button" class="mb-star" data-i="${i}" style="--i:${i}" aria-label="${i} / 5">${icon('star-fill',46)}</button>`).join('')}</div>
    <div class="mb-note"><textarea id="rt" rows="3" maxlength="400" placeholder="Fikringiz (ixtiyoriy)"></textarea><small id="rc">0/400</small></div>
    <button class="btn" id="rs" disabled>${icon('check',19)}<span>Yuborish</span></button></div>`;
  o.onclick=e=>{if(e.target===o)mbClose(o)};document.body.style.overflow='hidden';document.body.appendChild(o);
  const sheet=o.querySelector('.mb-sheet'),bs=o.querySelector('#bs'),set=n=>{
    if(n===r)return;r=n;haptic('medium');
    bs.querySelectorAll('.mb-star').forEach(x=>{const on=+x.dataset.i<=r;x.classList.remove('on');if(on){void x.offsetWidth;x.classList.add('on')}});
    const m=MB_MOOD[r],mood=o.querySelector('#rm'),face=o.querySelector('#re');
    mood.style.setProperty('--mc',m[2]);mood.style.setProperty('--mcs',m[3]);
    face.innerHTML=icon(m[0],38);face.classList.remove('swap');void face.offsetWidth;face.classList.add('swap');
    const l=o.querySelector('#rl');l.textContent=m[1];l.classList.remove('swap');void l.offsetWidth;l.classList.add('swap');
    o.querySelector('#rs').disabled=false};
  const at=e=>{const rc=bs.getBoundingClientRect();return Math.max(1,Math.min(5,Math.ceil((e.clientX-rc.left)/rc.width*5)))};
  let down=false;
  bs.addEventListener('pointerdown',e=>{down=true;try{bs.setPointerCapture(e.pointerId)}catch(_){}set(at(e))});
  bs.addEventListener('pointermove',e=>{if(down)set(at(e))});
  const up=()=>{down=false};bs.addEventListener('pointerup',up);bs.addEventListener('pointercancel',up);
  o.querySelector('#rt').oninput=e=>{o.querySelector('#rc').textContent=e.target.value.length+'/400'};
  /* sheetni pastga tortib yopish */
  const gz=o.querySelector('.mb-gz');let y0=null,dy=0;
  gz.addEventListener('pointerdown',e=>{y0=e.clientY;dy=0;sheet.style.transition='none';try{gz.setPointerCapture(e.pointerId)}catch(_){}});
  gz.addEventListener('pointermove',e=>{if(y0==null)return;dy=Math.max(0,e.clientY-y0);sheet.style.transform=`translateY(${dy}px)`});
  const end=()=>{if(y0==null)return;y0=null;sheet.style.transition='transform .35s var(--ease)';if(dy>90)mbClose(o);else sheet.style.transform=''};
  gz.addEventListener('pointerup',end);gz.addEventListener('pointercancel',end);
  o.querySelector('#rs').onclick=async()=>{
    const btn=o.querySelector('#rs');btn.disabled=true;
    try{
      await api('/review',{booking:id,rating:r,text:o.querySelector('#rt').value});
      sheet.style.minHeight=sheet.offsetHeight+'px';sheet.classList.add('done');
      sheet.innerHTML=`<div class="mb-done"><div class="check-anim">${icon('check',52)}</div><h3>Rahmat!</h3><p>Bahoyingiz qabul qilindi</p><div class="mb-dst">${[1,2,3,4,5].map(i=>`<span class="${i<=r?'on':''}" style="--i:${i}">${icon('star-fill',24)}</span>`).join('')}</div></div>`;
      if(r>=4)confetti();haptic('medium');
      setTimeout(()=>{mbClose(o);Bookings(S.seg,true)},1700);
    }catch(e){btn.disabled=false;toast(e.message,'err')}
  };
}
