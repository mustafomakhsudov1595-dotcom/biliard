/* =====================================================================
   HOME — Barberlar ro'yxati (A soha: mijoz oqimi)
   Ichki yordamchilar `hm` prefiksi bilan: detail.js va booking.js ham ulardan foydalanadi.
   ===================================================================== */
Object.assign(ICONS,{
  'hm-alert':'<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4M12 17h.01"/>',
});
Object.assign(RU,{
  'Xayrli tun':'Доброй ночи','Xayrli tong':'Доброе утро','Xayrli kun':'Добрый день','Xayrli kech':'Добрый вечер',
  'Salom,':'Привет,','Salom!':'Привет!','Sizga yaqin eng yaxshi barberlar':'Лучшие барберы рядом с вами',
  'Yaqin':'Рядом','Sevimli':'Избранное','Arzon':'Дёшево','Tavsiya etilgan':'Рекомендуем','Yangi':'Новый',
  'Yaqin atrofda':'Рядом со мной',"Joylashuv o'chiq":'Геолокация выкл.','Joylashuv yoqilmagan':'Геолокация выключена',
  "Masofani ko'rish va eng yaqin barberlarni topish uchun ruxsat bering":'Разрешите доступ, чтобы видеть расстояние и ближайших барберов',
  'Yoqish':'Включить',"Boshlang'ich narx":'Цена от','AI uslubi':'AI-стиль','Tozalash':'Очистить',
  "Sevimlilar bo'sh":'В избранном пусто',"Yurakcha tugmasini bosib barberni saqlang":'Нажмите на сердечко, чтобы сохранить барбера',
  "Barchasini ko'rsatish":'Показать всех',"Hozir ochiq barber yo'q":'Сейчас нет открытых барберов',
  "Barcha barberlar hozir yopiq. Boshqa kunga bron qilishingiz mumkin":'Все барберы сейчас закрыты. Можно записаться на другой день',
  "Qidiruvni tozalash":'Сбросить поиск',"Natija topilmadi":'Ничего не найдено',"Birozdan so'ng qayta urinib ko'ring":'Попробуйте ещё раз чуть позже',
  'Yangilash':'Обновить','Ulanishda xatolik':'Ошибка соединения','Qayta urinish':'Повторить','Sevimlilarga qo\'shish':'В избранное',
  'Server xatosi':'Ошибка сервера','Xatolik':'Ошибка',"so'm":'сум','daq':'мин','m':'м','km':'км'
});

