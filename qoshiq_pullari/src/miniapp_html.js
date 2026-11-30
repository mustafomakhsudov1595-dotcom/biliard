// Mini App sahifasi (bitta fayl, tashqi kutubxonasiz; faqat Telegram'ning rasmiy skripti).
// Diqqat: bu yerda backtick (`) va ${ ishlatilmaydi — String.raw ichida.
export const APP_HTML = String.raw`<!doctype html>
<html lang="uz"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Admin panel</title>
<script src="https://telegram.org/js/telegram-web-app.js"></script>
<style>
:root{--bg:var(--tg-theme-bg-color,#fff);--fg:var(--tg-theme-text-color,#111);--hint:var(--tg-theme-hint-color,#7d8590);--card:var(--tg-theme-secondary-bg-color,#f2f3f5);
--accent:var(--tg-theme-button-color,#2481cc);--accent-fg:var(--tg-theme-button-text-color,#fff);--ok:#1f9d55;--bad:#d64545;--line:rgba(127,127,127,.18)}
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
body{margin:0;background:var(--bg);color:var(--fg);font:15px/1.35 -apple-system,system-ui,"Segoe UI",Roboto,sans-serif;padding-bottom:env(safe-area-inset-bottom)}
header{position:sticky;top:0;z-index:5;background:var(--bg);border-bottom:1px solid var(--line);padding:10px 16px 0}
.tabs{display:flex;gap:6px}.tab{flex:1;border:0;background:none;color:var(--hint);font:inherit;font-weight:600;padding:10px 4px;border-bottom:2px solid transparent}
.tab.on{color:var(--accent);border-color:var(--accent)}
main{padding:14px 16px 28px;max-width:720px;margin:0 auto}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.card{background:var(--card);border-radius:14px;padding:12px 14px}
.card small{display:block;color:var(--hint);font-size:12px;margin-bottom:2px}.card b{font-size:20px}
.wide{grid-column:1/-1}
h3{margin:20px 2px 8px;font-size:13px;color:var(--hint);text-transform:uppercase;letter-spacing:.04em}
.bar{height:8px;border-radius:6px;background:var(--bad);overflow:hidden;margin-top:8px}.bar i{display:block;height:100%;background:var(--ok)}
.row{display:flex;align-items:center;gap:12px;padding:11px 4px;border-bottom:1px solid var(--line);cursor:pointer}
.row:active{background:var(--card)}
.av{flex:none;width:42px;height:42px;border-radius:50%;background:var(--accent);color:var(--accent-fg);display:grid;place-items:center;font-weight:700}
.mid{flex:1;min-width:0}.nm{font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sub{color:var(--hint);font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.rt{text-align:right;flex:none;font-size:14px}.ok{color:var(--ok);font-weight:700}.no{color:var(--bad);font-weight:700}
.tools{display:flex;flex-direction:column;gap:8px;margin-bottom:6px}
input[type=search]{width:100%;border:1px solid var(--line);background:var(--card);color:var(--fg);border-radius:12px;padding:11px 14px;font:inherit;outline:none}
.chips{display:flex;gap:6px;overflow-x:auto;padding-bottom:2px}.chip{flex:none;border:1px solid var(--line);background:none;color:var(--fg);border-radius:999px;padding:6px 12px;font:inherit;font-size:13px}
.chip.on{background:var(--accent);color:var(--accent-fg);border-color:var(--accent)}
.more{display:block;width:100%;margin:14px 0;border:0;border-radius:12px;background:var(--card);color:var(--accent);padding:12px;font:inherit;font-weight:600}
.msg{text-align:center;color:var(--hint);padding:36px 12px}
.tag{font-size:11px;border-radius:6px;padding:1px 6px;margin-left:6px;background:var(--line);color:var(--hint);font-weight:500}
</style></head><body>
<header><div class="tabs"><button class="tab on" data-t="stats">📊 Statistika</button><button class="tab" data-t="users">👥 Foydalanuvchilar</button></div></header>
<main><div id="stats"></div><div id="users" hidden></div></main>
<script>
var tg = window.Telegram && Telegram.WebApp;
if (tg) { tg.ready(); tg.expand(); }
var INIT = tg ? tg.initData : '';
function $(id){return document.getElementById(id)}
function el(tag, cls, text){var e=document.createElement(tag); if(cls) e.className=cls; if(text!==undefined) e.textContent=text; return e}
function num(n){return String(Math.trunc(n||0)).replace(/\B(?=(\d{3})+(?!\d))/g,' ')}
function pct(a,b){return a+b>0 ? Math.round(a*100/(a+b)) : 0}
function api(path){
  return fetch(path,{headers:{'x-init-data':INIT}}).then(function(r){
    if(r.status===401||r.status===403) throw new Error(r.status===403 ? 'Bu bo\'lim faqat adminlar uchun.' : 'Kirish tasdiqlanmadi. Mini ilovani bot ichidan oching.');
    return r.json();
  }).then(function(j){ if(!j.ok) throw new Error('Server xatosi, qayta urinib ko\'ring.'); return j; });
}
function fail(box,e){box.textContent=''; box.appendChild(el('div','msg',e.message||'Xatolik'))}

// ---- Statistika ----
function card(label,val,cls){var c=el('div','card'+(cls?' '+cls:'')); c.appendChild(el('small','',label)); c.appendChild(el('b','',val)); return c}
function profile(u){
  if(u.username){ var l='https://t.me/'+u.username; tg&&tg.openTelegramLink ? tg.openTelegramLink(l) : window.open(l,'_blank'); return; }
  var link='tg://user?id='+u.id; window.location.href=link;
}
function userRow(u){
  var shown = u.name || (u.username ? '@'+u.username : 'ID '+u.id);
  var r=el('div','row'); var av=el('div','av',(shown.replace(/^@/,'')[0]||'?').toUpperCase());
  var mid=el('div','mid'); var nm=el('div','nm',shown); if(!u.active){nm.appendChild(el('span','tag','nofaol'))} if(u.withdrawal){nm.appendChild(el('span','tag','yechish so\'rovi'))}
  mid.appendChild(nm);
  mid.appendChild(el('div','sub',(u.username ? '@'+u.username : 'username yo\'q') + ' · ID ' + u.id));
  mid.appendChild(el('div','sub',num(u.balance)+' so\'m · '+u.refs+' taklif · '+pct(u.correct,u.wrong)+'%'));
  var rt=el('div','rt'); rt.appendChild(el('div','ok','✅ '+num(u.correct))); rt.appendChild(el('div','no','❌ '+num(u.wrong)));
  r.appendChild(av); r.appendChild(mid); r.appendChild(rt); r.onclick=function(){profile(u)};
  return r;
}
function loadStats(){
  var box=$('stats'); box.textContent=''; box.appendChild(el('div','msg','Yuklanmoqda…'));
  api('/api/admin/stats').then(function(s){
    box.textContent='';
    var g=el('div','grid');
    g.appendChild(card('Jami foydalanuvchi',num(s.users.total))); g.appendChild(card('Faol',num(s.users.active)));
    g.appendChild(card('Bugun qo\'shildi',num(s.users.today))); g.appendChild(card('Bu hafta',num(s.users.week)));
    g.appendChild(card('Bu oy',num(s.users.month))); g.appendChild(card('O\'ynaganlar',num(s.users.players)));
    var a=card('Javoblar',num(s.answers.total),'wide'); var line=el('div','sub','✅ '+num(s.answers.correct)+'   ❌ '+num(s.answers.wrong)+'   ('+pct(s.answers.correct,s.answers.wrong)+'% to\'g\'ri)'); a.appendChild(line);
    var bar=el('div','bar'); var i=el('i'); i.style.width=pct(s.answers.correct,s.answers.wrong)+'%'; bar.appendChild(i); a.appendChild(bar); g.appendChild(a);
    g.appendChild(card('Jami balans',num(s.balance_total)+' so\'m','wide'));
    g.appendChild(card('Takliflar',num(s.refs_total))); g.appendChild(card('Savollar',num(s.questions)));
    g.appendChild(card('Pul yechish so\'rovlari',num(s.withdrawals_pending),'wide'));
    box.appendChild(g);
    box.appendChild(el('h3','','🏆 Eng yaxshi 10 ta'));
    s.top.forEach(function(t){box.appendChild(userRow({id:t.id,username:t.username,name:t.name,balance:0,refs:0,correct:t.correct,wrong:t.wrong,active:true,withdrawal:false}))});
  }).catch(function(e){fail(box,e)});
}

// ---- Foydalanuvchilar ----
var S={q:'',sort:'correct',offset:0,total:0,busy:false,built:false,timer:null};
var SORTS=[['correct','To\'g\'ri'],['wrong','Noto\'g\'ri'],['answers','Javoblar'],['balance','Balans'],['refs','Takliflar'],['new','Yangi']];
function buildUsers(){
  if(S.built) return; S.built=true; var box=$('users');
  var tools=el('div','tools'); var inp=el('input'); inp.type='search'; inp.placeholder='Ism, @username yoki ID bo\'yicha qidirish'; inp.autocomplete='off';
  inp.oninput=function(){clearTimeout(S.timer); S.timer=setTimeout(function(){S.q=inp.value; reload()},300)};
  var chips=el('div','chips');
  SORTS.forEach(function(x){var c=el('button','chip'+(x[0]===S.sort?' on':''),x[1]); c.onclick=function(){S.sort=x[0]; [].forEach.call(chips.children,function(k){k.classList.remove('on')}); c.classList.add('on'); reload()}; chips.appendChild(c)});
  tools.appendChild(inp); tools.appendChild(chips);
  var info=el('div','sub'); info.id='uinfo'; info.style.margin='4px 2px 4px';
  var list=el('div'); list.id='ulist'; var more=el('button','more','Yana yuklash'); more.id='umore'; more.hidden=true; more.onclick=function(){load(false)};
  box.appendChild(tools); box.appendChild(info); box.appendChild(list); box.appendChild(more);
  reload();
}
function reload(){S.offset=0; $('ulist').textContent=''; load(true)}
function load(first){
  if(S.busy) return; S.busy=true; var list=$('ulist'), more=$('umore');
  if(first) list.appendChild(el('div','msg','Yuklanmoqda…'));
  api('/api/admin/users?sort='+S.sort+'&limit=50&offset='+S.offset+'&q='+encodeURIComponent(S.q)).then(function(r){
    if(first) list.textContent='';
    S.total=r.total; r.items.forEach(function(u){list.appendChild(userRow(u))}); S.offset+=r.items.length;
    $('uinfo').textContent='Jami: '+num(r.total)+' ta · ko\'rsatilgan: '+num(S.offset);
    if(!r.items.length && first) list.appendChild(el('div','msg','Hech narsa topilmadi'));
    more.hidden = S.offset>=S.total;
  }).catch(function(e){ if(first){fail(list,e)} else {tg&&tg.showAlert ? tg.showAlert(e.message) : alert(e.message)} }).then(function(){S.busy=false});
}

// ---- Tablar ----
[].forEach.call(document.querySelectorAll('.tab'),function(b){b.onclick=function(){
  [].forEach.call(document.querySelectorAll('.tab'),function(x){x.classList.toggle('on',x===b)});
  var t=b.getAttribute('data-t'); $('stats').hidden=t!=='stats'; $('users').hidden=t!=='users';
  if(t==='users') buildUsers(); else loadStats();
}});
loadStats();
</script></body></html>`;
