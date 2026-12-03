/* =====================================================================
   BOOKING — bosqichli bron oqimi (xizmat → sana → vaqt → ma'lumot → tasdiq) va ReschedP. Prefiks: `bk`
   ===================================================================== */
Object.assign(RU,{
  'Bron qilish':'Записаться','Vaqtni tanlang':'Выберите время','Xizmat':'Услуга','Tasdiq':'Итог',"Ma'lumot":'Данные',
  'Xizmatlar':'Услуги','Jami':'Итого','Davomiyligi':'Длительность','Ertaga':'Завтра','Bugun':'Сегодня',
  'Ertalab':'Утро','Kunduzi':'День','Kechqurun':'Вечер',
  "Bu kunga bo'sh vaqt yo'q":'На этот день нет свободного времени',
  "Vaqt bo'shasa, Telegram orqali xabar beramiz":'Если время освободится, мы сообщим в Telegram',
  "Bo'shaganda xabar bering":'Сообщить, когда освободится',"Kutish ro'yxatidasiz":'Вы в списке ожидания',
  "Kutish ro'yxatiga qo'shildik. Vaqt bo'shasa xabar beramiz":'Вы в списке ожидания. Сообщим, если время освободится',
  'Yuklanmoqda…':'Загрузка…','Yuborilmoqda…':'Отправка…','Tanlangan vaqt':'Выбранное время','Vaqtni tanlang ':'Выберите время',
  "Telefon raqamini kiriting":'Введите номер телефона',"Telefon raqamini to'g'ri kiriting":'Введите корректный номер телефона',
  "Birinchi tashrifga":'За первый визит','Yakuniy tasdiq':'Подтверждение','Sana va vaqt':'Дата и время',
  'Bron yuborildi!':'Запись отправлена!','Bosh sahifa':'Главная',"Bronlarimga o'tish":'К моим записям',
  'tasdiqlashi bilan Telegram orqali xabar beramiz.':'подтвердит запись — сообщим в Telegram.',
  "Bronni ko'chirish":'Перенос записи','Hozirgi vaqt':'Текущее время',"Yangi vaqtni barber qayta tasdiqlaydi":'Новое время барбер подтвердит заново',
  "Ko'chirish":'Перенести',"Ko'chirildi":'Перенесено','Bron №':'Запись №','Masalan: sochni qisqa qilib':'Например: покороче','Qayta urinish':'Повторить',
  "Eng yaqin bo'sh kun qidirilmoqda…":'Ищем ближайший свободный день…',
  "Bu vaqt hozirgina band bo'ldi. Boshqa vaqtni tanlang":'Это время только что заняли. Выберите другое',
  "Bu vaqt band bo'lib qoldi, boshqasini tanlang":'Это время уже занято, выберите другое',
  "Bu vaqt band, boshqasini tanlang":'Это время занято, выберите другое',
  "Bu vaqt band bo'lib qoldi":'Это время уже занято',
  "Faol bronlar soni 5 tadan oshmasin":'Активных записей не может быть больше 5',
  "O'zingizga bron qila olmaysiz":'Нельзя записаться к самому себе',
  "Sana yoki vaqt noto'g'ri":'Неверная дата или время','Bron topilmadi':'Запись не найдена','Yangi vaqt':'Новое время',
  'Yakshanba':'Воскресенье','Dushanba':'Понедельник','Seshanba':'Вторник','Chorshanba':'Среда','Payshanba':'Четверг','Juma':'Пятница','Shanba':'Суббота',
  'Yak':'Вс','Dush':'Пн','Sesh':'Вт','Chor':'Ср','Pay':'Чт','Jum':'Пт','Shan':'Сб',
  'Yan':'янв','Fev':'фев','Mar':'мар','Apr':'апр','May':'май','Iyn':'июн','Iyl':'июл','Avg':'авг','Sen':'сен','Okt':'окт','Noy':'ноя','Dek':'дек',
  'yanvar':'января','fevral':'февраля','mart':'марта','aprel':'апреля','may':'мая','iyun':'июня','iyul':'июля','avgust':'августа','sentabr':'сентября','oktabr':'октября','noyabr':'ноября','dekabr':'декабря'
});