const hmSt={rows:null,seq:0};
const hmMoney=n=>`<b class="hm-num">${Number(n).toLocaleString('ru-RU').replace(/\s/g,' ')}</b> <small>so'm</small>`;
function hmHue(s){let h=0;for(const c of String(s==null?'':s))h=(h*31+c.charCodeAt(0))>>>0;return h%360}
/* Foto yoki gradient (foto bo'lmasa ham chiroyli) */
function hmBg(b){
  const h=hmHue(b.name||b.id),g=`linear-gradient(135deg,hsl(${h} 34% 27%),hsl(${(h+46)%360} 38% 10%))`;
  return b.photo?`style="background-image:url('${esc(b.photo)}'),${g}"`:`style="background-image:${g}"`;
}
const hmIni=b=>b.photo?'':`<span class="hm-ini">${esc((b.name||'?').trim()[0]||'?')}</span>`;
/* Tasdiqlangan barber belgisi (ikonka) */
const hmVer=(s=18)=>`<svg class="ic hm-ver" width="${s}" height="${s}" viewBox="0 0 24 24" role="img" aria-label="Tasdiqlangan"><path d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z" fill="currentColor"/><path d="m9 12 2 2 4-4" fill="none" stroke="#1a1204" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const hmRate=(r,n)=>n?`<span class="hm-rate">${stars(r)}<b>${Number(r).toFixed(1)}</b><span class="hm-rc">(${n})</span></span>`:`<span class="hm-new">${icon('sparkles',13)}<span>Yangi</span></span>`;
/* masofa: son va birlik alohida matn tugunlari (RU tarjimasi uchun) */
const hmDistT=d=>d==null?'':d<1?`<span>${Math.round(d*1000)}</span> <span>m</span>`:`<span>${d.toFixed(1)}</span> <span>km</span>`;
const hmDist=d=>d==null?'':`<span class="hm-dist">${icon('navigation',12)}<span>${hmDistT(d)}</span></span>`;
function hmGreet(){const h=new Date().getHours();return h<5?'Xayrli tun':h<12?'Xayrli tong':h<18?'Xayrli kun':'Xayrli kech'}

const HM_FILTERS=[['near','locate','Yaqin'],['fav','heart','Sevimli'],['top','star','Reyting'],['cheap','wallet','Arzon'],['open','clock','Ochiq']];

async function Home(){
  hmSt.rows=null;hmSt.seq++;
  const u=tg&&tg.initDataUnsafe&&tg.initDataUnsafe.user,nm=u&&u.first_name?String(u.first_name).trim():'';
  setPage(`<div class="hm">
    <div class="hm-head rise" style="--i:0">
      <div class="hm-brand"><span class="hm-logo">${icon('pole',21)}</span><span class="hm-wm">Barber Book</span></div>
      <button class="hm-loc" id="hmloc" onclick="askLoc()"></button>
    </div>
    <div class="hm-hello rise" style="--i:1">
      <div class="eyebrow">${hmGreet()}</div>
      <h1>${nm?`<span>Salom,</span> <em>${esc(nm)}</em>`:'<em>Salom!</em>'}</h1>
      <p>Sizga yaqin eng yaxshi barberlar</p>
    </div>
    ${S.pickStyle?`<div class="hm-ai rise" style="--i:2" onclick="S.pickStyle=null;Home()" role="button">${icon('sparkles',16)}<span>AI uslubi</span><b>${esc(S.pickStyle)}</b><span class="hm-ai-x">${icon('x',14)}</span></div>`:''}
    <label class="hm-search rise" style="--i:2"><span class="hm-s-ic">${icon('search',20)}</span><input id="q" type="text" enterkeyhint="search" autocomplete="off" autocorrect="off" placeholder="Ism, salon yoki manzil" value="${esc(S.q)}"><button class="hm-clr ${S.q?'on':''}" id="qclr" type="button" aria-label="Tozalash">${icon('x',16)}</button></label>
    <div id="hmsent" class="hm-sent"></div>
    <div class="hm-bar" id="hmbar"><div class="chips hm-chips rise" style="--i:3">${HM_FILTERS.map(([k,ic,l])=>`<button class="chip ${S.filter===k?'on':''}" data-k="${k}" onclick="hmFilter('${k}')">${icon(ic,17)}<span>${l}</span></button>`).join('')}</div></div>
    <div id="list">${hmSkel()}</div>
  </div>`);
  hmPill();
  const q=$('#q'),clr=$('#qclr');let t;
  q.oninput=e=>{S.q=e.target.value;clr.classList.toggle('on',!!S.q);clearTimeout(t);t=setTimeout(loadList,300)};
  q.onkeydown=e=>{if(e.key==='Enter')q.blur()};
  clr.onclick=()=>{q.value='';S.q='';clr.classList.remove('on');loadList();q.focus()};
  const sent=$('#hmsent'),bar=$('#hmbar');
  if(sent&&bar&&window.IntersectionObserver)new IntersectionObserver(([e])=>bar.classList.toggle('stuck',!e.isIntersecting),{threshold:0}).observe(sent);
  const ask=!S.loc&&!S.locAsked;
  loadList();
  const b=qs.get('barber');if(b){qs.delete('barber');history.replaceState(null,'',location.pathname);push(()=>Detail(+b))}
  if(ask){S.locAsked=1;const l=await getLoc();if(l){S.loc=l;hmPill();loadList()}else hmPill()}
}

/* Joylashuv "pill"i holati */
function hmPill(){
  const el=$('#hmloc');if(!el)return;
  el.className='hm-loc '+(S.loc?'on':'off');
  el.innerHTML=S.loc?`${icon('locate',16)}<span>Yaqin atrofda</span>`:`${icon('pin',16)}<span>Joylashuv o'chiq</span>`;
}
function hmFilter(k){
  S.filter=k;haptic();
  document.querySelectorAll('.hm-chips .chip').forEach(c=>c.classList.toggle('on',c.dataset.k===k));
  hmDraw();
}

