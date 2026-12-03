/* =====================================================================
   BARBER PANELI — "Obsidian & Gold". Prefiks: `bb-`.
   BarberDash(seg) · promoSheet() · ShareP() · GalleryP() · OffP() · ManualP()
   StatsP() · ReviewsP() · AnnounceP() · setSt(id,s) · BarberForm(edit)
   Stil: css/barber.css. Barcha API chaqiruvlari/validatsiya/oqimlar avvalgidek.
   ===================================================================== */
Object.assign(ICONS,{
 'bb-copy':'<rect x="9" y="9" width="12" height="12" rx="2.5"/><path d="M5 15V6.5A2.5 2.5 0 0 1 7.5 4H15"/>',
 'bb-userx':'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="m17 8 5 5M22 8l-5 5"/>',
 'bb-checkcircle':'<circle cx="12" cy="12" r="10"/><path d="m8 12.5 2.8 2.8L16 9.5"/>',
 'bb-eye':'<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
 'bb-eyeoff':'<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-10-8-10-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 10 8 10 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24M1 1l22 22"/>',
 'bb-calx':'<rect x="3" y="4" width="18" height="18" rx="3"/><path d="M16 2v4M8 2v4M3 10h18M9.5 14l5 5M14.5 14l-5 5"/>',
 'bb-reply':'<path d="m9 17-5-5 5-5"/><path d="M20 18v-2a4 4 0 0 0-4-4H4"/>',
 'bb-arrowup':'<path d="M12 19V5M5 12l7-7 7 7"/>',
 'bb-trend':'<path d="m22 7-8.5 8.5-5-5L2 17"/><path d="M16 7h6v6"/>',
 'bb-cash':'<rect x="2" y="6" width="20" height="12" rx="3"/><circle cx="12" cy="12" r="2.8"/><path d="M6 12h.01M18 12h.01"/>',
 'bb-hourglass':'<path d="M6 2h12M6 22h12"/><path d="M7 2c0 5 5 6 5 10s-5 5-5 10M17 2c0 5-5 6-5 10s5 5 5 10"/>',
 'bb-store':'<path d="M3 9.5 4.6 4h14.8L21 9.5"/><path d="M3 9.5a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0"/><path d="M5 12.5V20h14v-7.5M10 20v-4.5h4V20"/>',
 'bb-minus':'<path d="M5 12h14"/>',
 'bb-tag':'<path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L2 12V2h10l8.6 8.6a2 2 0 0 1 0 2.8z"/><circle cx="7" cy="7" r="1.3"/>',
 'bb-upload':'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>',
 'bb-clock':'<circle cx="12" cy="12" r="10"/><path d="M12 7v5l3 2"/>',
 'bb-expand':'<path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/>',
 'bb-grid':'<rect x="3" y="3" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="2"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2"/>',
 'bb-wd':'<path d="M8 2v4M16 2v4M3 10h18"/><rect x="3" y="4" width="18" height="18" rx="3"/><path d="M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01"/>'
});
Object.assign(RU,{
 'Boshqaruv':'Управление','Kutilayotgan':'Ожидают','Daromad':'Доход','30 kun':'30 дней',"O'chirilgan":'Отключён','Hozir ochiq':'Сейчас открыто','Hozir yopiq':'Сейчас закрыто',
 'Ertaga':'Завтра','Kecha':'Вчера','daq':'мин',"so'm":'сум','mln':'млн','ming':'тыс',
 'QR-kod':'QR-код','Galereya':'Галерея','Dam kunlari':'Выходные',"Qo'lda bron":'Запись вручную','Sharhlar':'Отзывы',"E'lon":'Объявление','Statistika':'Статистика',
 'Bajarildi':'Выполнено','Aniqmi?':'Точно?','Yangi so\'rovlar paydo bo\'lganda shu yerda ko\'rinadi':'Новые запросы появятся здесь',
 "Mijozlar bron qilganda so'rov shu yerga tushadi":'Когда клиенты запишутся, запрос появится здесь','Bugunga bronlar yo\'q':'На сегодня записей нет',
 'Barcha bronlar shu yerda':'Все записи будут здесь',
 'Reklama':'Реклама','Tugash:':'До:',"TOP reklama":'ТОП-реклама',"Ro'yxat, xarita va reytingda birinchi o'rinda":'Первое место в списке, на карте и в рейтинге',
 "Ro'yxat, xarita va reytingda birinchi o'rinda + oltin TOP belgisi":'Первое место в списке, на карте и в рейтинге + золотой знак ТОП',
 "Oltin TOP belgisi":'Золотой значок ТОП','3 baravar ko\'p bron':'В 3 раза больше записей','Eng foydali':'Самый выгодный','kun':'дн.','Jami':'Итого',
 "To'lov qilgach admin TOP ni yoqadi. Rekvizitlar so'rovdan keyin Telegram'ga yuboriladi.":'После оплаты админ включит ТОП. Реквизиты придут в Telegram после запроса.',
 "So'rov yuborildi. Telegram'ni tekshiring":'Запрос отправлен. Проверьте Telegram',"kuniga":'в день',
 "Instagram, salon devori yoki vizitkaga qo'ying — mijoz bevosita sizga bron qiladi.":'Разместите в Instagram, на стене салона или визитке — клиент запишется прямо к вам.',
 'Skanerlang va bron qiling':'Сканируйте и записывайтесь','Nusxa olindi':'Скопировано','Havola':'Ссылка','Havola nusxalandi':'Ссылка скопирована',
 "Telegram'da ulashish":'Поделиться в Telegram','Nusxa olish':'Копировать',
 "Eng yaxshi ishlaringiz (8 tagacha). Mijozlar aynan shuni ko'rib tanlaydi.":'Ваши лучшие работы (до 8). Клиенты выбирают по ним.',
 "Rasm qo'shish":'Добавить фото','Yuklanmoqda…':'Загрузка…',"Limit to'ldi":'Лимит достигнут',"Qo'shildi":'Добавлено',"O'chirish?":'Удалить?',
 "Bayram, kasallik yoki ta'til — bu kunlarga mijozlar yozila olmaydi.":'Праздник, болезнь или отпуск — на эти дни клиенты записаться не смогут.',
 'Haftalik dam':'Еженедельный выходной',"Dam kuni":'Выходной',"Sanani tanlang":'Выберите дату','Hech narsa tanlanmadi':'Ничего не выбрано',
 'Dam kunlari belgilanmagan':'Выходные не отмечены',"Kerakli kunni taqvimdan tanlang":'Выберите нужный день в календаре',
 "Telefon yoki salonga kelgan mijozni jadvalga qo'shing — vaqt band bo'ladi.":'Добавьте клиента, позвонившего или пришедшего в салон — время будет занято.',
 'Mijoz':'Клиент','Avval xizmatni tanlang':'Сначала выберите услугу',"Bo'sh vaqt yo'q":'Нет свободного времени','xizmat':'услуг',"Tanlangan":'Выбрано',
 "So'nggi 90 kun":'Последние 90 дней','Mijozlar':'Клиенты','Takroriy':'Повторные',"O'rtacha chek":'Средний чек','Hali ma\'lumot yo\'q':'Данных пока нет',
 "Bajarilgan bronlar bo'yicha hisoblanadi":'Считается по выполненным записям','ta sharh':'отзывов',"Javob yozing…":'Напишите ответ…',"Javobingiz":'Ваш ответ',"Javob yuborildi":'Ответ отправлен',
 "Hali sharhlar yo'q":'Отзывов пока нет',"Bajarilgan bronlardan so'ng mijozlar sharh qoldiradi":'После выполненных записей клиенты оставят отзывы',
 "Sharhlar va javoblar":'Отзывы и ответы',"Javob yozish":'Ответить',
 "Sevimlilariga qo'shgan mijozlaringizga qisqa xabar: bo'sh soat, aksiya yoki yangilik. Kuniga 1 marta.":'Короткое сообщение клиентам, добавившим вас в избранное: свободные часы, акция или новость. 1 раз в день.',
 'Xabar matni':'Текст сообщения',"Mijoz shunday ko'radi":'Так увидит клиент',"Bo'sh soat":'Свободный час','Aksiya':'Акция','Yangilik':'Новость',
 "Xabaringiz shu yerda ko'rinadi…":'Ваше сообщение появится здесь…',
 'Rasm':'Фото','Rasm yuklash':'Загрузить фото','Rasm yuklandi':'Фото загружено',"Rasmni ro'yxatdan so'ng qo'shasiz":'Фото добавите после регистрации',
 'Ism':'Имя','Salon nomi':'Название салона',"Manzil (mo'ljal)":'Адрес (ориентир)',"O'zingiz haqingizda":'О себе',"Mo'ljal: metro, bino, qavat…":'Ориентир: метро, здание, этаж…',
 'Joylashuv':'Местоположение','Joylashuvim':'Моё место','Belgilanmagan':'Не отмечено',"Pinni suring yoki xaritaga bosing":'Перетащите метку или нажмите на карту',
 "Salon ichida turib «Joylashuvim» tugmasini bosing yoki pinni aniq joyga olib boring — mijozlar sizni shu nuqta bo'yicha topadi.":'Находясь в салоне, нажмите «Моё место» или перетащите метку точно в нужное место — клиенты найдут вас по этой точке.',
 "Joylashuvga ruxsat bering":'Разрешите геолокацию','Sun\'iy yo\'ldosh':'Спутник',"Ko'cha xaritasi":'Карта улиц',
 'Aksiya va chegirma':'Акции и скидки','Birinchi tashrif chegirmasi':'Скидка на первый визит','Yangi mijozlarga':'Для новых клиентов',
 'Ish kunlari':'Рабочие дни','Kamida bitta xizmat qo\'shing':'Добавьте хотя бы одну услугу','Nomi':'Название','Narx':'Цена','Daqiqa':'Минуты',
 "Xizmat qo'shish":'Добавить услугу',"Ko'rinish":'Видимость',"Mijozlarga ko'rinsin":'Показывать клиентам',"Yashirilgan barber xaritada va ro'yxatda ko'rinmaydi":'Скрытый барбер не виден на карте и в списке',
 "Saqlanmoqda…":'Сохраняется…',"Xush kelibsiz! Endi rasm qo'shing":'Добро пожаловать! Теперь добавьте фото',
 "Tasdiqlandi":'Подтверждено',"Rad etildi":'Отклонено',"Bajarildi deb belgilandi":'Отмечено как выполненное',"Kelmadi deb belgilandi":'Отмечено: не пришёл',
 "Sana, vaqt va xizmatni tanlang":'Выберите дату, время и услугу',"Ish vaqti:":'Рабочее время:',
 "Ro'yxatdan o'tish uchun ma'lumotlarni to'ldiring":'Заполните данные для регистрации',"Mijozlar sizni shu ma'lumotlar bo'yicha topadi":'Клиенты найдут вас по этим данным',
 'Yuklanmadi':'Не удалось загрузить','Qayta urinish':'Повторить','Yaqinda':'Скоро','Telefon *':'Телефон *','Ism *':'Имя *','Mijoz ismi':'Имя клиента',
 'Birinchi tashrif':'Первый визит',"Qo'lda":'Вручную',"Mijozlar fikri va sizning javoblaringiz":'Отзывы клиентов и ваши ответы','Soat':'Час','Tayyor':'Готово',
 'Masalan: Jasur Karimov':'Например: Жасур Каримов','Masalan: Gentlemen Barbershop':'Например: Gentlemen Barbershop',"Tajriba, uslub va xizmatlaringiz haqida qisqacha…":'Коротко об опыте, стиле и услугах…',
 "Birinchi ishingizni qo'shing — mijozlar rasmga qarab tanlaydi":'Добавьте первую работу — клиенты выбирают по фото',"Rasmni tanlash uchun bosing":'Нажмите, чтобы выбрать фото',
 "Ish vaqtini tanlang":'Выберите время','bron':'запись','javob kutmoqda':'ждут ответа',"Ro'yxat, xarita va reytingda eng tepada — 3 baravar ko'p bron":'Первое место в списке, на карте и в рейтинге — в 3 раза больше записей',
 'Profil yashirilgan':'Профиль скрыт',"Galereyani boshqarish uchun avval profilni mijozlarga ko'rinadigan qiling":'Чтобы управлять галереей, сначала сделайте профиль видимым для клиентов','Keyingi bron':'Следующая запись','Hozir':'Сейчас','keyin':'через','soat':'ч',"E'lon yuborish":'Отправить объявление','Havola va QR':'Ссылка и QR',"Masalan: Bugun 16:00 va 17:30 bo'sh, soch + soqol −15%!":'Например: сегодня свободно 16:00 и 17:30, стрижка + борода −15%!','Masalan: Soch olish':'Например: Стрижка',"Pinni suring yoki bosing":'Перетащите метку или нажмите',"Daromad grafigi":'График дохода',"Salonni belgilash uchun xaritaga bosing":'Нажмите на карту, чтобы отметить салон'
});

