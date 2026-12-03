/* =====================================================================
   PROFIL — "Obsidian & Gold". Prefiks: `pf-`.
   Profile() · FavP() · saveProf() · profSeg(cur) · openBotAI()
   profSeg() barber paneli (barber.js) tomonidan ham chaqiriladi — `.pf-seg` CSS i global; joylashuvi panel bilan bir xil.
   bookings.js yordamchilari (mbPh, mbIni, mbT, mbMsg, mbConfirm, mbCount) ishlatiladi.
   ===================================================================== */
Object.assign(ICONS,{
 'pf-sliders':'<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
 'pf-warn':'<path d="m10.29 3.86-8.18 14.14A2 2 0 0 0 3.82 21h16.36a2 2 0 0 0 1.71-3l-8.18-14.14a2 2 0 0 0-3.42 0z"/><path d="M12 9v4M12 17h.01"/>',
 'pf-card':'<rect x="2" y="5" width="20" height="14" rx="3"/><circle cx="8.5" cy="11" r="2"/><path d="M5.5 16c.6-1.5 1.7-2 3-2s2.4.5 3 2M14 10h4M14 14h3"/>'
});
Object.assign(RU,{
 'Mening profilim':'Мой профиль',"Ro'yxatdan o'tgan":'Зарегистрирован','Ism':'Имя','Telegram profilingizdan':'Из вашего профиля Telegram',
 'Bronlarda avtomatik to\'ldiriladi':'Подставляется при записи','Saqlandi':'Сохранено','Sozlamalar':'Настройки',
 "Bron oldidan va qayta yozilish eslatmalari":'Напоминания перед записью и о повторной записи',
 "Ko'rish":'Смотреть','Panel':'Панель','Profil yuklanmadi':'Не удалось загрузить профиль',
 'AI stilist':'AI-стилист','Telegram bot':'Telegram-бот','Botda: selfi yuboring yoki savol bering':'В боте: отправьте селфи или задайте вопрос','Botni ochish':'Открыть бота',
 "Ro'yxatdan o'ting, joylashuvingizni belgilang — yaqin atrofdagi mijozlar sizni topib, onlayn bron qilishadi.":'Зарегистрируйтесь и отметьте местоположение — клиенты рядом найдут вас и запишутся онлайн.',
 'Onlayn bronlar':'Онлайн-записи',"Xaritada ko'rinish":'Видимость на карте','Mijozlarga eslatma':'Напоминания клиентам',
 "Hisob va barcha ma'lumotlar o'chiriladi":'Аккаунт и все данные будут удалены','Mening hisobim':'Мой аккаунт',
 "Hali sevimli barber yo'q":'Избранных барберов пока нет',"Barber kartasidagi yurakchani bosing":'Нажмите на сердечко в карточке барбера',
 "Barberlarni ko'rish":'Смотреть барберов','Yangi':'Новый',
 "Telefon raqamini to'g'ri kiriting":'Введите корректный номер телефона',"Raqam formati: +998 90 123 45 67":'Формат номера: +998 90 123 45 67',
 "Hisobni o'chirasizmi?":'Удалить аккаунт?',"Hisobingiz va barcha ma'lumotlaringiz o'chiriladi, faol bronlar bekor qilinadi. Bu amalni qaytarib bo'lmaydi.":'Аккаунт и все данные будут удалены, активные записи отменены. Это действие нельзя отменить.',
 "Ha, o'chirish":'Да, удалить',"Hisob o'chirildi":'Аккаунт удалён','Sevimlilardan olib tashlash':'Убрать из избранного','Sevimlilardan olib tashlandi':'Убрано из избранного',
 'Til':'Язык','Shartlar va maxfiylik siyosati':'Условия и конфиденциальность','Ochiq':'Открыто','Yopiq':'Закрыто',"Eslatmalar yoqildi":'Напоминания включены',"Eslatmalar o'chirildi":'Напоминания выключены'
});

const pfIni=p=>mbIni({name:p.name});
const pfDate=s=>String(s||'').split('-').reverse().join('.');
const pfLive=()=>!!app.querySelector('.pf-sk,.pf');
const pfPut=html=>{const pg=app.querySelector('.page');if(pg)pg.innerHTML=html};
const PF_PHONE=/^\+?\d[\d\s\-()]{7,16}$/;

