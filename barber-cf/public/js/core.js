/* =====================================================================
   CORE — Telegram integratsiya, holat, router, umumiy yordamchilar.
   Boshqa modullar chaqiradigan barcha nomlar (DESIGN.md §3) o'zgarmagan.
   ===================================================================== */
const tg=window.Telegram&&Telegram.WebApp;
const HTML=document.documentElement;
const BG='#07070b';
/* localStorage ba'zi webview'larda xato beradi — hamma joyda xavfsiz o'ram */
const LS={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}},del(k){try{localStorage.removeItem(k)}catch(e){}}};
const reduceMotion=()=>{try{return matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){return false}};

/* ---------- Telegram: rang, safe-area, viewport, hayot sikli ---------- */
function tgChrome(){try{tg.setHeaderColor(BG);tg.setBackgroundColor(BG);tg.setBottomBarColor&&tg.setBottomBarColor(BG)}catch(e){}}
/* safeAreaInset (qurilma) + contentSafeAreaInset (Telegram sarlavhasi, to'liq ekran rejimida) -> CSS o'zgaruvchilar.
   app.css: --st = max(env(top), --tg-st) + --tg-ct, --sb = max(env(bottom), --tg-sb). viewportStableHeight -> --vh (klaviatura sakrashisiz). */
function applyInsets(){
  try{
    const st=HTML.style,sa=(tg&&tg.safeAreaInset)||{},ca=(tg&&tg.contentSafeAreaInset)||{},px=v=>(+v||0)+'px';
    st.setProperty('--tg-st',px(sa.top));st.setProperty('--tg-sb',px(sa.bottom));st.setProperty('--tg-ct',px(ca.top));
    st.setProperty('--tg-sl',px(Math.max(+sa.left||0,+ca.left||0)));st.setProperty('--tg-sr',px(Math.max(+sa.right||0,+ca.right||0)));
    const h=tg&&(tg.viewportStableHeight||tg.viewportHeight);if(h>240)st.setProperty('--vh',h+'px');
    HTML.classList.toggle('has-st',((+sa.top||0)+(+ca.top||0))>0);
  }catch(e){}
}
function setPaused(p){HTML.classList.toggle('paused',!!p)}
if(tg){
  try{tg.ready();tg.expand()}catch(e){}
  tgChrome();applyInsets();
  try{tg.disableVerticalSwipes&&tg.disableVerticalSwipes()}catch(e){}
  ['viewportChanged','safeAreaChanged','contentSafeAreaChanged'].forEach(ev=>{try{tg.onEvent(ev,applyInsets)}catch(e){}});
  try{tg.onEvent('themeChanged',tgChrome)}catch(e){}
  try{tg.onEvent('activated',()=>setPaused(false));tg.onEvent('deactivated',()=>setPaused(true))}catch(e){}
}
/* sahifa fonda — animatsiyalar to'xtaydi (batareya) */
document.addEventListener('visibilitychange',()=>setPaused(document.hidden));

