/* ---------- BOOKING ---------- */
function Booking(b,ids){
  const svcs=b.services.filter(s=>ids.includes(s.id)),sum=svcs.reduce((a,s)=>a+s.price,0);
  const dates=[];const t0=new Date();for(let i=0;i<14;i++){const d=new Date(t0.getFullYear(),t0.getMonth(),t0.getDate()+i);dates.push(d)}
  const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  const off=new Set(b.days_off||[]);const work=d=>b.days[(d.getDay()+6)%7]==='1'&&!off.has(iso(d));
  let first=true,date=iso(dates.find(work)||dates[0]),time=null,phone=(S.prof&&S.prof.phone)||localStorage.getItem('phone')||'';
  setPage(`<h1 class="large" style="font-size:28px">Vaqtni tanlang</h1>
  <div class="list"><div class="li"><div class="grow"><b>${esc(b.name)}</b><div class="muted">${svcs.map(s=>esc(s.name)).join(', ')}</div></div><b>${money(sum)}</b></div>${b.discount?`<div class="li" style="color:#ff3b30"><span>🎁</span><div class="grow">Birinchi tashrifga −${b.discount}%</div><b>${money(Math.round(sum*(100-b.discount)/100))}</b></div>`:''}</div>
  <h2>Sana</h2><div class="dates">${dates.map(d=>`<button class="date ${iso(d)===date?'on':''} ${work(d)?'':'off'}" data-d="${iso(d)}" ${work(d)?'':'disabled'}><small>${DAYL[d.getDay()]}</small><b>${d.getDate()}</b><small>${MON[d.getMonth()].slice(0,3)}</small></button>`).join('')}</div>
  <h2>Bo'sh vaqtlar</h2><div id="times" class="times"></div>
  <h2>Ma'lumotlaringiz</h2><div class="list"><div class="field"><label>Telefon raqam</label><input id="ph" type="tel" inputmode="tel" placeholder="+998 90 123 45 67" value="${esc(phone)}"></div><div class="field"><label>Izoh (ixtiyoriy)</label><textarea id="nt" rows="2" maxlength="200" placeholder="Masalan: sochni qisqa qilib">${esc(S.pickStyle?'AI tanlagan uslub: '+S.pickStyle:'')}</textarea></div></div>
  <div style="height:90px"></div><div class="sticky"><button class="btn" id="ok" disabled>Bron qilish</button></div>`,navbar('Bron qilish'));
  async function loadTimes(){
    const box=$('#times');box.innerHTML='<div class="muted" style="grid-column:1/-1">Yuklanmoqda…</div>';time=null;$('#ok').disabled=true;
    try{let r=await api(`/slots?barber=${b.id}&date=${date}&services=${ids.join(',')}`);
      if(!r.slots.length&&first){first=false;for(const d of dates){if(iso(d)<=date||!work(d))continue;const r2=await api(`/slots?barber=${b.id}&date=${iso(d)}&services=${ids.join(',')}`);if(r2.slots.length){date=iso(d);r=r2;document.querySelectorAll('.date').forEach(x=>x.classList.toggle('on',x.dataset.d===date));document.querySelector('.date.on')?.scrollIntoView({inline:'center',block:'nearest'});break}}}
      first=false;
      box.innerHTML=r.slots.length?r.slots.map(s=>`<button class="time" data-t="${s}">${s}</button>`).join(''):`<div style="grid-column:1/-1"><div class="muted" style="margin-bottom:8px">Bu kunga bo'sh vaqt yo'q</div><button class="btn sec sm" id="wl">🔔 Bo'shaganda xabar bering</button></div>`;
      if($('#wl'))$('#wl').onclick=async()=>{try{await api('/waitlist',{barber:b.id,date});toast("Kutish ro'yxatiga qo'shildik ✅ Vaqt bo'shasa xabar beramiz")}catch(e){toast(e.message)}};
      box.querySelectorAll('.time').forEach(x=>x.onclick=()=>{haptic();box.querySelectorAll('.on').forEach(y=>y.classList.remove('on'));x.classList.add('on');time=x.dataset.t;$('#ok').disabled=false})
    }catch(e){box.innerHTML=esc(e.message)}
  }
  document.querySelectorAll('.date:not(.off)').forEach(x=>x.onclick=()=>{haptic();document.querySelectorAll('.date.on').forEach(y=>y.classList.remove('on'));x.classList.add('on');date=x.dataset.d;loadTimes()});
  $('#ok').onclick=async()=>{
    const btn=$('#ok');btn.disabled=true;btn.textContent='Yuborilmoqda…';phone=$('#ph').value;
    try{await api('/book',{barber:b.id,services:ids,date,time,phone,note:$('#nt').value});localStorage.setItem('phone',phone);
      try{tg.HapticFeedback.notificationOccurred('success')}catch(e){}
      S.stack=[];S.tab='bookings';
      confetti();setPage(`<div class="center"><div class="check-anim">✓</div><h1 style="color:var(--text)">Bron yuborildi!</h1><p>${esc(b.name)} tasdiqlashi bilan Telegram orqali xabar beramiz.<br><br><b style="color:var(--text)">${date.split('-').reverse().join('.')} · ${time}</b></p></div><div class="wrap"><button class="btn" onclick="go('bookings')">Bronlarimga o'tish</button></div>`)
    }catch(e){toast(e.message);btn.disabled=false;btn.textContent='Bron qilish';if(/band/.test(e.message))loadTimes()}
  };
  loadTimes();
}

