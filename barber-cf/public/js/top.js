/* =====================================================================
   REYTING — "Obsidian & Gold". Prefiks: `tp-`. Top() — podium (1-2-3), reklama, reyting jadvali.
   Ranglar o'rni pozitsion: server score (Bayes) bo'yicha saralaydi, teng bo'lsa sharhlar soni bo'yicha; to'liq teng bo'lsa — server tartibi.
   bookings.js yordamchilari (mbPh, mbCount) ishlatiladi.
   ===================================================================== */
Object.assign(RU,{
 'Eng yaxshi barberlar':'Лучшие барберы',"O'rtacha baho":'Средняя оценка','Reyting jadvali':'Таблица рейтинга','Tavsiya etilgan':'Рекомендуем',
 'Barber tanlash':'Выбрать барбера',"Hali baholar yo'q":'Оценок пока нет',"Birinchi baho beruvchi bo'ling!":'Будьте первым, кто оценит!',
 'Reyting yuklanmadi':'Не удалось загрузить рейтинг','Boshqa barberlar baho kutmoqda':'Остальные барберы ждут оценок','Barberlar':'Барберы','Sharhlar':'Отзывы',
 "Reyting o'rtacha baho va sharhlar soniga qarab hisoblanadi — shuning uchun ko'p mijozdan yuqori baho olgan barber yuqorida turadi.":'Рейтинг считается по средней оценке и числу отзывов — поэтому барбер с высокими оценками от многих клиентов выше в списке.',
 'Reyting':'Рейтинг','Qayta urinish':'Повторить'
});
const TP_METAL=['gold','silver','bronze'];

/* ---------- yordamchilar ---------- */
const tpI=b=>{const c=Array.from(String((b&&b.name)||'').trim())[0]||'?';return esc(c.toUpperCase())};
/* podium: birinchi so'z; juda qisqa bo'lsa ("QC", "A.") — ikkita so'z */
const tpFirst=n=>{const w=String(n||'').trim().split(/\s+/).filter(Boolean);if(!w.length)return '';return Array.from(w[0]).length<=2&&w[1]?w[0]+' '+w[1]:w[0]};
const tpNm=b=>String((b&&b.name)||'').trim()||'Barber';
const tpAv=b=>`<div class="tp-av" ${mbPh(b)}><span class="tp-ini">${tpI(b)}</span>${b.promoted?`<span class="tp-crb" title="TOP">${icon('crown-fill',11)}</span>`:''}</div>`;
const tpTop=()=>`<span class="tp-top">${icon('crown-fill',11)}<span>TOP</span></span>`;
const tpGo=id=>`role="button" tabindex="0" onclick="push(()=>Detail(${+id}))" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();this.click()}"`;
const tpScore=r=>(+r>0?(+r).toFixed(1):'–');
function tpSkel(){
  return `<div class="tp-sk"><div class="tp-sk-pod"><i style="--h:70px"></i><i style="--h:112px"></i><i style="--h:52px"></i></div>${[0,1,2].map(()=>'<div class="tp-sk-row"><i class="a"></i><div><i></i><i></i></div></div>').join('')}</div>`;
}
function tpEmpty(){
  return `<div class="tp-empty rise"><div class="tp-ill"><i class="tp-ill-g"></i><span class="tp-ill-c">${icon('trophy',44)}</span><span class="tp-ill-s a">${icon('sparkles',18)}</span><span class="tp-ill-s b">${icon('star-fill',13)}</span><span class="tp-ill-s c">${icon('star-fill',10)}</span></div>
  <h3>Hali baholar yo'q</h3><p>Birinchi baho beruvchi bo'ling!</p><button class="btn" onclick="go('home')">${icon('pole',18)}<span>Barber tanlash</span></button></div>`;
}
const tpError=m=>`<div class="tp-empty err rise"><div class="tp-ill"><i class="tp-ill-g"></i><span class="tp-ill-c">${icon(mbOff(m)?'mb-wifi-off':'info',44)}</span></div><h3>Reyting yuklanmadi</h3><p>${esc(m||'Xatolik')}</p><button class="btn sec" onclick="Top()">${icon('refresh',18)}<span>Qayta urinish</span></button></div>`;
const tpSh=(ic,title,right)=>`<div class="tp-sh rise"><span class="tp-sh-ic">${icon(ic,16)}</span><h2>${title}</h2>${right!=null?`<span class="tp-sh-n">${right}</span>`:''}</div>`;