/* ---------- Asosiy yordamchilar ---------- */
const $=s=>document.querySelector(s);
const $$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>Number(n).toLocaleString('ru-RU').replace(/[\u00a0\u202f]/g,' ')+" so'm";
const DAYS=['Du','Se','Ch','Pa','Ju','Sh','Ya'],DAYL=['Yak','Dush','Sesh','Chor','Pay','Jum','Shan'];
const MON=['yanvar','fevral','mart','aprel','may','iyun','iyul','avgust','sentabr','oktabr','noyabr','dekabr'];
const ST={pending:'Kutilmoqda',confirmed:'Tasdiqlangan',cancelled:'Bekor qilingan',done:'Bajarilgan',noshow:'Kelmadi'};
const S={favs:new Set(),tab:'home',loc:null,me:null,q:'',filter:'near',stack:[]};
const qs=new URLSearchParams(location.search);
/* initData: Telegram obyektidan, bo'lmasa URL hash (#tgWebAppData=...) dan — skript kech yuklansa ham avtorizatsiya ishlaydi */
const initData=()=>{if(tg&&tg.initData)return tg.initData;try{return new URLSearchParams(location.hash.slice(1)).get('tgWebAppData')||''}catch(e){return ''}};
async function api(path,body){
  const o={headers:{'X-Init-Data':initData(),'X-Dev-User':qs.get('dev')||'1'}};
  if(body!==undefined){o.method='POST';o.headers['Content-Type']='application/json';o.body=JSON.stringify(body)}
  /* 30s timeout: osilib qolgan tarmoq "Internet aloqasi yo'q" (TypeError) ko'rinishida qaytadi */
  const ac=window.AbortController?new AbortController():null,tm=ac&&setTimeout(()=>ac.abort(),30000);if(ac)o.signal=ac.signal;
  try{
    let r;try{r=await fetch('/api'+path,o)}catch(e){throw(e&&e.name==='AbortError')?new TypeError('Failed to fetch (timeout)'):e}
    const j=await r.json().catch(()=>({error:'Server xatosi'}));
    if(!r.ok)throw new Error(j.error||'Xatolik');return j;
  }finally{if(tm)clearTimeout(tm)}
}

/* ---------- Toast (aria-live, ikonka, xato = qizil + haptic) ---------- */
function toast(m,type){
  document.querySelectorAll('.toast').forEach(x=>{clearTimeout(x._t);x.remove()});
  const t=document.createElement('div'),err=type==='err';
  t.className='toast'+(err?' err':'');t.setAttribute('role',err?'alert':'status');
  t.innerHTML=`<span class="t-ic">${icon(err?'alert':'check',16)}</span><span class="t-tx">${esc(m)}</span>`;
  document.body.appendChild(t);if(err)haptic('error');
  t._t=setTimeout(()=>{t.classList.add('out');setTimeout(()=>t.remove(),380)},err?3400:2600);
}
/* Yulduzlar: SVG maska (har qanday shriftda bir xil), kenglik shrift o'lchamidan (em) */
const stars=r=>{const v=Math.max(0,Math.min(5,+r||0));return `<span class="stars" role="img" aria-label="${v.toFixed(1)} / 5" style="--p:${v/5*100}%"></span>`};
function confetti(){
  if(reduceMotion())return;haptic('success');
  const c=['#ffe49a','#f6c453','#ff9a1f','#ff6a3d','#7c5cff','#22d3c5','#ffffff'],n=HTML.classList.contains('lite')?34:70;
  for(let i=0;i<n;i++){const e=document.createElement('i');e.className='cf';e.style.cssText=`left:${Math.random()*100}vw;background:${c[i%7]};--x:${(Math.random()-.5)*180}px;--r:${Math.random()*720}deg;--d:${1.6+Math.random()*1.5}s;animation-delay:${Math.random()*.4}s;border-radius:${Math.random()>.5?'50%':'2px'}`;document.body.appendChild(e);setTimeout(()=>e.remove(),3800)}
}
const dark=()=>true; // ilova doim qorong'i mavzuda
/* Haptik: 'light|medium|heavy|rigid|soft' (zarba), 'success|warning|error' (bildirishnoma), 'select' (tanlov) */
function haptic(t='light'){try{const h=tg.HapticFeedback;if(t==='success'||t==='warning'||t==='error')h.notificationOccurred(t);else if(t==='select')h.selectionChanged();else h.impactOccurred(t)}catch(e){}}
function ph(b){return b.photo?`style="background-image:url('${esc(b.photo)}'),linear-gradient(135deg,#2b2b36,#14141c)"`:''}
function initial(b){return b.photo?'':esc((b.name||'?')[0])}
/* masofa: oddiy matn qaytaradi. RU tilida birlik darrov tarjima qilinadi (m->м, km->км); qo'shimcha: trNode "123 m" kabi matnlarni ham tarjima qiladi */
function dist(d){if(d==null)return '';const ru=LANG==='ru';return d<1?Math.round(d*1000)+' '+(ru?'м':'m'):d.toFixed(1)+' '+(ru?'км':'km')}
const app=$('#app');

