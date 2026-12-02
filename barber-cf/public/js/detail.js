/* ---------- DETAIL ---------- */
async function Detail(id){
  setPage('<div class="sk" style="margin-top:20px"></div>',navbar('Barber'));
  let b;try{b=await api('/barbers/'+id)}catch(e){return toast(e.message)}
  const sel=new Set();
  const days=b.days.split('').map((c,i)=>c==='1'?DAYL[(i+1)%7]:null).filter(Boolean);
  const map=`https://www.google.com/maps/search/?api=1&query=${b.lat},${b.lng}`;
  function draw(){
    const tot=b.services.filter(s=>sel.has(s.id)),sum=tot.reduce((a,s)=>a+s.price,0),min=tot.reduce((a,s)=>a+s.minutes,0);
    setPage(`<div class="hero" ${ph(b)}>${initial(b)}</div>
    <div class="sheet"><div class="row"><div><div style="font-size:26px;font-weight:700">${esc(b.name)}${b.verified?' <span style="color:var(--blue);font-size:20px">✔</span>':''}</div><div class="muted">${esc(b.shop||'')}</div></div><span class="badge ${b.open_now?'open':'closed'}" style="background:var(--card)">${b.open_now?'● Ochiq':'Yopiq'}</span></div>
    <div style="margin:8px 0;font-size:19px">${stars(b.rating)} <b>${b.rating||'—'}</b> <span class="muted" style="font-size:15px">· ${b.reviews_count} ta sharh · ${b.work_start}–${b.work_end}</span></div>
    ${b.bio?`<p class="muted" style="margin:6px 0 0">${esc(b.bio)}</p>`:''}${b.discount?`<div style="margin-top:10px;background:linear-gradient(135deg,#ff453a22,#ff9f0a22);border-radius:14px;padding:10px 14px;font-weight:600">🎁 Birinchi tashrifga −${b.discount}% chegirma</div>`:''}</div>
    <div style="display:flex;gap:10px;margin:14px 16px 0"><a class="btn sec sm" style="flex:1;text-decoration:none" href="${map}" target="_blank" onclick="openLink(event,this.href)">🗺 Xaritada</a><a class="btn sec sm" style="flex:1;text-decoration:none" href="tel:${esc(b.phone)}">📞 Qo'ng'iroq</a><button class="btn sec sm" id="fv" style="width:auto">${S.favs.has(b.id)?'❤️':'🤍'}</button><button class="btn sec sm" id="sh" style="width:auto">🔗</button></div>
    ${b.gallery&&b.gallery.length?`<h2>Ish namunalari</h2><div class="gal">${b.gallery.map(u=>`<img loading="lazy" src="${u}">`).join('')}</div>`:''}<div id="dmap" style="margin-top:14px"></div><div class="muted" style="margin:10px 20px 0">📍 ${esc(b.address||'')}<br>🗓 ${days.join(', ')}</div>
    <h2>Xizmatlar</h2><div class="list">${b.services.map(s=>`<div class="li ${sel.has(s.id)?'sel':''}" onclick="T(${s.id})"><div class="check">✓</div><div class="grow">${esc(s.name)}<div class="muted">${s.minutes} daqiqa</div></div><b>${money(s.price)}</b></div>`).join('')}</div>
    ${b.reviews.length?`<h2>Sharhlar</h2><div class="list">${b.reviews.map(r=>`<div class="li"><div class="grow"><div class="row"><b>${esc(r.client_name||'Mijoz')}</b>${stars(r.rating)}</div>${r.text?`<div class="muted">${esc(r.text)}</div>`:''}${r.reply?`<div style="margin-top:6px;padding:8px 12px;border-radius:12px;background:var(--fill);font-size:14px"><b>💈 Barber javobi:</b> ${esc(r.reply)}</div>`:''}</div></div>`).join('')}</div>`:''}
    <div class="wrap" style="margin-top:14px;text-align:center"><a href="#" id="rp" class="muted" style="font-size:13px">🚩 Shikoyat qilish</a></div>
    <div style="height:90px"></div>
    <div class="sticky"><button class="btn" id="go" ${sel.size?'':'disabled'}>${sel.size?`Davom etish · ${money(sum)} · ${min} daq`:'Xizmatni tanlang'}</button></div>`,navbar(b.name));
    $('#go').onclick=()=>push(()=>Booking(b,[...sel]));
    initMini('dmap',b);
    $('#rp').onclick=async e=>{e.preventDefault();const reason=prompt('Shikoyat sababi:');if(!reason)return;try{await api('/report',{barber:b.id,reason});toast('Shikoyat yuborildi, rahmat')}catch(x){toast(x.message)}};
    $('#fv').onclick=()=>fav(b.id,$('#fv'));
    $('#sh').onclick=()=>{const u='https://t.me/share/url?url='+encodeURIComponent(shareLink(b.id))+'&text='+encodeURIComponent(b.name+' — onlayn bron');tg?tg.openTelegramLink(u):window.open(u)};
  }
  window.T=i=>{haptic();sel.has(i)?sel.delete(i):sel.add(i);const y=scrollY;draw();scrollTo(0,y)};
  draw();
}
