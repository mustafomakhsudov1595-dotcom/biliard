/* ---------- MY BOOKINGS ---------- */
async function Bookings(seg=S.seg||'up'){
  S.seg=seg;setPage(`<h1 class="large">Bronlarim</h1><div class="seg"><button class="${seg==='up'?'on':''}" onclick="Bookings('up')">Kelgusi</button><button class="${seg==='past'?'on':''}" onclick="Bookings('past')">Tarix</button></div><div id="bl"><div class="sk" style="height:120px"></div></div>`);
  try{
    const all=await api('/my/bookings');const act=k=>['pending','confirmed'].includes(k.status);
    const rows=all.filter(k=>seg==='up'?act(k):!act(k));
    $('#bl').innerHTML=rows.length?rows.map(k=>`<div class="card" style="cursor:default"><div class="body"><div class="row"><span class="name">${esc(k.barber_name)}</span><span class="pill p-${k.status}">${ST[k.status]}</span></div>
      <div class="muted">${esc(k.services)}</div><div style="margin:8px 0"><b>🕐 ${k.date.split('-').reverse().join('.')} · ${k.time}</b> <span class="muted">· ${money(k.total)}</span></div>
      <div class="muted">📍 ${esc(k.address||'')}</div>
      <div style="display:flex;gap:8px;margin-top:10px">${act(k)?`<button class="btn red sm" onclick="cancelB(${k.id})">Bekor qilish</button><button class="btn sec sm" onclick='push(()=>ReschedP(${JSON.stringify({id:k.id,barber_id:k.barber_id,minutes:k.minutes,date:k.date,time:k.time})}))'>🔄 Ko'chirish</button><a class="btn sec sm" style="text-decoration:none" href="https://www.google.com/maps/search/?api=1&query=${k.lat},${k.lng}" onclick="openLink(event,this.href)">🗺 Yo'l</a>`:''}
      ${k.status==='done'&&!k.rating?`<button class="btn sm" onclick="rate(${k.id})">⭐ Baho berish</button>`:''}${k.rating?stars(k.rating):''}${!act(k)&&k.status!=='cancelled'?`<button class="btn sec sm" onclick="push(()=>Detail(${k.barber_id}))">🔁 Qayta yozilish</button>`:''}</div></div></div>`).join(''):`<div class="center"><div class="big">📅</div><p>${seg==='up'?'Kelgusi bronlar yo\'q':'Tarix bo\'sh'}</p></div>`;
  }catch(e){$('#bl').innerHTML=`<div class="center">${esc(e.message)}</div>`}
}
async function cancelB(id){const ok=tg?.showConfirm?await new Promise(r=>tg.showConfirm('Bronni bekor qilasizmi?',r)):confirm('Bronni bekor qilasizmi?');if(!ok)return;try{await api(`/bookings/${id}/cancel`,{});toast('Bekor qilindi');Bookings()}catch(e){toast(e.message)}}
function rate(id){
  let r=0;const L5=['','Yomon 😕','Qoniqarli 🙂','Yaxshi 😊','Juda yaxshi 😍','Ajoyib! 🤩'],E=['🤔','😕','🙂','😊','😍','🤩'];
  const o=document.createElement('div');o.className='ovl';
  o.innerHTML=`<div><div class="grab"></div><h3 style="margin:0 0 4px;text-align:center">Xizmatni baholang</h3><div class="muted" style="text-align:center">Fikringiz boshqa mijozlarga yordam beradi</div><div class="rate-emoji" id="re">🤔</div><div class="bigstars" id="bs">${[1,2,3,4,5].map(i=>`<span data-i="${i}" style="--i:${i}">★</span>`).join('')}</div><div id="rl" class="muted" style="text-align:center;height:28px;margin-top:6px;font-weight:600"></div>
  <div class="list" style="margin:8px 0 14px;background:var(--fill)"><div class="field"><textarea id="rt" rows="3" maxlength="400" placeholder="Fikringiz (ixtiyoriy)"></textarea></div></div><button class="btn" id="rs" disabled>Yuborish</button></div>`;
  o.onclick=e=>{if(e.target===o)o.remove()};document.body.appendChild(o);
  o.querySelectorAll('#bs span').forEach(sp=>sp.onclick=()=>{r=+sp.dataset.i;haptic('medium');o.querySelectorAll('#bs span').forEach(x=>{x.classList.remove('on');void x.offsetWidth;if(+x.dataset.i<=r)x.classList.add('on')});$('#re').textContent=E[r];$('#re').style.transform='scale(1.25)';setTimeout(()=>$('#re').style.transform='',200);$('#rl').textContent=L5[r];$('#rs').disabled=false});
  $('#rs').onclick=async()=>{try{await api('/review',{booking:id,rating:r,text:$('#rt').value});o.remove();if(r>=4)confetti();toast('Rahmat! Bahoyingiz qabul qilindi ⭐');Bookings()}catch(e){toast(e.message)}};
}