/* ---------- Ikonka-faqat elementlar uchun accessible nom ---------- */
const iconBtn=(name,label,onclick,cls='',size=22)=>`<button type="button" class="iconbtn ${cls}" aria-label="${esc(label)}"${onclick?` onclick="${onclick}"`:''}>${icon(name,size)}</button>`;
function setBusy(b,on){if(!b)return;b.classList.toggle('busy',!!on);b.disabled=!!on;if(on)b.setAttribute('aria-busy','true');else b.removeAttribute('aria-busy')}
const LBL_SEL='button,[role=button],a[href],input:not([type=hidden]),textarea,select';
function label1(e){
  if(e.hasAttribute('aria-label')||e.hasAttribute('aria-labelledby')||e.getAttribute('title'))return;
  if(e.tagName==='INPUT'||e.tagName==='TEXTAREA'||e.tagName==='SELECT'){if(e.labels&&e.labels.length)return;const p=e.getAttribute('placeholder');if(p)e.setAttribute('aria-label',p);return}
  if((e.textContent||'').trim())return;
  const s=e.querySelector('svg[data-ic]'),t=s&&IC_LABEL[s.getAttribute('data-ic')];
  if(t)e.setAttribute('aria-label',LANG==='ru'&&RU[t]?RU[t]:t);
}
function autoLabel(n){if(n.nodeType!==1)return;try{if(n.matches(LBL_SEL))label1(n);n.querySelectorAll(LBL_SEL).forEach(label1)}catch(e){}}