/* ---------- Barber paneli bilan umumiy segment (Profil | Panel) ---------- */
function profSeg(cur){
  const sw=!!S._pfSw;S._pfSw=0;   // faqat segment bosilganda indikator sirpanadi, tab orqali kirishda emas
  const from=sw?(cur==='panel'?0:1):(cur==='panel'?1:0);
  return S.me&&S.me.barber?`<div class="pf-seg" style="--i:${cur==='panel'?1:0};--f:${from}"><i class="pf-ind"></i><button class="${cur==='me'?'on':''}" onclick="if(!this.classList.contains('on'))profGo('me')">${icon('user',18)}<span>Profil</span></button><button class="${cur==='panel'?'on':''}" onclick="if(!this.classList.contains('on'))profGo('panel')">${icon('scissors',18)}<span>Panel</span></button></div>`:'';
}
function profGo(k){
  S.pseg=k;S._pfSw=1;haptic();
  if(k==='panel'&&S.me&&S.me.barber&&typeof BarberDash==='function')BarberDash();else Profile();
}

/* ---------- saqlash: navbat bilan (poyga yo'q), faqat o'zgargan maydon yuboriladi ---------- */
let pfQ=Promise.resolve();
function pfSend(part){
  const run=async()=>{
    const p=S.prof;if(!p)return false;
    const body={phone:'phone' in part?part.phone:(p._saved||''),notify:'notify' in part?part.notify:p._notify};
    try{await api('/profile',body);p._saved=body.phone;p._notify=body.notify;
      if('phone' in part)try{localStorage.setItem('phone',body.phone||'')}catch(e){}
      return true}
    catch(e){p._err=mbMsg(e);toast(p._err,'err');return false}
  };
  return pfQ=pfQ.then(run,run);
}
function saveProf(){const p=S.prof;if(!p)return Promise.resolve(false);return pfSend({phone:String(p.phone||'').trim(),notify:!!p.notify})}
function openBotAI(){const u=`https://t.me/${BOT}?start=ai`;if(tg){tg.openTelegramLink(u);setTimeout(()=>{try{tg.close()}catch(e){}},400)}else window.open(u)}

/* ---------- telefon: yozish paytida formatlash va tekshirish ---------- */
function pfFmt(raw,final){
  const s=String(raw||''),plus=/^\s*\+/.test(s);let d=s.replace(/\D/g,'');
  if(!d)return plus?'+':'';
  const uz=d.startsWith('998')||(final&&!plus&&d.length===9&&/^[2-9]/.test(d));
  if(uz){if(!d.startsWith('998'))d='998'+d;const r=d.slice(3,12),g=[r.slice(0,2),r.slice(2,5),r.slice(5,7),r.slice(7,9)].filter(Boolean);return '+998'+(g.length?' '+g.join(' '):'')}
  return(plus?'+':'')+d.slice(0,15);
}
function pfPhoneOk(v){
  if(!v)return true;                       // bo'sh — o'chirish mumkin
  const d=v.replace(/\D/g,'');
  if(!PF_PHONE.test(v)||d.length<8||d.length>15)return false;
  if(d.startsWith('998')&&v.trim().startsWith('+')&&d.length!==12)return false;
  return true;
}

/* ---------- skeleton / xato ---------- */
const pfSkel=()=>`<div class="pf-sk"><div class="pf-sk-top"></div><div class="pf-sk-hero"><i class="a"></i><i class="b"></i><i class="c"></i></div><div class="pf-sk-st"><i></i><i></i><i></i></div><div class="pf-sk-bl"></div><div class="pf-sk-bl s"></div></div>`;
const pfErr=(m,fn)=>`<div class="pf pf-pad"><div class="pf-empty err"><div class="pf-eic">${icon(mbOff(m)?'mb-wifi-off':'info',34)}</div><h3>Profil yuklanmadi</h3><p>${esc(m||'Xatolik')}</p><button class="btn sec" onclick="${fn||'Profile()'}">${icon('refresh',18)}<span>Qayta urinish</span></button></div></div>`;