const BB={map:null,rows:null,tick:0};
const BB_SEGS=[['new',"So'rovlar"],['today','Bugun'],['all','Barchasi']];
const BB_WD_UZ=['Yakshanba','Dushanba','Seshanba','Chorshanba','Payshanba','Juma','Shanba'];
const BB_WD_RU=['Воскресенье','Понедельник','Вторник','Среда','Четверг','Пятница','Суббота'];
const BB_WS_RU=['Вс','Пн','Вт','Ср','Чт','Пт','Сб'];
const BB_MON_RU=['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
const BB_MONN_RU=['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'];
const BB_CLR={pending:'bb-hourglass',confirmed:'check',done:'bb-checkcircle',cancelled:'x',noshow:'bb-userx'};

/* ---------- yordamchilar ---------- */
const bbRu=()=>typeof LANG!=='undefined'&&LANG==='ru';
const bbPad=n=>String(n).padStart(2,'0');
const bbIso=d=>`${d.getFullYear()}-${bbPad(d.getMonth()+1)}-${bbPad(d.getDate())}`;
/* Server vaqti Toshkent (UTC+5): bugun/hozir ham shunga qarab hisoblanadi (qurilma TZ'iga bog'liq emas) */
const bbNow=()=>new Date(Date.now()+5*3600e3);
const bbToday=()=>bbNow().toISOString().slice(0,10);
const bbParse=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
const bbDmy=s=>s.split('-').reverse().join('.');
const bbAdd=(s,n)=>{const d=bbParse(s);d.setDate(d.getDate()+n);return bbIso(d)};
const bbMon=i=>bbRu()?BB_MON_RU[i]:MON[i];
const bbDM=s=>{const d=bbParse(s);return `${d.getDate()} ${bbMon(d.getMonth())}`};
const bbWdFull=s=>(bbRu()?BB_WD_RU:BB_WD_UZ)[bbParse(s).getDay()];
const bbWdShort=s=>{const i=bbParse(s).getDay();return bbRu()?BB_WS_RU[i]:DAYL[i]};
const bbWdHdr=()=>bbRu()?['Пн','Вт','Ср','Чт','Пт','Сб','Вс']:DAYS;
const bbCap=s=>s.charAt(0).toUpperCase()+s.slice(1);
function bbRel(s){const t=bbToday();return s===t?'Bugun':s===bbAdd(t,1)?'Ertaga':s===bbAdd(t,-1)?'Kecha':bbWdShort(s)}
const bbIni=n=>esc(((String(n||'?').trim()[0])||'?').toUpperCase());
const bbHash=s=>{let h=0;for(const c of String(s||''))h=(h*31+c.charCodeAt(0))>>>0;return h};
const bbAv=n=>'av'+(bbHash(n)%5);
const bbNum=n=>Math.round(+n||0).toLocaleString('ru-RU');
/* so'm: raqam + alohida birlik tuguni (rus tarjimasi uchun) */
const bbMoney=n=>`<b>${bbNum(n)}</b> <span class="bb-u">so'm</span>`;
function bbShort(n){n=Math.round(+n||0);if(n>=1e6)return{v:n/1e6,u:'mln',d:n>=1e7?0:1};if(n>=1e3)return{v:n/1e3,u:'ming',d:0};return{v:n,u:"so'm",d:0}}
const bbFmt=d=>v=>d?v.toFixed(d).replace('.',','):Math.round(v).toLocaleString('ru-RU');
const bbKillMap=()=>{if(BB.map){try{BB.map.remove()}catch(e){}BB.map=null}};
const bbHd=(ic,title,sub,cls)=>`<header class="bb-hd rise ${cls||''}"><span class="bb-hd-ic">${icon(ic,24)}</span><div class="grow"><h1>${title}</h1>${sub?`<p>${sub}</p>`:''}</div></header>`;
const bbEmpty=(ic,t,p,cta,cls)=>`<div class="bb-empty rise ${cls||''}"><div class="bb-empty-ic"><i></i><i></i>${icon(ic,34)}</div><h3>${t}</h3>${p?`<p>${p}</p>`:''}${cta||''}</div>`;
const bbRetry=fn=>`<button class="btn sec sm bb-retry" onclick="${fn}">${icon('refresh',17)}<span>Qayta urinish</span></button>`;
const bbSkel=()=>`<div class="bb-skel"><i class="h"></i><i></i><i></i><i class="s"></i></div>`;
function bbShell(title,skel){const tk=++BB.tick;setPage(`<div class="bb" id="bbx">${skel||bbSkel()}</div>`,navbar(title));return tk}
function bbFill(tk,html){const el=$('#bbx');if(!el||tk!==BB.tick)return null;el.innerHTML=html;return el}
function bbLock(on){try{document.body.style.overflow=on?'hidden':''}catch(e){}}
function bbCopy(t){
  return new Promise(res=>{
    const fb=()=>{try{const a=document.createElement('textarea');a.value=t;a.style.cssText='position:fixed;opacity:0;top:0';document.body.appendChild(a);a.select();const ok=document.execCommand('copy');a.remove();res(!!ok)}catch(e){res(false)}};
    try{navigator.clipboard?navigator.clipboard.writeText(t).then(()=>res(true),fb):fb()}catch(e){fb()}
  });
}
function bbArm(b,id,s){
  if(b.classList.contains('arm')){clearTimeout(b._t);return setSt(id,s)}
  document.querySelectorAll('.bb-btn.arm').forEach(bbDisarm);
  haptic();b.classList.add('arm');b._h=b.innerHTML;b.innerHTML=`${icon('info',17)}<span>Aniqmi?</span>`;
  b._t=setTimeout(()=>bbDisarm(b),3200);
}
function bbDisarm(b){clearTimeout(b._t);b.classList.remove('arm');if(b._h!=null){b.innerHTML=b._h;b._h=null}}

/* =====================================================================
   BARBER PANELI (bosh ekran)
   ===================================================================== */
const BB_TOOLS=[
  ['qr','QR-kod','ShareP()','#f6c453'],['image','Galereya','GalleryP()','#9d86ff'],['bb-calx','Dam kunlari','OffP()','#ff7a59'],['plus',"Qo'lda bron",'ManualP()','#22d3c5'],
  ['message','Sharhlar','ReviewsP()','#ff5fa2'],['megaphone',"E'lon",'AnnounceP()','#ffb340'],['chart','Statistika','StatsP()','#5ff07a'],['edit','Tahrirlash','BarberForm(true)','#8fb4ff']
];
async function BarberDash(seg=S.bseg||'new'){
  S.bseg=seg;bbKillMap();const tk=++BB.tick;
  if(!S.me||!S.me.barber)return BarberForm(false);
  const b=S.me.barber,si=Math.max(0,BB_SEGS.findIndex(x=>x[0]===seg));
  const state=!b.active?`<span class="bb-chip off">${icon('bb-eyeoff',14)}<span>O'chirilgan</span></span>`:b.open_now?`<span class="bb-chip live"><i class="bb-dot"></i><span>Ochiq</span></span>`:`<span class="bb-chip idle">${icon('moon',14)}<span>Yopiq</span></span>`;
  const tile=(i,ic,cls,label,sub,fn)=>`<button class="bb-st ${cls} rise" style="--i:${i}" onclick="${fn}"><span class="bb-st-ic">${icon(ic,19)}</span><b class="bb-st-v"><span data-v></span><small data-u></small></b><span class="bb-st-l">${label}</span><span class="bb-st-s" data-s>${sub||'&nbsp;'}</span></button>`;
  setPage(`<div class="bb bb-dash">
  <div class="bb-top">${typeof profSeg==='function'?profSeg('panel'):''}</div>
  <section class="bb-hero rise" style="--i:0"><i class="bb-aura a"></i><i class="bb-aura b"></i><i class="bb-stripes"></i>
    <div class="bb-hero-row">
      <div class="bb-ava"><i class="bb-ring"></i><div class="bb-ph" ${ph(b)}>${initial(b)}</div></div>
      <div class="bb-id"><div class="eyebrow">Barber paneli</div><h1 class="bb-name">${esc(b.name)}</h1><div class="bb-shop">${icon('bb-store',15)}<span>${esc(b.shop||b.address||b.phone||'')}</span></div></div>
      <button class="bb-edit" aria-label="Tahrirlash" onclick="push(()=>BarberForm(true))">${icon('edit',19)}</button>
    </div>
    <div class="bb-chips">${state}${b.promoted?`<span class="bb-chip top">${icon('crown-fill',13)}<span>TOP</span></span>`:''}${b.reviews_count?`<span class="bb-chip rate">${icon('star-fill',13)}<span>${(+b.rating).toFixed(1)}</span><em>(${b.reviews_count})</em></span>`:''}</div>
  </section>
  <div id="st" class="bb-stats">${tile(1,'calendar-check','t1','Bugun','','bbSeg(\'today\')')}${tile(2,'bb-hourglass','t2','Kutilayotgan','','bbSeg(\'new\')')}${tile(3,'bb-cash','t3','Daromad','','push(()=>StatsP())')}</div>
  <div id="nx"></div><div id="pr"></div>
  <div class="bb-seg" id="bs" style="--i:${si}"><i class="bb-seg-i"></i>${BB_SEGS.map(([k,l])=>`<button data-s="${k}" class="${seg===k?'on':''}" onclick="bbSeg('${k}')"><span>${l}</span><em class="bb-cnt" id="c-${k}"></em></button>`).join('')}</div>
  <div id="bl" class="bb-list"><div class="bb-sk"></div><div class="bb-sk"></div></div>
  <h2 class="bb-h2 rise" style="--i:5">${icon('bb-grid',15)}<span>Boshqaruv</span></h2>
  <div class="bb-tools">${BB_TOOLS.map(([ic,l,fn,c],i)=>`<button class="bb-tool rise" style="--i:${Math.min(i,8)};--c:${c}" onclick="push(()=>${fn})"><span class="bb-tool-ic">${icon(ic,24)}</span><span class="bb-tool-l">${l}</span>${ic==='message'&&b.reviews_count?`<em class="bb-tool-n">${b.reviews_count}</em>`:''}</button>`).join('')}</div>
  ${foot()}</div>`);
  api('/barber/promo').then(p=>{if(tk===BB.tick)bbPromo(p)}).catch(()=>{});
  try{
    const r=await api('/barber/bookings');
    if(tk!==BB.tick||!$('#bl'))return;
    BB.rows=r.bookings;BB.month={done:r.month_done,sum:r.month_sum};
    bbStats(true);bbList();
  }catch(e){
    if(tk!==BB.tick)return;const el=$('#bl');if(!el)return;
    document.querySelectorAll('#st [data-v]').forEach(v=>{v.textContent='–'});
    el.innerHTML=bbEmpty('info','Yuklanmadi',esc(e.message),bbRetry('BarberDash()'));
  }
}
function bbPromo(p){
  const el=$('#pr');if(!el)return;
  const until=p.until?bbDmy(String(p.until).slice(0,10)):'';
  el.innerHTML=`<div class="bb-promo ${p.active?'on':''} rise" style="--i:4"><i class="bb-promo-shine"></i>
    <div class="bb-promo-row"><span class="bb-promo-ic">${icon('crown-fill',26)}</span>
    <div class="grow"><div class="bb-promo-eb">${icon('rocket',13)}<span>Reklama</span></div><div class="bb-promo-t">${p.active?'TOP da turibsiz':'TOP ga chiqing'}</div>
    <div class="bb-promo-s">${p.active?`<span>Tugash:</span> <b>${esc(until)}</b>`:"Ro'yxat, xarita va reytingda eng tepada — 3 baravar ko'p bron"}</div></div></div>
    ${p.pending?`<div class="bb-promo-wait">${icon('bb-hourglass',17)}<span>So'rov ko'rib chiqilmoqda</span></div>`:`<button class="bb-promo-btn" onclick="promoSheet()"><span>${p.active?'Muddatni uzaytirish':'Reklama berish'}</span>${icon('arrow-right',18)}</button>`}</div>`;
}
/* "Keyingi bron": bugungi eng yaqin faol bron + qancha vaqt qolgani */
function bbNext(){
  const el=$('#nx');if(!el||!BB.rows)return;
  const n=bbNow(),td=bbToday(),cur=n.getUTCHours()*60+n.getUTCMinutes(),tm=t=>{const [h,m]=String(t).split(':').map(Number);return h*60+m};
  const up=BB.rows.filter(k=>k.date===td&&(k.status==='confirmed'||k.status==='pending')&&tm(k.time)+(+k.minutes||0)>cur).sort((a,b)=>tm(a.time)-tm(b.time))[0];
  if(!up){if(el.innerHTML){el.innerHTML='';el.dataset.sig=''}return}
  const d=tm(up.time)-cur,live=d<=0,h=Math.floor(d/60),m=d%60;
  const sig=[up.id,up.status,h,m,live].join('|');if(el.dataset.sig===sig)return;
  const first=!el.dataset.sig||el.dataset.id!==String(up.id);el.dataset.sig=sig;el.dataset.id=up.id;
  const left=live?'':`<span class="bb-in ${bbRu()?'r':''}"><span class="k">keyin</span>${h?`<b>${h}</b><span>soat</span>`:''}${m||!h?`<b>${m}</b><span>daq</span>`:''}</span>`;
  el.innerHTML=`<button class="bb-nx ${live?'live':''} ${up.status==='pending'?'pend':''} ${first?'rise':''}" style="--i:3" onclick="bbSeg('today')"><span class="bb-nx-ic">${icon(live?'scissors':'clock',21)}</span>
    <div class="grow"><div class="bb-nx-eb">${live?'Hozir':'Keyingi bron'}</div><div class="bb-nx-n">${esc(up.client_name||'Mijoz')}</div><div class="bb-nx-s">${esc(up.services)}</div></div>
    <div class="bb-nx-t"><b>${esc(up.time)}</b>${left}</div></button>`;
}
function bbStats(anim){
  const el=$('#st');if(!el||!BB.rows)return;
  const td=bbToday(),rows=BB.rows,today=rows.filter(k=>k.date===td&&['pending','confirmed','done'].includes(k.status)).length,pend=rows.filter(k=>k.status==='pending').length,m=bbShort(BB.month.sum);
  const set=(sel,to,fmt,unit,sub)=>{const t=el.querySelector(sel);if(!t)return;const v=t.querySelector('[data-v]'),u=t.querySelector('[data-u]'),s=t.querySelector('[data-s]');
    if(u)u.textContent=unit||'';if(s&&sub!=null)s.innerHTML=sub;if(anim)countUp(v,to,1000,fmt);else v.textContent=fmt(to)};
  const ru=bbRu(),pl=(n,f)=>ru?ruPl(n,f):null;
  set('.t1',today,bbFmt(0),'',today?(ru?`<span>${pl(today,['запись','записи','записей'])}</span>`:'<span>bron</span>'):'&nbsp;');
  set('.t2',pend,bbFmt(0),'',pend?(ru?`<span>${pl(pend,['ждёт ответа','ждут ответа','ждут ответа'])}</span>`:'<span>javob kutmoqda</span>'):'&nbsp;');
  set('.t3',m.v,bbFmt(m.d),m.u,ru?`<span>30 дней</span> · ${BB.month.done} <span>${pl(BB.month.done,['клиент','клиента','клиентов'])}</span>`:`<span>30 kun</span> · ${BB.month.done} <span>mijoz</span>`);
  el.querySelector('.t2').classList.toggle('hot',pend>0);
  const c=(k,n)=>{const e=$('#c-'+k);if(e){e.textContent=n||'';e.classList.toggle('show',!!n)}};
  c('new',pend);c('today',rows.filter(k=>k.date===td&&['pending','confirmed'].includes(k.status)).length);
  bbNext();
  if(!BB.nxt)BB.nxt=setInterval(()=>{if(!$('#nx')){clearInterval(BB.nxt);BB.nxt=0;return}bbNext()},20000);
}
function bbSeg(k){
  if(!$('#bs'))return BarberDash(k);
  if(S.bseg===k)return;S.bseg=k;haptic();
  const bs=$('#bs');bs.style.setProperty('--i',BB_SEGS.findIndex(x=>x[0]===k));
  bs.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x.dataset.s===k));
  bbList();
}
const bbEmptyBy={
  new:()=>bbEmpty('bb-checkcircle',"Hozircha bron yo'q","Mijozlar bron qilganda so'rov shu yerga tushadi"),
  today:()=>bbEmpty('calendar',"Bugunga bronlar yo'q","Telefon orqali yozilgan mijozni qo'lda qo'shing",`<button class="btn sec sm bb-retry" onclick="push(()=>ManualP())">${icon('plus',17)}<span>Qo'lda bron qo'shish</span></button>`),
  all:()=>bbEmpty('calendar',"Hozircha bron yo'q",'Barcha bronlar shu yerda')
};
/* Server qo'shgan texnik izohlarni (chegirma, qo'lda) chiroyli belgilarga aylantiradi */
function bbNote(k){
  let n=String(k.note||'').trim(),tags='';
  const m=n.match(/^\[[−\-](\d+)%\s*birinchi tashrif\]\s*/i);
  if(m){tags+=`<span class="bb-nt disc">${icon('percent',13)}<span>−${m[1]}%</span><em>Birinchi tashrif</em></span>`;n=n.slice(m[0].length).trim()}
  if(n==="Qo'lda qo'shilgan"){tags+=`<span class="bb-nt man">${icon('edit',13)}<span>Qo'lda</span></span>`;n=''}
  return{tags,text:n};
}
function bbCard(k,i,still){
  const nm=esc(k.client_name||'Mijoz'),st=k.status,act=st==='pending'||st==='confirmed',nt=bbNote(k);
  const acts=st==='pending'?`<button class="bb-btn go" onclick="setSt(${k.id},'confirmed')">${icon('check',19)}<span>Tasdiqlash</span></button><button class="bb-btn no" onclick="bbArm(this,${k.id},'cancelled')">${icon('x',18)}<span>Rad etish</span></button>`
   :st==='confirmed'?`<button class="bb-btn go" onclick="setSt(${k.id},'done')">${icon('bb-checkcircle',19)}<span>Bajarildi</span></button><button class="bb-btn no" onclick="bbArm(this,${k.id},'noshow')">${icon('bb-userx',18)}<span>Kelmadi</span></button>`:'';
  return `<article class="bb-bk s-${st} ${still?'still':'rise'}" style="--i:${Math.min(i,8)}" data-id="${k.id}">
    <div class="bb-bk-a"><div class="bb-day"><span>${bbRel(k.date)}</span><i></i><span>${esc(bbDM(k.date))}</span></div><span class="bb-pill s-${st}">${icon(BB_CLR[st]||'info',13)}<span>${ST[st]||esc(st)}</span></span></div>
    <div class="bb-bk-b"><div class="bb-time"><b>${esc(k.time)}</b><small><span>${k.minutes}</span> <span>daq</span></small></div>
      <div class="bb-who"><div class="bb-cl"><span class="bb-av ${bbAv(k.client_name)}">${bbIni(k.client_name)}</span><span class="bb-cl-n">${nm}</span></div><div class="bb-bsv">${esc(k.services)}</div></div></div>
    ${nt.tags?`<div class="bb-tags">${nt.tags}</div>`:''}${nt.text?`<div class="bb-note">${icon('message',15)}<span>${esc(nt.text)}</span></div>`:''}
    <div class="bb-bk-c"><a class="bb-call" href="tel:${esc(k.client_phone)}" aria-label="Qo'ng'iroq">${icon('phone',17)}<span>${esc(k.client_phone)}</span></a><div class="bb-sum">${bbMoney(k.total)}</div></div>
    ${act?`<div class="bb-acts">${acts}</div>`:''}</article>`;
}
function bbList(o){
  const el=$('#bl');if(!el||!BB.rows)return;o=o||{};
  const seg=S.bseg,td=bbToday();
  let rows=BB.rows.filter(k=>k.status!=='cancelled'||seg==='all');
  if(seg==='new')rows=rows.filter(k=>k.status==='pending');
  if(seg==='today')rows=rows.filter(k=>k.date===td&&k.status!=='cancelled');
  if(!rows.length){el.innerHTML=bbEmptyBy[seg]();return}
  el.innerHTML=rows.map((k,i)=>bbCard(k,i,o.still)).join('');
}
/* Bronlar ro'yxatini serverdan qayta oladi (holat eskirgan bo'lsa ham to'g'rilaydi) */
async function bbSync(anim){
  const r=await api('/barber/bookings');
  BB.rows=r.bookings;BB.month={done:r.month_done,sum:r.month_sum};
  if($('#bl')){bbStats(!!anim);return true}
}
async function setSt(id,s){
  const card=document.querySelector(`.bb-bk[data-id="${id}"]`);
  if(card){card.classList.add('busy');card.querySelectorAll('button').forEach(x=>x.disabled=true)}
  try{
    await api(`/barber/bookings/${id}/status`,{status:s});haptic('medium');
    if(!$('#bl')||!BB.rows)return BarberDash();
    toast({confirmed:'Tasdiqlandi',cancelled:'Rad etildi',done:'Bajarildi deb belgilandi',noshow:'Kelmadi deb belgilandi'}[s]||'Saqlandi');
    if(!await bbSync(true))return;
    const stay=(()=>{const k=BB.rows.find(x=>x.id===id);if(!k)return false;if(S.bseg==='all')return true;if(S.bseg==='new')return k.status==='pending';return k.date===bbToday()&&k.status!=='cancelled'})();
    if(card&&!stay){card.classList.add('out');setTimeout(()=>bbList({still:true}),340)}else bbList({still:true});
  }catch(e){
    if(card){card.classList.remove('busy');card.querySelectorAll('button').forEach(x=>x.disabled=false)}
    toast(e.message,'err');
    /* ro'yxat eskirgan bo'lishi mumkin (mijoz bekor qilgan va h.k.) — qayta yuklaymiz */
    try{if(await bbSync(false))bbList({still:true})}catch(x){}
  }
}

