(()=>{const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const toast=(m)=>{const t=$("#toast");t.textContent=m;t.classList.add("on");clearTimeout(t._t);t._t=setTimeout(()=>t.classList.remove("on"),2200)};
const post=(u,d)=>fetch(u,{method:"POST",headers:{"content-type":"application/x-www-form-urlencoded","x-requested-with":"fetch"},body:new URLSearchParams(d)}).then(r=>r.json().catch(()=>({})));
const setB=(sel,n)=>$$(sel).forEach(b=>{b.textContent=n>99?"99+":n;b.classList.toggle("hidden",!n)});
const badge=(n)=>{setB("[data-cartc]",n);try{sessionStorage.setItem("im_cart",n)}catch{}};
try{const n=+sessionStorage.getItem("im_cart");if(n)setB("[data-cartc]",n)}catch{}
if(!/^\/(admin|seller)/.test(location.pathname))fetch("/api/me",{credentials:"same-origin"}).then(r=>r.json()).then(r=>{badge(r.cart);setB("[data-favc]",r.fav)}).catch(()=>{});
const stp=(id,q)=>$$(`[data-stp="${id}"]`).forEach(s=>{const add=s.parentElement.querySelector(".add");s.hidden=q<1;if(add)add.hidden=q>0;s.querySelector("b").textContent=q;s.dataset.q=q});
if($("[data-stp]"))fetch("/api/cart",{cache:"no-store"}).then(r=>r.json()).then(r=>{for(const[k,v]of Object.entries(r.items||{}))stp(k,v)}).catch(()=>{});
document.addEventListener("click",async(ev)=>{
 const cs=ev.target.closest("[data-cs]");if(cs){const box=cs.closest("[data-stp]"),id=box.dataset.stp,cur=+box.dataset.q||1,nq=cur+ +cs.dataset.cs;if(nq>+box.dataset.max){toast("Omborda faqat "+box.dataset.max+" dona bor");return}box.classList.add("busy");const r=await post("/cart/set",{id,qty:Math.max(0,nq)});box.classList.remove("busy");if(r.ok){badge(r.count);stp(id,r.qty)}else{toast(r.error||"Xatolik");if(r.qty)stp(id,r.qty)}return}
 const a=ev.target.closest("[data-add]");if(a){a.disabled=true;const r=await post("/cart/add",{id:a.dataset.add,qty:a.dataset.qty||1});a.disabled=false;if(r.ok){badge(r.count);a.classList.add("added");setTimeout(()=>a.classList.remove("added"),600);if(r.qty&&a.closest(".pc"))stp(a.dataset.add,r.qty);else toast("Savatga qo'shildi")}else toast(r.error||"Xatolik");return}
 const f=ev.target.closest("[data-fav]");if(f){const r=await post("/wishlist/toggle",{id:f.dataset.fav});if(r.login){location.href="/login?next="+encodeURIComponent(location.pathname);return}if(r.ok){f.classList.toggle("on",r.on);toast(r.on?"Sevimlilarga qo'shildi":"Sevimlilardan olindi")}return}
 const q=ev.target.closest("[data-qty-step]");if(q){const i=q.parentElement.querySelector("input");const n=Math.max(1,Math.min(+i.max||99,(+i.value||1)+ +q.dataset.qtyStep));i.value=n;const f=q.closest("form[data-auto]");if(f)f.requestSubmit();const buy=$("[data-add][data-qty]");if(buy)buy.dataset.qty=n;return}
 const t=ev.target.closest("[data-thumb]");if(t){const sl=$("#slides");if(sl)sl.scrollTo({left:(+t.dataset.thumb)*sl.clientWidth,behavior:matchMedia("(prefers-reduced-motion:reduce)").matches?"auto":"smooth"})}
 const c=ev.target.closest("[data-confirm]");if(c&&!confirm(c.dataset.confirm))ev.preventDefault();
});
const l=$("#lang");if(l)l.addEventListener("change",()=>{document.cookie="lang="+l.value+";path=/;max-age=31536000;samesite=lax";location.reload()});
// search suggestions (history, popular, categories, product previews)
const q=$("#q"),sug=$("#sug");if(q&&sug){let tm,idx=-1;const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
 const som=n=>String(n).replace(/\B(?=(\d{3})+(?!\d))/g," ")+" so'm";
 const hide=()=>sug.classList.remove("on");
 const hl=(t,v)=>{const i=t.toLowerCase().indexOf(v.toLowerCase());return i<0?esc(t):esc(t.slice(0,i))+"<mark>"+esc(t.slice(i,i+v.length))+"</mark>"+esc(t.slice(i+v.length))};
 const chips=(a)=>a.map(x=>`<a class="chip" href="/search?q=${encodeURIComponent(x)}">${esc(x)}</a>`).join("");
 const render=(r,v)=>{let h="";
  if(r.history&&r.history.length)h+=`<div class="sg-h">Oxirgi qidiruvlar</div><div class="sg-c">${chips(r.history)}</div>`;
  if(r.popular&&r.popular.length)h+=`<div class="sg-h">Ommabop so'rovlar</div><div class="sg-c">${chips(r.popular)}</div>`;
  if(!v&&r.categories&&r.categories.length)h+=`<div class="sg-h">Kategoriyalar</div><div class="sg-c">${r.categories.map(k=>`<a class="chip alt" href="/catalog/${esc(k.slug)}">${esc(k.name_uz)}</a>`).join("")}</div>`;
  if(v&&r.categories&&r.categories.length)h+=`<div class="sg-h">Kategoriyalar</div>`+r.categories.map(k=>`<a class="sg-r" href="/catalog/${esc(k.slug)}"><span class="sg-i">▦</span><span>${hl(k.name_uz,v)}</span><small>kategoriya</small></a>`).join("");
  if(v&&r.products&&r.products.length)h+=`<div class="sg-h">Mahsulotlar</div>`+r.products.map(p=>`<a class="sg-r" href="/product/${esc(p.slug)}"><img src="${esc(p.image||"/img/ph/x.svg")}" alt="" width="44" height="44" loading="lazy"><span class="sg-t">${hl(p.title,v)}</span><b>${som(p.price)}</b></a>`).join("");
  if(v)h+=`<a class="sg-all" href="/search?q=${encodeURIComponent(v)}">«${esc(v)}» bo'yicha barcha natijalar →</a>`;
  if(v&&!(r.products&&r.products.length)&&!(r.categories&&r.categories.length))h=`<div class="sg-h">Hech narsa topilmadi</div>`+h;
  return h};
 const show=async v=>{try{const r=await(await fetch("/search/suggest?q="+encodeURIComponent(v))).json();const h=render(r,v);if(!h)return hide();sug.innerHTML=h;sug.classList.add("on");idx=-1}catch{hide()}};
 q.addEventListener("input",()=>{clearTimeout(tm);const v=q.value.trim();if(v.length<2){tm=setTimeout(()=>show(""),120);return}tm=setTimeout(()=>show(v),160)});
 q.addEventListener("focus",()=>{const v=q.value.trim();show(v.length>=2?v:"")});
 q.addEventListener("keydown",e=>{const it=$$("a",sug);if(!it.length)return;if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();idx=(idx+(e.key==="ArrowDown"?1:-1)+it.length)%it.length;it.forEach((x,i)=>x.classList.toggle("act",i===idx))}else if(e.key==="Enter"&&idx>=0){e.preventDefault();location.href=it[idx].href}else if(e.key==="Escape")hide()});
 document.addEventListener("click",e=>{if(!e.target.closest(".search"))hide()})}
$$(".tw table").forEach(t=>{const hd=[...t.querySelectorAll("tr")].find(r=>r.querySelector("th"));if(!hd)return;const L=[...hd.children].filter(x=>/^T[DH]$/.test(x.tagName)).map(x=>x.textContent.trim());t.querySelectorAll("tr").forEach(r=>{if(r===hd)return;[...r.children].filter(x=>/^T[DH]$/.test(x.tagName)).forEach((c,i)=>{if(c.tagName==="TD"&&L[i])c.setAttribute("data-label",L[i])})})});
{const bb=$(".buybar"),mb=$(".buy [data-add]");if(bb&&mb&&"IntersectionObserver"in window){new IntersectionObserver(e=>{const r=e[0];bb.classList.toggle("on",!r.isIntersecting&&r.boundingClientRect.top<0)}).observe(mb)}else if(bb)bb.classList.add("on")}
$$("details.pnav").forEach(d=>{if(innerWidth>=960)d.open=true});
const fp=$("details.fp");if(fp){const mob=()=>matchMedia("(max-width:959px)").matches;if(mob())fp.removeAttribute("open");const sync=()=>document.documentElement.classList.toggle("lbo",fp.open&&mob());fp.addEventListener("toggle",sync);fp.addEventListener("click",e=>{if(e.target===fp&&mob())fp.removeAttribute("open");if(e.target.closest(".fcl"))fp.removeAttribute("open")});document.addEventListener("keydown",e=>{if(e.key==="Escape"&&fp.open&&mob())fp.removeAttribute("open")});addEventListener("pageshow",()=>document.documentElement.classList.remove("lbo"))};$$("form.fbody").forEach(f=>f.addEventListener("submit",()=>{[...f.elements].forEach(el=>{if((el.tagName==="INPUT"||el.tagName==="SELECT")&&el.type!=="checkbox"&&el.type!=="hidden"&&!el.value)el.disabled=true})}))
// region -> district helper & live checkout quote
$$("[data-region]").forEach(s=>s.addEventListener("change",()=>{const u=new URL(location.href);u.searchParams.set("region",s.value);location.href=u}));

// perceived speed: prefetch on hover/touch + progress bar on navigation
const pf=new Set();const canPf=a=>a&&a.origin===location.origin&&!a.hash&&!/^\/(admin|seller|logout|api|pay|cart|checkout|account|login|register)/.test(a.pathname)&&a.target!=="_blank"&&!a.hasAttribute("download");
const doPf=a=>{if(!canPf(a)||pf.has(a.href))return;pf.add(a.href);const l=document.createElement("link");l.rel="prefetch";l.href=a.href;l.as="document";document.head.appendChild(l)};
let ht;document.addEventListener("mouseover",e=>{const a=e.target.closest("a");if(!a)return;clearTimeout(ht);ht=setTimeout(()=>doPf(a),60)},{passive:true});
document.addEventListener("touchstart",e=>doPf(e.target.closest("a")),{passive:true});
document.addEventListener("click",e=>{const a=e.target.closest("a");if(a&&a.origin===location.origin&&!e.defaultPrevented&&!e.metaKey&&!e.ctrlKey&&a.target!=="_blank"&&!a.hash)document.documentElement.classList.add("nav")});
addEventListener("pageshow",()=>document.documentElement.classList.remove("nav"));

// heroAuto: gentle autoplay of the banner carousel on small screens
const hero=$("#hero");if(hero&&hero.children.length>1&&matchMedia("(max-width:959px)").matches){const d=document.createElement("div");d.className="hdots";d.setAttribute("aria-hidden","true");[...hero.children].forEach(()=>d.appendChild(document.createElement("i")));hero.after(d);const upd=()=>{const w=hero.children[0].getBoundingClientRect().width+12;const k=Math.min(hero.children.length-1,Math.round(hero.scrollLeft/w));[...d.children].forEach((x,i)=>x.classList.toggle("on",i===k))};hero.addEventListener("scroll",()=>requestAnimationFrame(upd),{passive:true});upd()}
const hero2=hero;if(hero&&hero.children.length>1&&matchMedia("(max-width:959px)").matches&&!matchMedia("(prefers-reduced-motion:reduce)").matches){let i=0,t;const go=()=>{i=(i+1)%hero.children.length;hero.scrollTo({left:hero.children[i].offsetLeft-hero.offsetLeft-16,behavior:"smooth"})};const start=()=>{clearInterval(t);t=setInterval(go,5000)};start();hero.addEventListener("touchstart",()=>clearInterval(t),{passive:true});hero.addEventListener("touchend",()=>setTimeout(start,8000),{passive:true})}

// live order status: reload the page when the status changes (checks every 20s while the tab is visible)
const po=$("[data-poll]");if(po){const cur=po.getAttribute("data-status");const tick=()=>{if(document.hidden)return;fetch(po.getAttribute("data-poll"),{cache:"no-store"}).then(r=>r.json()).then(r=>{if(r.status&&r.status!==cur)location.reload()}).catch(()=>{})};setInterval(tick,20000);document.addEventListener("visibilitychange",()=>{if(!document.hidden)tick()})}

document.addEventListener("click",e=>{const b=e.target.closest("[data-share]");if(!b)return;const d={title:b.dataset.share,url:location.href.split("#")[0]};if(navigator.share){navigator.share(d).catch(()=>{})}else{(navigator.clipboard?navigator.clipboard.writeText(d.url):Promise.reject()).then(()=>toast("Havola nusxalandi")).catch(()=>{location.href="https://t.me/share/url?url="+encodeURIComponent(d.url)+"&text="+encodeURIComponent(d.title)})}});

// seller image pipeline: resize to <=1200px, white background, WebP/JPEG, under the server limit
$$("input[type=file][data-img]").forEach(inp=>{const prev=inp.parentElement.querySelector("[data-prev]");const max=+inp.dataset.max||1200,cap=+inp.dataset.img||1;
 const blob=(cv,t,q)=>new Promise(r=>cv.toBlob(r,t,q));
 const conv=async f=>{if(!/^image\/(jpeg|png|webp)$/.test(f.type))return f;let bm;try{bm=await createImageBitmap(f,{imageOrientation:"from-image"})}catch{return f}
  const k=Math.min(1,max/Math.max(bm.width,bm.height));const w=Math.round(bm.width*k),h=Math.round(bm.height*k);const cv=document.createElement("canvas");cv.width=w;cv.height=h;const x=cv.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,w,h);x.drawImage(bm,0,0,w,h);if(bm.close)bm.close();
  let q=.86,b=await blob(cv,"image/webp",q);if(!b||b.type!=="image/webp")b=await blob(cv,"image/jpeg",q);
  while(b&&b.size>650000&&q>.4){q-=.12;b=await blob(cv,b.type,q)}
  if(!b||(b.size>=f.size&&f.size<=650000))return f;return new File([b],f.name.replace(/\.\w+$/,"")+(b.type==="image/webp"?".webp":".jpg"),{type:b.type})};
 inp.addEventListener("change",async()=>{const fs=[...inp.files].slice(0,cap);if(!fs.length){if(prev)prev.innerHTML="";return}
  inp.disabled=true;if(prev)prev.textContent="Rasmlar tayyorlanmoqda…";
  try{const out=await Promise.all(fs.map(conv));const dt=new DataTransfer();out.forEach(f=>dt.items.add(f));inp.files=dt.files;
   if(prev){prev.innerHTML="";out.forEach(f=>{const i=document.createElement("img");i.alt="";i.src=URL.createObjectURL(f);i.title=f.name+" · "+Math.round(f.size/1024)+" KB";prev.appendChild(i)})}}
  catch{if(prev)prev.textContent=""}finally{inp.disabled=false}})});