const BK_WD=['Yakshanba','Dushanba','Seshanba','Chorshanba','Payshanba','Juma','Shanba'];
const BK_M=['Yan','Fev','Mar','Apr','May','Iyn','Iyl','Avg','Sen','Okt','Noy','Dek'];
const BK_STEPS=['Xizmat','Sana','Vaqt',"Ma'lumot",'Tasdiq'];
const bkIso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const bkParse=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
const bkPhoneOk=v=>/^\+?\d[\d\s\-()]{7,16}$/.test(String(v||'').trim()); // serverdagi PHONE bilan bir xil
const bkNum=n=>Number(n).toLocaleString('ru-RU').replace(/\s/g,' ');
/* "Bugun" — server (Asia/Tashkent) bilan bir xil sana: qurilma vaqt mintaqasi boshqa bo'lsa ham slotlar to'g'ri keladi */
function bkToday(){
  try{const [y,m,d]=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Tashkent',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date()).split('-').map(Number);if(y&&m&&d)return new Date(y,m-1,d)}catch(e){}
  const t=new Date();return new Date(t.getFullYear(),t.getMonth(),t.getDate());
}
/* "+998 90 123 45 67" ko'rinishida avtomatik formatlash (faqat +998 bilan boshlansa) */
function bkFmt(v){
  const s=String(v||'');if(!/^\+?998/.test(s.trim()))return s;
  let d=s.replace(/\D/g,'');
  if(d.length>=14&&d.startsWith('998998'))d=d.slice(3); /* "+998 " tayyor turganda "998…" qo'yilsa (paste/autofill) prefiks ikki marta chiqmasin */
  d=d.slice(0,12);
  return '+'+[d.slice(0,3),d.slice(3,5),d.slice(5,8),d.slice(8,10),d.slice(10,12)].filter(Boolean).join(' ');
}
const bkSmooth=()=>hmReduce()?'auto':'smooth';
/* "Seshanba, 3 dekabr" — har bir bo'lak alohida matn tuguni (RU tarjima uchun) */
function bkLong(iso,rel){
  const d=bkParse(iso),diff=Math.round((bkParse(bkIso(d))-bkToday())/864e5);
  const lead=rel&&diff===0?'Bugun':rel&&diff===1?'Ertaga':BK_WD[d.getDay()];
  return `<span>${lead}</span>, <span>${d.getDate()}</span> <span>${MON[d.getMonth()]}</span>`;
}
function bkDates(b){
  const t0=bkToday(),dates=[];for(let i=0;i<14;i++)dates.push(new Date(t0.getFullYear(),t0.getMonth(),t0.getDate()+i));
  const days=String(b.days||'1111111').padEnd(7,'1'),off=new Set(b.days_off||[]),work=d=>days[(d.getDay()+6)%7]==='1'&&!off.has(bkIso(d));
  return {dates,work,first:bkIso(dates.find(work)||dates[0])};
}
/* Sana tasmasi. `.date` klassi saqlangan (eski tekshiruvlar uchun), ko'rinish `.bk-date` bilan */
function bkStrip(D,cur){
  return `<div class="dates bk-dates">${D.dates.map((d,i)=>{const w=D.work(d),iso=bkIso(d);
    return `<button class="date bk-date ${iso===cur?'on':''} ${w?'':'off'}" data-d="${iso}" ${w?'':'disabled'} aria-label="${d.getDate()} ${MON[d.getMonth()]}"><small>${DAYL[d.getDay()]}</small><b>${d.getDate()}</b><small>${BK_M[d.getMonth()]}</small>${i===0?'<i class="bk-today"></i>':''}</button>`}).join('')}</div>`;
}
function bkCenter(){
  const s=document.querySelector('.bk-dates'),e=s&&s.querySelector('.date.on');if(!s||!e)return;
  s.scrollTo({left:e.offsetLeft-(s.clientWidth-e.offsetWidth)/2,behavior:bkSmooth()});
}
/* tanlangan sanani belgilash (tasma + sarlavha) */
function bkSetDate(iso){
  document.querySelectorAll('.bk-date').forEach(x=>x.classList.toggle('on',x.dataset.d===iso));
  const l=$('#bkdl');if(l)l.innerHTML=bkLong(iso,true);bkCenter();
}
/* Bo'sh vaqtlar: Ertalab / Kunduzi / Kechqurun guruhlari */
function bkTimes(slots,cur){
  const G=[['Ertalab',s=>s<'12:00'],['Kunduzi',s=>s>='12:00'&&s<'17:00'],['Kechqurun',s=>s>='17:00']];let i=0;
  return G.map(([l,f])=>{const a=slots.filter(f);return a.length?`<div class="bk-grp"><div class="bk-gh"><span>${l}</span><i></i><em>${a.length}</em></div><div class="times bk-times">${a.map(s=>`<button class="time bk-time rise ${s===cur?'on':''}" style="--i:${Math.min(i++,10)}" data-t="${s}">${s}</button>`).join('')}</div></div>`:''}).join('');
}
const bkSkel=find=>`<div class="bk-grp"><div class="times bk-times">${Array.from({length:8},()=>'<span class="bk-tsk"></span>').join('')}</div>${find?`<div class="bk-find"><i class="bk-spin"></i><span>Eng yaqin bo'sh kun qidirilmoqda…</span></div>`:''}</div>`;
const bkEmpty=(wl)=>`<div class="bk-none"><div class="bk-none-ic">${icon('calendar',30)}</div><b>Bu kunga bo'sh vaqt yo'q</b><small>Vaqt bo'shasa, Telegram orqali xabar beramiz</small>${wl?`<button class="btn sm" id="wl">${icon('bell',17)}<span>Bo'shaganda xabar bering</span></button>`:''}</div>`;
const bkWarn=m=>`<div class="bk-warn" role="alert">${icon('hm-alert',19)}<span>${m}</span></div>`;
const bkFail=e=>{const off=hmOffline(e);return `<div class="bk-none err"><div class="bk-none-ic">${icon(off?'hm-wifi':'hm-alert',30)}</div><b>${off?"Internet aloqasi yo'q":'Ulanishda xatolik'}</b><small>${off?"Aloqani tekshirib, qayta urinib ko'ring":esc(hmErr(e))}</small><button class="btn sm" id="bkretry">Qayta urinish</button></div>`};
const bkSec=(n,title,hint,id,body)=>`<section class="bk-sec rise" id="${id}" style="--i:${n}"><div class="bk-sh"><span class="bk-n"><em>${n}</em>${icon('check',15)}</span><h2>${title}</h2>${hint!=null?`<span class="bk-hint">${hint}</span>`:''}</div>${body}</section>`;
const bkAv=b=>`<div class="bk-av" ${hmBg(b)}>${b.photo?'':esc((b.name||'?').trim()[0]||'?')}</div>`;
const bkNav=t=>`<div class="nav bk-nav"><button class="back" onclick="back()">${icon('chevron-left',22)}<span>Orqaga</span></button><span class="bk-nav-t">${esc(t)}</span></div>`;

/* Eng yaqin bo'sh kunni qidirish: so'rovlar ketma-ket emas, 5 tadan parallel paketlarda (eng ko'pi bilan 13 ta so'rov → 3 bosqich).
   Natija sana tartibida: birinchi bo'sh kun qaytadi. Paketning hammasi xato bersa — tarmoq muammosi sifatida xato tashlanadi. */
async function bkNext(D,date,get,alive){
  const cand=D.dates.filter(d=>bkIso(d)>date&&D.work(d)).map(bkIso);
  for(let i=0;i<cand.length;i+=5){
    const res=await Promise.all(cand.slice(i,i+5).map(iso=>get(iso).then(r=>({iso,r}),e=>({iso,e}))));
    if(!alive())return null;
    const hit=res.find(x=>x.r&&x.r.slots&&x.r.slots.length);
    if(hit)return hit;
    if(res.every(x=>x.e))throw res[0].e;
  }
  return null;
}

/* ---------- Bron: tanlangan xizmatlar xulosasi (yig'iladigan) ---------- */
function bkSummary(b,svcs,sum,fin,disc,mins){
  const rows=svcs.map(s=>`<div class="bk-svc"><span class="bk-svc-ic">${icon('scissors',15)}</span><div class="grow"><b>${esc(s.name)}</b><small><span>${s.minutes}</span> <span>daq</span></small></div>${hmMoney(s.price)}</div>`).join('');
  return `<div class="bk-sum" id="bksum">
    <div class="bk-sum-h">${bkAv(b)}<div class="grow"><div class="bk-bn"><b>${esc(b.name)}</b>${b.verified?hmVer(17):''}</div>${b.shop?`<small>${esc(b.shop)}</small>`:''}</div></div>
    <button class="bk-sum-t" type="button" id="bksumt" aria-expanded="false" aria-controls="bksumm">
      <span class="bk-sum-l"><b><span>${svcs.length}</span> <span>ta xizmat</span></b><small><span>${mins}</span> <span>daq</span></small></span>
      <span class="bk-sum-p">${disc?`<span class="bk-sum-off"><s>${bkNum(sum)}</s><em>−${disc}%</em></span>`:''}<span class="bk-sum-pp">${hmMoney(fin)}</span></span>
      <span class="bk-chev">${icon('chevron-down',18)}</span>
    </button>
    <div class="bk-sum-more" id="bksumm"><div class="bk-sum-in">
      <div class="bk-svcs">${rows}</div>
      ${disc?`<div class="bk-disc">${icon('percent',16)}<span class="grow"><span>Birinchi tashrifga</span> <span>−${disc}%</span></span><b>−${bkNum(sum-fin)} <small>so'm</small></b></div>`:''}
    </div></div></div>`;
}

/* ---------- BRON ---------- */
function Booking(b,ids){
  const svcs=b.services.filter(s=>ids.includes(s.id)),sum=svcs.reduce((a,s)=>a+s.price,0),mins=svcs.reduce((a,s)=>a+s.minutes,0);
  const disc=b.eligible===false?0:(+b.discount||0),fin=disc?Math.round(sum*(100-disc)/100):sum;
  const D=bkDates(b);
  let first=true,date=D.first,time=null,phone=(S.prof&&S.prof.phone)||'',seq=0;
  if(!phone){try{phone=localStorage.getItem('phone')||''}catch(e){}}
  phone=bkFmt(phone);
  const note0=S.pickStyle?'AI tanlagan uslub: '+S.pickStyle:'';

  setPage(`<div class="bk">
    <div class="bk-head rise" style="--i:0"><div class="eyebrow">Bron qilish</div><h1>Vaqtni tanlang</h1></div>
    <div class="bk-stw"><div class="bk-steps" id="bkst"><div class="bk-line"><i id="bkfill"></i></div>${BK_STEPS.map((l,i)=>`<div class="bk-st" data-i="${i}"><span class="bk-dot"><em>${i+1}</em>${icon('check',14)}</span><small>${l}</small></div>`).join('')}</div></div>

    ${bkSec(1,'Xizmatlar',null,'bks1',bkSummary(b,svcs,sum,fin,disc,mins))}
    ${bkSec(2,'Sana',`<span id="bkdl">${bkLong(date,true)}</span>`,'bks2',bkStrip(D,date))}
    ${bkSec(3,"Bo'sh vaqtlar",null,'bks3','<div id="times" class="bk-tbox"></div>')}
    ${bkSec(4,"Ma'lumotlaringiz",null,'bks4',`<div class="bk-form">
      <label class="bk-field"><span class="bk-f-ic">${icon('phone',20)}</span><div class="grow"><small>Telefon raqam</small><input id="ph" type="tel" inputmode="tel" autocomplete="tel" enterkeyhint="next" maxlength="20" placeholder="+998 90 123 45 67" value="${esc(phone)}"></div><span class="bk-f-ok" id="phok">${icon('check',15)}</span></label>
      <label class="bk-field"><span class="bk-f-ic">${icon('message',20)}</span><div class="grow"><small>Izoh (ixtiyoriy)</small><textarea id="nt" rows="2" maxlength="200" enterkeyhint="done" placeholder="Masalan: sochni qisqa qilib">${esc(note0)}</textarea></div></label></div>`)}
    ${bkSec(5,'Yakuniy tasdiq',null,'bks5',`<div class="bk-conf">
      <div><span class="bk-ci">${icon('calendar',18)}</span><div class="grow"><small>Sana</small><b id="bkc-d"></b></div></div>
      <div><span class="bk-ci">${icon('clock',18)}</span><div class="grow"><small>Vaqt</small><b id="bkc-t"></b></div></div>
      <div><span class="bk-ci">${icon('phone',18)}</span><div class="grow"><small>Telefon</small><b id="bkc-p"></b></div></div></div>`)}
    <div class="bk-spacer" aria-hidden="true"></div>
    <div class="sticky bk-cta" id="bkcta"><div class="bk-cta-in">
      <div class="bk-pick"><small>Tanlangan vaqt</small><b id="bkpv"></b></div>
      <button class="btn" id="ok" disabled><span>Bron qilish</span>${icon('arrow-right',19)}</button>
    </div></div></div>`,bkNav(b.name));
  bkFixed();bkWatchCta();bkKeyboard();

  /* yig'iladigan xulosa */
  const st=$('#bksumt');st.onclick=()=>{const o=$('#bksum').classList.toggle('open');st.setAttribute('aria-expanded',o);haptic()};

  /* ---- bosqichlar holati ---- */
  const upd=()=>{
    const ph=$('#ph');phone=ph?ph.value:phone;
    const done=[true,true,!!time,bkPhoneOk(phone),false];let cur=done.findIndex(x=>!x);if(cur<0)cur=4;
    document.querySelectorAll('.bk-st').forEach((e,i)=>{e.classList.toggle('done',done[i]);e.classList.toggle('cur',i===cur)});
    $('#bkfill').style.transform=`scaleX(${cur/4})`;
    [['bks1',true],['bks2',true],['bks3',!!time],['bks4',bkPhoneOk(phone)],['bks5',!!time&&bkPhoneOk(phone)]].forEach(([id,on])=>{const e=$('#'+id);e&&e.classList.toggle('done',on)});
    $('#phok').classList.toggle('on',bkPhoneOk(phone));
    const dt=bkParse(date),short=`<span>${dt.getDate()}</span> <span>${BK_M[dt.getMonth()]}</span>`;
    $('#bkpv').innerHTML=time?`${short} · <span>${time}</span>`:'<span class="bk-mute">Vaqtni tanlang</span>';
    $('#bkc-d').innerHTML=bkLong(date,true);
    $('#bkc-t').innerHTML=time?`<span>${time}</span>`:'<span class="bk-mute">—</span>';
    $('#bkc-p').innerHTML=phone.trim()?esc(phone.trim()):'<span class="bk-mute">—</span>';
    $('#ok').disabled=!time;
    $('.bk-cta').classList.toggle('on',!!time);
  };

  async function loadTimes(notice){
    const box=$('#times'),my=++seq,get=iso=>api(`/slots?barber=${b.id}&date=${iso}&services=${ids.join(',')}`);
    box.innerHTML=bkSkel();time=null;upd();
    try{
      let r=await get(date);
      if(my!==seq)return;
      if(!r.slots.length&&first){
        /* tanlangan kunda bo'sh vaqt yo'q: eng yaqin bo'sh kunga o'tamiz (parallel paketlar) */
        box.innerHTML=bkSkel(true);
        const hit=await bkNext(D,date,get,()=>my===seq);
        if(my!==seq)return;
        if(hit){date=hit.iso;r=hit.r;bkSetDate(date)}
      }
      first=false;
      box.innerHTML=(notice?bkWarn(notice):'')+(r.slots.length?bkTimes(r.slots,null):bkEmpty(true));
      const wl=$('#wl');
      if(wl)wl.onclick=async()=>{
        wl.disabled=true;
        try{await api('/waitlist',{barber:b.id,date});haptic('medium');toast("Kutish ro'yxatiga qo'shildik. Vaqt bo'shasa xabar beramiz");wl.classList.add('done');wl.innerHTML=`${icon('check',17)}<span>Kutish ro'yxatidasiz</span>`}
        catch(e){wl.disabled=false;toast(hmErr(e),'err')}
      };
      box.querySelectorAll('.time').forEach(x=>x.onclick=()=>{haptic();box.querySelectorAll('.time.on').forEach(y=>y.classList.remove('on'));x.classList.add('on');time=x.dataset.t;upd()});
    }catch(e){
      if(my!==seq)return;
      box.innerHTML=bkFail(e);
      $('#bkretry').onclick=()=>loadTimes();
    }
  }
  document.querySelectorAll('.date:not(.off)').forEach(x=>x.onclick=()=>{
    haptic();first=false;date=x.dataset.d;bkSetDate(date);loadTimes();
  });

  /* telefon: avtomatik "+998 " va formatlash; Enter → izoh, izohda Enter → klaviatura yopiladi */
  const ph=$('#ph'),nt=$('#nt');
  ph.onfocus=()=>{if(!ph.value.trim()){ph.value='+998 ';upd()}};
  ph.onblur=()=>{if(/^\+?998?\s*$/.test(ph.value.trim())){ph.value='';upd()}};
  ph.oninput=()=>{if(ph.selectionStart===ph.value.length){const f=bkFmt(ph.value);if(f!==ph.value)ph.value=f}upd()};
  ph.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();nt.focus()}};
  nt.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();nt.blur()}};
  /* telefon profildan (boshqa qurilmada ham to'ldirilishi uchun) */
  if(!ph.value.trim())api('/profile').then(p=>{if(p&&p.phone&&!ph.value.trim()&&document.body.contains(ph)){ph.value=bkFmt(p.phone);upd()}}).catch(()=>{});

  $('#ok').onclick=async()=>{
    const btn=$('#ok');phone=ph.value.trim();
    if(!time)return;
    if(!bkPhoneOk(phone)){ // serverdagi tekshiruv bilan bir xil qoida — keraksiz so'rovsiz
      const f=ph.closest('.bk-field');f.classList.remove('shake');void f.offsetWidth;f.classList.add('shake');f.scrollIntoView({behavior:bkSmooth(),block:'center'});ph.focus();
      try{tg.HapticFeedback.notificationOccurred('error')}catch(e){}
      return toast(phone?"Telefon raqamini to'g'ri kiriting":'Telefon raqamini kiriting','err');
    }
    btn.disabled=true;btn.innerHTML='<i class="bk-spin"></i><span>Yuborilmoqda…</span>';
    try{
      const r=await api('/book',{barber:b.id,services:ids,date,time,phone,note:nt.value});
      try{localStorage.setItem('phone',phone)}catch(e){}
      try{tg.HapticFeedback.notificationOccurred('success')}catch(e){}
      dtMy.rows=null; // endi bu barberda bron bor: birinchi tashrif chegirmasi qayta hisoblanadi
      dtMem=null;     // bajarilgan bron tanlovi keyingi safar qayta tiklanmasin
      S.stack=[];S.tab='bookings';hmSt.ret=null;
      const o={id:r&&r.id,date,time,mins,fin,sum,disc};
      bkSuccess(b,svcs,o);bkReconcile(o);
    }catch(e){
      const conflict=/band/i.test(String(e.message));
      toast(hmErr(e),'err');btn.innerHTML=`<span>Bron qilish</span>${icon('arrow-right',19)}`;btn.disabled=!time;
      try{tg.HapticFeedback.notificationOccurred('error')}catch(x){}
      if(conflict){ // slot band bo'lib qoldi: ro'yxat yangilanadi, sahifa vaqtlar bo'limiga siljiydi
        const s3=$('#bks3');if(s3)s3.scrollIntoView({behavior:bkSmooth(),block:'start'});
        loadTimes("Bu vaqt hozirgina band bo'ldi. Boshqa vaqtni tanlang");
      }
    }
  };
  upd();loadTimes();
}