/* ---------- til: qayta yuklamasdan, joyida almashtirish (sahifa/tab saqlanadi) ---------- */
function pfLang(l){
  if(l===LANG)return;
  LANG=l;try{localStorage.setItem('lang',l)}catch(e){}
  try{document.documentElement.lang=l==='ru'?'ru':'uz'}catch(e){}
  haptic();
  const ind=app.querySelector('.pf-lang');if(ind){ind.style.setProperty('--i',l==='ru'?1:0);ind.querySelectorAll('button').forEach((b,i)=>b.classList.toggle('on',i===(l==='ru'?1:0)))}
  setTimeout(()=>{
    if(S.prof&&S.me&&app.querySelector('.pf')){const y=scrollY;setPage(pfSkel());const pg=app.querySelector('.page');if(pg)pg.style.animation='none';pfDraw(S.prof,true);scrollTo(0,y)}
    else if(S.tab==='profile')Profile();
  },260);
}
const pfFoot=()=>`<div class="pf-lang" style="--i:${LANG==='ru'?1:0}" role="group" aria-label="Til / Язык"><i></i><button class="${LANG==='uz'?'on':''}" onclick="pfLang('uz')"><span>O'zbekcha</span></button><button class="${LANG==='ru'?'on':''}" onclick="pfLang('ru')"><span>Русский</span></button></div>
  <a class="pf-legal" href="/legal.html" target="_blank" rel="noopener" onclick="openLink(event,location.origin+'/legal.html')">${icon('file',18)}<span>Shartlar va maxfiylik siyosati</span></a>`;