/* =====================================================================
   TOP REKLAMA (bottom sheet)
   ===================================================================== */
async function promoSheet(){
  let p;try{p=await api('/barber/promo')}catch(e){return toast(e.message,'err')}
  const entries=Object.entries(p.plans),per=entries.map(([d,pr])=>pr/d);let sel=entries[0][0];
  const base=per[0],best=per.indexOf(Math.min(...per));
  const o=document.createElement('div');o.className='ovl bb-ovl';bbLock(true);
  const close=()=>{o.classList.add('out');bbLock(false);setTimeout(()=>o.remove(),240)};
  const ben=[['crown-fill',"Ro'yxat, xarita va reytingda birinchi o'rinda"],['sparkles','Oltin TOP belgisi'],['bb-trend',"3 baravar ko'p bron"]];
  o.innerHTML=`<div class="bb-sheet"><div class="grab"></div><button class="bb-x" aria-label="Yopish">${icon('x',20)}</button>
    <div class="bb-sh-hero"><div class="bb-medal"><i></i><i></i><span>${icon('crown-fill',34)}</span></div><h3>TOP reklama</h3></div>
    <ul class="bb-ben">${ben.map(([ic,t],i)=>`<li style="--i:${i}"><span>${icon('check',14)}</span><b>${t}</b></li>`).join('')}</ul>
    <div class="bb-plans">${entries.map(([d,pr],i)=>{const sv=Math.round(100-per[i]/base*100);return `<button class="bb-plan ${sel===d?'on':''}" data-d="${d}" style="--i:${i}">${i===best&&entries.length>1?`<em class="bb-rib">${icon('sparkles',11)}<span>Eng foydali</span></em>`:''}
      <span class="bb-radio"><i></i></span><div class="grow"><div class="bb-pl-d"><b>${d}</b> <span>kun</span>${sv>0?`<i class="bb-save">−${sv}%</i>`:''}</div><div class="bb-pl-p"><span>kuniga</span> ${bbNum(pr/d)} <span>so'm</span></div></div><div class="bb-pl-t">${bbMoney(pr)}</div></button>`}).join('')}</div>
    <p class="bb-fine">${icon('info',14)}<span>To'lov qilgach admin TOP ni yoqadi. Rekvizitlar so'rovdan keyin Telegram'ga yuboriladi.</span></p>
    <button class="btn" id="pg"><span>So'rov yuborish</span></button></div>`;
  o.onclick=e=>{if(e.target===o)close()};o.querySelector('.bb-x').onclick=close;
  o.querySelectorAll('.bb-plan').forEach(x=>x.onclick=()=>{sel=x.dataset.d;haptic();o.querySelectorAll('.bb-plan').forEach(y=>y.classList.toggle('on',y===x))});
  o.querySelector('#pg').onclick=async e=>{
    const btn=e.currentTarget;btn.disabled=true;
    try{await api('/barber/promo',{days:+sel});close();toast("So'rov yuborildi. Telegram'ni tekshiring");confetti();BarberDash()}
    catch(x){btn.disabled=false;toast(x.message,'err')}
  };
  document.body.appendChild(o);
}