async function loadList(){
  const box=$('#list');if(!box)return;
  const seq=++hmSt.seq;
  const p=new URLSearchParams();if(S.loc){p.set('lat',S.loc.lat);p.set('lng',S.loc.lng)}if(S.q)p.set('q',S.q);
  if(hmSt.rows)box.classList.add('hm-busy');else box.innerHTML=hmSkel();
  try{
    const rows=await api('/barbers?'+p);
    try{S.favs=new Set(await api('/favorites'))}catch(e){}
    if(seq!==hmSt.seq||!$('#list'))return;
    hmSt.rows=rows;hmDraw();
  }catch(e){
    if(seq!==hmSt.seq||!$('#list'))return;
    hmSt.rows=null;box.classList.remove('hm-busy');box.innerHTML=hmError(e.message);
  }
}
async function askLoc(){
  const l=await getLoc();S.loc=l;hmPill();
  if(!l)toast("Telegram sozlamalarida joylashuvga ruxsat bering");
  loadList();
}

/* ---------- chizish ---------- */
function hmDraw(){
  const box=$('#list');if(!box||!hmSt.rows)return;
  box.classList.remove('hm-busy');
  let rows=hmSt.rows.slice();
  if(S.filter==='fav')rows=rows.filter(b=>S.favs.has(b.id));
  if(S.filter==='top')rows.sort((a,b)=>b.rating-a.rating);
  if(S.filter==='cheap')rows.sort((a,b)=>(a.price_from||1e12)-(b.price_from||1e12));
  if(S.filter==='open')rows=rows.filter(b=>b.open_now);
  if(!rows.length){box.innerHTML=hmEmpty();return}
  const ads=rows.filter(b=>b.promoted),rail=ads.length&&!S.q;
  box.innerHTML=
    (!S.loc?`<div class="hm-banner rise" style="--i:0"><span class="hm-b-ic">${icon('pin',22)}</span><div class="grow"><b>Joylashuv yoqilmagan</b><small>Masofani ko'rish va eng yaqin barberlarni topish uchun ruxsat bering</small></div><button class="btn sm" onclick="askLoc()">Yoqish</button></div>`:'')+
    (rail?`<div class="hm-sh hm-top-sh rise" style="--i:1"><span class="hm-sh-ic">${icon('crown-fill',16)}</span><h2>Tavsiya etilgan</h2></div><div class="rail hm-rail">${ads.map((b,i)=>hmTop(b,i+2)).join('')}</div>`:'')+
    `<div class="hm-sh rise" style="--i:${rail?3:1}"><h2>${rail?'Barchasi':'Barberlar'}</h2><span class="hm-count">${rows.length}</span></div>`+
    rows.map((b,i)=>hmCard(b,i+(rail?4:2))).join('');
}

/* TOP rail: oltin ramkali mini kartochka */
function hmTop(b,i){
  return `<div class="hm-tc rise" style="--i:${Math.min(i,8)}" onclick="push(()=>Detail(${b.id}))"><div class="hm-tc-in">
    <div class="hm-tp"><div class="hm-img" ${hmBg(b)}></div>${hmIni(b)}<div class="hm-scrim"></div>
      <span class="hm-top abs">${icon('crown-fill',12)}<span>TOP</span></span>${b.discount?`<span class="hm-mini-off">−${b.discount}%</span>`:''}
      <span class="badge ${b.open_now?'open':'closed'} hm-tbadge">${b.open_now?'Ochiq':'Yopiq'}</span></div>
    <div class="hm-tb">
      <div class="hm-tn"><span>${esc(b.name)}</span>${b.verified?hmVer(16):''}</div>
      <div class="hm-ts">${esc(b.shop||b.address||'')}</div>
      <div class="hm-tr">${hmRate(b.rating,b.reviews)}</div>
      <div class="hm-tf">${hmDist(b.distance)||'<span></span>'}${b.price_from?`<span class="hm-tp-price">${hmMoney(b.price_from)}</span>`:''}</div>
    </div></div></div>`;
}

