async function Home(){
  setPage(`<h1 class="large">Barberlar</h1>${S.pickStyle?`<div class="chip on" style="margin:0 16px 10px;display:inline-flex;gap:8px" onclick="S.pickStyle=null;Home()">✨ AI uslubi: ${esc(S.pickStyle)} ✕</div>`:''}<div class="search">🔍<input id="q" placeholder="Ism, salon yoki manzil" value="${esc(S.q)}"></div>
  <div class="chips">${[['near','📍 Yaqin'],['fav','❤️ Sevimli'],['top','⭐ Reyting'],['cheap','💰 Arzon'],['open','🟢 Ochiq']].map(([k,l])=>`<button class="chip ${S.filter===k?'on':''}" onclick="S.filter='${k}';Home()">${l}</button>`).join('')}</div>
  <div id="list"><div class="sk"></div><div class="sk"></div></div>`);
  let t;$('#q').oninput=e=>{S.q=e.target.value;clearTimeout(t);t=setTimeout(loadList,300)};
  if(!S.loc&&!S.locAsked){S.locAsked=1;S.loc=await getLoc()}
  loadList();
  const b=qs.get('barber');if(b){qs.delete('barber');history.replaceState(null,'',location.pathname);push(()=>Detail(+b))}
}
async function loadList(){
  const box=$('#list');if(!box)return;
  let p=new URLSearchParams();if(S.loc){p.set('lat',S.loc.lat);p.set('lng',S.loc.lng)}if(S.q)p.set('q',S.q);
  try{
    let rows=await api('/barbers?'+p);
    try{S.favs=new Set(await api('/favorites'))}catch(e){}
    if(S.filter==='fav')rows=rows.filter(b=>S.favs.has(b.id));
    if(S.filter==='top')rows.sort((a,b)=>b.rating-a.rating);
    if(S.filter==='cheap')rows.sort((a,b)=>(a.price_from||1e12)-(b.price_from||1e12));
    if(S.filter==='open')rows=rows.filter(b=>b.open_now);
    if(!rows.length){box.innerHTML=`<div class="center"><div class="big">💈</div><p>Hozircha barber topilmadi</p></div>`;return}
    if(!S.loc&&S.filter==='near')box.insertAdjacentHTML('beforebegin','');
    const ads=rows.filter(b=>b.promoted);
    const rail=ads.length&&!S.q?`<h2 class="hl">🚀 Tavsiya etilgan</h2><div class="rail">${ads.map(b=>`<div class="mini rise" onclick="push(()=>Detail(${b.id}))"><div class="photo" ${ph(b)}>${initial(b)}<span class="tb">TOP</span></div><div class="body"><div class="row"><b>${esc(b.name)}</b><span>${stars(b.rating)} <small class="muted">${b.rating||''}</small></span></div><div class="muted" style="font-size:13px">${b.distance!=null?'📍 '+dist(b.distance)+' · ':''}${b.price_from?money(b.price_from)+' dan':''}</div></div></div>`).join('')}</div><h2 class="hl" style="margin-top:0">Barchasi</h2>`:'';
    box.innerHTML=rail+(!S.loc?`<div class="muted" style="margin:0 20px 10px">📍 Joylashuv ruxsati berilmagan — masofa ko'rsatilmaydi. <a href="#" onclick="event.preventDefault();askLoc()" style="color:var(--blue)">Yoqish</a></div>`:'')+
    rows.map((b,i)=>`<div class="card rise ${b.promoted?'goldcard':''}" style="animation-delay:${Math.min(i,8)*70}ms" onclick="push(()=>Detail(${b.id}))"><div class="photo" ${ph(b)}>${initial(b)}${b.promoted?'<span class="tb">🚀 TOP</span>':''}<button class="heart ${S.favs.has(b.id)?'on':''}" onclick="event.stopPropagation();fav(${b.id},this)">${S.favs.has(b.id)?'❤️':'🤍'}</button><span class="badge ${b.open_now?'open':'closed'}">${b.open_now?'● Ochiq':'Yopiq'}</span>${b.discount?`<span class="badge" style="position:absolute;bottom:12px;left:12px;top:auto;background:#ff3b30;color:#fff">🎁 −${b.discount}%</span>`:''}</div>
      <div class="body"><div class="row"><span class="name">${esc(b.name)}${b.verified?' <span style="color:var(--blue);font-size:16px">✔</span>':''}</span><span>${stars(b.rating)} <b>${b.rating||'—'}</b> <span class="muted">(${b.reviews})</span></span></div>
      <div class="muted">${esc(b.shop||'')}${b.shop?' · ':''}${esc(b.address||'')}</div>
      <div class="row" style="margin-top:6px"><span class="muted">${b.distance!=null?'📍 '+dist(b.distance):''}</span><b>${b.price_from?money(b.price_from)+' dan':''}</b></div></div></div>`).join('');
  }catch(e){box.innerHTML=`<div class="center"><div class="big">⚠️</div><p>${esc(e.message)}</p></div>`}
}
async function askLoc(){S.loc=await getLoc();if(!S.loc)toast("Telegram sozlamalarida joylashuvga ruxsat bering");loadList()}