/* =====================================================================
   HAVOLA VA QR
   ===================================================================== */
function ShareP(){
  const b=S.me.barber,link=shareLink(b.id);let svg='';try{const q=qrcode(0,'M');q.addData(link);q.make();svg=q.createSvgTag(6,0)}catch(e){}
  setPage(`<div class="bb">${bbHd('qr','Havola va QR',"Instagram, salon devori yoki vizitkaga qo'ying — mijoz bevosita sizga bron qiladi.")}
  <section class="bb-qrs rise" style="--i:1"><i class="bb-aura a"></i><i class="bb-aura b"></i>
    <div class="bb-qrf"><i class="bb-qrf-spin"></i><div class="bb-qrc"><div class="bb-qrp">${svg?`<div class="bb-qr">${svg}</div>`:`<div class="bb-qr-miss">${icon('qr',44)}</div>`}<i class="bb-scan"></i><i class="k1"></i><i class="k2"></i><i class="k3"></i><i class="k4"></i></div></div></div>
    <div class="bb-qrcap"><b>${esc(b.shop||b.name)}</b><span>Skanerlang va bron qiling</span></div></section>
  <div class="bb-linkbox rise" style="--i:2">${icon('link',18)}<span id="lk">${esc(link)}</span></div>
  <div class="bb-pad rise" style="--i:3"><button class="btn" id="cp">${icon('bb-copy',19)}<span>Nusxa olish</span></button><button class="btn sec bb-gap" id="sd">${icon('telegram',19)}<span>Telegram'da ulashish</span></button></div></div>`,navbar('Havola'));
  $('#cp').onclick=async()=>{
    const bt=$('#cp');const ok=await bbCopy(link);haptic();toast(ok?'Nusxa olindi':link,ok?undefined:'err');
    if(ok){bt.classList.add('done');bt.innerHTML=`${icon('check',19)}<span>Nusxa olindi</span>`;setTimeout(()=>{bt.classList.remove('done');bt.innerHTML=`${icon('bb-copy',19)}<span>Nusxa olish</span>`},1900)}
  };
  $('#sd').onclick=()=>{const u='https://t.me/share/url?url='+encodeURIComponent(link)+'&text='+encodeURIComponent(b.name+(bbRu()?' — онлайн-запись':' — onlayn bron'));tg?tg.openTelegramLink(u):window.open(u)};
}

/* =====================================================================
   GALEREYA
   ===================================================================== */
async function GalleryP(){
  const tk=bbShell('Galereya');let b;
  try{b=await api('/barbers/'+S.me.barber.id)}catch(e){
    /* yashirilgan (active=0) barberni /barbers/:id 404 qaytaradi — foydalanuvchiga aniq yo'l ko'rsatamiz */
    if(!S.me.barber.active)return bbFill(tk,bbHd('image','Ish namunalari')+bbEmpty('bb-eyeoff','Profil yashirilgan',"Galereyani boshqarish uchun avval profilni mijozlarga ko'rinadigan qiling",`<button class="btn sec sm bb-retry" onclick="push(()=>BarberForm(true))">${icon('edit',17)}<span>Tahrirlash</span></button>`));
    return bbFill(tk,bbHd('image','Ish namunalari')+bbEmpty('info','Yuklanmadi',esc(e.message),bbRetry('GalleryP()')))}
  const MAX=8;let busy=false,first=true;
  const paint=()=>{
    const n=b.gallery.length,full=n>=MAX;
    const tiles=b.gallery.map((u,i)=>`<div class="bb-gt ${first?'rise':''}" style="--i:${Math.min(i+1,8)};background-image:url('${esc(u)}')" data-v="${esc(u)}"><i class="bb-gt-sh"></i><button class="bb-gt-x" data-u="${esc(u)}" aria-label="O'chirish">${icon('trash',17)}</button></div>`).join('');
    const add=full?'':!n&&!busy?`<label class="bb-gdrop"><span class="bb-gadd-ic">${icon('camera',30)}</span><b>Rasm qo'shish</b><span>Birinchi ishingizni qo'shing — mijozlar rasmga qarab tanlaydi</span><input type="file" id="gf" accept="image/*" hidden></label>`:`<label class="bb-gadd ${busy?'busy':''}"><span class="bb-gadd-ic">${busy?'<i class="bb-spin"></i>':icon('camera',26)}</span><span>${busy?'Yuklanmoqda…':"Rasm qo'shish"}</span><input type="file" id="gf" accept="image/*" hidden ${busy?'disabled':''}></label>`;
    const pips=Array.from({length:MAX},(_,i)=>`<i class="${i<n?'on':''}"></i>`).join('');
    $('#gbody').innerHTML=`<div class="bb-gcount"><div class="bb-pips">${pips}</div><span><b>${n}</b> / ${MAX}</span></div>${!n&&!busy?add:n||!full?`<div class="bb-gg">${add}${tiles}</div>`:''}${full?`<div class="bb-gfull">${icon('check',16)}<span>Limit to'ldi</span></div>`:''}`;
    first=false;
    document.querySelectorAll('.bb-gt-x').forEach(x=>x.onclick=async e=>{
      e.stopPropagation();
      if(!x.classList.contains('arm')){document.querySelectorAll('.bb-gt-x.arm').forEach(y=>y.classList.remove('arm'));x.classList.add('arm');haptic();clearTimeout(x._t);x._t=setTimeout(()=>x.classList.remove('arm'),2600);return}
      try{await api('/barber/gallery',{delete:+x.dataset.u.split('/').pop()});const t=x.closest('.bb-gt');t.classList.add('out');setTimeout(()=>{b.gallery=b.gallery.filter(u=>u!==x.dataset.u);paint()},300)}catch(err){toast(err.message,'err')}
    });
    document.querySelectorAll('.bb-gt').forEach(x=>x.onclick=()=>bbLightbox(x.dataset.v));
    const gf=$('#gf');if(gf)gf.onchange=async e=>{
      const file=e.target.files[0];if(!file)return;busy=true;paint();
      try{const img=await shrink(file);const x=await api('/barber/gallery',{image:img});b.gallery.unshift(x.url);toast("Qo'shildi")}catch(err){toast(err.message,'err')}
      busy=false;paint();
    };
  };
  bbFill(tk,`${bbHd('image','Ish namunalari',"Eng yaxshi ishlaringiz (8 tagacha). Mijozlar aynan shuni ko'rib tanlaydi.")}<div id="gbody"></div>`);paint();
}
function bbLightbox(u){
  const o=document.createElement('div');o.className='bb-lb';bbLock(true);
  o.innerHTML=`<div class="bb-lb-img" style="background-image:url('${esc(u)}')"></div><button class="bb-x" aria-label="Yopish">${icon('x',20)}</button>`;
  const close=()=>{o.classList.add('out');bbLock(false);setTimeout(()=>o.remove(),220)};
  o.onclick=close;document.body.appendChild(o);
}

