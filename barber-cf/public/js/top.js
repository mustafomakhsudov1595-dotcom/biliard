/* ---------- REYTING ---------- */
async function Top(){
  setPage('<h1 class="large">Reyting</h1><div id="tp"><div class="sk"></div></div>');
  try{
    const r=await api('/top'),rk=r.ranked,C=['#ffcc00','#c7c7cc','#d89a5b'];
    const av=b=>`<div class="av" style="--c:${C[b._r]};${b.photo?`background-image:url('${esc(b.photo)}'),linear-gradient(135deg,#3a3a3c,#1c1c1e)`:''}">${initial(b)}<i>${b._r+1}</i></div>`;
    rk.forEach((b,i)=>b._r=i);
    const pod=rk.slice(0,3),order=[pod[1],pod[0],pod[2]].filter(Boolean),H=[60,90,40];
    $('#tp').innerHTML=(r.ads.length?`<h2 class="hl">🚀 Reklama</h2><div class="rail">${r.ads.map(b=>`<div class="mini rise" onclick="push(()=>Detail(${b.id}))"><div class="photo" ${ph(b)}>${initial(b)}<span class="tb">TOP</span></div><div class="body"><div class="row"><b>${esc(b.name)}</b><span>${stars(b.rating)}</span></div><div class="muted" style="font-size:13px">${esc(b.shop||'')}</div></div></div>`).join('')}</div>`:'')+
    (rk.length?`<h2 class="hl">🏆 Eng yaxshi barberlar</h2><div class="podium">${order.map(b=>`<div class="pod p${b._r+1} rise" style="--c:${C[b._r]};--h:${H[b._r]}px;animation-delay:${b._r*120}ms" onclick="push(()=>Detail(${b.id}))">${av(b)}<b>${esc(b.name.split(' ')[0])}</b>${stars(b.rating)}<small>${b.rating} · ${b.reviews} sharh</small><div class="bar"></div></div>`).join('')}</div>
    <div class="list" style="margin-top:14px">${rk.slice(3).map((b,i)=>`<div class="li rise" style="animation-delay:${i*50}ms" onclick="push(()=>Detail(${b.id}))"><span class="rk">${i+4}</span><div class="avs" ${ph(b)}>${initial(b)}</div><div class="grow"><b>${esc(b.name)}</b><div class="muted" style="font-size:14px">${esc(b.shop||'')}</div></div><div style="text-align:right">${stars(b.rating)}<div class="muted" style="font-size:13px"><b style="color:var(--text)">${b.rating}</b> · ${b.reviews}</div></div></div>`).join('')||'<div class="li muted">Boshqa barberlar baho kutmoqda</div>'}</div>
    <div class="muted" style="margin:12px 24px;font-size:13px">Reyting o'rtacha baho va sharhlar soniga qarab hisoblanadi — shuning uchun ko'p mijozdan yuqori baho olgan barber yuqorida turadi.</div>`:`<div class="center"><div class="big">🏆</div><p>Hali baholar yo'q. Birinchi baho beruvchi bo'ling!</p></div>`);
  }catch(e){$('#tp').innerHTML=`<div class="center">${esc(e.message)}</div>`}
}