/* .page animatsiyasi `both` fill bilan transform qoldiradi → position:fixed (sticky CTA) buziladi; 'backwards' bilan tuzatiladi */
function bkFixed(){const pg=app.querySelector('.page');if(pg)pg.style.animationFillMode='backwards'}
function bkDone(){S.stack=[];S.tab='bookings';render()}
/* pastki panel balandligi → kontent ostidagi bo'sh joy (katta shrift / hisoblangan chegirmada ham oxirgi bo'lim yopilmaydi) */
function bkWatchCta(){
  const cta=$('.bk-cta'),root=app.querySelector('.bk');
  if(window.ResizeObserver&&cta&&root){const ro=new ResizeObserver(()=>{if(!document.body.contains(cta)){ro.disconnect();return}root.style.setProperty('--cta-h',cta.offsetHeight+'px')});ro.observe(cta)}
}
/* Klaviatura ochilganda: maydon ko'rinadigan joyga (panel va klaviatura orasiga) o'tadi. Pastki panel yashirilmaydi — "Bron qilish" doim bosiladi */
function bkKeyboard(){
  const root=app.querySelector('.bk');if(!root)return;
  root.addEventListener('focusin',e=>{if(!/^(INPUT|TEXTAREA)$/.test(e.target.tagName))return;
    setTimeout(()=>{if(document.activeElement===e.target){const f=e.target.closest('.bk-field')||e.target;f.scrollIntoView({block:'center',behavior:bkSmooth()})}},330)});
}