/* ---------- PROFIL ---------- */
async function Profile(){
  setPage(pfSkel());
  try{S.me=await api('/me')}catch(e){return pfLive()?pfPut(pfErr(mbMsg(e))):0}
  if(!pfLive())return;
  if(S.me.barber&&S.pseg==='panel')return BarberDash();
  let p;try{p=S.prof=await api('/profile')}catch(e){return pfLive()?pfPut(pfErr(mbMsg(e))):0}
  if(!pfLive())return;
  p._saved=p.phone||'';p._notify=!!p.notify;p.notify=!!p.notify;
  pfDraw(p);
}
function pfDraw(p,still){
  const b=S.me.barber,uname=p.username?'@'+esc(p.username):'ID '+esc(p.id);
  const nm=String(p.name||'').trim()||'Foydalanuvchi';
  const li=(ic,cls,body,tail,attr)=>`<div class="pf-li" ${attr||''}><span class="pf-ci ${cls}">${icon(ic,19)}</span>${body}${tail||''}</div>`;
  const bk=(seg)=>`S._mbWant='${seg}';go('bookings')`;
  pfPut(`<div class="pf${still?' still':''}">
  <div class="pf-pad pf-top">${profSeg('me')}</div>
  <section class="pf-hero rise"><i class="pf-aura a"></i><i class="pf-aura b"></i><i class="pf-stripes"></i>
    <div class="pf-ava"><i class="pf-ring"></i><div class="pf-ph" ${mbPh({photo:p.photo})}><span class="pf-in">${pfIni({name:nm})}</span></div><span class="pf-tgb">${icon('telegram',13)}</span></div>
    <div class="pf-name">${esc(nm)}</div>
    <div class="pf-meta"><span class="pf-chip">${icon('telegram',14)}<span>${uname}</span></span>${b?`<span class="pf-chip gold">${icon('scissors',14)}<span>Barber</span></span>`:''}</div>
    ${p.since?`<div class="pf-since">${icon('calendar',14)}<span>Ro'yxatdan o'tgan</span><b>${pfDate(p.since)}</b></div>`:''}</section>

  <div class="pf-stats rise" style="--i:1">
    <button class="pf-st" onclick="${bk('up')}"><span class="pf-st-ic">${icon('calendar-check',18)}</span><b data-to="${+p.total||0}">${+p.total||0}</b><small>bronlar</small></button>
    <button class="pf-st" onclick="${bk('past')}"><span class="pf-st-ic g">${icon('check',18)}</span><b data-to="${+p.done||0}">${+p.done||0}</b><small>bajarilgan</small></button>
    <button class="pf-st" onclick="push(()=>FavP())"><span class="pf-st-ic r">${icon('heart',18)}</span><b data-to="${+p.favs||0}">${+p.favs||0}</b><small>sevimli</small></button></div>

  ${p.upcoming?`<button class="pf-up rise" style="--i:2" onclick="${bk('up')}"><span class="pf-up-ic">${icon('bell',20)}</span><span class="pf-up-t"><span>${mbRu()?'У вас':'Sizda'}</span> <b>${+p.upcoming}</b> <span>${mbRu()?mbPl(+p.upcoming,['предстоящая запись','предстоящие записи','предстоящих записей']):'ta kelgusi bron'}</span><small>Ko'rish</small></span><span class="pf-go">${icon('chevron-right',20)}</span></button>`:''}

  <div class="pf-gh rise" style="--i:2"><span>Tezkor</span></div>
  <div class="pf-tiles rise" style="--i:3">
    <button class="pf-tile t1" onclick="push(()=>FavP())"><span class="pf-tile-ic">${icon('heart',22)}</span><b>Sevimli barberlar</b></button>
    <button class="pf-tile t2" onclick="${bk('up')}"><span class="pf-tile-ic">${icon('calendar',22)}</span><b>Bronlarim va tarix</b></button>
    <button class="pf-tile t3" onclick="go('top')"><span class="pf-tile-ic">${icon('trophy',22)}</span><b>Barberlar reytingi</b></button></div>

  <div class="pf-ai rise" style="--i:4" role="button" tabindex="0" onclick="openBotAI()"><i class="pf-ai-bd"></i>
    <div class="pf-ai-in"><div class="pf-ai-top"><div class="pf-ai-ic">${icon('bot',28)}<span class="pf-ai-sp s1">${icon('sparkles',14)}</span><span class="pf-ai-sp s2">${icon('star-fill',9)}</span></div>
      <div class="pf-ai-t"><span class="pf-ai-tag">${icon('telegram',12)}<span>Telegram bot</span></span><b>AI stilist</b></div></div>
      <p>Botda: selfi yuboring yoki savol bering</p>
      <div class="pf-ai-btn">${icon('telegram',18)}<span>Botni ochish</span>${icon('arrow-right',18)}</div></div></div>

  ${b?`<div class="pf-bp rise" style="--i:5" role="button" tabindex="0" onclick="profGo('panel')" onkeydown="if(event.key==='Enter')this.click()"><div class="pf-bp-av" ${mbPh(b)}><span class="pf-in">${mbIni(b)}</span></div><div class="pf-bp-t"><span class="eyebrow">Barber</span><b>Barber paneliga o'tish</b><small>${esc(b.shop||b.name||'')}</small></div><span class="pf-go">${icon('arrow-right',20)}</span></div>`
   :`<div class="pf-cta rise" style="--i:5"><div class="pf-cta-h"><div class="pf-pole"><i></i></div><div><b>Siz barbermisiz?</b><p>Ro'yxatdan o'ting, joylashuvingizni belgilang — yaqin atrofdagi mijozlar sizni topib, onlayn bron qilishadi.</p></div></div>
      <ul><li>${icon('check',15)}<span>Onlayn bronlar</span></li><li>${icon('check',15)}<span>Xaritada ko'rinish</span></li><li>${icon('check',15)}<span>Mijozlarga eslatma</span></li></ul>
      <button class="btn" onclick="push(()=>BarberForm())">${icon('plus',19)}<span>Barber sifatida qo'shilish</span></button></div>`}

  <div class="pf-gh rise" style="--i:6"><span>Ma'lumotlarim</span></div>
  <div class="pf-list rise" style="--i:6">
    ${li('user','c-violet',`<div class="pf-lt"><small>Ism</small><b>${esc(nm)}</b></div>`,`<span class="pf-lock">${icon('lock',13)}<span>Telegram</span></span>`)}
    <label class="pf-li pf-fld" id="pf-ph"><span class="pf-ci c-teal">${icon('phone',19)}</span><div class="pf-lt"><small>Telefon raqam</small><input id="pp" type="tel" inputmode="tel" autocomplete="tel" enterkeyhint="done" maxlength="20" placeholder="+998 90 123 45 67" value="${esc(pfFmt(p.phone||'',true))}" aria-describedby="pf-hint"></div><span class="pf-ok">${icon('check',16)}</span></label></div>
  <div class="pf-hint" id="pf-hint" aria-live="polite">${icon('info',14)}<span>Bronlarda avtomatik to'ldiriladi</span></div>

  <div class="pf-gh rise" style="--i:7"><span>Sozlamalar</span></div>
  <div class="pf-list rise" style="--i:7">
    ${li('bell','c-gold',`<div class="pf-lt"><b>Eslatmalar</b><small>Bron oldidan va qayta yozilish eslatmalari</small></div>`,`<div class="sw ${p.notify?'on':''}" id="pn" role="switch" aria-checked="${!!p.notify}" aria-label="${esc(mbT('Eslatmalar'))}" tabindex="0"></div>`,'id="pf-nrow"')}</div>

  <div class="pf-gh rise pf-foot-h" style="--i:8"><span>Til</span>${LANG==='ru'?'':'<span class="pf-sl">/</span><span>Язык</span>'}</div><div class="pf-foot rise" style="--i:8">${pfFoot()}</div>

  <div class="pf-danger rise" style="--i:8"><div class="pf-gh"><span>Mening hisobim</span></div><button class="btn red" id="pd">${icon('trash',18)}<span>Hisobni o'chirish</span></button><p>${icon('pf-warn',14)}<span>Hisob va barcha ma'lumotlar o'chiriladi</span></p></div>
  <div style="height:24px"></div></div>`);

  /* raqamlar */
  app.querySelectorAll('.pf-st b').forEach(e=>mbCount(e,+e.dataset.to,1000));
  /* telefon */
  const row=$('#pf-ph'),inp=$('#pp'),hint=$('#pf-hint'),hintDef=hint.innerHTML;
  const setHint=(kind)=>{row.classList.toggle('err',kind==='err');row.classList.toggle('ok',kind==='ok');hint.classList.toggle('err',kind==='err');
    hint.innerHTML=kind==='err'?`${icon('pf-warn',14)}<span>Telefon raqamini to'g'ri kiriting</span>`:hintDef};
  inp.oninput=()=>{setHint('');
    const v=inp.value;if(inp.selectionStart===v.length&&/^\s*\+?\s*9?9?8/.test(v)){const f=pfFmt(v,false);if(f!==v)inp.value=f}};
  inp.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();inp.blur()}};
  inp.onchange=async()=>{
    const raw=inp.value.trim();
    if(raw&&!/\d/.test(raw)){setHint('err');return}   // faqat harflar: jimgina o'chirib yubormaymiz, xato ko'rsatamiz
    const v=pfFmt(raw,true);inp.value=v;
    if(!pfPhoneOk(v)){setHint('err');return}
    const nz=x=>String(x||'').replace(/[^\d+]/g,'');
    if(nz(v)===nz(p._saved)){setHint('');return}
    p.phone=v;row.classList.add('busy');const ok=await pfSend({phone:v});row.classList.remove('busy');
    if(!ok){inp.value=p._saved||'';p.phone=p._saved;setHint('err');hint.querySelector('span').textContent=p._err||"Telefon raqamini to'g'ri kiriting";return}
    setHint('ok');toast('Saqlandi');setTimeout(()=>row.classList.remove('ok'),2200);
  };
  /* eslatmalar: butun qator bosiladi (katta teginish maydoni), optimistik, xatoda qaytariladi */
  const sw=$('#pn'),nrow=$('#pf-nrow');let pend=0;
  const paint=()=>{sw.classList.toggle('on',!!p.notify);sw.setAttribute('aria-checked',!!p.notify)};
  const tgl=async e=>{if(e)e.preventDefault();p.notify=!p.notify;paint();haptic();pend++;
    const ok=await pfSend({notify:p.notify});pend--;
    if(!ok&&!pend){p.notify=p._notify;paint()}};
  nrow.onclick=tgl;sw.onkeydown=e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();tgl()}};
  $('.pf-ai').onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openBotAI()}};
  /* hisobni o'chirish */
  const pd=$('#pd');
  pd.onclick=async()=>{
    if(pd.classList.contains('load'))return;
    const ok=await mbConfirm({ic:'pf-warn',title:"Hisobni o'chirasizmi?",text:"Hisobingiz va barcha ma'lumotlaringiz o'chiriladi, faol bronlar bekor qilinadi. Bu amalni qaytarib bo'lmaydi.",ok:"Ha, o'chirish",no:'Orqaga'});
    if(!ok)return;
    pd.classList.add('load');
    try{await api('/profile/delete',{confirm:true});
      S.me=null;S.prof=null;S.favs=new Set();S._mbRows=null;S._mbAt=0;S.pseg=null;
      try{localStorage.removeItem('phone')}catch(e){}
      haptic('medium');toast("Hisob o'chirildi");go('home')}
    catch(e){pd.classList.remove('load');toast(mbMsg(e),'err')}
  };
}

/* ---------- SEVIMLILAR ---------- */
const pfFavEmpty=()=>`<div class="pf-empty rise"><div class="pf-eic">${icon('heart',36)}<i></i></div><h3>Hali sevimli barber yo'q</h3><p>Barber kartasidagi yurakchani bosing</p><button class="btn" onclick="go('home')">${icon('search',18)}<span>Barberlarni ko'rish</span></button></div>`;
async function pfUnfav(id,btn){
  if(btn.disabled)return;
  haptic('medium');btn.disabled=true;
  try{
    const r=await api('/favorites',{barber:id});
    if(r.fav){S.favs.add(id);btn.disabled=false;return}
    S.favs.delete(id);
    const row=btn.closest('.pf-fr');row.style.height=row.offsetHeight+'px';void row.offsetHeight;row.classList.add('out');
    setTimeout(()=>{row.remove();const n=document.querySelectorAll('.pf-fr').length,c=$('#pf-fc');
      if(c)c.textContent=n;if(!n){const l=$('#pf-fl');if(l)l.innerHTML=pfFavEmpty();const h=$('.pf-fcount');if(h)h.remove()}},420);
  }catch(e){btn.disabled=false;toast(mbMsg(e),'err')}
}
async function FavP(){
  const tok=S._pfTok=(S._pfTok||0)+1;
  setPage(`<div class="pf pf-pad"><div class="pf-fsk"><i></i><i></i><i></i></div></div>`,navbar('Sevimlilar'));
  const put=html=>{const pg=app.querySelector('.page');if(tok===S._pfTok&&pg&&pg.querySelector('.pf-fsk'))pg.innerHTML=navbar('Sevimlilar')+html};
  try{
    const p=new URLSearchParams();if(S.loc){p.set('lat',S.loc.lat);p.set('lng',S.loc.lng)}
    const [all,ids]=await Promise.all([api('/barbers?'+p),api('/favorites')]);S.favs=new Set(ids);
    const rows=all.filter(b=>S.favs.has(b.id));
    put(`<div class="pf"><div class="pf-fhd"><div><span class="eyebrow">Sevimlilar</span><h1>Sevimli barberlar</h1></div>${rows.length?`<span class="pf-fcount"><span class="pf-fi-ic">${icon('heart-fill',14)}</span><b id="pf-fc">${rows.length}</b></span>`:''}</div>
      <div id="pf-fl">${rows.length?rows.map((b,i)=>`<div class="pf-fr rise" style="--i:${Math.min(i,8)}" role="button" tabindex="0" onclick="push(()=>Detail(${b.id}))" onkeydown="if(event.key==='Enter')this.click()"><div class="pf-fa" ${mbPh(b)}><span class="pf-in">${mbIni(b)}</span></div>
        <div class="pf-fb"><b>${esc(b.name)}</b>${(b.shop||b.distance!=null)?`<small>${icon('pin',13)}<span>${esc(b.shop||'')}${b.distance!=null?(b.shop?' · ':'')+dist(b.distance):''}</span></small>`:''}<span class="pf-fs">${b.rating?`${icon('star-fill',14)}<b>${(+b.rating).toFixed(1)}</b>`:`<em>Yangi</em>`}${b.open_now?`<i class="pf-op"><span>Ochiq</span></i>`:''}</span></div>
        <button class="pf-fx" aria-label="${esc(mbT('Sevimlilardan olib tashlash'))}" onclick="event.stopPropagation();pfUnfav(${b.id},this)">${icon('heart-fill',21)}</button></div>`).join(''):pfFavEmpty()}</div></div>`);
  }catch(e){put(pfErr(mbMsg(e),'FavP()'))}
}
trSelf();   /* ru-c/ru-d dan keyin ham: o'z-o'ziga tarjima yozuvlarini olib tashlash */
