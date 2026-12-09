(()=>{const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const toast=(m)=>{const t=$("#toast");t.textContent=m;t.classList.add("on");clearTimeout(t._t);t._t=setTimeout(()=>t.classList.remove("on"),2200)};
const post=(u,d)=>fetch(u,{method:"POST",headers:{"content-type":"application/x-www-form-urlencoded","x-requested-with":"fetch"},body:new URLSearchParams(d)}).then(r=>r.json().catch(()=>({})));
const setB=(sel,n)=>$$(sel).forEach(b=>{b.textContent=n>99?"99+":n;b.classList.toggle("hidden",!n)});
const badge=(n)=>{setB("[data-cartc]",n);try{sessionStorage.setItem("im_cart",n)}catch{}};
try{const n=+sessionStorage.getItem("im_cart");if(n)setB("[data-cartc]",n)}catch{}
if(!/^\/(admin|seller)/.test(location.pathname))fetch("/api/me",{credentials:"same-origin"}).then(r=>r.json()).then(r=>{badge(r.cart);setB("[data-favc]",r.fav)}).catch(()=>{});
document.addEventListener("click",async(ev)=>{
 const a=ev.target.closest("[data-add]");if(a){a.disabled=true;const r=await post("/cart/add",{id:a.dataset.add,qty:a.dataset.qty||1});a.disabled=false;if(r.ok){badge(r.count);a.classList.add("added");setTimeout(()=>a.classList.remove("added"),600);toast("Savatga qo'shildi")}else toast(r.error||"Xatolik");return}
 const f=ev.target.closest("[data-fav]");if(f){const r=await post("/wishlist/toggle",{id:f.dataset.fav});if(r.login){location.href="/login?next="+encodeURIComponent(location.pathname);return}if(r.ok){f.classList.toggle("on",r.on);toast(r.on?"Sevimlilarga qo'shildi":"Sevimlilardan olindi")}return}
 const q=ev.target.closest("[data-qty-step]");if(q){const i=q.parentElement.querySelector("input");const n=Math.max(1,Math.min(+i.max||99,(+i.value||1)+ +q.dataset.qtyStep));i.value=n;const f=q.closest("form[data-auto]");if(f)f.requestSubmit();const buy=$("[data-add][data-qty]");if(buy)buy.dataset.qty=n;return}
 const t=ev.target.closest("[data-thumb]");if(t){$("#mainImg").src=t.dataset.thumb;$$("[data-thumb]").forEach(x=>x.classList.toggle("on",x===t))}
 const c=ev.target.closest("[data-confirm]");if(c&&!confirm(c.dataset.confirm))ev.preventDefault();
});
const l=$("#lang");if(l)l.addEventListener("change",()=>{document.cookie="lang="+l.value+";path=/;max-age=31536000;samesite=lax";location.reload()});
// search suggestions
const q=$("#q"),sug=$("#sug");if(q&&sug){let tm,idx=-1;const esc=s=>s.replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
 const hide=()=>sug.classList.remove("on");
 q.addEventListener("input",()=>{clearTimeout(tm);const v=q.value.trim();if(v.length<2)return hide();tm=setTimeout(async()=>{try{const r=await(await fetch("/search/suggest?q="+encodeURIComponent(v))).json();if(!r.items.length&&!r.history.length)return hide();
  sug.innerHTML=r.history.map(x=>`<a href="/search?q=${encodeURIComponent(x)}"><small>🕘</small>${esc(x)}</a>`).join("")+r.items.map(x=>`<a href="${x.href}"><span>${esc(x.label)}</span><small>${esc(x.kind)}</small></a>`).join("");sug.classList.add("on");idx=-1}catch{hide()}},180)});
 q.addEventListener("focus",async()=>{if(q.value.trim().length<2){try{const r=await(await fetch("/search/suggest?q=")).json();if(r.history.length){sug.innerHTML="<a style='pointer-events:none'><small>Oxirgi qidiruvlar</small></a>"+r.history.map(x=>`<a href="/search?q=${encodeURIComponent(x)}">${esc(x)}</a>`).join("");sug.classList.add("on")}}catch{}}});
 q.addEventListener("keydown",e=>{const it=$$("a",sug);if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();idx=(idx+(e.key==="ArrowDown"?1:-1)+it.length)%it.length;it.forEach((x,i)=>x.classList.toggle("act",i===idx))}else if(e.key==="Enter"&&idx>=0){e.preventDefault();location.href=it[idx].href}else if(e.key==="Escape")hide()});
 document.addEventListener("click",e=>{if(!e.target.closest(".search"))hide()})}
const fp=$("details.fp");if(fp&&innerWidth<960)fp.removeAttribute("open");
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
const hero=$("#hero");if(hero&&hero.children.length>1&&matchMedia("(max-width:959px)").matches&&!matchMedia("(prefers-reduced-motion:reduce)").matches){let i=0,t;const go=()=>{i=(i+1)%hero.children.length;hero.scrollTo({left:hero.children[i].offsetLeft-hero.offsetLeft-16,behavior:"smooth"})};const start=()=>{clearInterval(t);t=setInterval(go,5000)};start();hero.addEventListener("touchstart",()=>clearInterval(t),{passive:true});hero.addEventListener("touchend",()=>setTimeout(start,8000),{passive:true})}

// live order status: reload the page when the status changes (checks every 20s while the tab is visible)
const po=$("[data-poll]");if(po){const cur=po.getAttribute("data-status");const tick=()=>{if(document.hidden)return;fetch(po.getAttribute("data-poll"),{cache:"no-store"}).then(r=>r.json()).then(r=>{if(r.status&&r.status!==cur)location.reload()}).catch(()=>{})};setInterval(tick,20000);document.addEventListener("visibilitychange",()=>{if(!document.hidden)tick()})}

document.addEventListener("click",e=>{const b=e.target.closest("[data-share]");if(!b)return;const d={title:b.dataset.share,url:location.href.split("#")[0]};if(navigator.share){navigator.share(d).catch(()=>{})}else{(navigator.clipboard?navigator.clipboard.writeText(d.url):Promise.reject()).then(()=>toast("Havola nusxalandi")).catch(()=>{location.href="https://t.me/share/url?url="+encodeURIComponent(d.url)+"&text="+encodeURIComponent(d.title)})}});
})();