/* Katta ro'yxat kartochkasi */
function hmCard(b,i){
  const fv=S.favs.has(b.id);
  return `<article class="hm-card rise ${b.promoted?'gold':''}" style="--i:${Math.min(i,8)}" onclick="push(()=>Detail(${b.id}))">
    <div class="hm-ph"><div class="hm-img" ${hmBg(b)}></div>${hmIni(b)}<div class="hm-scrim"></div>
      <div class="hm-badges"><span class="badge ${b.open_now?'open':'closed'}">${b.open_now?'Ochiq':'Yopiq'}</span>${b.promoted?`<span class="hm-top">${icon('crown-fill',13)}<span>TOP</span></span>`:''}</div>
      ${b.discount?`<div class="hm-ribbon"><span>−${b.discount}%</span></div>`:''}
      <div class="hm-ov"><div class="hm-nm"><span>${esc(b.name)}</span>${b.verified?hmVer(20):''}</div>${b.shop?`<div class="hm-shop">${esc(b.shop)}</div>`:''}</div>
      <button class="heart hm-heart ${fv?'on':''}" aria-label="Sevimlilarga qo'shish" onclick="event.stopPropagation();fav(${b.id},this)">${icon(fv?'heart-fill':'heart',21)}</button>
    </div>
    <div class="hm-body">
      <div class="hm-r1">${hmRate(b.rating,b.reviews)}${hmDist(b.distance)}</div>
      ${b.address?`<div class="hm-addr">${icon('pin',14)}<span>${esc(b.address)}</span></div>`:''}
      <div class="hm-r3">${b.price_from?`<div class="hm-pr"><small>Boshlang'ich narx</small>${hmMoney(b.price_from)}</div>`:'<span></span>'}<span class="hm-go"><span>Bron qilish</span>${icon('arrow-right',16)}</span></div>
    </div>
  </article>`;
}

/* ---------- holatlar: skeleton / bo'sh / xato ---------- */
function hmSkel(){
  const one=`<div class="hm-sk"><div class="hm-sk-ph"></div><div class="hm-sk-b"><i style="width:46%;height:18px"></i><i style="width:78%"></i><div class="hm-sk-r"><i style="width:34%;height:22px"></i><i style="width:26%;height:22px"></i></div></div></div>`;
  return `<div class="hm-sk-sh"><i></i></div><div class="hm-sk-rail"><div class="hm-sk hm-sk-s"><div class="hm-sk-ph"></div></div><div class="hm-sk hm-sk-s"><div class="hm-sk-ph"></div></div></div>${one}${one}`;
}
function hmState(ic,title,text,btn,cls){
  return `<div class="hm-empty rise ${cls||''}"><div class="hm-e-ic">${icon(ic,36)}</div><h3>${title}</h3><p>${text}</p>${btn||''}</div>`;
}
function hmEmpty(){
  if(S.filter==='fav')return hmState('heart',"Sevimlilar bo'sh","Yurakcha tugmasini bosib barberni saqlang",`<button class="btn sm" onclick="hmFilter('near')">Barchasini ko'rsatish</button>`);
  if(S.filter==='open')return hmState('clock',"Hozir ochiq barber yo'q","Barcha barberlar hozir yopiq. Boshqa kunga bron qilishingiz mumkin",`<button class="btn sm" onclick="hmFilter('near')">Barchasini ko'rsatish</button>`);
  if(S.q)return hmState('search','Hozircha barber topilmadi',`«${esc(S.q)}»`,`<button class="btn sm" onclick="$('#qclr').click()">Qidiruvni tozalash</button>`);
  return hmState('pole','Hozircha barber topilmadi',"Birozdan so'ng qayta urinib ko'ring",`<button class="btn sm" onclick="loadList()">Yangilash</button>`);
}
function hmError(msg){
  return hmState('hm-alert','Ulanishda xatolik',esc(msg||'Xatolik'),`<button class="btn sm" onclick="loadList()">Qayta urinish</button>`,'err');
}
