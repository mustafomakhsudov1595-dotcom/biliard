/* ---------- PROFILE / BARBER ---------- */
function profSeg(cur){return S.me&&S.me.barber?`<div class="seg"><button class="${cur==='me'?'on':''}" onclick="S.pseg='me';Profile()">👤 Profil</button><button class="${cur==='panel'?'on':''}" onclick="S.pseg='panel';Profile()">💈 Panel</button></div>`:''}
async function saveProf(){const p=S.prof;try{await api('/profile',{phone:p.phone,notify:p.notify});try{localStorage.setItem('phone',p.phone||'')}catch(e){}}catch(e){toast(e.message)}}
function openBotAI(){const u=`https://t.me/${BOT}?start=ai`;if(tg){tg.openTelegramLink(u);setTimeout(()=>{try{tg.close()}catch(e){}},400)}else window.open(u)}
async function Profile(){
  setPage('<div class="sk" style="margin-top:20px"></div>');
  try{S.me=await api('/me')}catch(e){return setPage(`<div class="center">${esc(e.message)}</div>`)}
  if(S.me.barber&&S.pseg==='panel')return BarberDash();
  let p;try{p=S.prof=await api('/profile')}catch(e){return setPage(`<div class="center">${esc(e.message)}</div>`)}
  const b=S.me.barber,ini=(p.name||'?')[0].toUpperCase();
  setPage(`<h1 class="large">Profil</h1>${profSeg('me')}
  <div class="card rise" style="cursor:default;padding:20px;text-align:center;background:linear-gradient(160deg,var(--card),var(--bg))">
    <div style="width:92px;height:92px;border-radius:50%;margin:0 auto 12px;background:${p.photo?`url('${esc(p.photo)}') center/cover,`:''}linear-gradient(135deg,#5e5ce6,#ff375f);color:#fff;font-size:38px;font-weight:700;display:flex;align-items:center;justify-content:center;box-shadow:0 10px 26px rgba(94,92,230,.35)">${p.photo?'':esc(ini)}</div>
    <div style="font-size:22px;font-weight:700">${esc(p.name||'Foydalanuvchi')}</div>
    <div class="muted">${p.username?'@'+esc(p.username):'ID '+p.id}${b?' · <span style="color:var(--blue)">💈 Barber</span>':''}</div>
    ${p.since?`<div class="muted" style="font-size:13px;margin-top:2px">Ro'yxatdan o'tgan: ${p.since.split('-').reverse().join('.')}</div>`:''}</div>
  <div class="stat rise" style="animation-delay:.08s"><div onclick="go('bookings')"><b>${p.total}</b><span class="muted">bronlar</span></div><div><b>${p.done}</b><span class="muted">bajarilgan</span></div><div onclick="push(()=>FavP())"><b>${p.favs}</b><span class="muted">sevimli</span></div></div>
  ${p.upcoming?`<div class="list rise" style="margin-bottom:6px;animation-delay:.12s"><div class="li" onclick="go('bookings')"><span style="font-size:22px">⏰</span><div class="grow"><b>${p.upcoming} ta kelgusi bron</b><div class="muted" style="font-size:14px">Ko'rish</div></div><span class="muted">›</span></div></div>`:''}
  <h2>Ma'lumotlarim</h2><div class="list rise" style="animation-delay:.16s"><div class="field"><label>Telefon raqam (bronlarda avtomatik to'ldiriladi)</label><input id="pp" type="tel" inputmode="tel" placeholder="+998 90 123 45 67" value="${esc(p.phone)}"></div>
    <div class="li"><div class="grow">Eslatmalar<div class="muted" style="font-size:13px">Bron oldidan va qayta yozilish eslatmalari</div></div><div class="sw ${p.notify?'on':''}" id="pn"></div></div></div>
  <h2>Tezkor</h2><div class="list tools rise" style="animation-delay:.2s">
    <div class="li" onclick="push(()=>FavP())"><span style="font-size:22px">❤️</span><div class="grow">Sevimli barberlar</div><span class="muted">›</span></div>
    <div class="li" onclick="go('bookings')"><span style="font-size:22px">📅</span><div class="grow">Bronlarim va tarix</div><span class="muted">›</span></div>
    <div class="li" onclick="go('top')"><span style="font-size:22px">🏆</span><div class="grow">Barberlar reytingi</div><span class="muted">›</span></div>
    <div class="li" onclick="openBotAI()"><span style="font-size:22px">✨</span><div class="grow">AI Stilist<div class="muted" style="font-size:13px">Botda: selfi yuboring yoki savol bering</div></div><span class="muted">›</span></div>
    ${b?`<div class="li" onclick="S.pseg='panel';Profile()"><span style="font-size:22px">💈</span><div class="grow">Barber paneliga o'tish</div><span class="muted">›</span></div>`:''}</div>
  ${b?'':`<div class="card rise" style="cursor:default;padding:20px;text-align:center;animation-delay:.24s"><div style="font-size:40px">✂️</div><b style="font-size:19px">Siz barbermisiz?</b><p class="muted" style="margin:6px 0 12px">Ro'yxatdan o'ting, joylashuvingizni belgilang — yaqin atrofdagi mijozlar sizni topib, onlayn bron qilishadi.</p><button class="btn" onclick="push(()=>BarberForm())">Barber sifatida qo'shilish</button></div>`}
  ${foot()}
  <div class="wrap"><button class="btn red" id="pd">🗑 Hisobni o'chirish</button></div><div style="height:24px"></div>`);
  $('#pp').onchange=e=>{p.phone=e.target.value.trim();saveProf().then(()=>toast('Saqlandi ✅'))};
  $('#pn').onclick=e=>{p.notify=!p.notify;e.currentTarget.classList.toggle('on',p.notify);haptic();saveProf()};
  $('#pd').onclick=async()=>{const q='Hisobingiz va barcha ma\'lumotlaringiz o\'chiriladi, faol bronlar bekor qilinadi. Davom etasizmi?';const ok=tg?.showConfirm?await new Promise(r=>tg.showConfirm(q,r)):confirm(q);if(!ok)return;
    try{await api('/profile/delete',{confirm:true});S.me=null;S.prof=null;S.favs=new Set();toast("Hisob o'chirildi");go('home')}catch(e){toast(e.message)}};
}
async function FavP(){
  setPage('<div class="sk" style="margin-top:20px"></div>',navbar('Sevimlilar'));
  try{
    const p=new URLSearchParams();if(S.loc){p.set('lat',S.loc.lat);p.set('lng',S.loc.lng)}
    const [all,ids]=await Promise.all([api('/barbers?'+p),api('/favorites')]);S.favs=new Set(ids);
    const rows=all.filter(b=>S.favs.has(b.id));
    setPage(`<h1 class="large" style="font-size:28px">Sevimli barberlar</h1>${rows.length?`<div class="list">${rows.map(b=>`<div class="li rise" onclick="push(()=>Detail(${b.id}))"><div class="avs" ${ph(b)}>${initial(b)}</div><div class="grow"><b>${esc(b.name)}</b><div class="muted" style="font-size:14px">${esc(b.shop||'')}${b.distance!=null?' · '+dist(b.distance):''}</div></div><div style="text-align:right">${stars(b.rating)}<div class="muted" style="font-size:13px">${b.rating||'—'}</div></div></div>`).join('')}</div>`:`<div class="center"><div class="big">🤍</div><p>Hali sevimli barber yo'q.<br>Barber kartasidagi yurakchani bosing.</p></div>`}`,navbar('Sevimlilar'));
  }catch(e){setPage(`<div class="center">${esc(e.message)}</div>`,navbar('Sevimlilar'))}
}