async function ReschedP(k){
  const b=await api('/barbers/'+k.barber_id);const dates=[];const t0=new Date();for(let i=0;i<14;i++)dates.push(new Date(t0.getFullYear(),t0.getMonth(),t0.getDate()+i));
  const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;const off=new Set(b.days_off||[]);
  const work=d=>b.days[(d.getDay()+6)%7]==='1'&&!off.has(iso(d));let date=iso(dates.find(work)||dates[0]),time=null;
  setPage(`<h1 class="large" style="font-size:28px">Bronni ko'chirish</h1><div class="muted" style="margin:0 20px 6px">Hozirgi vaqt: <b>${k.date.split('-').reverse().join('.')} · ${k.time}</b>. Yangi vaqtni barber qayta tasdiqlaydi.</div>
  <h2>Sana</h2><div class="dates">${dates.map(d=>`<button class="date ${iso(d)===date?'on':''} ${work(d)?'':'off'}" data-d="${iso(d)}" ${work(d)?'':'disabled'}><small>${DAYL[d.getDay()]}</small><b>${d.getDate()}</b><small>${MON[d.getMonth()].slice(0,3)}</small></button>`).join('')}</div>
  <h2>Bo'sh vaqtlar</h2><div id="rt" class="times"></div><div style="height:90px"></div><div class="sticky"><button class="btn" id="rk" disabled>Ko'chirish</button></div>`,navbar("Ko'chirish"));
  const load=async()=>{time=null;$('#rk').disabled=true;const r=await api(`/slots?barber=${b.id}&date=${date}&minutes=${k.minutes}&exclude=${k.id}`);
    $('#rt').innerHTML=r.slots.length?r.slots.map(s=>`<button class="time" data-t="${s}">${s}</button>`).join(''):'<div class="muted" style="grid-column:1/-1">Bu kunga bo\'sh vaqt yo\'q</div>';
    document.querySelectorAll('#rt .time').forEach(x=>x.onclick=()=>{haptic();document.querySelectorAll('#rt .on').forEach(y=>y.classList.remove('on'));x.classList.add('on');time=x.dataset.t;$('#rk').disabled=false})};
  document.querySelectorAll('.date:not(.off)').forEach(x=>x.onclick=()=>{haptic();document.querySelectorAll('.date.on').forEach(y=>y.classList.remove('on'));x.classList.add('on');date=x.dataset.d;load()});
  $('#rk').onclick=async()=>{try{await api(`/bookings/${k.id}/reschedule`,{date,time});toast("Ko'chirildi ✅");S.stack=[];S.tab='bookings';render()}catch(e){toast(e.message);load()}};load();
}
