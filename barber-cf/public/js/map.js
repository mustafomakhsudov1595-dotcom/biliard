/* =====================================================================
   BARBER BOOK — XARITA (frontend). "Obsidian & Gold"
   Ikki mustaqil qatlam (DESIGN.md 7):
     1) raster  — Leaflet + o'z domenimizdagi /tiles/{voyager|dark|osm|sat}/{z}/{x}/{y}
     2) vektor  — GET /api/roads (canvas), raster ishlamasa avtomatik yoqiladi, foydalanuvchi ham tanlay oladi
   Global funksiyalar (imzosi o'zgarmaydi): MapView, addTiles(map,style), pinIcon(b,sel), initMini(id,b)
   Boshqa hamma narsa `MP` nomlar fazosida (global to'qnashuv bo'lmasin).
   ===================================================================== */
Object.assign(ICONS,{
  'mp-roads':'<path d="M7.5 21 9.6 3M16.5 21 14.4 3"/><path d="M12 4.5v3M12 10.5v3M12 16.5v3"/>',
  'mp-cloud-off':'<path d="m2 2 20 20"/><path d="M5.78 5.78A7 7 0 0 0 9 19h8.5a4.5 4.5 0 0 0 1.31-.19"/><path d="M21.53 16.5A4.5 4.5 0 0 0 17.5 10h-1.79A7 7 0 0 0 10 5.07"/>',
  'mp-verified':'<path fill="currentColor" stroke="none" d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z"/><path stroke="#1a1204" stroke-width="2.4" d="m8.7 12.2 2.3 2.3 4.4-4.6"/>',
  'mp-zoom':'<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3M11 8v6M8 11h6"/>'
});

/* ---------- RU tarjimalar ---------- */
Object.assign(RU,{
  "Hammasi":"Все","TOP":"ТОП","Ochiq":"Открыто","Yopiq":"Закрыто","Yangi":"Новый","Yo'nalish":"Маршрут","Bron qilish":"Записаться",
  "Barber yoki manzil":"Барбер или адрес","Hech narsa topilmadi":"Ничего не найдено","Tozalash":"Сбросить","Yopish":"Закрыть",
  "ta barber":"барб.","dan":"от","Xarita uslubi":"Стиль карты","Ko'cha":"Улицы","Qorong'i":"Тёмная","Sun'iy yo'ldosh":"Спутник","Vektor":"Вектор",
  "avto":"авто","Yo'llar":"Дороги","Yo'ldosh":"Спутник","Barberlar qidirilmoqda":"Ищем барберов","Qayta urinish":"Повторить",
  "Xarita fonini yuklab bo'lmadi":"Не удалось загрузить фон карты",
  "Yengil vektor xaritaga o'tdik. Yo'llar va barberlar baribir ko'rinadi.":"Мы переключились на лёгкую векторную карту. Дороги и барберы по-прежнему видны.",
  "Xarita ma'lumotlari yuklanmadi":"Данные карты не загрузились",
  "Internetni tekshiring. Barberlar baribir ko'rinadi.":"Проверьте интернет. Барберы по-прежнему видны.",
  "Yo'l ma'lumotlari hozircha mavjud emas":"Данные о дорогах пока недоступны",
  "Pinlar va qidiruv ishlayapti, birozdan so'ng qayta urinib ko'ring.":"Метки и поиск работают, попробуйте позже.",
  "Barberlarni yuklab bo'lmadi":"Не удалось загрузить барберов","Serverga ulanib bo'lmadi.":"Не удалось связаться с сервером.",
  "Yo'llarni ko'rish uchun yaqinlashtiring":"Приблизьте, чтобы увидеть дороги","Server holati":"Состояние сервера",
  "Plitka serveri javob bermadi.":"Сервер тайлов не ответил.",
  "Server plitkalarni beryapti, muammo tarmog'ingizda bo'lishi mumkin.":"Сервер отдаёт тайлы, проблема может быть в вашей сети.",
  "Plitka manbalari vaqtincha javob bermayapti.":"Источники тайлов временно не отвечают.",
  "Joylashuvga ruxsat bering (Telegram → sozlamalar)":"Разрешите геолокацию (Telegram → настройки)",
  "Joylashuvingiz xizmat hududidan tashqarida":"Вы вне зоны обслуживания",
  "TOP barberlar hozircha yo'q":"ТОП-барберов пока нет","Hozir ochiq barberlar yo'q":"Сейчас нет открытых барберов",
  "Xarita yuklanmadi":"Карта не загрузилась","Barberlar ro'yxat ko'rinishida":"Барберы списком",
  "Barberlar":"Барберы","Hozircha barber topilmadi":"Барберы пока не найдены","Boshqa filtrni tanlang yoki qidiruvni tozalang.":"Выберите другой фильтр или очистите поиск.",
  "Yengil, tez":"Лёгкая, быстрая","Barber joylashuvi":"Местоположение барбера",
  "Sun'iy yo'ldosh yuklanmadi":"Спутник не загрузился","Ko'cha xaritasiga o'tdik.":"Переключились на карту улиц.",
  "Xarita uslubi yuklanmadi":"Стиль карты не загрузился","Zaxira xarita yoqildi.":"Включена резервная карта."
});