/* =====================================================================
   DAM KUNLARI (taqvim)
   ===================================================================== */
async function OffP(){
  const tk=bbShell('Dam kunlari');let days;
  try{days=await api('/barber/daysoff')}catch(e){return bbFill(tk,bbHd('bb-calx','Dam kunlari')+bbEmpty('info','Yuklanmadi',esc(e.message),bbRetry('OffP()')))}
  const wk=(S.me.barber.days||'1111110'),today=bbToday();let cur=bbParse(today);cur.setDate(1);let sel=null,dir=0;
  const monthTitle=()=>`${bbRu()?BB_MONN_RU[cur.getMonth()]:bbCap(MON[cur.getMonth()])} ${cur.getFullYear()}`;
  const gridHTML=()=>{
    const y=cur.getFullYear(),m=cur.getMonth(),lead=(new Date(y,m,1).getDay()+6)%7,n=new Date(y,m+1,0).getDate();let h='';
    for(let i=0;i<lead;i++)h+='<i class="bb-cd-e"></i>';
    for(let d=1;d<=n;d++){
      const iso=`${y}-${bbPad(m+1)}-${bbPad(d)}`,past=iso<today,off=days.includes(iso),wo=wk[(new Date(y,m,d).getDay()+6)%7]!=='1';
      h+=`<button class="bb-cd ${past?'past':''} ${off?'off':''} ${wo?'wo':''} ${iso===today?'today':''} ${iso===sel?'sel':''}" data-d="${iso}" ${past?'disabled':''}><span>${d}</span>${off?`<em>${icon('x',10)}</em>`:''}</button>`;
    }
    return h;
  };
  const infoHTML=()=>{
    if(!sel)return `<div class="bb-sel muted0">${icon('info',17)}<span>Kerakli kunni taqvimdan tanlang</span></div>`;
    const off=days.includes(sel);
    return `<div class="bb-sel ${off?'off':'on'}">${icon(off?'bb-calx':'calendar',18)}<div class="grow"><b>${esc(bbDM(sel))}</b><span>${esc(bbWdFull(sel))}</span></div>${off?`<i class="bb-tag red">${icon('bb-calx',12)}<span>Dam kuni</span></i>`:''}</div>`;
  };
  const chips=()=>days.length?`<h2 class="bb-h2">${icon('bb-calx',15)}<span>Belgilangan kunlar</span><em class="bb-count">${days.length}</em></h2><div class="bb-dchips">${days.map((d,i)=>`<div class="bb-dchip rise" style="--i:${Math.min(i,8)}" data-j="${d}"><span class="bb-dchip-d">${icon('calendar',16)}<b>${bbDmy(d)}</b><small>${esc(bbWdShort(d))}</small></span><button class="bb-dchip-x" data-d="${d}" aria-label="Olib tashlash">${icon('x',16)}</button></div>`).join('')}</div>`:'';
  const btn=()=>{const off=sel&&days.includes(sel);return `<button class="btn ${off?'red':''}" id="oa" ${sel?'':'disabled'}>${icon(off?'x':'bb-calx',19)}<span>${off?'Olib tashlash':'Dam kuni qilish'}</span></button>`};
  const paintCal=()=>{
    $('#ct').textContent=monthTitle();const g=$('#cg');g.className='bb-cg'+(dir?(dir>0?' fwd':' bwd'):'');g.innerHTML=gridHTML();dir=0;
    const t=today.slice(0,7)===`${cur.getFullYear()}-${bbPad(cur.getMonth()+1)}`;$('#cp0').disabled=t;
    g.querySelectorAll('.bb-cd:not(.past)').forEach(x=>x.onclick=()=>{sel=x.dataset.d;haptic();paintAll()});
  };
  const paintAll=()=>{paintCal();$('#ci').innerHTML=infoHTML();$('#cb').innerHTML=btn();$('#cc').innerHTML=chips();wire()};
  const refresh=async()=>{days=await api('/barber/daysoff');paintAll()};
  const wire=()=>{
    $('#oa').onclick=async()=>{
      if(!sel)return toast('Sanani tanlang','err');
      const off=days.includes(sel);
      try{await api('/barber/daysoff',{date:sel,off:!off});haptic('medium');toast(off?'Olib tashlandi':'Dam kuni belgilandi');await refresh()}catch(e){toast(e.message,'err')}
    };
    document.querySelectorAll('.bb-dchip-x').forEach(x=>x.onclick=async e=>{e.stopPropagation();try{await api('/barber/daysoff',{date:x.dataset.d,off:false});haptic();const c=x.closest('.bb-dchip');c.classList.add('out');setTimeout(refresh,260)}catch(err){toast(err.message,'err')}});
    document.querySelectorAll('.bb-dchip').forEach(x=>x.onclick=()=>{sel=x.dataset.j;const d=bbParse(sel);cur=new Date(d.getFullYear(),d.getMonth(),1);paintAll();window.scrollTo({top:0,behavior:'smooth'})});
  };
  bbFill(tk,`${bbHd('bb-calx','Dam kunlari',"Bayram, kasallik yoki ta'til — bu kunlarga mijozlar yozila olmaydi.")}
  <section class="bb-cal rise" style="--i:1"><div class="bb-cal-h"><button class="bb-cal-n" id="cp0" aria-label="Oldingi oy">${icon('chevron-left',20)}</button><b id="ct"></b><button class="bb-cal-n" id="cn0" aria-label="Keyingi oy">${icon('chevron-right',20)}</button></div>
    <div class="bb-cw">${bbWdHdr().map((d,i)=>`<span class="${wk[i]!=='1'?'wo':''}">${d}</span>`).join('')}</div><div class="bb-cg" id="cg"></div>
    <div class="bb-leg"><span><i class="o"></i><em>Dam kuni</em></span><span><i class="w"></i><em>Haftalik dam</em></span><span><i class="t"></i><em>Bugun</em></span></div></section>
  <div class="bb-pad rise" style="--i:2"><div id="ci"></div><div id="cb" style="margin-top:12px"></div></div><div id="cc"></div>`);
  $('#cp0').onclick=()=>{cur=new Date(cur.getFullYear(),cur.getMonth()-1,1);dir=-1;haptic();paintAll()};
  $('#cn0').onclick=()=>{cur=new Date(cur.getFullYear(),cur.getMonth()+1,1);dir=1;haptic();paintAll()};
  paintAll();
}

/* =====================================================================
   QO'LDA BRON
   ===================================================================== */
async function ManualP(){
  const tk=bbShell("Qo'lda bron");let b,off=[];
  try{b=await api('/barbers/'+S.me.barber.id)}catch(e){b=S.me.barber}
  try{off=await api('/barber/daysoff')}catch(e){}
  const sel=new Set(),today=bbToday(),wk=S.me.barber.days||'1111110',dates=Array.from({length:21},(_,i)=>bbAdd(today,i));let time=null,date=today,seq=0;
  const dayCell=d=>{const wo=wk[(bbParse(d).getDay()+6)%7]!=='1'||off.includes(d);return `<button class="bb-dt ${d===date?'on':''} ${wo?'wo':''}" data-d="${d}"><small>${esc(bbWdShort(d))}</small><b>${bbParse(d).getDate()}</b><em>${esc(bbMon(bbParse(d).getMonth()).slice(0,3))}</em></button>`};
  bbFill(tk,`${bbHd('plus',"Qo'lda bron","Telefon yoki salonga kelgan mijozni jadvalga qo'shing — vaqt band bo'ladi.")}
  <section class="bb-sec rise" style="--i:1"><div class="bb-fg"><label class="bb-f"><span class="bb-fl">Mijoz ismi</span><span class="bb-fi">${icon('user',18)}<input id="mn" autocomplete="off" placeholder="Mijoz"></span></label><label class="bb-f"><span class="bb-fl">Telefon</span><span class="bb-fi">${icon('phone',18)}<input id="mp" type="tel" inputmode="tel" placeholder="+998 90 123 45 67"></span></label></div></section>
  <h2 class="bb-h2 rise" style="--i:2">${icon('calendar',15)}<span>Sana</span></h2><div class="bb-ds rise" id="md" style="--i:2">${dates.map(dayCell).join('')}</div>
  <h2 class="bb-h2 rise" style="--i:3">${icon('scissors',15)}<span>Xizmat</span></h2><div class="bb-sv rise" style="--i:3">${b.services.map(s=>`<button class="bb-sv-i" data-s="${s.id}"><span class="bb-chk">${icon('check',15)}</span><div class="grow"><b>${esc(s.name)}</b><small><span>${s.minutes}</span> <span>daq</span></small></div><div class="bb-sv-p">${bbMoney(s.price)}</div></button>`).join('')}</div>
  <h2 class="bb-h2 rise" style="--i:4">${icon('clock',15)}<span>Vaqt</span></h2><div id="mt" class="bb-slots"></div>
  <div class="bb-bar" id="msum"></div>
  <div class="sticky bb-savebar"><button class="btn" id="mk" disabled>${icon('plus',19)}<span>Qo'shish</span></button></div>`);
  const sum=()=>{const ch=b.services.filter(s=>sel.has(s.id));$('#msum').classList.toggle('show',!!ch.length);$('#msum').innerHTML=ch.length?`<span><span>Tanlangan</span>: <b>${ch.length}</b> <span>xizmat</span> · <b>${ch.reduce((a,s)=>a+s.minutes,0)}</b> <span>daq</span></span><span class="bb-sum">${bbMoney(ch.reduce((a,s)=>a+s.price,0))}</span>`:''};
  const load=async()=>{
    const my=++seq;time=null;$('#mk').disabled=true;sum();
    if(!sel.size){$('#mt').innerHTML=`<div class="bb-slot-m">${icon('info',17)}<span>Avval xizmatni tanlang</span></div>`;return}
    $('#mt').innerHTML='<i class="bb-slot-sk"></i><i class="bb-slot-sk"></i><i class="bb-slot-sk"></i><i class="bb-slot-sk"></i>';
    try{
      const r=await api(`/slots?barber=${b.id}&date=${date}&services=${[...sel].join(',')}`);if(my!==seq)return;
      $('#mt').innerHTML=r.slots.length?r.slots.map((s,i)=>`<button class="bb-slot" style="--i:${Math.min(i,12)}" data-t="${s}">${s}</button>`).join(''):`<div class="bb-slot-m">${icon('bb-calx',17)}<span>Bo'sh vaqt yo'q</span></div>`;
      document.querySelectorAll('#mt .bb-slot').forEach(x=>x.onclick=()=>{document.querySelectorAll('#mt .on').forEach(y=>y.classList.remove('on'));x.classList.add('on');time=x.dataset.t;haptic();$('#mk').disabled=false});
    }catch(e){if(my===seq)$('#mt').innerHTML=`<div class="bb-slot-m">${icon('info',17)}<span>${esc(e.message)}</span></div>`}
  };
  document.querySelectorAll('.bb-sv-i').forEach(x=>x.onclick=()=>{const i=+x.dataset.s;sel.has(i)?sel.delete(i):sel.add(i);x.classList.toggle('sel');haptic();load()});
  document.querySelectorAll('#md .bb-dt').forEach(x=>x.onclick=()=>{date=x.dataset.d;document.querySelectorAll('#md .bb-dt').forEach(y=>y.classList.toggle('on',y===x));haptic();load()});
  load();
  $('#mk').onclick=async()=>{
    const bt=$('#mk');bt.disabled=true;
    try{await api('/barber/manual',{name:$('#mn').value,phone:$('#mp').value,date,time,services:[...sel]});toast("Qo'shildi");confetti();S.stack=[];BarberDash()}
    catch(e){bt.disabled=false;toast(e.message,'err')}
  };
}

