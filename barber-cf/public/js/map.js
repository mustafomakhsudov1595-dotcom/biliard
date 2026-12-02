function addTiles(map,style){
  // Plitkalar o'z serverimiz orqali (/tiles) olinadi — foydalanuvchi tarmog'ida tashqi serverlar bloklangan bo'lsa ham ishlaydi
  const chain=style==='sat'?['sat']:[style||'voyager','osm'];let i=0,loaded=0,bad=0,layer,timer;
  const mk=()=>{layer=L.tileLayer(`/tiles/${chain[i]}/{z}/{x}/{y}`,{maxZoom:19,detectRetina:true,attribution:chain[i]==='sat'?'© Esri':'© OpenStreetMap © CARTO'}).addTo(map);
    layer.on('tileload',()=>{loaded++;bad=0;clearTimeout(timer);const n=map.getContainer().parentNode.querySelector('#mnote');if(n)n.style.display='none'});
    layer.on('tileerror',()=>{if(++bad>=3)next()});
    clearTimeout(timer);timer=setTimeout(()=>{if(!loaded)next()},5000)};
  const next=()=>{if(i<chain.length-1){map.removeLayer(layer);i++;bad=0;mk()}else{const n=map.getContainer().parentNode.querySelector('#mnote');if(n&&!loaded)n.style.display='block'}};
  mk();return{get layer(){return layer}};
}
function pinIcon(b,sel){return L.divIcon({className:'',iconSize:[46,56],iconAnchor:[23,56],html:`<div class="pin ${b.promoted?'gold':''} ${b.open_now?'':'closed'} ${sel?'sel':''}"><div class="pin-in" style="background-image:${b.photo?`url('${esc(b.photo)}'),`:''}linear-gradient(135deg,#3a3a3c,#1c1c1e)">${b.photo?'':esc(b.name[0])}</div></div>`})}
function initMini(id,b){
  const el=document.getElementById(id);if(!el||typeof L==='undefined'){if(el)el.remove();return}
  const m=L.map(el,{zoomControl:false,dragging:false,scrollWheelZoom:false,touchZoom:false,doubleClickZoom:false,attributionControl:false}).setView([b.lat,b.lng],16);
  addTiles(m);L.marker([b.lat,b.lng],{icon:pinIcon(b)}).addTo(m);
  el.onclick=()=>{const u=`https://www.google.com/maps/search/?api=1&query=${b.lat},${b.lng}`;tg?tg.openLink(u):window.open(u)};
}
/* ---------- XARITA ---------- */
async function MapView(){
  setPage('<div id="map"></div><div id="mnote" class="muted" style="display:none;position:fixed;top:12px;left:16px;right:16px;z-index:7;background:var(--glass);backdrop-filter:blur(14px);padding:10px 14px;border-radius:14px;font-size:14px">⚠️ Xarita fonini yuklab bo\'lmadi — internetni tekshiring. Pinlar baribir ishlaydi.</div><button class="fab" id="loc" style="bottom:calc(80px + env(safe-area-inset-bottom))">🎯</button><button class="fab" id="lst" style="bottom:calc(134px + env(safe-area-inset-bottom))">☰</button><div id="mc"></div>');
  app.firstChild.style.animation='none';
  const P=new URLSearchParams();const fetchRows=async()=>{const p=new URLSearchParams();if(S.loc){p.set('lat',S.loc.lat);p.set('lng',S.loc.lng)}return api('/barbers?'+p)};
  if(typeof L==='undefined'){ // zaxira: xarita kutubxonasi yuklanmasa — ro'yxat
    let rows=[];try{rows=await fetchRows()}catch(e){}
    $('#map').outerHTML=`<div class="page"><h1 class="large">Barberlar</h1><div class="list">${rows.map(b=>`<div class="li" onclick="push(()=>Detail(${b.id}))"><div class="avs" ${ph(b)}>${initial(b)}</div><div class="grow"><b>${esc(b.name)}</b><div class="muted" style="font-size:14px">${esc(b.address||'')}</div></div><a class="btn sec sm" href="https://www.google.com/maps/search/?api=1&query=${b.lat},${b.lng}" onclick="event.stopPropagation();openLink(event,this.href)">🗺</a></div>`).join('')}</div></div>`;
    document.querySelectorAll('.fab').forEach(x=>x.remove());return}
  const m=S.mapObj=L.map('map',{zoomControl:false,attributionControl:true}).setView(S.loc?[S.loc.lat,S.loc.lng]:[41.3111,69.2797],S.loc?14:12);
  addTiles(m);m.invalidateSize();setTimeout(()=>m.invalidateSize(),300);setTimeout(()=>m.invalidateSize(),1200);
  const layer=L.layerGroup().addTo(m);let me=null,rows=[],selId=null;
  const setMe=()=>{if(me)m.removeLayer(me);if(S.loc)me=L.marker([S.loc.lat,S.loc.lng],{icon:L.divIcon({className:'',iconSize:[18,18],html:'<div class="me"></div>'}),interactive:false,zIndexOffset:-500}).addTo(m)};
  const card=b=>{$('#mc').innerHTML=`<div class="mcard"><div class="row" style="align-items:flex-start;gap:12px"><div class="ph2" ${ph(b)}>${initial(b)}</div><div style="flex:1;min-width:0"><div class="row"><b style="font-size:18px">${esc(b.name)}${b.verified?' <span style="color:var(--blue)">✔</span>':''}</b>${b.promoted?'<span class="tb" style="position:static">TOP</span>':''}</div><div class="muted" style="font-size:14px">${esc(b.shop||'')}</div><div style="margin:3px 0">${stars(b.rating)} <b>${b.rating||'—'}</b> <span class="muted">(${b.reviews})</span></div><div class="muted" style="font-size:14px">${b.distance!=null?'📍 '+dist(b.distance)+' · ':''}${b.open_now?'🟢 Ochiq':'⚪️ Yopiq'}${b.price_from?' · '+money(b.price_from)+' dan':''}</div></div></div>
    <div style="display:flex;gap:10px;margin-top:12px"><a class="btn sec sm" style="flex:1;text-decoration:none" href="https://www.google.com/maps/dir/?api=1&destination=${b.lat},${b.lng}" onclick="openLink(event,this.href)">🧭 Yo'nalish</a><button class="btn sm" style="flex:1.4" onclick="push(()=>Detail(${b.id}))">Bron qilish</button></div></div>`};
  const draw=()=>{layer.clearLayers();rows.forEach(b=>{const mk=L.marker([b.lat,b.lng],{icon:pinIcon(b,b.id===selId),zIndexOffset:b.promoted?1000:0}).addTo(layer);
    mk.on('click',e=>{L.DomEvent.stopPropagation(e);haptic();selId=b.id;draw();m.flyTo([b.lat,b.lng],Math.max(m.getZoom(),15),{duration:.6});card(b)})})};
  try{rows=await fetchRows();draw();const pts=rows.slice(0,4).map(b=>[b.lat,b.lng]);if(S.loc)pts.push([S.loc.lat,S.loc.lng]);if(pts.length>1)m.fitBounds(pts,{padding:[60,60],maxZoom:15});else if(pts.length)m.setView(pts[0],14);setMe()}catch(e){toast(e.message)}
  m.on('click',()=>{$('#mc').innerHTML='';if(selId){selId=null;draw()}});
  const locate=async(fly)=>{const l=await getLoc();if(!l){if(fly)toast('Joylashuvga ruxsat bering (Telegram → sozlamalar)');return}S.loc=l;setMe();if(fly)m.flyTo([l.lat,l.lng],15,{duration:.8});try{rows=await fetchRows();draw()}catch(e){}};
  $('#loc').onclick=()=>{haptic();locate(true)};
  $('#lst').onclick=()=>{haptic();S.tab='home';S.filter='near';render()};
  if(!S.loc)locate(false).then(()=>{if(S.loc&&S.mapObj===m){m.flyTo([S.loc.lat,S.loc.lng],14,{duration:.8})}}); // kutmasdan, fonda
}