/* ---------- Router ---------- */
const TABS=[['home','pole','Barber'],['map','map','Xarita'],['top','trophy','Reyting'],['bookings','calendar','Bronlar'],['profile','user','Profil']];
/* tabbar HTML (bir marta chiziladi; #tabs ichida doimiy turadi => indikator tablar orasida siljiydi) */
function tabbar(){
  const i=Math.max(0,TABS.findIndex(t=>t[0]===S.tab));
  return `<div class="tabfade"></div><nav class="tabbar" role="tablist" aria-label="Menu" style="--n:${TABS.length};--i:${i}"><div class="ind"></div>${TABS.map(([k,ic,l])=>`<button type="button" role="tab" data-tab="${k}" aria-selected="${S.tab===k}" class="${S.tab===k?'on':''}" onclick="tabTap('${k}')">${icon(ic,25)}<span>${l}</span>${S.badge&&S.badge[k]?'<i class="dot"></i>':''}</button>`).join('')}</nav>`;
}
function syncTabs(show){
  const box=$('#tabs');if(!box)return;
  if(!box.firstChild)box.innerHTML=tabbar();
  const bar=box.querySelector('.tabbar'),fade=box.querySelector('.tabfade'),i=Math.max(0,TABS.findIndex(t=>t[0]===S.tab));
  bar.style.setProperty('--i',i);
  bar.querySelectorAll('button').forEach(b=>{const on=b.dataset.tab===S.tab;if(b.classList.contains('on')!==on)b.classList.toggle('on',on);b.setAttribute('aria-selected',on);if(on)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
  bar.classList.toggle('off',!show);bar.toggleAttribute('inert',!show);fade.classList.toggle('off',!show||S.tab==='map');
}
/* tab belgisi (nuqta): setBadge('bookings',true) */
function setBadge(k,on){S.badge=S.badge||{};S.badge[k]=!!on;const b=document.querySelector(`.tabbar button[data-tab="${k}"]`);if(!b)return;let d=b.querySelector('.dot');if(on&&!d){d=document.createElement('i');d.className='dot';b.appendChild(d)}else if(!on&&d)d.remove()}
/* tabbar bosilishi: o'sha tab ochiq va pastga skroll qilingan bo'lsa — tepaga silliq qaytadi; aks holda go() */
function tabTap(k){
  if(k===S.tab&&!S.stack.length&&(window.scrollY||0)>80){haptic('light');window.scrollTo({top:0,behavior:reduceMotion()?'auto':'smooth'});return}
  go(k);
}
function go(t){
  if(t===S.tab&&!S.stack.length){haptic('light');render();return}
  haptic('select');
  const a=TABS.findIndex(x=>x[0]===S.tab),b=TABS.findIndex(x=>x[0]===t);
  S._pop=0;S._dir=b>a?1:-1;clearTimeout(S._dt);S._dt=setTimeout(()=>{S._dir=0},700);   // sahifa o'tish yo'nalishi (setPage ko'p marta chaqirilsa ham bir xil)
  S.tab=t;S.stack=[];render();
}
/* sahifa funksiyasini xavfsiz ishga tushirish: sinxron xato va rad etilgan Promise ham ushlanadi */
function run(fn){S._set=0;try{const r=fn();if(r&&typeof r.catch==='function')r.catch(pageFail)}catch(e){pageFail(e)}}
function push(fn){S.stack.push(fn);haptic('light');S._pop=0;run(fn)}
function back(){
  S.stack.pop();haptic('light');S._pop=1;clearTimeout(S._pt);S._pt=setTimeout(()=>{S._pop=0},700);
  const f=S.stack[S.stack.length-1];f?run(f):render(1);
}
let _bb=0;
function tgBack(show){try{if(!tg||!tg.BackButton)return;if(show){if(!_bb){tg.BackButton.onClick(back);_bb=1}tg.BackButton.show()}else tg.BackButton.hide()}catch(e){}}
function setPage(html,nav,mode){
  /* rejim: tab (pastdan, yo'nalish bilan) | push (o'ngdan) | pop (chapdan; orqaga) */
  mode=mode||(S._pop?'pop':(nav?'push':'tab'));
  const d=mode==='tab'?S._dir:0;S._set=1;
  app.innerHTML=`<div class="page ${mode}${d>0?' dir-r':d<0?' dir-l':''}">${nav||''}${html}</div>`;
  window.scrollTo(0,0);
  HTML.dataset.view=nav?'inner':S.tab;
  syncTabs(!nav);tgBack(!!nav);
}
function navbar(t,right){return `<div class="nav"><button class="back" onclick="back()" aria-label="Orqaga">${icon('chevron-left',22)}<span>Orqaga</span></button><span>${esc(t)}</span>${right||''}</div>`}

/* ---------- Xato holati: butun ekran + "Qayta urinish" ---------- */
const isOffline=e=>{const m=String(e&&e.message||'');return (e&&e.name==='TypeError')||/failed to fetch|networkerror|load failed|network request failed|timeout/i.test(m)};
function fatalRetry(){const f=S._retry;S._retry=null;if(typeof f==='function')run(f);else render()}
function fatal(e,retry){
  const off=isOffline(e),inner=S.stack.length;
  try{(off?console.warn:console.error)(e)}catch(_){}
  S._retry=retry||(inner?S.stack[S.stack.length-1]:null);
  const msg=off?"Aloqani tekshirib, qayta urinib ko'ring":esc(String(e&&e.message||'Xatolik'));
  app.innerHTML=`<div class="page tab">${inner?navbar(''):''}<div class="fatal"><div class="f-ic"><i></i>${icon(off?'wifi-off':'alert',44)}</div><h2 class="f-t">${off?"Internet aloqasi yo'q":'Nimadir noto\'g\'ri ketdi'}</h2><p>${msg}</p><button class="btn" onclick="fatalRetry()">${icon('refresh',19)}<span>Qayta urinish</span></button>${inner?'':`<button class="btn sec" onclick="go('home')">${icon('pole',19)}<span>Bosh sahifa</span></button>`}</div></div>`;
  HTML.dataset.view='inner';syncTabs(!inner);tgBack(!!inner);
}
/* modul funksiyasi o'z xatosini ushlamagan bo'lsa: skeletda qotib qolgan bo'lsa — butun ekran xato, aks holda toast */
function pageFail(e){
  const pg=app.querySelector('.page'),stuck=!S._set||!pg||pg.querySelector('.sk,[class*="-sk"],[class*="skel"],[class*="-fsk"]')||pg.textContent.trim().length<30;
  if(stuck)fatal(e);else{try{console.warn(e)}catch(_){}toast(isOffline(e)?"Internet aloqasi yo'q":'Xatolik yuz berdi','err')}
}
addEventListener('error',e=>{if(!app.querySelector('.page'))fatal(e.error||new Error(e.message))});
addEventListener('unhandledrejection',e=>{if(!app.querySelector('.page'))fatal(e.reason)});

/* ---------- Til (UZ/RU) ---------- */
const RU={"Barber": "Барбер", "Xarita": "Карта", "AI": "AI", "Reyting": "Рейтинг", "Bronlar": "Записи", "Profil": "Профиль", "Barberlar": "Барберы", "Ism, salon yoki manzil": "Имя, салон или адрес", "📍 Yaqin": "📍 Рядом", "❤️ Sevimli": "❤️ Избранное", "⭐ Reyting": "⭐ Рейтинг", "💰 Arzon": "💰 Дёшево", "🟢 Ochiq": "🟢 Открыто", "🚀 Tavsiya etilgan": "🚀 Рекомендуем", "Barchasi": "Все", "Ochiq": "Открыто", "Yopiq": "Закрыто", "● Ochiq": "● Открыто", "Hozircha barber topilmadi": "Барберы пока не найдены", "Xizmatlar": "Услуги", "Sharhlar": "Отзывы", "Ish namunalari": "Примеры работ", "🗺 Xaritada": "🗺 На карте", "📞 Qo'ng'iroq": "📞 Позвонить", "Xizmatni tanlang": "Выберите услугу", "Vaqtni tanlang": "Выберите время", "Sana": "Дата", "Bo'sh vaqtlar": "Свободное время", "Ma'lumotlaringiz": "Ваши данные", "Telefon raqam": "Номер телефона", "Izoh (ixtiyoriy)": "Комментарий (необязательно)", "Bron qilish": "Записаться", "Orqaga": "Назад", "‹ Orqaga": "‹ Назад", "Bron yuborildi!": "Запись отправлена!", "Bronlarimga o'tish": "К моим записям", "Bronlarim": "Мои записи", "Kelgusi": "Предстоящие", "Tarix": "История", "Bekor qilish": "Отменить", "🗺 Yo'l": "🗺 Маршрут", "⭐ Baho berish": "⭐ Оценить", "🔁 Qayta yozilish": "🔁 Записаться снова", "Kutilmoqda": "Ожидает", "Tasdiqlangan": "Подтверждена", "Bekor qilingan": "Отменена", "Bajarilgan": "Выполнена", "Kelmadi": "Не пришёл", "Kelgusi bronlar yo'q": "Предстоящих записей нет", "Tarix bo'sh": "История пуста", "Xizmatni baholang": "Оцените услугу", "Yuborish": "Отправить", "Fikringiz (ixtiyoriy)": "Ваш отзыв (необязательно)", "Fikringiz boshqa mijozlarga yordam beradi": "Ваш отзыв поможет другим клиентам", "Barber paneli": "Панель барбера", "So'rovlar": "Запросы", "Bugun": "Сегодня", "Tahrirlash": "Редактировать", "Tasdiqlash": "Подтвердить", "✅ Tasdiqlash": "✅ Подтвердить", "Rad etish": "Отклонить", "✔️ Bajarildi": "✔️ Выполнено", "Hozircha bron yo'q": "Записей пока нет", "Siz barbermisiz?": "Вы барбер?", "Barber sifatida qo'shilish": "Присоединиться как барбер", "Ro'yxatdan o'tish": "Регистрация", "Profilni tahrirlash": "Редактирование профиля", "Asosiy": "Основное", "Joylashuv *": "Местоположение *", "📍 Joylashuvim": "📍 Моё место", "Ish vaqti": "Рабочее время", "Boshlanish": "Начало", "Tugash": "Конец", "Xizmatlar va narxlar *": "Услуги и цены *", "Ｚ": "", "＋ Xizmat qo'shish": "＋ Добавить услугу", "Saqlash": "Сохранить", "Ro'yxatdan o'tish ": "Регистрация", "Mijozlarga ko'rinsin": "Показывать клиентам", "🏆 Eng yaxshi barberlar": "🏆 Лучшие барберы", "🚀 Reklama": "🚀 Реклама", "Reklama berish": "Заказать рекламу", "Muddatni uzaytirish": "Продлить", "TOP ga chiqing": "Выйдите в ТОП", "TOP da turibsiz": "Вы в ТОПе", "🚀 TOP reklama": "🚀 ТОП-реклама", "So'rov yuborish": "Отправить запрос", "⏳ So'rov ko'rib chiqilmoqda": "⏳ Запрос на рассмотрении", "AI Stilist ✨": "AI-стилист ✨", "📸 Rasm bilan": "📸 По фото", "💬 Suhbat": "💬 Чат", "📷 Rasm tanlash": "📷 Выбрать фото", "🔄 Boshqa rasm": "🔄 Другое фото", "✨ Tahlil qilish": "✨ Анализировать", "Tahlil qilinmoqda…": "Анализируем…", "Yuz shakli": "Форма лица", "Soch": "Волосы", "Aniqlik": "Точность", "Sizga mos 4 uslub": "4 подходящих стиля", "🎨 Chizilmoqda…": "🎨 Рисуем…", "✓ Tekshirildi": "✓ Проверено", "⚠ Aniqligi past": "⚠ Низкая точность", "💈 Shu uslub uchun barber topish": "💈 Найти барбера для этого стиля", "💬 Stilistdan so'rash": "💬 Спросить стилиста", "💈 Shu uslubni tanlash": "💈 Выбрать этот стиль", "Yopish": "Закрыть", "Savolingizni yozing…": "Напишите вопрос…", "Yuzingizga mos soch uslubi": "Стрижка под форму вашего лица", "SUN'IY INTELLEKT": "ИСКУССТВЕННЫЙ ИНТЕЛЛЕКТ", "🔗 Havola va QR-kod": "🔗 Ссылка и QR-код", "Havola va QR-kod": "Ссылка и QR-код", "Ish namunalari ": "Примеры работ", "Dam kunlari": "Выходные дни", "Qo'lda bron qo'shish": "Добавить запись вручную", "Statistika": "Статистика", "📋 Nusxa olish": "📋 Копировать", "✈️ Telegram'da ulashish": "✈️ Поделиться в Telegram", "Belgilangan kunlar": "Отмеченные дни", "Olib tashlash": "Убрать", "Dam kuni qilish": "Сделать выходным", "Qo'shish": "Добавить", "📷 Rasm qo'shish": "📷 Добавить фото", "Mijoz ismi": "Имя клиента", "Telefon": "Телефон", "Xizmat": "Услуга", "Vaqt": "Время", "Eng ko'p so'raladigan xizmatlar": "Самые популярные услуги", "Eng band soatlar": "Самые загруженные часы", "mijoz": "клиентов", "daromad": "доход", "takroriy mijoz": "повторных", "kelmadi": "не пришли", "Til / Язык": "Til / Язык", "Shartlar va maxfiylik siyosati": "Условия и политика конфиденциальности", "Hali baholar yo'q. Birinchi baho beruvchi bo'ling!": "Оценок пока нет. Будьте первым!"};
let LANG=LS.get('lang')||((tg&&tg.initDataUnsafe&&tg.initDataUnsafe.user&&tg.initDataUnsafe.user.language_code)==='ru'?'ru':'uz');
HTML.lang=LANG;
/* son + birlik matn tugunlari ("850 m", "45 000 so'm"): lug'atdagi aniq moslikdan tashqari */
const NUMU={"so'm":'сум',m:'м',km:'км',daq:'мин'};
function trNode(n){
  if(LANG!=='ru')return;
  if(n.nodeType===3){
    const t=n.nodeValue.trim();if(!t)return;
    if(RU[t]){n.nodeValue=n.nodeValue.replace(t,RU[t]);return}
    const m=t.match(/^([−\-–]?\d[\d\s.,]*)\s+(so'm|km|m|daq)$/);if(m)n.nodeValue=n.nodeValue.replace(t,m[1]+' '+NUMU[m[2]]);
  }else if(n.nodeType===1){
    if(n.getAttribute)for(const a of ['placeholder','aria-label','title','alt']){const v=n.getAttribute(a);if(v&&RU[v])n.setAttribute(a,RU[v])}
    n.childNodes.forEach(trNode);
  }
}
/* bitta kuzatuvchi: RU tarjima + ikonka-tugmalarga aria-label */
new MutationObserver(ms=>{ms.forEach(x=>{x.addedNodes.forEach(n=>{trNode(n);autoLabel(n)});if(x.type==='characterData')trNode(x.target)})}).observe(document.body,{childList:true,subtree:true,characterData:true});
Object.assign(RU,{"Ma'lumotlarim":'Мои данные','Tezkor':'Быстрый доступ','Eslatmalar':'Напоминания','Sevimli barberlar':'Избранные барберы','Bronlarim va tarix':'Мои записи и история','Barberlar reytingi':'Рейтинг барберов','Hisobni o\'chirish':'Удалить аккаунт','🗑 Hisobni o\'chirish':'🗑 Удалить аккаунт','bronlar':'записи','bajarilgan':'выполнено','sevimli':'избранное','Sevimlilar':'Избранное','Barber paneliga o\'tish':'Перейти в панель барбера','Sevimli barberlar ':'Избранные барберы','👤 Profil':'👤 Профиль','💈 Panel':'💈 Панель','Foydalanuvchi':'Пользователь'});
/* shell: aria-label'lar va xato ekrani */
Object.assign(RU,{'Sevimli':'Избранное','Ulashish':'Поделиться',"Qo'ng'iroq":'Позвонить','Qidirish':'Поиск','Mening joylashuvim':'Моё местоположение',"Ro'yxat":'Список','Xarita uslubi':'Стиль карты',"Qo'shish":'Добавить','Kamaytirish':'Уменьшить',"O'chirish":'Удалить',"Yo'nalish":'Маршрут','Yangilash':'Обновить','Rasm tanlash':'Выбрать фото','Keyingisi':'Далее','Ochish':'Открыть','Nusxa olish':'Копировать','Havola':'Ссылка','QR-kod':'QR-код','Yana':'Ещё','Filtr':'Фильтр','Telegram':'Telegram',
  "Internet aloqasi yo'q":'Нет подключения к интернету',"Aloqani tekshirib, qayta urinib ko'ring":'Проверьте соединение и повторите попытку',"Nimadir noto'g'ri ketdi":'Что-то пошло не так','Qayta urinish':'Повторить','Bosh sahifa':'Главная','Xatolik yuz berdi':'Произошла ошибка','Xatolik':'Ошибка','Server xatosi':'Ошибка сервера','Menu':'Меню'});
function setLang(l){LANG=l;LS.set('lang',l);location.reload()}
function foot(){return `<div class="center" style="padding:26px 16px 14px"><div class="seg" style="max-width:240px;margin:0 auto 16px"><button class="${LANG==='uz'?'on':''}" onclick="setLang('uz')" aria-pressed="${LANG==='uz'}">O'zbekcha</button><button class="${LANG==='ru'?'on':''}" onclick="setLang('ru')" aria-pressed="${LANG==='ru'}">Русский</button></div><a href="#" style="font-size:14px" onclick="openLink(event,location.origin+'/legal.html')">Shartlar va maxfiylik siyosati</a></div>`}
/* asosiy tab sahifasini chizish. Xatolar (sinxron/async) ushlanadi: bo'sh sahifa o'rniga butun ekran xato + qayta urinish */
function render(keepPop){
  try{if(S.mapObj){S.mapObj.remove();S.mapObj=null}}catch(e){S.mapObj=null}
  if(keepPop!==1)S._pop=0;   // back() asosiy tabga qaytganda 'pop' animatsiyasi saqlanadi
  run(()=>(({home:Home,map:MapView,top:Top,bookings:Bookings,profile:Profile})[S.tab]||Home)());
}

/* ---------- HOME ---------- */
function getLoc(){return new Promise(res=>{
  if(!navigator.geolocation)return res(null);
  navigator.geolocation.getCurrentPosition(p=>res({lat:p.coords.latitude,lng:p.coords.longitude}),()=>res(null),{timeout:8000,maximumAge:60000})})}
async function fav(id,el){haptic('medium');try{const r=await api('/favorites',{barber:id});r.fav?S.favs.add(id):S.favs.delete(id);if(el){el.innerHTML=icon(r.fav?'heart-fill':'heart',20);el.classList.toggle('on',r.fav);el.classList.remove('pop');void el.offsetWidth}}catch(e){toast(e.message,'err')}}
const BOT='uzb_barber_bot';const shareLink=id=>`https://t.me/${BOT}?start=b${id}`;
function openLink(e,u){if(tg){if(e&&e.preventDefault)e.preventDefault();tg.openLink(u)}}

function shrink(file){return new Promise((res,rej)=>{if(!file)return rej(new Error('Rasm tanlanmadi'));const im=new Image(),url=URL.createObjectURL(file);im.onload=()=>{const m=900,k=Math.min(1,m/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=im.width*k;c.height=im.height*k;c.getContext('2d').drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(url);res(c.toDataURL('image/jpeg',.82))};im.onerror=()=>{URL.revokeObjectURL(url);rej(new Error('Rasm ochilmadi'))};im.src=url})}

/* ---------- Yordamchilar: ripple, sanagich, skeleton, seg ---------- */
const RIP_SEL='.btn,.chip,.time,.date,.li[onclick],.tabbar button,.iconbtn,.seg button';
document.addEventListener('pointerdown',e=>{
  if(e.button>0||!e.target.closest)return;
  const t=e.target.closest(RIP_SEL);if(!t||t.disabled||reduceMotion())return;
  const r=t.getBoundingClientRect(),s=Math.max(r.width,r.height)*2,d=document.createElement('span');
  d.className='rip';d.style.cssText=`width:${s}px;height:${s}px;left:${e.clientX-r.left-s/2}px;top:${e.clientY-r.top-s/2}px`;
  if(getComputedStyle(t).position==='static')t.style.position='relative';t.style.overflow='hidden';t.appendChild(d);
  const kill=()=>d.remove();setTimeout(kill,700);t.addEventListener('pointercancel',kill,{once:true});   // skroll boshlansa ripple yo'qoladi
},{passive:true});
function countUp(el,to,ms=900,fmt){if(!el)return;const from=0,t0=performance.now(),f=fmt||(v=>Math.round(v).toLocaleString('ru-RU'));if(reduceMotion()){el.textContent=f(to);return}const tick=t=>{const p=Math.min(1,(t-t0)/ms),e=1-Math.pow(1-p,3);el.textContent=f(from+(to-from)*e);if(p<1)requestAnimationFrame(tick)};requestAnimationFrame(tick)}
const skeleton=(n=2,h=260)=>Array.from({length:n},()=>`<div class="sk" style="height:${h}px"></div>`).join('');
const segHTML=(items,cur,fn)=>`<div class="seg" role="group">${items.map(([k,l])=>`<button class="${cur===k?'on':''}" aria-pressed="${cur===k}" onclick="${fn}('${k}')">${l}</button>`).join('')}</div>`;

/* ---------- Klaviatura: sahifa skroll qilinsa maydon fokusini olib tashlaydi (klaviatura yopiladi) ---------- */
let _ty=0;
addEventListener('touchstart',e=>{if(e.touches[0])_ty=e.touches[0].clientY},{passive:true});
addEventListener('touchmove',e=>{const a=document.activeElement;if(a&&(a.tagName==='INPUT'||a.tagName==='TEXTAREA')&&e.touches[0]&&Math.abs(e.touches[0].clientY-_ty)>14&&!(e.target.closest&&e.target.closest('input,textarea')))a.blur()},{passive:true});