/* =====================================================================
   STATISTIKA
   ===================================================================== */
async function StatsP(){
  const tk=bbShell('Statistika');let s;
  try{s=await api('/barber/stats')}catch(e){return bbFill(tk,bbHd('chart','Statistika')+bbEmpty('info','Yuklanmadi',esc(e.message),bbRetry('StatsP()')))}
  const mx=a=>Math.max(1,...a.map(x=>x[1])),ms=mx(s.services),mh=mx(s.hours);
  const kpi=(i,ic,cls,v,l,suf)=>`<div class="bb-kpi ${cls} rise" style="--i:${i}"><span class="bb-kpi-ic">${icon(ic,18)}</span><b><span data-n="${v}">0</span>${suf||''}</b><small>${l}</small></div>`;
  const svc=s.services.length?s.services.map(([n,c],i)=>`<div class="bb-hb rise" style="--i:${i+1};--d:${i*140+250}ms"><div class="bb-hb-t"><span class="bb-rk">${i+1}</span><span class="bb-hb-n">${esc(n)}</span><b>${c}</b></div><div class="bb-track"><i style="width:${Math.max(6,c/ms*100)}%"></i></div></div>`).join(''):bbEmpty('chart',"Hali ma'lumot yo'q","Bajarilgan bronlar bo'yicha hisoblanadi",'','bb-empty-s');
  const hrs=s.hours.length?`<div class="bb-cols">${s.hours.map(([n,c],i)=>`<div class="bb-col ${c===mh?'top':''} rise" style="--i:${i+1};--d:${i*140+300}ms"><b>${c}</b><div class="bb-col-w"><i style="height:${Math.max(10,c/mh*100)}%"></i></div><span>${esc(n)}</span></div>`).join('')}</div>`:bbEmpty('clock',"Hali ma'lumot yo'q","Bajarilgan bronlar bo'yicha hisoblanadi",'','bb-empty-s');
  const m=bbShort(s.sum);
  bbFill(tk,`${bbHd('chart','Statistika',"So'nggi 90 kun")}
  <section class="bb-rev rise" style="--i:1"><i class="bb-aura a"></i><i class="bb-aura b"></i><div class="bb-rev-t">${icon('bb-cash',16)}<span>Daromad</span></div><div class="bb-rev-v"><b data-n="${s.sum}" data-full>0</b><small>so'm</small></div>
    <div class="bb-rev-s">${icon('bb-trend',15)}<span>O'rtacha chek</span> <b>${bbNum(s.avg||0)}</b> <span class="bb-u">so'm</span></div><div class="bb-rev-wm" aria-hidden="true">${icon('bb-trend',84)}</div></section>
  <div class="bb-kpis">${kpi(2,'users','k1',s.total,'Mijozlar')}${kpi(3,'refresh','k2',s.repeat_pct,'Takroriy','<small>%</small>')}${kpi(4,'bb-userx','k3',s.noshow,'Kelmadi')}</div>
  <h2 class="bb-h2 rise" style="--i:4">${icon('scissors',15)}<span>Eng ko'p so'raladigan xizmatlar</span></h2><section class="bb-sec bb-chart rise" style="--i:5">${svc}</section>
  <h2 class="bb-h2 rise" style="--i:5">${icon('clock',15)}<span>Eng band soatlar</span></h2><section class="bb-sec bb-chart rise" style="--i:6">${hrs}</section><div style="height:12px"></div>`);
  document.querySelectorAll('#bbx [data-n]').forEach(el=>countUp(el,+el.dataset.n,1000,el.hasAttribute('data-full')?(v=>Math.round(v).toLocaleString('ru-RU')):undefined));
}

/* =====================================================================
   SHARHLAR
   ===================================================================== */
async function ReviewsP(){
  const tk=bbShell('Sharhlar');let rows;
  try{rows=await api('/barber/reviews')}catch(e){return bbFill(tk,bbHd('message','Sharhlar')+bbEmpty('info','Yuklanmadi',esc(e.message),bbRetry('ReviewsP()')))}
  const n=rows.length,avg=n?rows.reduce((a,r)=>a+r.rating,0)/n:0,dist=[5,4,3,2,1].map(s=>rows.filter(r=>Math.round(r.rating)===s).length);
  const sumHTML=n?`<section class="bb-rs rise" style="--i:1"><i class="bb-aura a"></i><div class="bb-rs-l"><b data-n="${avg.toFixed(1)}">0</b><div class="bb-rs-st">${[1,2,3,4,5].map(i=>`<i class="${avg>=i-.25?'on':avg>=i-.75?'half':''}">${icon('star-fill',16)}</i>`).join('')}</div><span><b>${n}</b> <span>ta sharh</span></span></div>
    <div class="bb-rs-r">${dist.map((c,i)=>`<div class="bb-dr"><span>${5-i}</span>${icon('star-fill',11)}<div class="bb-track"><i style="width:${n?c/n*100:0}%;--d:${i*90+300}ms"></i></div><em>${c}</em></div>`).join('')}</div></section>`:'';
  const card=(r,i)=>`<article class="bb-rv rise" style="--i:${Math.min(i+2,8)}" data-r="${r.id}"><div class="bb-rv-h"><span class="bb-av ${bbAv(r.client_name)}">${bbIni(r.client_name||'Mijoz')}</span><div class="grow"><b>${esc(r.client_name||'Mijoz')}</b><small>${esc(String(r.created_at||'').slice(0,10).split('-').reverse().join('.'))}</small></div><div class="bb-rv-s">${[1,2,3,4,5].map(x=>`<i class="${x<=r.rating?'on':''}">${icon('star-fill',15)}</i>`).join('')}</div></div>
    ${r.text?`<p class="bb-rv-t">${esc(r.text)}</p>`:''}${r.reply?replyHTML(r.reply):composer(r.id)}</article>`;
  const replyHTML=t=>`<div class="bb-reply">${icon('bb-reply',15)}<div><b>Javobingiz</b><p>${esc(t)}</p></div></div>`;
  const composer=id=>`<div class="bb-rc"><input class="bb-rin" data-r="${id}" maxlength="300" placeholder="Javob yozing…" enterkeyhint="send"><button class="bb-rsend" data-s="${id}" aria-label="Yuborish">${icon('bb-arrowup',20)}</button></div>`;
  bbFill(tk,`${bbHd('message','Sharhlar','Mijozlar fikri va sizning javoblaringiz')}${sumHTML}${n?`<div class="bb-rvs">${rows.map(card).join('')}</div>`:bbEmpty('message',"Hali sharhlar yo'q","Bajarilgan bronlardan so'ng mijozlar sharh qoldiradi")}<div style="height:12px"></div>`);
  document.querySelectorAll('#bbx [data-n]').forEach(el=>countUp(el,+el.dataset.n,900,bbFmt(1)));
  const send=async id=>{
    const inp=document.querySelector(`.bb-rin[data-r="${id}"]`),bt=document.querySelector(`.bb-rsend[data-s="${id}"]`);if(!inp)return;
    const t=inp.value;if(!t.trim())return toast('Javob yozing','err');bt.disabled=true;inp.disabled=true;
    try{await api('/barber/reply',{review:+id,text:t});haptic('medium');toast('Javob yuborildi');const c=inp.closest('.bb-rc');c.outerHTML=replyHTML(t.trim().slice(0,300));document.querySelector(`.bb-rv[data-r="${id}"] .bb-reply`).classList.add('new')}
    catch(e){bt.disabled=false;inp.disabled=false;toast(e.message,'err')}
  };
  document.querySelectorAll('.bb-rsend').forEach(x=>x.onclick=()=>send(x.dataset.s));
  document.querySelectorAll('.bb-rin').forEach(x=>x.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();send(x.dataset.r)}});
}

/* =====================================================================
   E'LON
   ===================================================================== */
function AnnounceP(){
  const b=S.me.barber,MAX=200,C=2*Math.PI*14;
  const tpl=bbRu()?[['clock','Свободный час','Сегодня есть свободные часы — записывайтесь прямо сейчас!'],['percent','Акция','Новая акция: стрижка + борода −15%!'],['sparkles','Новость','В нашем салоне появилась новая услуга — попробуйте!']]
   :[['clock',"Bo'sh soat","Bugun bo'sh soatlar bor — hoziroq bron qiling!"],['percent','Aksiya',"Yangi aksiya: soch + soqol −15%!"],['sparkles','Yangilik',"Salonimizda yangi xizmat paydo bo'ldi — sinab ko'ring!"]];
  setPage(`<div class="bb">${bbHd('megaphone',"E'lon yuborish","Sevimlilariga qo'shgan mijozlaringizga qisqa xabar: bo'sh soat, aksiya yoki yangilik. Kuniga 1 marta.")}
  <section class="bb-sec rise" style="--i:1"><div class="bb-f"><span class="bb-fl">Xabar matni</span><div class="bb-ta"><textarea id="an" rows="4" maxlength="${MAX}" placeholder="Masalan: Bugun 16:00 va 17:30 bo'sh, soch + soqol −15%!"></textarea>
    <div class="bb-ring2"><svg viewBox="0 0 34 34" width="34" height="34"><circle cx="17" cy="17" r="14"/><circle class="v" id="rg" cx="17" cy="17" r="14" stroke-dasharray="${C.toFixed(2)}" stroke-dashoffset="${C.toFixed(2)}"/></svg><b id="cn">0</b></div></div></div>
    <div class="bb-tpl">${tpl.map(([ic,l,t])=>`<button data-t="${esc(t)}">${icon(ic,15)}<span>${l}</span></button>`).join('')}</div></section>
  <h2 class="bb-h2 rise" style="--i:2">${icon('telegram',15)}<span>Mijoz shunday ko'radi</span></h2>
  <div class="bb-tgmsg rise" style="--i:3"><div class="bb-tgb"><div class="bb-tgn">${esc(b.name)}</div><div class="bb-tgt" id="pv"></div><div class="bb-tgbtn">${icon('calendar',15)}<span>Bron qilish</span></div></div></div>
  <div class="sticky bb-savebar"><button class="btn" id="as" disabled>${icon('megaphone',19)}<span>Yuborish</span></button></div></div>`,navbar("E'lon"));
  const an=$('#an'),upd=()=>{const l=an.value.length;$('#rg').style.strokeDashoffset=(C*(1-l/MAX)).toFixed(2);$('#cn').textContent=MAX-l;$('.bb-ring2').classList.toggle('warn',l>MAX-30);
    $('#pv').innerHTML=an.value.trim()?esc(an.value.trim()).replace(/\n/g,'<br>'):'<span class="ph">Xabaringiz shu yerda ko\'rinadi…</span>';$('#as').disabled=an.value.trim().length<3};
  an.oninput=upd;upd();
  document.querySelectorAll('.bb-tpl button').forEach(x=>x.onclick=()=>{an.value=x.dataset.t;haptic();upd();an.focus()});
  $('#as').onclick=async()=>{
    const bt=$('#as');bt.disabled=true;
    try{const r=await api('/barber/announce',{text:an.value});toast(bbRu()?`Отправлено: ${r.sent} ${ruPl(r.sent,['клиенту','клиентам','клиентам'])}`:`Yuborildi: ${r.sent} kishiga`);confetti();back()}
    catch(e){bt.disabled=false;toast(e.message,'err')}
  };
}