/* ---------- MUVAFFAQIYAT: animatsiyali belgi, konfetti va chipta ---------- */
const bkPay=o=>(o.disc?`<div class="bk-disc sm">${icon('percent',15)}<span class="grow"><span>Birinchi tashrifga</span> <span>−${o.disc}%</span></span><b>−${bkNum(o.sum-o.fin)} <small>so'm</small></b></div>`:'')+`<div class="bk-total"><span>Jami</span><div>${hmMoney(o.fin)}</div></div>`;
function bkSuccess(b,svcs,o){
  if(!hmReduce())confetti();
  const d=bkParse(o.date),route=b.lat!=null&&b.lng!=null?`https://www.google.com/maps/dir/?api=1&destination=${b.lat},${b.lng}`:'',tel=String(b.phone||'').trim();
  setPage(`<div class="bk bk-ok">
    <div class="bk-ok-top"><div class="check-anim bk-okc">${icon('check',56)}</div><h1>Bron yuborildi!</h1><p><b>${esc(b.name)}</b> <span>tasdiqlashi bilan Telegram orqali xabar beramiz.</span></p></div>
    <div class="bk-ticket rise" style="--i:2">
      <div class="bk-t-top">
        <div class="bk-t-h">${bkAv(b)}<div class="grow"><div class="bk-bn"><b>${esc(b.name)}</b>${b.verified?hmVer(16):''}</div>${b.shop?`<small>${esc(b.shop)}</small>`:''}</div><span class="pill p-pending">Kutilmoqda</span></div>
        <div class="bk-t-grid">
          <div><small>Sana</small><b><span>${d.getDate()}</span> <span>${MON[d.getMonth()]}</span></b><em>${BK_WD[d.getDay()]}</em></div>
          <div><small>Vaqt</small><b>${o.time}</b><em><span>${o.mins}</span> <span>daq</span></em></div>
        </div>
      </div>
      <div class="bk-t-bot">
        <div class="bk-t-svcs">${svcs.map(s=>`<div><span class="bk-svc-ic">${icon('scissors',14)}</span><span class="grow">${esc(s.name)}</span>${hmMoney(s.price)}</div>`).join('')}</div>
        <div id="bkpay">${bkPay(o)}</div>
        ${route||tel?`<div class="bk-t-acts">${route?`<a class="bk-t-a" href="${route}" target="_blank" rel="noopener" onclick="openLink(event,this.href)">${icon('navigation',17)}<span>Yo'nalish</span></a>`:''}${tel?`<a class="bk-t-a" href="tel:${esc(tel)}">${icon('phone',17)}<span>Qo'ng'iroq</span></a>`:''}</div>`:''}
        <div class="bk-code"><i></i>${o.id?`<span><span>Bron №</span>${o.id}</span>`:''}</div>
      </div>
    </div>
    <div class="wrap bk-ok-act"><button class="btn" onclick="bkDone()">${icon('calendar-check',19)}<span>Bronlarimga o'tish</span></button><button class="btn sec" aria-label="Bosh sahifa" onclick="go('home')">${icon('home',22)}</button></div>
  </div>`);
}
/* Server qaytargan haqiqiy summa: birinchi tashrif chegirmasini SERVER hisoblaydi — chiptadagi narx shunga moslashtiriladi */
async function bkReconcile(o){
  if(!o.id)return;
  try{
    const rows=await api('/my/bookings'),k=Array.isArray(rows)&&rows.find(x=>x.id===o.id);if(!k)return;
    const m=/^\[[−-](\d+)% birinchi tashrif\]/.exec(k.note||''),real={...o,disc:m?+m[1]:0,fin:k.total};
    if(real.fin===o.fin&&real.disc===o.disc)return;
    const el=$('#bkpay');if(!el)return;
    el.innerHTML=bkPay(real);el.classList.remove('bk-flash');void el.offsetWidth;el.classList.add('bk-flash');
  }catch(e){}
}