// product gallery: swipe (scroll-snap) + dots + thumbs sync + fullscreen lightbox
{const sl=$("#slides");if(sl){const imgs=$$("img",sl),dots=$$(".gdots i"),th=$$("[data-thumb]");let cur=0;imgs.forEach(im=>{const f=()=>{if(im.naturalWidth&&im.naturalWidth/im.naturalHeight>1.2)im.classList.add("wide")};if(im.complete)f();else im.addEventListener("load",f,{once:true})});
 const idx=()=>Math.max(0,Math.min(imgs.length-1,Math.round(sl.scrollLeft/Math.max(1,sl.clientWidth))));
 const sync=i=>{if(i===cur)return;cur=i;dots.forEach((d,n)=>d.classList.toggle("on",n===i));th.forEach((t,n)=>t.classList.toggle("on",n===i))};
 let st;sl.addEventListener("scroll",()=>{clearTimeout(st);st=setTimeout(()=>sync(idx()),40)},{passive:true});
 let lb,lbs,lbn,last;
 const lbIdx=()=>Math.max(0,Math.min(imgs.length-1,Math.round(lbs.scrollLeft/Math.max(1,lbs.clientWidth))));
 const open=i=>{last=document.activeElement;if(!lb){lb=document.createElement("div");lb.className="lb";lb.setAttribute("role","dialog");lb.setAttribute("aria-modal","true");lb.setAttribute("aria-label","Rasmlar");
  lb.innerHTML='<button type="button" class="lbx" aria-label="Yopish">&times;</button><div class="lbs"></div><div class="lbn" aria-live="polite"></div>'+(imgs.length>1?'<button type="button" class="lbp" aria-label="Oldingi">&#8249;</button><button type="button" class="lbq" aria-label="Keyingi">&#8250;</button>':"");
  lbs=lb.querySelector(".lbs");lbn=lb.querySelector(".lbn");imgs.forEach(im=>{const x=document.createElement("img");x.src=im.currentSrc||im.src;x.alt=im.alt;lbs.appendChild(x)});
  lbs.addEventListener("scroll",()=>{lbn.textContent=imgs.length>1?(lbIdx()+1)+" / "+imgs.length:""},{passive:true});
  lb.addEventListener("click",e=>{if(e.target.closest(".lbx")||e.target===lb||e.target===lbs)close();else if(e.target.closest(".lbp"))lbs.scrollBy({left:-lbs.clientWidth,behavior:"smooth"});else if(e.target.closest(".lbq"))lbs.scrollBy({left:lbs.clientWidth,behavior:"smooth"})});
  document.body.appendChild(lb)}
  lb.classList.add("on");document.documentElement.classList.add("lbo");lbs.scrollLeft=i*lbs.clientWidth;lbn.textContent=imgs.length>1?(i+1)+" / "+imgs.length:"";lb.querySelector(".lbx").focus()};
 const close=()=>{if(!lb||!lb.classList.contains("on"))return;lb.classList.remove("on");document.documentElement.classList.remove("lbo");const i=lbIdx();sl.scrollLeft=i*sl.clientWidth;sync(i);if(last&&last.focus)last.focus()};
 document.addEventListener("keydown",e=>{if(!lb||!lb.classList.contains("on"))return;if(e.key==="Escape")close();else if(e.key==="ArrowRight")lbs.scrollBy({left:lbs.clientWidth,behavior:"smooth"});else if(e.key==="ArrowLeft")lbs.scrollBy({left:-lbs.clientWidth,behavior:"smooth"});else if(e.key==="Tab"){const f=[...lb.querySelectorAll("button")];if(!f.length)return;const a=document.activeElement;if(e.shiftKey&&a===f[0]){e.preventDefault();f[f.length-1].focus()}else if(!e.shiftKey&&a===f[f.length-1]){e.preventDefault();f[0].focus()}}});
 sl.addEventListener("click",e=>{if(e.target.closest("img"))open(idx())});
 const zb=$("[data-zoom]");if(zb)zb.addEventListener("click",()=>open(idx()))}}