/* =====================================================================
   RO'YXATDAN O'TISH / PROFILNI TAHRIRLASH
   ===================================================================== */
/* 24 soatli vaqt tanlagich (qurilma locale'iga bog'liq AM/PM bo'lmasligi uchun) */
function bbTimeSheet(title,val,ic,done){
  let [h,m]=String(val||'09:00').split(':').map(Number);if(!isFinite(h))h=9;if(!isFinite(m))m=0;
  const o=document.createElement('div');o.className='ovl bb-ovl';bbLock(true);
  const close=()=>{o.classList.add('out');bbLock(false);setTimeout(()=>o.remove(),240)};
  const mins=[...new Set([...Array.from({length:12},(_,i)=>i*5),m])].sort((a,b)=>a-b);
  const paint=()=>{o.querySelector('.bb-tm-v').innerHTML=`<b>${bbPad(h)}</b><i>:</i><b>${bbPad(m)}</b>`;
    o.querySelectorAll('[data-h]').forEach(x=>x.classList.toggle('on',+x.dataset.h===h));o.querySelectorAll('[data-m]').forEach(x=>x.classList.toggle('on',+x.dataset.m===m))};
  o.innerHTML=`<div class="bb-sheet tm"><div class="grab"></div><button class="bb-x" aria-label="Yopish">${icon('x',20)}</button>
    <div class="bb-tm-hd"><span class="bb-sec-ic">${icon(ic,19)}</span><h3>${title}</h3></div><div class="bb-tm-v"></div>
    <div class="bb-sub">Soat</div><div class="bb-tm-g h">${Array.from({length:24},(_,i)=>`<button data-h="${i}">${bbPad(i)}</button>`).join('')}</div>
    <div class="bb-sub">Daqiqa</div><div class="bb-tm-g m">${mins.map(i=>`<button data-m="${i}">${bbPad(i)}</button>`).join('')}</div>
    <button class="btn bb-tm-ok"><span>Tayyor</span></button></div>`;
  o.onclick=e=>{if(e.target===o)close()};o.querySelector('.bb-x').onclick=close;
  o.querySelectorAll('[data-h]').forEach(x=>x.onclick=()=>{h=+x.dataset.h;haptic();paint()});
  o.querySelectorAll('[data-m]').forEach(x=>x.onclick=()=>{m=+x.dataset.m;haptic();paint()});
  o.querySelector('.bb-tm-ok').onclick=()=>{done(`${bbPad(h)}:${bbPad(m)}`);close()};
  document.body.appendChild(o);paint();
}
const BB_DEF=[41.3111,69.2797];
const bbPinIcon=(set)=>L.divIcon({className:'bb-pin-ic',iconSize:[48,60],iconAnchor:[24,58],html:`<div class="bb-pin ${set?'':'ghost'}"><i class="bb-pin-sh"></i><i class="bb-pin-halo"></i><div class="bb-pin-g"><div class="bb-pin-b">${icon('scissors',19)}</div><i class="bb-pin-tail"></i></div></div>`});
/* Xarita tanlagich: sudraladigan pin. f.lat/f.lng ni yangilaydi, onset() chaqiriladi. */
function bbPickMap(el,f,onset){
  const have=f.lat!=null&&f.lat!==''&&isFinite(+f.lat)&&isFinite(+f.lng);
  const c0=have?[+f.lat,+f.lng]:(S.loc&&isFinite(S.loc.lat)?[S.loc.lat,S.loc.lng]:BB_DEF);
  const m=L.map(el,{zoomControl:false,attributionControl:false,minZoom:5,maxZoom:19,zoomSnap:1,inertia:true}).setView(c0,have?17:13);
  BB.map=m;
  let tl=null,sat=false,vec=null,isSet=have;
  const toVec=()=>{try{if(typeof MP!=='undefined'&&MP.makeVec){vec=vec||MP.makeVec(m,{mini:true,minZoom:12});vec.start();el.classList.add('vec')}}catch(e){}};
  const tiles=st=>{try{if(tl)tl.stop()}catch(e){}tl=null;el.classList.remove('tok');
    if(typeof addTiles==='function'){try{tl=addTiles(m,st,{onok(){el.classList.add('tok')},onfail(){toVec()}})}catch(e){toVec()}}else toVec()};
  tiles('voyager');
  const mk=L.marker(c0,{draggable:true,autoPan:true,icon:bbPinIcon(have),keyboard:false,zIndexOffset:1000}).addTo(m);
  const pin=()=>{const e=mk.getElement();return e&&e.querySelector('.bb-pin')};
  const ui=()=>{const p=pin();if(p){p.classList.remove('ghost')}el.classList.toggle('is-set',isSet);onset(isSet)};
  const apply=(ll,drop)=>{
    f.lat=+ll.lat.toFixed(6);f.lng=+ll.lng.toFixed(6);isSet=true;mk.setLatLng(ll);ui();
    if(drop){const p=pin();if(p){p.classList.remove('drop');void p.offsetWidth;p.classList.add('drop')}}
  };
  mk.on('dragstart',()=>{const p=pin();p&&p.classList.add('lift');haptic()});
  mk.on('dragend',()=>{const p=pin();p&&p.classList.remove('lift');apply(mk.getLatLng(),true);haptic('medium')});
  m.on('click',e=>{apply(e.latlng,true);haptic()});
  const ctl={
    map:m,
    set(lat,lng,fly){apply(L.latLng(lat,lng),true);fly?m.flyTo([lat,lng],Math.max(m.getZoom(),17),{duration:.9}):m.setView([lat,lng],17)},
    zoom(d){d>0?m.zoomIn():m.zoomOut()},
    sat(on){sat=on;tiles(on?'sat':'voyager');el.classList.toggle('sat',on)},
    isSat:()=>sat
  };
  setTimeout(()=>{try{m.invalidateSize();if(!have)m.setView(c0,13)}catch(e){}},520);
  onset(isSet);
  return ctl;
}
function BarberForm(edit){
  bbKillMap();
  const b=edit?S.me.barber:{name:'',shop:'',phone:'',bio:'',address:'',lat:null,lng:null,work_start:'09:00',work_end:'20:00',days:'1111110',active:1,discount:0,services:[{name:bbRu()?'Стрижка':'Soch olish',price:70000,minutes:30}]};
  const f={...b,services:b.services.map(s=>({...s})),discount:b.discount||0};
  const hasMap=typeof L!=='undefined'&&typeof L.map==='function';
  const sec=(key,ic,title,hint,body,i)=>`<section class="bb-sec rise" style="--i:${i}" data-sec="${key}"><div class="bb-sec-h"><span class="bb-sec-ic">${icon(ic,19)}</span><div class="grow"><h3>${title}</h3>${hint?`<p>${hint}</p>`:''}</div></div>${body}</section>`;
  const fld=(k,l,ic,type,req,ph0,extra)=>`<label class="bb-f" data-f="${k}"><span class="bb-fl">${l}${req?'<i class="bb-req">*</i>':''}</span><span class="bb-fi">${icon(ic,18)}<input data-k="${k}" type="${type}" value="${esc(f[k])}" ${ph0?`placeholder="${esc(ph0)}"`:''} ${extra||''}></span></label>`;
  const photoBody=()=>`<div class="bb-photo"><div class="bb-ava big"><i class="bb-ring"></i><div class="bb-ph" id="pv" ${ph(f)}>${f.photo?'':f.name?initial(f):icon('user',46)}</div>${edit?`<label class="bb-cam" aria-label="Rasm yuklash">${icon('camera',18)}<input type="file" id="pf" accept="image/*" hidden></label>`:''}</div>${edit?`<label class="btn sec sm bb-upl" for="pf">${icon('bb-upload',17)}<span>Rasm yuklash</span></label>`:`<div class="bb-note2">${icon('info',15)}<span>Rasmni ro'yxatdan so'ng qo'shasiz</span></div>`}</div>`;
  const locBody=hasMap?`<div class="bb-map" id="bbm"><div class="bb-map-hint" id="mh">${icon('pin',15)}<span>Pinni suring yoki bosing</span></div>
      <div class="bb-map-ctl"><button id="mz1" aria-label="Yaqinlashtirish">${icon('plus',18)}</button><button id="mz0" aria-label="Uzoqlashtirish">${icon('bb-minus',18)}</button><button id="ms" aria-label="Sun'iy yo'ldosh" class="sat">${icon('layers',18)}</button></div>
      <div class="bb-coords" id="bbmc"></div></div>`:`<div class="bb-coords flat" id="bbmc"></div>`;
  setPage(`<div class="bb bb-form">${bbHd(edit?'edit':'scissors',edit?'Profilni tahrirlash':"Ro'yxatdan o'tish",edit?"Mijozlar sizni shu ma'lumotlar bo'yicha topadi":"Ro'yxatdan o'tish uchun ma'lumotlarni to'ldiring")}
  ${sec('photo','camera','Rasm','',`<div id="phs">${photoBody()}</div>`,1)}
  ${sec('name','user','Asosiy','',`<div class="bb-fg">${fld('name','Ism','user','text',1,'Masalan: Jasur Karimov',`autocomplete="name" maxlength="60"`)}${fld('shop','Salon nomi','bb-store','text',0,'Masalan: Gentlemen Barbershop',`maxlength="80"`)}${fld('phone','Telefon','phone','tel',1,'+998 90 123 45 67',`inputmode="tel" maxlength="20" autocomplete="tel"`)}${fld('address',"Manzil (mo'ljal)",'pin','text',0,"Mo'ljal: metro, bino, qavat…",`maxlength="160"`)}
    <label class="bb-f" data-f="bio"><span class="bb-fl">O'zingiz haqingizda</span><span class="bb-fi ta"><textarea data-k="bio" rows="3" maxlength="500" placeholder="Tajriba, uslub va xizmatlaringiz haqida qisqacha…">${esc(f.bio)}</textarea><em class="bb-cc" id="bioc">0/500</em></span></label></div>`,2)}
  ${sec('loc','pin',`Joylashuv <i class="bb-req">*</i>`,hasMap?'':"Mijozlar sizni shu nuqta bo'yicha topadi",`${locBody}<p class="bb-hint">${icon('info',15)}<span>Salon ichida turib «Joylashuvim» tugmasini bosing yoki pinni aniq joyga olib boring — mijozlar sizni shu nuqta bo'yicha topadi.</span></p><button class="btn sec bb-loc" id="gl">${icon('locate',19)}<span>Joylashuvim</span></button>`,3)}
  ${sec('time','clock','Ish vaqti','',`<div class="bb-times"><div class="bb-f" data-f="work_start"><span class="bb-fl">Boshlanish</span><button type="button" class="bb-fi bb-tm" data-tm="work_start" aria-label="Boshlanish">${icon('sun',18)}<b>${esc(f.work_start)}</b>${icon('chevron-down',16)}</button></div><span class="bb-tarrow">${icon('arrow-right',18)}</span><div class="bb-f" data-f="work_end"><span class="bb-fl">Tugash</span><button type="button" class="bb-fi bb-tm" data-tm="work_end" aria-label="Tugash">${icon('moon',18)}<b>${esc(f.work_end)}</b>${icon('chevron-down',16)}</button></div></div>
    <div class="bb-sub">Ish kunlari</div><div class="bb-wdays" data-sec="days">${bbWdHdr().map((d,i)=>`<button data-day="${i}" class="${f.days[i]==='1'?'on':''}">${d}</button>`).join('')}</div>`,4)}
  ${sec('svc','scissors','Xizmatlar va narxlar *','',`<div id="svs"></div><button class="bb-addsvc" id="asv">${icon('plus',19)}<span>Xizmat qo'shish</span></button>`,5)}
  ${sec('disc','percent','Aksiya va chegirma','Yangi mijozlarga',`<div class="bb-disc"><div class="bb-disc-v"><b id="dv">0</b><span>%</span></div><div class="grow"><div class="bb-sub0">Birinchi tashrif chegirmasi</div><input class="bb-range" id="dr" data-k="discount" type="range" min="0" max="50" step="1" value="0"></div></div><div class="bb-dpre">${[0,10,15,20,30,50].map(v=>`<button data-v="${v}">${v}%</button>`).join('')}</div>`,6)}
  ${edit?sec('vis','bb-eye','Ko\'rinish','',`<button class="bb-vis" id="act" role="switch"><span class="bb-vis-ic"></span><div class="grow"><b>Mijozlarga ko'rinsin</b><small>Yashirilgan barber xaritada va ro'yxatda ko'rinmaydi</small></div><span class="sw ${f.active?'on':''}"></span></button>`,7):''}
  <div class="sticky bb-savebar"><button class="btn" id="sv">${icon('check',19)}<span>${edit?'Saqlash':"Ro'yxatdan o'tish"}</span></button></div></div>`,navbar(edit?'Tahrirlash':"Barber bo'lish"));
  const root=$('.bb-form');
  /* oddiy maydonlar */
  root.querySelectorAll('[data-k]').forEach(i=>{if(i.id==='dr')return;i.oninput=()=>{f[i.dataset.k]=i.value;if(i.dataset.k==='bio')bioc();if(i.dataset.k==='name'&&!f.photo){const pv=$('#pv');if(pv)pv.innerHTML=i.value.trim()?bbIni(i.value):icon('user',46)}}});
  const bioc=()=>{const e=$('#bioc');if(e)e.textContent=`${(f.bio||'').length}/500`};bioc();
  /* ish vaqti */
  root.querySelectorAll('[data-tm]').forEach(x=>x.onclick=()=>{const k=x.dataset.tm;haptic();bbTimeSheet(k==='work_start'?'Boshlanish':'Tugash',f[k],k==='work_start'?'sun':'moon',v=>{f[k]=v;x.querySelector('b').textContent=v;root.querySelectorAll('[data-f="work_start"],[data-f="work_end"]').forEach(w=>w.classList.remove('bad'))})});
  /* ish kunlari */
  root.querySelectorAll('[data-day]').forEach(x=>x.onclick=()=>{const a=f.days.split('');a[x.dataset.day]=a[x.dataset.day]==='1'?'0':'1';f.days=a.join('');x.classList.toggle('on');x.closest('.bb-sec').classList.remove('bad');haptic()});
  /* chegirma */
  const dr=$('#dr'),setDisc=v=>{v=Math.max(0,Math.min(50,Math.round(+v||0)));f.discount=v;dr.value=v;dr.style.setProperty('--p',v*2+'%');$('#dv').textContent=v;root.querySelectorAll('.bb-dpre button').forEach(x=>x.classList.toggle('on',+x.dataset.v===v));$('#dv').parentNode.classList.toggle('zero',!v)};
  dr.oninput=()=>setDisc(dr.value);root.querySelectorAll('.bb-dpre button').forEach(x=>x.onclick=()=>{setDisc(x.dataset.v);haptic()});setDisc(f.discount);
  /* ko'rinish */
  const act=$('#act');if(act){const sync=()=>{act.classList.toggle('off',!f.active);act.setAttribute('aria-checked',!!f.active);act.querySelector('.sw').classList.toggle('on',!!f.active);act.querySelector('.bb-vis-ic').innerHTML=icon(f.active?'bb-eye':'bb-eyeoff',20)};sync();act.onclick=()=>{f.active=f.active?0:1;haptic();sync()}}
  /* xizmatlar */
  const svcRow=(s,i,fresh)=>`<div class="bb-svc ${fresh?'rise':''}" data-i="${i}"><div class="bb-svc-top"><span class="bb-svc-n">${i+1}</span><input class="bb-svc-name" data-i="${i}" data-f="name" value="${esc(s.name)}" placeholder="Masalan: Soch olish" maxlength="50"><button class="bb-svc-del" data-del="${i}" aria-label="Olib tashlash">${icon('trash',18)}</button></div>
    <div class="bb-svc-bot"><label class="bb-num">${icon('bb-tag',16)}<input data-i="${i}" data-f="price" type="number" inputmode="numeric" min="0" value="${esc(s.price)}"><em>so'm</em></label><label class="bb-num">${icon('clock',16)}<input data-i="${i}" data-f="minutes" type="number" inputmode="numeric" min="10" value="${esc(s.minutes)}"><em>daq</em></label></div></div>`;
  const drawSvc=fresh=>{
    const el=$('#svs');
    el.innerHTML=f.services.length?f.services.map((s,i)=>svcRow(s,i,i===fresh)).join(''):`<div class="bb-slot-m">${icon('info',17)}<span>Kamida bitta xizmat qo'shing</span></div>`;
    el.querySelectorAll('input').forEach(i=>i.oninput=()=>{f.services[i.dataset.i][i.dataset.f]=i.dataset.f==='name'?i.value:+i.value;root.querySelector('[data-sec="svc"]').classList.remove('bad')});
    el.querySelectorAll('[data-del]').forEach(x=>x.onclick=()=>{const r=x.closest('.bb-svc');haptic();r.classList.add('out');setTimeout(()=>{f.services.splice(+x.dataset.del,1);drawSvc()},260)});
  };
  drawSvc();
  $('#asv').onclick=()=>{f.services.push({name:'',price:50000,minutes:30});root.querySelector('[data-sec="svc"]').classList.remove('bad');haptic();drawSvc(f.services.length-1);const r=$('#svs').lastElementChild;const inp=r&&r.querySelector('.bb-svc-name');if(inp){inp.scrollIntoView({block:'center',behavior:'smooth'});setTimeout(()=>inp.focus({preventScroll:true}),350)}};
  /* joylashuv */
  let picker=null;
  const coordsUI=isSet=>{const c=$('#bbmc');if(!c)return;const sec0=root.querySelector('[data-sec="loc"]');sec0.classList.remove('bad');
    c.classList.toggle('set',!!isSet);c.innerHTML=isSet?`${icon('pin',14)}<span>${(+f.lat).toFixed(5)}, ${(+f.lng).toFixed(5)}</span>`:`${icon('info',14)}<span>Belgilanmagan</span>`;
    const h=$('#mh');if(h)h.classList.toggle('gone',!!isSet)};
  const have=f.lat!=null&&f.lat!==''&&isFinite(+f.lat)&&isFinite(+f.lng);
  if(hasMap){
    try{picker=bbPickMap($('#bbm'),f,coordsUI);
      $('#mz1').onclick=()=>{picker.zoom(1);haptic()};$('#mz0').onclick=()=>{picker.zoom(-1);haptic()};
      $('#ms').onclick=e=>{const on=!picker.isSat();picker.sat(on);e.currentTarget.classList.toggle('on',on);haptic()};
      ['mz1','mz0','ms'].forEach(id=>{try{L.DomEvent.disableClickPropagation($('#'+id).parentNode)}catch(e){}});
    }catch(e){picker=null;coordsUI(have)}
  }else coordsUI(have);
  $('#gl').onclick=async()=>{
    const bt=$('#gl');bt.classList.add('load');bt.disabled=true;
    const l=await getLoc();bt.classList.remove('load');bt.disabled=false;
    if(!l)return toast('Joylashuvga ruxsat bering','err');
    if(picker)picker.set(l.lat,l.lng,true);else{f.lat=+l.lat.toFixed(6);f.lng=+l.lng.toFixed(6);coordsUI(true)}
    haptic('medium');
  };
  /* rasm */
  const pf=$('#pf');if(pf)pf.onchange=async e=>{
    const fl=e.target.files[0];if(!fl)return;const av=root.querySelector('.bb-ava');av.classList.add('load');
    try{const img=await shrink(fl);const r=await api('/barber/photo',{image:img});f.photo=r.photo;S.me.barber.photo=r.photo;toast('Rasm yuklandi');const pv=$('#pv');pv.style.backgroundImage=`url('${r.photo}'),linear-gradient(135deg,#2b2b36,#14141c)`;pv.textContent=''}
    catch(x){toast(x.message,'err')}
    av.classList.remove('load');
  };
  /* saqlash */
  const flag=m=>{
    const k=/Ism/.test(m)?'name':/Telefon/.test(m)?'phone':/Joylashuv/.test(m)?'loc':/Ish vaqti/.test(m)?'work_start':/ish kun/i.test(m)?'days':/xizmat/i.test(m)?'svc':'';
    const el=k==='name'||k==='phone'||k==='work_start'?root.querySelector(`[data-f="${k}"]`):root.querySelector(`[data-sec="${k==='days'?'time':k}"]`);
    if(!el)return;el.classList.remove('bad');void el.offsetWidth;el.classList.add('bad');
    if(k==='work_start'){const e2=root.querySelector('[data-f="work_end"]');if(e2){e2.classList.remove('bad');void e2.offsetWidth;e2.classList.add('bad')}}
    el.scrollIntoView({block:'center',behavior:'smooth'});
    const inp=el.querySelector('input');if(inp&&inp.type!=='range')setTimeout(()=>inp.focus({preventScroll:true}),400);
  };
  root.addEventListener('input',e=>{const t=e.target.closest('.bad');if(t)t.classList.remove('bad')});
  $('#sv').onclick=async()=>{
    const bt=$('#sv');if(bt.disabled)return;const lbl=bt.innerHTML;bt.disabled=true;bt.innerHTML=`<i class="bb-spin d"></i><span>Saqlanmoqda…</span>`;
    try{await api('/barber/save',f);toast(edit?'Saqlandi':"Xush kelibsiz! Endi rasm qo'shing");S.stack=[];S.me=await api('/me');BarberDash()}
    catch(e){bt.disabled=false;bt.innerHTML=lbl;toast(e.message,'err');flag(e.message)}
  };
}