/* podium ustuni: rank 0|1|2 */
function tpPod(b){
  const r=b._r,m=TP_METAL[r],nm=esc(tpFirst(tpNm(b)));
  const d=[.75,.4,.15][r];                // 3-o'rin birinchi, 1-o'rin eng oxirida ko'tariladi
  return `<div class="tp-p r${r+1} ${m}" style="--d:${d}s" ${tpGo(b.id)} aria-label="${esc(tpNm(b))} · ${tpScore(b.rating)}">
    ${r===0?'<i class="tp-rays"></i>':''}<div class="tp-pi">${r===0?`<span class="tp-crown">${icon('crown-fill',34)}</span>`:''}
      <div class="tp-pav"><i class="tp-ring"></i><div class="tp-ph" ${mbPh(b)}><span class="tp-ini">${tpI(b)}</span></div><i class="tp-bdg">${r+1}</i></div>
      <b class="tp-pn">${nm}</b>
      <span class="tp-ps">${icon('star-fill',14)}<em data-to="${+b.rating||0}">${tpScore(b.rating)}</em></span>
      <small class="tp-pc"><span>${+b.reviews||0}</span> <span>${mbRu()?mbPl(+b.reviews||0,['отзыв','отзыва','отзывов']):'sharh'}</span></small></div>
    <div class="tp-ped"><i class="tp-ped-bg"></i><span class="tp-ped-n">${r+1}</span></div></div>`;
}
function tpRow(b,i){
  const pct=Math.max(0,Math.min(100,(+b.rating||0)/5*100));
  return `<div class="tp-row rise" style="--i:${Math.min(i,8)}" ${tpGo(b.id)}><span class="tp-rk">${b._r+1}</span>${tpAv(b)}
    <div class="tp-in"><div class="tp-nm"><b>${esc(tpNm(b))}</b></div>${b.shop?`<small>${esc(b.shop)}</small>`:''}</div>
    <div class="tp-sc"><span class="tp-r">${icon('star-fill',15)}<b>${tpScore(b.rating)}</b></span><small>${icon('message',12)}<span>${+b.reviews||0}</span></small></div>
    <i class="tp-bar" style="--w:${pct}%"></i></div>`;
}
function tpAd(b,i){
  return `<div class="tp-ad rise" style="--i:${Math.min(i+1,8)}" ${tpGo(b.id)}><div class="tp-ad-ph" ${mbPh(b)}><span class="tp-ad-i">${tpI(b)}</span>${tpTop()}${b.rating?`<span class="tp-ad-r">${icon('star-fill',13)}<b>${tpScore(b.rating)}</b></span>`:''}</div>
    <div class="tp-ad-b"><b>${esc(tpNm(b))}</b>${b.shop?`<small>${esc(b.shop)}</small>`:'<small>&nbsp;</small>'}</div></div>`;
}

async function Top(){
  const tok=S._tpTok=(S._tpTok||0)+1;
  setPage(`<div class="tp"><div class="tp-head"><div><span class="eyebrow">Eng yaxshi barberlar</span><h1>Reyting</h1></div><div class="tp-medal">${icon('trophy',26)}</div></div><div id="tp">${tpSkel()}</div></div>`);
  try{
    const r=await api('/top'),rk=(r&&r.ranked)||[],ads=(r&&r.ads)||[];
    if(tok!==S._tpTok)return;
    rk.forEach((b,i)=>b._r=i);
    const root=$('#tp');if(!root)return;
    if(!rk.length){root.innerHTML=(ads.length?tpSh('crown-fill','Tavsiya etilgan')+`<div class="tp-rail">${ads.map(tpAd).join('')}</div>`:'')+tpEmpty();return}
    const pod=rk.slice(0,3),order=[pod[1],pod[0],pod[2]].filter(Boolean);
    const tot=rk.reduce((a,b)=>a+(+b.reviews||0),0),avg=tot?rk.reduce((a,b)=>a+(+b.rating||0)*(+b.reviews||0),0)/tot:0;
    root.innerHTML=
      `<div class="tp-stats rise" style="--i:0"><div><span class="tp-s-ic">${icon('users',17)}</span><b data-to="${rk.length}">${rk.length}</b><small>Barberlar</small></div><div><span class="tp-s-ic">${icon('message',17)}</span><b data-to="${tot}">${tot}</b><small>Sharhlar</small></div><div><span class="tp-s-ic">${icon('star-fill',17)}</span><b data-to="${avg}" data-d="1">${avg.toFixed(1)}</b><small>O'rtacha baho</small></div></div>
      <div class="tp-pod n${pod.length}"><i class="tp-floor"></i>${order.map(tpPod).join('')}<i class="tp-sp s1"></i><i class="tp-sp s2"></i><i class="tp-sp s3"></i><i class="tp-sp s4"></i><i class="tp-sp s5"></i></div>
      ${ads.length?tpSh('crown-fill','Tavsiya etilgan')+`<div class="tp-rail">${ads.map(tpAd).join('')}</div>`:''}
      ${rk.length>3?tpSh('list','Reyting jadvali',rk.length-3)+rk.slice(3).map((b,i)=>tpRow(b,i)).join(''):`<div class="tp-wait rise">${icon('sparkles',16)}<span>Boshqa barberlar baho kutmoqda</span></div>`}
      <div class="tp-note rise">${icon('info',17)}<p>Reyting o'rtacha baho va sharhlar soniga qarab hisoblanadi — shuning uchun ko'p mijozdan yuqori baho olgan barber yuqorida turadi.</p></div>`;
    /* raqamlar: statistika, podium (navbat bilan) */
    root.querySelectorAll('.tp-stats b').forEach(e=>mbCount(e,+e.dataset.to,1100,e.dataset.d?v=>v.toFixed(1):undefined));
    root.querySelectorAll('.tp-p').forEach(p=>{const e=p.querySelector('.tp-ps em'),to=+e.dataset.to,d=parseFloat(p.style.getPropertyValue('--d'))*1000+650;
      let rm=false;try{rm=matchMedia('(prefers-reduced-motion: reduce)').matches}catch(_){}
      if(rm||!(to>0))return;e.textContent='0.0';setTimeout(()=>{if(e.isConnected)countUp(e,to,900,v=>v.toFixed(1))},d)});
  }catch(e){if(tok!==S._tpTok)return;const t=$('#tp');if(t)t.innerHTML=tpError(mbMsg(e))}
}