const MP={
  ST:{voyager:1,dark:1,sat:1,vector:1},
  // Qatlam zanjiri: birinchisi ishlamasa butun qatlam keyingisiga almashadi (Worker ichida esa har bir plitka uchun alohida provayder zanjiri bor).
  // dark -> osm: yorug' OSM plitkasi CSS inversiya (mp-inv) bilan qorong'ilashtiriladi; sat -> voyager: sun'iy yo'ldosh umuman ishlamasa ko'cha xaritasi.
  CHAIN:{voyager:['voyager','osm','odir','edir'],dark:['dark','osm','odir','edir'],osm:['osm','voyager','odir','edir'],sat:['sat','sdir','voyager','odir']},
  RETINA:{voyager:1,dark:1},   // faqat CARTO plitkalari @2x beradi (Worker `.../y@2x` ni qo'llaydi)
  STYLES:[['voyager',"Ko'cha",'map'],['dark',"Qorong'i",'moon'],['sat',"Sun'iy yo'ldosh",'globe'],['vector','Vektor','mp-roads']],
  DEF:[41.3111,69.2797],
  rm:(()=>{try{return matchMedia('(prefers-reduced-motion:reduce)').matches}catch(e){return false}})(),
  vcache:new Map(),   // vektor bo'laklari keshi: bbox-kalit -> {j,band,b,t}
  mini:null,last:null,
  pref(){try{const v=localStorage.getItem('mp.style');if(MP.ST[v])return v}catch(e){}return 'voyager'},
  save(v){try{localStorage.setItem('mp.style',v)}catch(e){}},
  // api() AbortSignal qabul qilmaydi, shuning uchun shu sarlavhalar bilan o'zimiz fetch qilamiz
  async get(path,signal){
    const r=await fetch('/api'+path,{signal,headers:{'X-Init-Data':(typeof tg!=='undefined'&&tg&&tg.initData)||'','X-Dev-User':(typeof qs!=='undefined'&&qs.get('dev'))||'1'}});
    const j=await r.json().catch(()=>null);
    if(!r.ok){const e=new Error((j&&j.error)||('HTTP '+r.status));e.status=r.status;throw e}
    return j;
  },
  norm:s=>String(s==null?'':s).toLowerCase().replace(/[ʻʼ`´‘’]/g,"'"),
  inRegion:l=>l&&l.lat>=34&&l.lat<=48&&l.lng>=52&&l.lng<=78,
  r5:x=>+x.toFixed(5),
  // Geolokatsiya: brauzer javob bermasa ham 10s dan keyin null (FAB "band" bo'lib qolmasin); kech kelgan natija `late` ga beriladi
  locate:late=>new Promise(res=>{
    if(!navigator.geolocation)return res(null);
    let done=false,gone=false;const pos=p=>({lat:p.coords.latitude,lng:p.coords.longitude,acc:p.coords.accuracy});
    const t=setTimeout(()=>{if(!done){done=true;gone=true;res(null)}},10000);
    try{navigator.geolocation.getCurrentPosition(p=>{if(gone){late&&late(pos(p));return}if(done)return;done=true;clearTimeout(t);res(pos(p))},()=>{if(done)return;done=true;clearTimeout(t);res(null)},{timeout:8000,maximumAge:60000})}
    catch(e){if(!done){done=true;clearTimeout(t);res(null)}}
  }),
  dirUrl:b=>`https://www.google.com/maps/dir/?api=1&destination=${b.lat},${b.lng}`,
  /* Pin HTML (Leafletsiz ham ishlatiladi): foto + oltin halqa, TOP — yorqin + toj, yopiq — kulrang */
  pinHTML(b,sel,d){
    const top=!!b.promoted,closed=!b.open_now;
    const bg=b.photo?`background-image:url('${esc(b.photo)}'),linear-gradient(135deg,#3a3a46,#1c1c24)`:'';
    return `<div class="mp-pin${top?' top':''}${closed?' closed':''}${sel?' sel':''}" style="--d:${d||0}ms"><div class="mp-pin-b"><i class="mp-pin-sh"></i><i class="mp-pin-tail"></i><div class="mp-pin-ring"><div class="mp-pin-img" style="${bg}">${b.photo?'':esc(((b.name||'?')[0]||'?').toUpperCase())}</div></div>${top?`<span class="mp-pin-crown">${icon('crown-fill',11)}</span>`:''}</div></div>`;
  }
};

/* =====================================================================
   1-QATLAM: RASTER PLITKALAR (+ provayder zaxirasi + muvaffaqiyatsizlik aniqlash)
   addTiles(map,style[,opts]) -> {layer,style,loaded,stop()}
   opts: {onok(provider), onfail(reason), onswitch(provider), timeout, bust}  (bust: "Qayta urinish" — Worker'ning manfiy keshini chetlab o'tadi)
   ===================================================================== */
function addTiles(map,style,opts){
  opts=opts||{};
  if(!style||!MP.CHAIN[style])style=MP.ST[MP.pref()]&&MP.CHAIN[MP.pref()]?MP.pref():'voyager';
  const chain=MP.CHAIN[style];
  let i=0,loaded=0,bad=0,layer=null,timer=0,dead=false,done=false;
  const ctl={style,loaded:0,failed:false,get layer(){return layer},get provider(){return chain[i]},stop};
  function stop(){dead=true;clearTimeout(timer);map.off('unload',stop);if(layer){try{map.removeLayer(layer)}catch(e){}layer=null}}
  function mk(){
    const pv=chain[i],sat=pv==='sat'||pv==='sdir',retina=!!MP.RETINA[pv]&&!!(L.Browser&&L.Browser.retina);
    // {r} -> '@2x' (CARTO retina: 1 so'rov = 512px rasm, 256 CSS px'da o'tkir); boshqa provayderlarda r='' (detectRetina ishlatilmaydi: plitkalar soni 4x oshmasin)
    const DIR={odir:'https://tile.openstreetmap.org/{z}/{x}/{y}.png',edir:'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',sdir:'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'};
    layer=L.tileLayer(DIR[pv]||`/tiles/${pv}/{z}/{x}/{y}{r}{q}`,{
      r:retina?'@2x':'',q:opts.bust?'?b=1&v=2':'?v=2',maxZoom:20,maxNativeZoom:19,minZoom:3,
      attribution:sat?'&copy; Esri, Maxar':'&copy; OpenStreetMap &copy; Esri',
      className:'mp-tl mp-tl-'+pv+(style==='dark'&&pv!=='dark'?' mp-inv':''),keepBuffer:2,updateWhenZooming:false
    }).addTo(map);
    // Diqqat: errorTileUrl qo'ymaymiz — Leaflet 1.9 emptyImageUrl bilan almashtirilgan plitkalar uchun tileerror BERMAYDI
    layer.on('tileload',()=>{loaded++;ctl.loaded=loaded;bad=0;clearTimeout(timer);if(!done&&!dead){done=true;opts.onok&&opts.onok(pv)}});
    layer.on('tileerror',()=>{if(!loaded&&++bad>=3)next('error')});
    clearTimeout(timer);
    timer=setTimeout(()=>{if(!loaded)next('timeout')},i?4500:(opts.timeout||7000));
  }
  function next(reason){
    clearTimeout(timer);if(dead||done)return;
    if(i<chain.length-1){try{map.removeLayer(layer)}catch(e){}i++;bad=0;mk();opts.onswitch&&opts.onswitch(chain[i],reason)}
    else{try{map.removeLayer(layer)}catch(e){}layer=null;ctl.failed=true;opts.onfail&&opts.onfail(reason)}
  }
  mk();
  map.on('unload',stop);
  return ctl;
}

/* =====================================================================
   2-QATLAM: VEKTOR YO'LLAR (canvas). /api/roads dan bo'laklar (grid) bo'yicha oladi.
   makeVec(map,{mini,onok(),onerror(err),onzoom(bool)}) -> {start(),stop(),refresh(),on}
   ===================================================================== */
MP.makeVec=function(map,o){
  o=o||{};
  const ORDER=['path','service','residential','tertiary','secondary','primary','trunk','motorway'];
  const W={motorway:6.6,trunk:6.2,primary:5.6,secondary:4.5,tertiary:3.6,residential:2.7,service:1.6,path:1.15};
  // [to'ldirish, qirra (casing)] — qorong'i asosda oltin iyerarxiya: magistral to'q sariq -> primary oltin -> secondary iliq oq -> mayda ko'chalar kul-binafsha
  const COL={motorway:['#ffae2b','#3a2406'],trunk:['#ffbe4a','#3a2808'],primary:['#f6c453','#33270a'],secondary:['#e9ddc0','#26241c'],
             tertiary:['#aeadc2','#171822'],residential:['#5d6179','#10111a'],service:['#40445a','#0d0e15'],path:['#5f7d66','#0d0e15']};
  const LBL={motorway:12,trunk:12,primary:13,secondary:14,tertiary:15,residential:17};
  // Bo'lak (cell) o'lchami serverdagi tier bilan MOS bo'lishi shart: server CPU'si (Workers bepul reja: 10ms) uchun katta zoomda bo'laklar kichik.
  // band 0: z<=12 (0.12°, faqat magistral..primary) | band 1: z13-14 (0.04°, +secondary/tertiary) | band 2: z15-16 (0.01°, +residential/service) | band 3: z>=17 (0.01°, +yo'lak)
  const BAND_Z=[12,14,16,17],MINZ=o.minZoom||11;
  const band=z=>z<=12?0:z<=14?1:z<=16?2:3;
  const CELL=[.12,.04,.01,.01];
  const cellOf=z=>CELL[band(z)];
  const ATTR='&copy; OpenStreetMap';
  [['mpBg',210],['mpCas',220],['mpFil',230],['mpLbl',450]].forEach(([n,zi])=>{if(!map.getPane(n)){const p=map.createPane(n);p.style.zIndex=zi;p.style.pointerEvents='none'}});
  const pad=o.mini?.12:.3;
  const R={bg:L.canvas({pane:'mpBg',padding:pad}),cas:L.canvas({pane:'mpCas',padding:pad}),fil:L.canvas({pane:'mpFil',padding:pad})};
  const st={on:false,dead:false,pend:new Map(),fail:new Map(),queue:[],active:0,group:null,layers:[],named:[],lg:L.layerGroup(),timer:0,rb:0,errs:0,retry:0,rt:0};
  st.lg.addTo(map);
  const scale=z=>Math.pow(2,(z-14)*.46);
  const wOf=(c,z)=>Math.max(c==='path'?.9:1.2,W[c]*scale(z));
  const casW=(c,z)=>wOf(c,z)+(z<14?1.2:2);

  function cellsFor(){
    const z=map.getZoom(),c=cellOf(z),b=map.getBounds().pad(o.mini?.04:.1),bd=band(z);
    const i0=Math.floor(b.getSouth()/c),i1=Math.floor(b.getNorth()/c),j0=Math.floor(b.getWest()/c),j1=Math.floor(b.getEast()/c),ctr=map.getCenter(),out=[];
    for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){
      const s=MP.r5(i*c),w=MP.r5(j*c),n=MP.r5((i+1)*c),e=MP.r5((j+1)*c);
      out.push({key:`${bd}:${c}:${i}:${j}`,band:bd,b:[s,w,n,e],d:Math.hypot((s+n)/2-ctr.lat,((w+e)/2-ctr.lng)*.75)});
    }
    out.sort((a,b)=>a.d-b.d);return out.slice(0,16);
  }
  function store(c,j){
    MP.vcache.set(c.key,{j,band:c.band,b:c.b,t:Date.now()});
    if(MP.vcache.size>90){let ok=null,ot=1e18;MP.vcache.forEach((v,k)=>{if(v.t<ot){ot=v.t;ok=k}});if(ok)MP.vcache.delete(ok)}
  }
  function abortAll(){st.pend.forEach(ac=>{try{ac.abort()}catch(e){}});st.pend.clear();st.queue=[]}
  function pump(){while(st.active<3&&st.queue.length&&!st.dead)run(st.queue.shift())}
  function run(c){
    const ac=new AbortController();st.pend.set(c.key,ac);st.active++;
    const [s,w,n,e]=c.b;
    MP.get(`/roads?s=${s}&w=${w}&n=${n}&e=${e}&z=${BAND_Z[c.band]}`,ac.signal)
      .then(j=>{if(!j||!Array.isArray(j.roads))throw new Error('bad');store(c,j);st.errs=0;st.retry=0;o.onok&&o.onok()})
      .catch(err=>{
        if(err&&err.name==='AbortError')return;
        st.fail.set(c.key,Date.now());st.errs++;
        // xato davom etsa: bildirishnoma + faqat 2 marta (15s, 40s) kamsitilgan (markazga eng yaqin 4 bo'lak) qayta urinish; so'ng foydalanuvchi harakatigacha jim
        if(st.errs>=2&&!haveAny()){o.onerror&&o.onerror(err);if(st.retry<2&&!st.rt){const w=st.retry?25000:15000;st.retry++;st.rt=setTimeout(()=>{st.rt=0;st.fail.clear();refresh()},w)}}
      })
      .finally(()=>{st.pend.delete(c.key);st.active--;if(!st.dead){pump();soon()}});
  }
  function haveAny(){const vb=map.getBounds();let r=false;MP.vcache.forEach(c=>{if(L.latLngBounds([c.b[0],c.b[1]],[c.b[2],c.b[3]]).intersects(vb))r=true});return r}
  function soon(){clearTimeout(st.rb);st.rb=setTimeout(rebuild,o.mini?30:110)}

  function refresh(){
    if(!st.on||st.dead)return;
    const z=map.getZoom();
    if(z<MINZ){o.onzoom&&o.onzoom(true);abortAll();rebuild();return}
    o.onzoom&&o.onzoom(false);
    const cells=cellsFor(),need=new Set(cells.map(c=>c.key));
    st.pend.forEach((ac,k)=>{if(!need.has(k)){try{ac.abort()}catch(e){}st.pend.delete(k)}});
    const now=Date.now();
    st.queue=cells.filter(c=>!MP.vcache.has(c.key)&&!st.pend.has(c.key)&&!(st.fail.get(c.key)>now-20000));
    if(st.errs>=2&&!haveAny())st.queue=st.queue.slice(0,4);   // xato rejimi: so'rovlar bo'roni bo'lmasin
    pump();rebuild();
  }

  function rebuild(){
    if(!st.on||st.dead)return;
    const z=map.getZoom(),bd=band(z),vb=map.getBounds().pad(o.mini?.1:.3);
    let need=0,have=0;
    if(z>=MINZ)cellsFor().forEach(c=>{need++;if(MP.vcache.has(c.key))have++});
    const cur=[],oth=[];
    MP.vcache.forEach(c=>{if(L.latLngBounds([c.b[0],c.b[1]],[c.b[2],c.b[3]]).intersects(vb)){(c.band===bd?cur:oth).push(c);c.t=Date.now()}});
    const use=cur.concat(have<need||z<MINZ?oth:[]);
    const seen=new Set(),by={},wat=[],prk=[],named=[];let nroad=0;
    use.forEach(c=>{
      const j=c.j;
      (j.roads||[]).forEach(r=>{
        const p=r&&r.p;if(!p||p.length<2)return;
        const k=(r.c||'')+'|'+p.length+'|'+p[0]+'|'+p[p.length-1];if(seen.has(k))return;seen.add(k);
        const cl=COL[r.c]?r.c:'residential';(by[cl]||(by[cl]=[])).push(p);nroad++;
        if(r.n&&LBL[cl]){let a=90,b=-90,c2=360,d=-360,len=0;for(let i=0;i<p.length;i++){const q=p[i];if(q[0]<a)a=q[0];if(q[0]>b)b=q[0];if(q[1]<c2)c2=q[1];if(q[1]>d)d=q[1];if(i)len+=Math.hypot(q[1]-p[i-1][1],(q[0]-p[i-1][0])*1.325)}named.push({n:String(r.n),c:cl,p,bb:[a,c2,b,d],len})}
      });
      (j.water||[]).forEach(w=>{if(!w||w.length<2)return;const k='w'+w.length+'|'+w[0]+'|'+w[w.length-1];if(seen.has(k))return;seen.add(k);wat.push(w)});
      (j.parks||[]).forEach(w=>{if(!w||w.length<3)return;const k='p'+w.length+'|'+w[0]+'|'+w[w.length-1];if(seen.has(k))return;seen.add(k);prk.push(w)});
    });
    const g=L.layerGroup(),layers=[],add=(l,meta)=>{l.addTo(g);layers.push({l,meta})};
    prk.slice(0,160).forEach(p=>add(L.polygon(p,{renderer:R.bg,interactive:false,weight:1,color:'#21513a',opacity:.8,fillColor:'#16372a',fillOpacity:.8,smoothFactor:1.4}),{k:'park'}));
    wat.slice(0,160).forEach(w=>{
      const a=w[0],b=w[w.length-1],closed=w.length>=4&&a[0]===b[0]&&a[1]===b[1];
      if(closed)add(L.polygon(w,{renderer:R.bg,interactive:false,weight:1,color:'#235b8c',opacity:.9,fillColor:'#0f2f4c',fillOpacity:.95,smoothFactor:1.2}),{k:'water'});
      else add(L.polyline(w,{renderer:R.bg,interactive:false,color:'#1a5384',weight:Math.max(2,5*scale(z)),lineCap:'round',lineJoin:'round',smoothFactor:1.2}),{k:'river'});
    });
    ORDER.forEach(c=>{
      if(!by[c])return;
      if((c==='motorway'||c==='trunk'||c==='primary')&&z>=11)add(L.polyline(by[c],{renderer:R.cas,interactive:false,color:'rgba(246,196,83,.11)',weight:wOf(c,z)+9,lineCap:'round',lineJoin:'round',smoothFactor:1.3}),{k:'halo',c});
      add(L.polyline(by[c],{renderer:R.cas,interactive:false,color:COL[c][1],weight:casW(c,z),lineCap:'round',lineJoin:'round',smoothFactor:1.1}),{k:'cas',c});
    });
    ORDER.forEach(c=>{
      if(!by[c])return;
      add(L.polyline(by[c],{renderer:R.fil,interactive:false,color:COL[c][0],weight:wOf(c,z),lineCap:'round',lineJoin:'round',dashArray:c==='path'?'2 4':null,smoothFactor:1.1}),{k:'fil',c});
    });
    g.addTo(map);const old=st.group;st.group=g;st.layers=layers;if(old)map.removeLayer(old);
    st.named=named;
    map.getContainer().classList.toggle('mp-hasroads',nroad>0);
    labels();
  }
  function restyle(){
    const z=map.getZoom();
    st.layers.forEach(({l,meta})=>{
      if(meta.k==='fil')l.setStyle({weight:wOf(meta.c,z)});
      else if(meta.k==='cas')l.setStyle({weight:casW(meta.c,z)});
      else if(meta.k==='halo')l.setStyle({weight:wOf(meta.c,z)+9});
      else if(meta.k==='river')l.setStyle({weight:Math.max(2,5*scale(z))});
    });
  }
  /* Ko'cha nomlari: eng uzun bo'lakning o'rtasida, qiyalikka burilgan, to'qnashuvsiz */
  function labels(){
    st.lg.clearLayers();
    if(!st.on||o.mini&&map.getZoom()<15)return;
    const z=map.getZoom(),pb=map.getPixelBounds(),mx=o.mini?6:10,mt=o.mini?6:160,mb=o.mini?6:104,boxes=[],cnt={},rank={motorway:6,trunk:5,primary:4,secondary:3,tertiary:2,residential:1};let n=0;
    const vb=map.getBounds().pad(.1),ppd=256*Math.pow(2,z)/360;
    const cand=st.named.filter(r=>z>=LBL[r.c]&&r.len*ppd>r.n.length*6.6+26&&vb.intersects(L.latLngBounds([r.bb[0],r.bb[1]],[r.bb[2],r.bb[3]]))).sort((a,b)=>rank[b.c]-rank[a.c]||b.len-a.len).slice(0,90);
    for(const r of cand){
      if(n>=18)break;
      if((cnt[r.n]||0)>=2)continue;
      const pts=r.p.map(ll=>map.project(ll,z)),cum=[0];
      for(let i=1;i<pts.length;i++)cum.push(cum[i-1]+pts[i].distanceTo(pts[i-1]));
      const total=cum[cum.length-1],need=r.n.length*6.6+26;
      if(total<need)continue;
      let pick=null;
      for(const f of [.5,.36,.64,.24,.76,.14,.86,.44,.56]){
        const t=total*f;let k=1;while(k<cum.length-1&&cum[k]<t)k++;
        const a=pts[k-1],b=pts[k],seg=(cum[k]-cum[k-1])||1,u=(t-cum[k-1])/seg,x=a.x+(b.x-a.x)*u,y=a.y+(b.y-a.y)*u;
        let ang=Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI;if(ang>90)ang-=180;if(ang<-90)ang+=180;
        const rad=ang*Math.PI/180,hw=(Math.abs(Math.cos(rad))*need+Math.abs(Math.sin(rad))*14)/2,hh=(Math.abs(Math.sin(rad))*need+Math.abs(Math.cos(rad))*14)/2;
        if(x-hw<pb.min.x+mx||x+hw>pb.max.x-mx||y-hh<pb.min.y+mt||y+hh>pb.max.y-mb)continue;
        if(boxes.some(q=>Math.abs(q.x-x)<q.hw+hw&&Math.abs(q.y-y)<q.hh+hh))continue;
        pick={ll:map.unproject(L.point(x,y),z),ang,x,y,hw,hh};break;
      }
      if(!pick)continue;
      boxes.push(pick);cnt[r.n]=(cnt[r.n]||0)+1;n++;
      L.marker(pick.ll,{pane:'mpLbl',interactive:false,keyboard:false,icon:L.divIcon({className:'mp-rl mp-rl-'+r.c,iconSize:[0,0],html:`<span style="transform:translate(-50%,-50%) rotate(${pick.ang.toFixed(1)}deg)">${esc(r.n)}</span>`})}).addTo(st.lg);
    }
  }
  const onMove=()=>{clearTimeout(st.timer);st.timer=setTimeout(refresh,o.mini?0:320)};
  const onZoom=()=>{restyle();labels();onMove()};
  const V={
    get on(){return st.on},
    start(){
      if(st.on)return;st.on=true;st.dead=false;
      map.on('moveend',onMove);map.on('zoomend',onZoom);
      map.getContainer().classList.add('mp-vec');
      map.attributionControl&&map.attributionControl.addAttribution(ATTR);
      refresh();
    },
    stop(){
      if(!st.on)return;st.on=false;
      map.off('moveend',onMove);map.off('zoomend',onZoom);
      clearTimeout(st.timer);clearTimeout(st.rb);clearTimeout(st.rt);st.rt=0;abortAll();
      if(st.group){map.removeLayer(st.group);st.group=null}st.layers=[];st.lg.clearLayers();
      const c=map.getContainer();c.classList.remove('mp-vec','mp-hasroads');
      map.attributionControl&&map.attributionControl.removeAttribution(ATTR);
    },
    refresh
  };
  map.once('unload',()=>{st.dead=true;V.stop()});
  return V;
};

/* =====================================================================
   PIN (global: boshqa modullar ham chaqiradi)
   ===================================================================== */
function pinIcon(b,sel,d){
  return L.divIcon({className:'mp-ic',iconSize:[48,58],iconAnchor:[24,58],html:MP.pinHTML(b,sel,d)});
}
MP.clusterIcon=n=>{
  const s=n<5?46:n<10?54:62;
  return L.divIcon({className:'mp-ic',iconSize:[s,s],iconAnchor:[s/2,s/2],html:`<div class="mp-cl" style="--s:${s}px"><b>${n}</b></div>`});
};
/* Oddiy, kutubxonasiz klasterlash: ekran masofasi bo'yicha ochko'z (greedy) guruhlash */
MP.cluster=(rows,m,selId)=>{
  const z=m.getZoom();
  if(z>=17||rows.length<2)return rows.map(b=>({one:b}));
  const out=[],cl=[];
  rows.forEach(b=>{
    if(b.id===selId){out.push({one:b});return}
    const p=m.project([b.lat,b.lng],z);let hit=null;
    for(const c of cl){if(Math.hypot(c.x-p.x,c.y-p.y)<46){hit=c;break}}
    if(hit){hit.m.push(b);hit.sx+=p.x;hit.sy+=p.y;hit.sl+=b.lat;hit.sg+=b.lng;hit.x=hit.sx/hit.m.length;hit.y=hit.sy/hit.m.length}
    else cl.push({m:[b],x:p.x,y:p.y,sx:p.x,sy:p.y,sl:b.lat,sg:b.lng});
  });
  for(let again=true;again;){
    again=false;
    outer:for(let i=0;i<cl.length;i++)for(let j=i+1;j<cl.length;j++){
      if(Math.hypot(cl[i].x-cl[j].x,cl[i].y-cl[j].y)<58){
        const a=cl[i],b=cl[j];a.m=a.m.concat(b.m);a.sx+=b.sx;a.sy+=b.sy;a.sl+=b.sl;a.sg+=b.sg;a.x=a.sx/a.m.length;a.y=a.sy/a.m.length;cl.splice(j,1);again=true;break outer;
      }
    }
  }
  cl.forEach(c=>{if(c.m.length===1)out.push({one:c.m[0]});else out.push({many:c.m,ll:[c.sl/c.m.length,c.sg/c.m.length]})});
  return out;
};

/* =====================================================================
   MINI XARITA (batafsil sahifada): kichik, burchakda "Yo'nalish", plitkasiz ham chiroyli
   ===================================================================== */
function initMini(id,b){
  const el=document.getElementById(id);if(!el||!b||b.lat==null||b.lng==null)return;
  if(MP.mini){try{MP.mini.remove()}catch(e){}MP.mini=null}
  el.innerHTML='';el.classList.add('mp-mini','mp-base');
  const go=`<a class="mp-mini-go" href="${MP.dirUrl(b)}" target="_blank" rel="noopener" aria-label="Yo'nalish">${icon('navigation',16)}<span>Yo'nalish</span></a>`;
  const open=()=>{const u=`https://www.google.com/maps/search/?api=1&query=${b.lat},${b.lng}`;tg?tg.openLink(u):window.open(u)};
  const wire=()=>{
    const a=el.querySelector('.mp-mini-go');
    if(a){a.onclick=e=>{e.stopPropagation();haptic&&haptic();if(tg){e.preventDefault();tg.openLink(a.href)}};if(typeof L!=='undefined')L.DomEvent.disableClickPropagation(a)}
    el.onclick=open;
  };
  if(typeof L==='undefined'){
    el.insertAdjacentHTML('beforeend',`<div class="mp-mini-static"><i class="mp-radar"></i><div class="mp-mini-pin">${MP.pinHTML(b,false,0)}</div></div>${go}`);wire();return;
  }
  const m=MP.mini=L.map(el,{zoomControl:false,attributionControl:false,dragging:false,scrollWheelZoom:false,touchZoom:false,doubleClickZoom:false,boxZoom:false,keyboard:false,zoomAnimation:false,fadeAnimation:false,markerZoomAnimation:false,minZoom:6,maxZoom:19}).setView([b.lat,b.lng],16);
  L.control.attribution({prefix:false,position:'bottomleft'}).addTo(m);
  let vec=null;
  const toVec=()=>{if(!vec)vec=MP.makeVec(m,{mini:true,minZoom:12});vec.start()};
  const st=MP.pref();
  if(st==='vector')toVec();
  else addTiles(m,st,{onok(){el.classList.add('mp-tok')},onfail(){toVec()}});
  L.marker([b.lat,b.lng],{icon:L.divIcon({className:'mp-ic',iconSize:[0,0],html:'<i class="mp-radar"></i>'}),interactive:false,keyboard:false,zIndexOffset:-900}).addTo(m);
  L.marker([b.lat,b.lng],{icon:pinIcon(b,false,120),interactive:false,keyboard:false}).addTo(m);
  el.insertAdjacentHTML('beforeend',go);wire();
  setTimeout(()=>{try{m.invalidateSize()}catch(e){}},380);
}

/* =====================================================================
   RO'YXAT ZAXIRASI (Leaflet yuklanmasa)
   ===================================================================== */
MP.lite=async function(){
  setPage(`<h1 class="large">Barberlar</h1><div class="mp-lite-note rise">${icon('mp-cloud-off',22)}<div><b>Xarita yuklanmadi</b><p>Barberlar ro'yxat ko'rinishida</p></div></div><div id="mll">${skeleton(3,96)}</div>`);
  app.firstChild.style.animation='none';
  let rows=[],err=false;
  try{const p=new URLSearchParams();if(S.loc){p.set('lat',S.loc.lat);p.set('lng',S.loc.lng)}rows=await api('/barbers?'+p)}catch(e){err=true}
  const box=$('#mll');if(!box)return;
  if(!rows.length){box.innerHTML=`<div class="center mp-lite-empty rise"><div class="mp-lite-ei">${icon(err?'mp-cloud-off':'scissors',34)}</div><b>${err?'Barberlarni yuklab bo\'lmadi':'Hozircha barber topilmadi'}</b><p>${err?'Serverga ulanib bo\'lmadi.':'Boshqa filtrni tanlang yoki qidiruvni tozalang.'}</p></div>`;return}
  box.innerHTML=`<div class="mp-lite-list">${rows.map((b,i)=>`<div class="mp-lc rise" style="--i:${Math.min(i,8)}" onclick="push(()=>Detail(${b.id}))">
    <div class="mp-lc-a${b.promoted?' top':''}" ${ph(b)}>${initial(b)}</div>
    <div class="mp-lc-b"><div class="mp-lc-n"><b>${esc(b.name)}</b>${b.verified?`<span class="mp-vf">${icon('mp-verified',16)}</span>`:''}${b.promoted?`<span class="mp-top-chip">${icon('crown-fill',11)}<span>TOP</span></span>`:''}</div>
      <div class="mp-lc-s">${esc(b.address||b.shop||'')}</div>
      <div class="mp-lc-m">${b.distance!=null?`<span class="mp-meta">${icon('pin',13)}<span>${dist(b.distance)}</span></span>`:''}<span class="mp-meta ${b.open_now?'open':'closed'}"><i class="dot"></i><span>${b.open_now?'Ochiq':'Yopiq'}</span></span></div></div>
    <a class="iconbtn mp-lc-go" href="${MP.dirUrl(b)}" target="_blank" rel="noopener" aria-label="Yo'nalish" onclick="event.stopPropagation();openLink(event,this.href)">${icon('navigation',20)}</a></div>`).join('')}</div>`;
};

/* =====================================================================
   ASOSIY EKRAN
   ===================================================================== */
async function MapView(){
  if(typeof L==='undefined')return MP.lite();
  const FIL=[['all','Hammasi','list'],['open','Ochiq','clock'],['top','TOP','crown-fill']];
  setPage(`<div class="mp" id="mp">
    <div id="map" class="mp-base"></div>
    <div class="mp-shim" id="mshim"></div><div class="mp-scrim t"></div><div class="mp-scrim b"></div>
    <div class="mp-top">
      <div class="mp-row">
        <label class="mp-search">${icon('search',20)}<input id="mq" type="text" inputmode="search" enterkeyhint="search" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="Barber yoki manzil" aria-label="Qidirish"><button type="button" class="mp-clear" id="mclr" aria-label="Tozalash" hidden>${icon('x',16)}</button></label>
        <button type="button" class="iconbtn mp-ib" id="mst" aria-label="Xarita uslubi" aria-expanded="false">${icon('layers',22)}</button>
        <div class="mp-panel" id="mpn" hidden role="dialog" aria-label="Xarita uslubi">
          <div class="mp-panel-h"><b>Xarita uslubi</b></div>
          <div class="mp-styles">${MP.STYLES.map(([k,l,ic])=>`<button type="button" class="mp-st" data-st="${k}"><i class="mp-sw mp-sw-${k}"></i><span class="mp-st-l">${icon(ic,16)}<span>${l}</span></span>${k==='vector'?'<small>Yengil, tez</small>':''}<span class="mp-st-ck">${icon('check',13)}</span></button>`).join('')}</div>
        </div>
        <div class="mp-sugg" id="msg" hidden></div>
      </div>
      <div class="mp-chips" id="mchips">${FIL.map(([k,l,ic])=>`<button type="button" class="chip${k==='all'?' on':''}" data-f="${k}">${icon(ic,k==='open'?15:16)}<span>${l}</span></button>`).join('')}<span class="mp-count" id="mcnt" hidden><b id="mcn">0</b> <span id="mcl">ta barber</span></span></div>
      <div class="mp-note" id="mnote" hidden></div>
    </div>
    <div class="mp-fabs">
      <button type="button" class="iconbtn mp-fab" id="lst" aria-label="Ro'yxat">${icon('list',22)}</button>
      <button type="button" class="iconbtn mp-fab" id="loc" aria-label="Joylashuvim">${icon('locate',23)}</button>
    </div>
    <div class="mp-pill" id="mload"><i class="mp-pill-bar"></i><span>Barberlar qidirilmoqda</span></div>
    <div class="mp-empty" id="mempty" hidden></div>
    <div id="mc"></div>
    <div class="mp-veil" id="mveil" hidden></div>
  </div>`);
  app.firstChild.style.animation='none';

  const root=$('#mp'),mq=$('#mq'),rm=MP.rm;
  let rows=[],selId=null,filt='all',qv='',mode='tiles',cur=MP.pref(),auto=false,tiles=null,vec=null,notes=null,dead=false,first=true,moved=false,me=null,acc=null,tcheck=0,mkTimer=0,qTimer=0,recT=0,rzT=0;
  const markers=new Map();
  const L0=MP.last&&Date.now()-MP.last.t<15*60e3?MP.last:null;
  if(L0){selId=L0.sel;filt=L0.filt||'all';qv=L0.q||''}

  const m=S.mapObj=L.map('map',{zoomControl:false,attributionControl:false,minZoom:6,maxZoom:19,bounceAtZoomLimits:false,zoomSnap:1,wheelPxPerZoomLevel:90})
    .setView(L0?L0.c:(S.loc?[S.loc.lat,S.loc.lng]:MP.DEF),L0?L0.z:(S.loc?14:12),{animate:false});
  L.control.attribution({prefix:false,position:'bottomleft'}).addTo(m);
  const layer=L.layerGroup().addTo(m);
  const ready=()=>{const s=$('#mshim');if(s)s.classList.add('off')};
  const hardReady=setTimeout(ready,7000);
  /* Konteyner o'lchami o'zgarsa (Telegram viewport kengayishi, klaviatura, burilish) Leaflet o'lchamni yangilashi shart — aks holda plitkalar umuman yuklanmaydi
     (o'lcham 0 bo'lib qolsa faqat pinlar ko'rinadi). Shuning uchun ResizeObserver + Telegram viewportChanged + bir necha kechiktirilgan tekshiruv. */
  const fit=()=>{clearTimeout(rzT);rzT=setTimeout(()=>{if(!dead){try{m.invalidateSize({animate:false,pan:false})}catch(e){}}},60)};
  let ro=null;try{if(window.ResizeObserver){ro=new ResizeObserver(fit);ro.observe($('#map'))}}catch(e){}
  try{tg&&tg.onEvent&&tg.onEvent('viewportChanged',fit)}catch(e){}
  [120,350,900,2000].forEach(t=>setTimeout(()=>{if(!dead){const sz=m.getSize();const el=$('#map');if(el&&(sz.x!==el.clientWidth||sz.y!==el.clientHeight))fit()}},t));

  /* ---------- xabarnoma (yumshoq, ikonkali) ---------- */
  let noteKind=null,noteT=0,noteTtl=0;
  const note=(o)=>{
    const n=$('#mnote');if(!n||dead)return;noteKind=o.k;
    n.className='mp-note '+(o.cls||'');n.hidden=false;clearTimeout(noteT);
    n.innerHTML=`<div class="mp-note-i" data-n="tgl">${icon(o.icon||'info',20)}</div><div class="mp-note-b"><b data-n="tgl">${o.title}</b><p>${o.text||''}</p>${o.diag||''}${o.retry?`<div class="mp-note-a"><button type="button" class="btn sm" data-n="retry">${icon('refresh',16)}<span>Qayta urinish</span></button></div>`:''}</div><button type="button" class="mp-note-x" data-n="x" aria-label="Yopish">${icon('x',16)}</button>`;
    void n.offsetWidth;n.classList.add('in');
    if(o.min)noteT=setTimeout(()=>{const x=$('#mnote');if(x&&noteKind===o.k)x.classList.add('min')},o.min);
    if(o.ttl){clearTimeout(noteTtl);noteTtl=setTimeout(()=>noteOff(o.k),o.ttl)}
  };
  const noteOff=k=>{const n=$('#mnote');if(!n)return;if(k&&noteKind!==k)return;clearTimeout(noteT);clearTimeout(noteTtl);n.hidden=true;n.innerHTML='';noteKind=null};
  $('#mnote').onclick=e=>{
    const b=e.target.closest('[data-n]');if(!b)return;haptic();
    if(b.dataset.n==='tgl'){$('#mnote').classList.toggle('min');return}
    const kind=noteKind;noteOff();
    if(b.dataset.n==='retry'){if(kind==='rows')loadRows();else retryTiles()}
  };
  const diagHTML=(r,style)=>{
    if(!r||typeof r!=='object')return '';
    const items=[['voyager',"Ko'cha"],['dark',"Qorong'i"],['sat',"Yo'ldosh"],['overpass',"Yo'llar"]];
    const dots=items.filter(([k])=>r[k]).map(([k,l])=>{const x=r[k];return `<span class="mp-dg ${x.ok?'ok':'bad'}"><i></i><span>${l}</span></span>`}).join('');
    const sel=r[style==='osm'?'osm':style];
    const tilesOk=items.slice(0,3).filter(([k])=>r[k]).every(([k])=>r[k].ok);   // faqat ko'rsatilgan manbalar bo'yicha (nuqtalar va matn mos bo'lsin)
    const why=sel&&!sel.ok?'Plitka serveri javob bermadi.':tilesOk?"Server plitkalarni beryapti, muammo tarmog'ingizda bo'lishi mumkin.":'Plitka manbalari vaqtincha javob bermayapti.';
    return `<p class="mp-why">${why}</p><div class="mp-dg-row">${dots}</div>`;
  };
  async function runDiag(style){
    if(Date.now()-tcheck<45000)return;tcheck=Date.now();
    try{const r=await MP.get('/tilecheck');if(dead||noteKind!=='tiles')return;const n=$('#mnote .mp-note-b');if(!n)return;
      const h=diagHTML(r,style);if(h){const a=n.querySelector('.mp-note-a');(a?a:n).insertAdjacentHTML(a?'beforebegin':'beforeend',h)}}catch(e){}
  }

  /* ---------- uslub / rejim ---------- */
  const paintStyle=()=>{
    root.querySelectorAll('.mp-st').forEach(b=>{const on=b.dataset.st===(mode==='vector'?'vector':cur);b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});
    const v=root.querySelector('.mp-st[data-st="vector"] small');if(v)v.innerHTML=auto&&mode==='vector'?'<span>avto</span>':'<span>Yengil, tez</span>';
    const prov=tiles?tiles.provider:cur,satOn=mode==='tiles'&&cur==='sat'&&prov==='sat';
    $('#map').classList.toggle('mp-sat',satOn);
    root.classList.toggle('lt',mode==='tiles'&&cur!=='dark'&&!satOn);   // yorug' xarita: skrimlar yengilroq
  };
  const vecEnsure=()=>{
    if(!vec)vec=MP.makeVec(m,{
      onok(){ready();noteOff('roads');noteOff('zoom')},
      onerror(){if(mode==='vector'&&noteKind!=='tiles')note({k:'roads',cls:'err',icon:'mp-cloud-off',title:"Yo'l ma'lumotlari hozircha mavjud emas",text:"Pinlar va qidiruv ishlayapti, birozdan so'ng qayta urinib ko'ring."});ready()},
      onzoom(z){if(mode!=='vector')return;if(z){if(!noteKind)note({k:'zoom',icon:'mp-zoom',title:"Yo'llarni ko'rish uchun yaqinlashtiring"})}else noteOff('zoom')}
    });
    return vec;
  };
  function useStyle(st,o){
    o=o||{};noteOff('sw');   // "zaxira xarita yoqildi" xabari faqat o'z qatlami uchun (o'zi 6s da o'chadi)
    if(tiles){tiles.stop();tiles=null}
    clearTimeout(recT);recT=0;
    if(o.persist)MP.save(st);
    if(st==='vector'){
      mode='vector';auto=!!o.auto;if(!o.auto)cur=st==='vector'?cur:st;
      $('#map').classList.remove('mp-tok');vecEnsure().start();setTimeout(ready,900);
    }else{
      mode='tiles';auto=false;cur=st;if(vec)vec.stop();
      $('#map').classList.remove('mp-tok');
      tiles=addTiles(m,st,{
        bust:!!o.bust,
        onok(){ready();$('#map').classList.add('mp-tok');if(noteKind==='tiles'||noteKind==='roads')noteOff();paintStyle()},
        onswitch(pv){
          // butun qatlam zaxira provayderga o'tdi (masalan sun'iy yo'ldosh -> ko'cha): foydalanuvchiga yumshoq xabar
          paintStyle();
          note({k:'sw',icon:'info',title:st==='sat'?"Sun'iy yo'ldosh yuklanmadi":"Xarita uslubi yuklanmadi",text:st==='sat'?"Ko'cha xaritasiga o'tdik.":"Zaxira xarita yoqildi.",ttl:6000});
        },
        onfail(why){
          mode='vector';auto=true;paintStyle();vecEnsure().start();setTimeout(ready,900);
          note({k:'tiles',icon:'mp-cloud-off',title:"Xarita fonini yuklab bo'lmadi",text:"Yengil vektor xaritaga o'tdik. Yo'llar va barberlar baribir ko'rinadi.",retry:true,min:7000});
          runDiag(st);recover(st,0);
        }
      });
    }
    paintStyle();
  }
  /* Avto-vektor rejimida: tarmoq tiklanganini jimgina tekshiramiz (20s, 55s, 2 daqiqadan keyin) va rasterga qaytamiz */
  function recover(st,k){
    const waits=[20000,55000,120000];if(k>=waits.length)return;
    clearTimeout(recT);
    recT=setTimeout(()=>{
      if(dead||!auto||mode!=='vector')return;
      const c=m.getCenter(),z=Math.max(6,Math.min(16,Math.round(m.getZoom()))),n=Math.pow(2,z);
      const x=Math.floor((c.lng+180)/360*n)+k,la=c.lat*Math.PI/180,y=Math.floor((1-Math.log(Math.tan(la)+1/Math.cos(la))/Math.PI)/2*n);
      const im=new Image();let fin=false;
      const to=setTimeout(()=>{if(!fin){fin=true;recover(st,k+1)}},6000);
      im.onload=()=>{if(fin)return;fin=true;clearTimeout(to);if(!dead&&auto&&mode==='vector'){noteOff('tiles');useStyle(st)}};
      im.onerror=()=>{if(fin)return;fin=true;clearTimeout(to);recover(st,k+1)};
      im.src=`/tiles/${st==='sat'?'voyager':st}/${z}/${x}/${y}?p=${Date.now()%1e6}`;
    },waits[k]);
  }
  function retryTiles(){haptic();const p=MP.pref();useStyle(p==='vector'?'voyager':p,{bust:true})}

  /* ---------- pinlar ---------- */
  const vis=()=>{
    const q=MP.norm(qv.trim());
    return rows.filter(b=>b.lat!=null&&b.lng!=null&&(filt==='all'||(filt==='open'&&b.open_now)||(filt==='top'&&b.promoted))&&(!q||MP.norm([b.name,b.shop,b.address].join(' ')).includes(q)));
  };
  const paintCount=n=>{const e=$('#mcn');if(e)e.textContent=n;const l=$('#mcl');if(l)l.textContent=ruU(n,'ta barber',['барбер','барбера','барберов'])};
  function sync(){
    const list=vis();paintCount(list.length);
    const items=MP.cluster(list,m,selId),keep=new Set();let idx=0;
    items.forEach(it=>{
      if(it.one){
        const b=it.one,key='b'+b.id;keep.add(key);
        let e=markers.get(key);
        if(!e){
          const mk=L.marker([b.lat,b.lng],{icon:pinIcon(b,b.id===selId,first?Math.min(idx,10)*55:0),title:b.name,zIndexOffset:b.id===selId?3000:b.promoted?1000:0}).addTo(layer);
          mk.on('click',ev=>{L.DomEvent.stopPropagation(ev);haptic();setSel(b.id,true)});
          e={mk,b};markers.set(key,e);idx++;
        }else{
          const p=e.mk.getElement();if(p){const pin=p.firstElementChild;if(pin)pin.classList.toggle('sel',b.id===selId)}
          e.mk.setZIndexOffset(b.id===selId?3000:b.promoted?1000:0);
        }
      }else{
        const ids=it.many.map(b=>b.id).sort((a,b)=>a-b),key='c'+ids.join('_');keep.add(key);
        if(!markers.has(key)){
          const mk=L.marker(it.ll,{icon:MP.clusterIcon(it.many.length),keyboard:false,zIndexOffset:500}).addTo(layer);
          mk.on('click',ev=>{L.DomEvent.stopPropagation(ev);haptic();m.flyToBounds(L.latLngBounds(it.many.map(b=>[b.lat,b.lng])),{padding:[90,90],maxZoom:17,duration:rm?0:.6,animate:!rm})});
          markers.set(key,{mk});idx++;
        }
      }
    });
    markers.forEach((e,k)=>{if(!keep.has(k)){layer.removeLayer(e.mk);markers.delete(k)}});
    if(first&&markers.size)first=false;
    paintEmpty(list);
  }
  const syncSoon=()=>{clearTimeout(mkTimer);mkTimer=setTimeout(()=>{if(!dead)sync()},40)};
  m.on('zoomend',syncSoon);

  function paintEmpty(list){
    const e=$('#mempty');if(!e)return;
    if(!rows.length||(list||vis()).length||document.activeElement===mq){e.hidden=true;return}
    const msg=filt==='top'&&!qv?"TOP barberlar hozircha yo'q":filt==='open'&&!qv?"Hozir ochiq barberlar yo'q":'Hech narsa topilmadi';
    e.innerHTML=`<div class="mp-pill-i">${icon('search',24)}</div><b>${msg}</b><p>Boshqa filtrni tanlang yoki qidiruvni tozalang.</p><button type="button" class="btn sm" data-x="1">${icon('x',16)}<span>Tozalash</span></button>`;
    e.hidden=false;
  }
  $('#mempty').onclick=e=>{if(e.target.closest('[data-x]')){haptic();resetFilters()}};
  function resetFilters(){qv='';mq.value='';filt='all';paintChips();$('#mclr').hidden=true;sync();fitList()}

  /* ---------- kartochka ---------- */
  const cardHTML=b=>{
    const hasRate=(b.reviews>0)||(b.rating>0);
    const rate=hasRate?`${stars(b.rating)} <b class="mp-rate">${(+b.rating||0).toFixed(1)}</b> <span class="mp-rev">(${b.reviews||0})</span>`:`<span class="mp-new">${icon('sparkles',13)}<span>Yangi</span></span>`;
    return `<div class="mp-card${b.promoted?' top':''}${b.open_now?'':' closed'}" data-id="${b.id}">
      <div class="mp-grabz"><i class="mp-grab"></i></div>
      <button type="button" class="mp-cx" data-act="close" aria-label="Yopish">${icon('x',16)}</button>
      <div class="mp-hd" data-act="open">
        <div class="mp-ph${b.promoted?' top':''}" ${ph(b)}>${initial(b)}<i class="mp-ph-dot ${b.open_now?'open':'closed'}"></i></div>
        <div class="mp-hb">
          <div class="mp-nm"><b>${esc(b.name)}</b>${b.verified?`<span class="mp-vf" aria-label="Tasdiqlangan">${icon('mp-verified',18)}</span>`:''}</div>
          <div class="mp-sh">${esc(b.shop||b.address||'')}</div>
          <div class="mp-rt">${rate}</div>
        </div>
        ${b.promoted?`<span class="mp-top-chip">${icon('crown-fill',11)}<span>TOP</span></span>`:''}
      </div>
      <div class="mp-meta-row">
        ${b.distance!=null?`<span class="mp-meta">${icon('pin',14)}<span>${dist(b.distance)}</span></span>`:''}
        <span class="mp-meta ${b.open_now?'open':'closed'}"><i class="dot"></i><span>${b.open_now?'Ochiq':'Yopiq'}</span></span>
        ${b.price_from?`<span class="mp-meta">${icon('wallet',14)}${LANG==='ru'?`<span class="mp-dan">от</span><span>${money(b.price_from)}</span>`:`<span>${money(b.price_from)}</span><span class="mp-dan">dan</span>`}</span>`:''}
        ${b.discount?`<span class="mp-meta disc">${icon('percent',13)}<span>\u2212${b.discount}%</span></span>`:''}
      </div>
      <div class="mp-acts">
        <a class="btn sec mp-btn" data-act="dir" href="${MP.dirUrl(b)}" target="_blank" rel="noopener">${icon('navigation',18)}<span>Yo'nalish</span></a>
        <button type="button" class="btn mp-btn" data-act="book">${icon('calendar-check',18)}<span>Bron qilish</span></button>
      </div></div>`;
  };
  const lift=()=>{const c=$('#mc .mp-card');root.style.setProperty('--lift',c?(c.offsetHeight+14)+'px':'0px')};
  function showCard(b){
    const mc=$('#mc');mc.innerHTML=cardHTML(b);
    const c=mc.firstElementChild;requestAnimationFrame(lift);setTimeout(lift,90);
    let y0=null,dy=0;const gz=c.querySelector('.mp-grabz');
    gz.addEventListener('pointerdown',e=>{y0=e.clientY;dy=0;c.style.transition='none';try{gz.setPointerCapture(e.pointerId)}catch(_){}});
    gz.addEventListener('pointermove',e=>{if(y0==null)return;dy=Math.max(0,e.clientY-y0);c.style.transform=`translateY(${dy}px)`;c.style.opacity=String(1-Math.min(.6,dy/260))});
    const end=()=>{if(y0==null)return;y0=null;c.style.transition='transform .4s var(--spring),opacity .3s';if(dy>70){closeCard(true)}else{c.style.transform='';c.style.opacity=''}};
    gz.addEventListener('pointerup',end);gz.addEventListener('pointercancel',end);
  }
  function closeCard(anim){
    const mc=$('#mc');if(!mc)return;const c=mc.firstElementChild;
    const fin=()=>{mc.innerHTML='';root.style.setProperty('--lift','0px')};
    if(c&&anim){c.style.transition='transform .35s var(--ease),opacity .3s';c.style.transform='translateY(130%)';c.style.opacity='0';root.style.setProperty('--lift','0px');setTimeout(fin,330)}else fin();
    if(selId!=null){const old=selId;selId=null;MP.last&&(MP.last.sel=null);const e=markers.get('b'+old);const p=e&&e.mk.getElement();if(p&&p.firstElementChild)p.firstElementChild.classList.remove('sel');if(e)e.mk.setZIndexOffset(e.b.promoted?1000:0);syncSoon()}
  }
  $('#mc').onclick=e=>{
    const a=e.target.closest('[data-act]');if(!a)return;const c=a.closest('.mp-card'),id=+c.dataset.id,act=a.dataset.act;
    if(act==='close'){haptic();closeCard(true)}
    else if(act==='dir'){haptic();openLink(e,a.href)}
    else if(act==='book'||act==='open'){haptic();push(()=>Detail(id))}
  };
  /* tanlangan pin kartochka va FAB'lar orasida ko'rinsin: markazni biroz pastga suramiz */
  const offsetCenter=(ll,z)=>{
    const top=135,bot=(($('#mc .mp-card')||{}).offsetHeight||230)+110,sh=(bot-top)/2;
    const p=m.project(ll,z);return m.unproject(L.point(p.x,p.y+sh),z);
  };
  function setSel(id,fly){
    const b=rows.find(x=>x.id===id);if(!b)return;
    const old=selId;selId=id;
    if(old!=null&&old!==id){const e=markers.get('b'+old);const p=e&&e.mk.getElement();if(p&&p.firstElementChild)p.firstElementChild.classList.remove('sel');if(e)e.mk.setZIndexOffset(e.b.promoted?1000:0)}
    showCard(b);
    if(fly){const z=Math.max(m.getZoom(),15);setTimeout(()=>{const t=offsetCenter([b.lat,b.lng],z);m.flyTo(t,z,{duration:rm?0:.65,animate:!rm})},30)}
    sync();
    const e=markers.get('b'+id);const p=e&&e.mk.getElement();if(p&&p.firstElementChild)p.firstElementChild.classList.add('sel');
    saveLast();
  }
  m.on('click',()=>{closePanel();closeSugg();if(selId!=null)closeCard(true)});
  m.on('dragstart',()=>{moved=true;closePanel();const n=$('#mnote');if(n&&noteKind==='tiles')n.classList.add('min')});

  /* ---------- "men" nuqtasi ---------- */
  function setMe(l){
    if(me){m.removeLayer(me);me=null}if(acc){m.removeLayer(acc);acc=null}
    const p=l||S.loc;if(!p)return;
    acc=L.circle([p.lat,p.lng],{radius:Math.max(p.acc||90,45),color:'#4aa3ff',weight:1,opacity:.5,fillColor:'#4aa3ff',fillOpacity:.07,interactive:false,className:'mp-acc'}).addTo(m);
    me=L.marker([p.lat,p.lng],{icon:L.divIcon({className:'mp-ic',iconSize:[22,22],iconAnchor:[11,11],html:'<div class="mp-me"><i></i><b></b></div>'}),interactive:false,keyboard:false,zIndexOffset:-500}).addTo(m);
  }
  const locate=async fly=>{
    const f=$('#loc');if(f)f.classList.add('busy');
    const l=await MP.locate(p=>{if(dead)return;S.loc={lat:p.lat,lng:p.lng};setMe(p);const g=$('#loc');if(g)g.classList.add('on')});if(f)f.classList.remove('busy');if(dead)return;
    if(!l){if(fly)toast('Joylashuvga ruxsat bering (Telegram → sozlamalar)');return}
    S.loc={lat:l.lat,lng:l.lng};if(f)f.classList.add('on');setMe(l);
    if(fly){if(MP.inRegion(l))m.flyTo([l.lat,l.lng],Math.max(m.getZoom(),15),{duration:rm?0:.8,animate:!rm});else toast('Joylashuvingiz xizmat hududidan tashqarida')}
    try{rows=await fetchRows();if(!dead)sync()}catch(e){}
    return l;
  };
  $('#loc').onclick=()=>{haptic();locate(true)};
  $('#lst').onclick=()=>{haptic();S.filter='near';go('home')};

  /* ---------- ma'lumot ---------- */
  const fetchRows=async()=>{const p=new URLSearchParams();if(S.loc){p.set('lat',S.loc.lat);p.set('lng',S.loc.lng)}return api('/barbers?'+p)};
  const padTL=()=>[28,150],padBR=()=>[28,(selId!=null?250:120)+60];
  function fitList(){
    const l=vis();if(!l.length)return;
    if(l.length===1){m.flyTo(offsetCenter([l[0].lat,l[0].lng],16),16,{duration:rm?0:.6,animate:!rm});return}
    const pts=l.map(b=>[b.lat,b.lng]);if(S.loc)pts.push([S.loc.lat,S.loc.lng]);
    m.flyToBounds(L.latLngBounds(pts),{paddingTopLeft:padTL(),paddingBottomRight:[28,150],maxZoom:16,duration:rm?0:.7,animate:!rm});
  }
  async function loadRows(){
    const pl=$('#mload');if(pl){pl.hidden=false;pl.classList.remove('off')}
    try{
      rows=await fetchRows();if(dead)return;
      noteOff('rows');$('#mcnt').hidden=false;
      if(selId!=null&&!rows.some(b=>b.id===selId))selId=null;
      sync();
      if(!L0&&!moved){
        const pts=rows.slice(0,5).map(b=>[b.lat,b.lng]);if(S.loc)pts.push([S.loc.lat,S.loc.lng]);
        if(pts.length>1)m.fitBounds(pts,{paddingTopLeft:[40,150],paddingBottomRight:[40,170],maxZoom:15,animate:false});
        else if(pts.length)m.setView(pts[0],14,{animate:false});
      }
      setMe();
      if(selId!=null){const b=rows.find(x=>x.id===selId);if(b){showCard(b);sync()}}
    }catch(e){
      if(!dead)note({k:'rows',cls:'err',icon:'mp-cloud-off',title:"Barberlarni yuklab bo'lmadi",text:"Serverga ulanib bo'lmadi.",retry:true});
    }
    if(pl){pl.classList.add('off');setTimeout(()=>{pl.hidden=true},350)}
  }

  /* ---------- filtr chip'lari ---------- */
  const paintChips=()=>root.querySelectorAll('#mchips .chip').forEach(c=>c.classList.toggle('on',c.dataset.f===filt));
  $('#mchips').onclick=e=>{
    const c=e.target.closest('.chip');if(!c||c.dataset.f===filt)return;haptic();filt=c.dataset.f;paintChips();
    if(selId!=null&&!vis().some(b=>b.id===selId))closeCard(true);
    sync();fitList();saveLast();
  };

  /* ---------- qidiruv + tavsiyalar ---------- */
  function closeSugg(){const s=$('#msg');if(s)s.hidden=true}
  function sugg(){
    const box=$('#msg'),q=MP.norm(qv.trim());
    if(!q||document.activeElement!==mq){box.hidden=true;return}
    const list=vis().slice(0,5);
    box.innerHTML=list.length?list.map(b=>`<button type="button" class="mp-sg" data-id="${b.id}"><span class="mp-sg-a${b.promoted?' top':''}" ${ph(b)}>${initial(b)}</span><span class="mp-sg-t"><b>${esc(b.name)}</b><small>${esc(b.address||b.shop||'')}</small></span>${b.distance!=null?`<em>${dist(b.distance)}</em>`:''}</button>`).join(''):`<div class="mp-sg-empty">${icon('search',16)}<span>Hech narsa topilmadi</span></div>`;
    box.hidden=false;
  }
  $('#msg').addEventListener('pointerdown',e=>e.preventDefault());
  $('#msg').onclick=e=>{const b=e.target.closest('.mp-sg');if(!b)return;haptic();mq.blur();closeSugg();setSel(+b.dataset.id,true)};
  mq.oninput=()=>{
    qv=mq.value;$('#mclr').hidden=!qv;sync();sugg();
    clearTimeout(qTimer);qTimer=setTimeout(()=>{if(selId!=null&&!vis().some(b=>b.id===selId))closeCard(true);if(qv.trim()&&vis().length)fitList()},550);
  };
  mq.onfocus=()=>{closePanel();sugg()};
  mq.onblur=()=>setTimeout(()=>{closeSugg();if(!dead)paintEmpty()},120);
  mq.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();mq.blur();const l=vis();if(l.length===1)setSel(l[0].id,true);else fitList()}};
  $('#mclr').onclick=()=>{haptic();qv='';mq.value='';$('#mclr').hidden=true;sync();closeSugg();mq.focus()};

  /* ---------- uslub paneli ---------- */
  function closePanel(){const p=$('#mpn');if(!p||p.hidden)return;p.classList.remove('in');p.hidden=true;$('#mst').setAttribute('aria-expanded','false');$('#mveil').hidden=true;$('#mst').classList.remove('on');$('#mp').classList.remove('pn')}
  function openPanel(){closeSugg();const p=$('#mpn');p.hidden=false;void p.offsetWidth;p.classList.add('in');$('#mst').setAttribute('aria-expanded','true');$('#mveil').hidden=false;$('#mst').classList.add('on');$('#mp').classList.add('pn');paintStyle()}
  $('#mst').onclick=()=>{haptic();$('#mpn').hidden?openPanel():closePanel()};
  $('#mveil').onclick=closePanel;
  $('#mpn').onclick=e=>{
    const b=e.target.closest('.mp-st');if(!b)return;haptic();const st=b.dataset.st;
    noteOff('tiles');noteOff('roads');noteOff('zoom');
    useStyle(st,{persist:true});
    setTimeout(closePanel,180);
  };

  /* ---------- holatni eslab qolish (Detail'dan qaytganda xarita joyida turadi) ---------- */
  function saveLast(){if(dead)return;const c=m.getCenter();MP.last={c:[c.lat,c.lng],z:m.getZoom(),sel:selId,filt,q:qv,t:Date.now()}}
  m.on('moveend',saveLast);
  const onRs=()=>lift();window.addEventListener('resize',onRs);
  m.on('unload',()=>{dead=true;window.removeEventListener('resize',onRs);clearTimeout(hardReady);clearTimeout(mkTimer);clearTimeout(qTimer);clearTimeout(recT);clearTimeout(rzT);clearTimeout(noteT);clearTimeout(noteTtl);if(ro)ro.disconnect();try{tg&&tg.offEvent&&tg.offEvent('viewportChanged',fit)}catch(e){}if(tiles)tiles.stop();if(vec)vec.stop()});

  /* ---------- ishga tushirish ---------- */
  if(qv){mq.value=qv;$('#mclr').hidden=false}
  paintChips();
  useStyle(cur);
  if(S.loc)setMe();
  await loadRows();
  if(dead)return;
  if(!S.loc)locate(false).then(l=>{if(l&&!dead&&S.mapObj===m&&!moved&&selId==null&&MP.inRegion(l))m.flyTo([l.lat,l.lng],14,{duration:rm?0:.8,animate:!rm})});
}