// Telegram Mini App integration: only when opened inside Telegram (the site works the same in any browser)
(()=>{const inTg=/tgWebApp(Data|Version|Platform)/.test(location.hash+location.search)||!!window.TelegramWebviewProxy||(()=>{try{return sessionStorage.getItem("im_tg")==="1"}catch{return false}})();if(!inTg)return;
 try{sessionStorage.setItem("im_tg","1")}catch{}
 const s=document.createElement("script");s.src="https://telegram.org/js/telegram-web-app.js";s.async=true;
 s.onload=()=>{const W=window.Telegram&&window.Telegram.WebApp;if(!W)return;document.documentElement.classList.add("tg");
  try{W.ready();W.expand();if(W.setHeaderColor)W.setHeaderColor("#ffffff");if(W.setBackgroundColor)W.setBackgroundColor("#F5F5FA");if(W.setBottomBarColor)W.setBottomBarColor("#ffffff")}catch{}
  try{const B=W.BackButton;if(B){const home=location.pathname==="/";const h=()=>history.back();if(!home){B.show();B.onClick(h)}else B.hide()}}catch{}};
 document.head.appendChild(s)})();

// phones: shorter search placeholder (never clipped mid-word) + dates never break at the hyphen
(()=>{if(innerWidth<480&&document.documentElement.lang==="uz")$$(".search input[name=q]").forEach(i=>{i.placeholder="Mahsulot qidiring"});
 const re=/\b\d{4}-\d{2}-\d{2}(?: \d{2}:\d{2}(?::\d{2})?)?\b/;const main=$("main");if(!main)return;
 const w=document.createTreeWalker(main,NodeFilter.SHOW_TEXT,{acceptNode:n=>n.parentElement&&!n.parentElement.closest("script,style,textarea,input,select,pre,code,.nw")&&re.test(n.nodeValue)?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_REJECT});
 const list=[];let n;while(n=w.nextNode())list.push(n);
 list.forEach(t=>{const m=re.exec(t.nodeValue);if(!m)return;const after=t.splitText(m.index);after.splitText(m[0].length);const s=document.createElement("span");s.className="nw";s.textContent=after.nodeValue;after.replaceWith(s)})})();
})();