/* ---------- BRONNI KO'CHIRISH ---------- */
async function ReschedP(k){
  let b;try{b=await api('/barbers/'+k.barber_id)}catch(e){return toast(hmErr(e),'err')}
  const D=bkDates(b),mins=+k.minutes||30;let date=D.first,time=null,seq=0;
  const cur=bkParse(k.date);
  /* ko'chirish odatda shu kun ichida boshqa soatga bo'ladi: joriy bron kuni (agar hali o'tmagan va ish kuni bo'lsa) tanlab qo'yiladi */
  const curIso=bkIso(cur);if(D.dates.some(d=>bkIso(d)===curIso&&D.work(d)))date=curIso;
  setPage(`<div class="bk">
    <div class="bk-head rise" style="--i:0"><div class="eyebrow">Ko'chirish</div><h1>Bronni ko'chirish</h1></div>
    <div class="bk-now rise" style="--i:1"><span class="bk-now-ic">${icon('calendar-check',22)}</span><div class="grow"><small>Hozirgi vaqt</small><b><span>${cur.getDate()}</span> <span>${MON[cur.getMonth()]}</span> · <span>${esc(k.time)}</span></b></div></div>
    <div class="bk-note rise" style="--i:2">${icon('info',16)}<span>Yangi vaqtni barber qayta tasdiqlaydi</span></div>
    ${bkSec(1,'Sana',`<span id="bkdl">${bkLong(date,true)}</span>`,'bks2',bkStrip(D,date))}
    ${bkSec(2,"Bo'sh vaqtlar",null,'bks3','<div id="rt" class="bk-tbox"></div>')}
    <div class="bk-spacer" aria-hidden="true"></div>
    <div class="sticky bk-cta"><div class="bk-cta-in">
      <div class="bk-pick"><small>Yangi vaqt</small><b id="bkpv"></b></div>
      <button class="btn" id="rk" disabled><span>Ko'chirish</span>${icon('arrow-right',19)}</button>
    </div></div></div>`,bkNav("Ko'chirish"));
  bkFixed();bkWatchCta();
  const upd=()=>{
    const dt=bkParse(date);
    $('#bkpv').innerHTML=time?`<span>${dt.getDate()}</span> <span>${BK_M[dt.getMonth()]}</span> · <span>${time}</span>`:'<span class="bk-mute">Vaqtni tanlang</span>';
    $('#rk').disabled=!time;$('.bk-cta').classList.toggle('on',!!time);$('#bks3').classList.toggle('done',!!time);
  };
  let first=true;
  const load=async notice=>{
    const box=$('#rt'),my=++seq,get=iso=>api(`/slots?barber=${b.id}&date=${iso}&minutes=${mins}&exclude=${k.id}`);
    time=null;box.innerHTML=bkSkel();upd();
    try{
      let r=await get(date);
      if(my!==seq)return;
      if(!r.slots.length&&first){
        box.innerHTML=bkSkel(true);
        const hit=await bkNext(D,date,get,()=>my===seq);
        if(my!==seq)return;
        if(hit){date=hit.iso;r=hit.r;bkSetDate(date)}
      }
      first=false;
      box.innerHTML=(notice?bkWarn(notice):'')+(r.slots.length?bkTimes(r.slots,null):bkEmpty(false));
      box.querySelectorAll('.time').forEach(x=>x.onclick=()=>{haptic();box.querySelectorAll('.time.on').forEach(y=>y.classList.remove('on'));x.classList.add('on');time=x.dataset.t;upd()});
    }catch(e){if(my!==seq)return;box.innerHTML=bkFail(e);$('#bkretry').onclick=()=>load()}
  };
  document.querySelectorAll('.date:not(.off)').forEach(x=>x.onclick=()=>{haptic();first=false;date=x.dataset.d;bkSetDate(date);load()});
  $('#rk').onclick=async()=>{
    if(!time)return;
    const btn=$('#rk');btn.disabled=true;btn.innerHTML='<i class="bk-spin"></i><span>Yuborilmoqda…</span>';
    try{await api(`/bookings/${k.id}/reschedule`,{date,time});try{tg.HapticFeedback.notificationOccurred('success')}catch(e){}toast("Ko'chirildi");S.stack=[];S.tab='bookings';render()}
    catch(e){
      toast(hmErr(e),'err');btn.innerHTML=`<span>Ko'chirish</span>${icon('arrow-right',19)}`;btn.disabled=!time;
      if(/band/i.test(String(e.message)))load("Bu vaqt hozirgina band bo'ldi. Boshqa vaqtni tanlang");
    }
  };
  upd();load();
}
