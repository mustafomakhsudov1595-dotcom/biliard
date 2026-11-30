// Mini App sahifasi (bitta fayl, tashqi kutubxonasiz; faqat Telegram'ning rasmiy skripti).
// Diqqat: bu yerda backtick (`) va ${ ishlatilmaydi — String.raw ichida.
export const APP_HTML = String.raw`<!doctype html>
<html lang="uz" data-theme="dark"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,user-scalable=no">
<meta name="color-scheme" content="dark light">
<title>Qoshiq Pullari · Admin</title>
<script src="https://telegram.org/js/telegram-web-app.js"></script>
<style>
:root{
  color-scheme:dark;
  --bg:#080b11;--surface:#121722;--surface2:#1a2130;--hair:rgba(255,255,255,.07);--hair2:rgba(255,255,255,.13);
  --tx:#f1f3f8;--tx2:#9ba5b6;--tx3:#667085;
  --gold1:#fff0c2;--gold2:#f6c15a;--gold3:#d28f1c;
  --ok:#00a888;--bad:#e76624;--blue:#338ced;--warn:#f6c15a;
  --glass:rgba(18,23,34,.72);--shadow:0 10px 30px rgba(0,0,0,.35);
  --a1:rgba(246,193,90,.16);--a2:rgba(51,140,237,.15);
}
[data-theme=light]{
  color-scheme:light;
  --bg:#f2f3f8;--surface:#ffffff;--surface2:#eef0f6;--hair:rgba(10,20,40,.08);--hair2:rgba(10,20,40,.14);
  --tx:#121620;--tx2:#566072;--tx3:#8a93a4;
  --gold1:#e9a528;--gold2:#c98414;--gold3:#9a5f06;
  --ok:#00b894;--bad:#f47230;--blue:#257de0;--warn:#c98414;
  --glass:rgba(255,255,255,.78);--shadow:0 10px 30px rgba(30,40,70,.12);
  --a1:rgba(246,193,90,.30);--a2:rgba(37,125,224,.14);
}
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
html,body{margin:0}
body{background:var(--bg);color:var(--tx);font:15px/1.4 -apple-system,BlinkMacSystemFont,"SF Pro Text","Segoe UI",Roboto,sans-serif;-webkit-font-smoothing:antialiased;overscroll-behavior-y:contain}
.aurora{position:fixed;inset:0;z-index:0;pointer-events:none;background:
  radial-gradient(60% 38% at 12% -4%,var(--a1),transparent 70%),radial-gradient(55% 34% at 100% 2%,var(--a2),transparent 70%)}
.app{position:relative;z-index:1;max-width:560px;margin:0 auto;padding:calc(14px + env(safe-area-inset-top)) 16px calc(104px + env(safe-area-inset-bottom))}
.num{font-variant-numeric:tabular-nums}
svg{display:block}.ic{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}

/* ---- sarlavha ---- */
.top{display:flex;align-items:center;gap:12px;margin-bottom:16px}
.logo{width:42px;height:42px;border-radius:13px;background:linear-gradient(145deg,var(--gold1),var(--gold2) 55%,var(--gold3));display:grid;place-items:center;color:#2b1a00;box-shadow:0 6px 18px rgba(246,193,90,.28),inset 0 1px 0 rgba(255,255,255,.5)}
.logo .ic{width:22px;height:22px;stroke-width:2.2}
.ttl{flex:1;min-width:0}.ttl b{display:block;font-size:17px;letter-spacing:-.01em}.ttl span{font-size:12.5px;color:var(--tx2)}
.live{display:flex;align-items:center;gap:7px;font-size:12px;color:var(--tx2);background:var(--surface);border:1px solid var(--hair);border-radius:999px;padding:6px 10px 6px 9px}
.dot{width:7px;height:7px;border-radius:50%;background:var(--ok);box-shadow:0 0 0 0 var(--ok);animation:pulse 2s infinite}
@keyframes pulse{0%{box-shadow:0 0 0 0 rgba(0,184,148,.55)}70%{box-shadow:0 0 0 7px rgba(0,184,148,0)}100%{box-shadow:0 0 0 0 rgba(0,184,148,0)}}
.rf{width:36px;height:36px;border-radius:50%;border:1px solid var(--hair);background:var(--surface);color:var(--tx2);display:grid;place-items:center;cursor:pointer;transition:transform .2s}
.rf:active{transform:scale(.9)}.rf.spin .ic{animation:spin .8s linear infinite}@keyframes spin{to{transform:rotate(360deg)}}

/* ---- kartalar ---- */
.card{background:var(--surface);border:1px solid var(--hair);border-radius:20px;padding:16px;box-shadow:var(--shadow);position:relative;overflow:hidden}
.card+.card,.grid+.card,.card+.grid,.sec+.card{margin-top:12px}.grid>.card{margin-top:0}
.eyebrow{font-size:11.5px;letter-spacing:.09em;text-transform:uppercase;color:var(--tx3);font-weight:600}
.sec{display:flex;align-items:center;justify-content:space-between;margin:22px 4px 10px}
.sec h3{margin:0;font-size:13px;letter-spacing:.09em;text-transform:uppercase;color:var(--tx2);font-weight:650}
.hero{padding:18px 18px 8px;background:linear-gradient(160deg,var(--surface2),var(--surface) 60%)}
.hero:before{content:"";position:absolute;right:-70px;top:-70px;width:220px;height:220px;border-radius:50%;background:radial-gradient(circle,var(--a1),transparent 68%)}
.bal{font-size:40px;line-height:1.1;font-weight:800;letter-spacing:-.025em;margin:6px 0 2px;background:linear-gradient(180deg,var(--gold1),var(--gold2) 70%);-webkit-background-clip:text;background-clip:text;color:transparent}
.bal small{font-size:17px;font-weight:700;margin-left:6px;opacity:.9}
.chips{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0 4px}
.pill{display:inline-flex;align-items:center;gap:6px;font-size:12.5px;color:var(--tx2);background:var(--surface2);border:1px solid var(--hair);border-radius:999px;padding:5px 10px}
.pill b{color:var(--tx);font-weight:650}.pill .ic{width:14px;height:14px}
.pill.up{color:var(--ok)}.pill.up b{color:var(--ok)}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.tile{padding:14px}
.tile .hd{display:flex;align-items:center;gap:8px;color:var(--tx2);font-size:12.5px}
.tile .bubble{width:30px;height:30px;border-radius:10px;display:grid;place-items:center;background:var(--surface2);color:var(--blue)}
.tile .bubble .ic{width:17px;height:17px}.tile .val{font-size:25px;font-weight:750;letter-spacing:-.02em;margin:10px 0 2px}
.tile .sub{font-size:12.5px;color:var(--tx3)}
.tile.gold .bubble{color:var(--gold2)}.tile.warn{border-color:rgba(246,193,90,.45)}
.meter{height:5px;border-radius:5px;background:var(--hair2);margin-top:10px;overflow:hidden}.meter i{display:block;height:100%;border-radius:5px;background:var(--blue);transform-origin:left;animation:grow .9s cubic-bezier(.2,.8,.2,1)}
@keyframes grow{from{transform:scaleX(0)}}
.ckey{display:flex;align-items:center;gap:6px;font-size:12.5px;color:var(--tx2)}
.ckey i{width:12px;height:3px;border-radius:2px;display:inline-block}
.head{display:flex;align-items:flex-start;justify-content:space-between;gap:10px;margin-bottom:8px}
.head h4{margin:0;font-size:15px;font-weight:650}.head p{margin:2px 0 0;font-size:12.5px;color:var(--tx3)}
.seg{display:inline-flex;background:var(--surface2);border:1px solid var(--hair);border-radius:10px;padding:2px}.seg button{border:0;background:none;color:var(--tx2);font:inherit;font-size:12px;padding:5px 10px;border-radius:8px;cursor:pointer}
.seg button.on{background:var(--surface);color:var(--tx);box-shadow:0 1px 4px rgba(0,0,0,.25)}
.chart{position:relative;touch-action:pan-y}.chart svg{overflow:visible}
.legend{display:flex;gap:14px;flex-wrap:wrap;margin:6px 0 2px}
.tbl{width:100%;border-collapse:collapse;font-size:12.5px}.tbl th{color:var(--tx3);font-weight:600;text-align:right;padding:6px 4px;border-bottom:1px solid var(--hair)}
.tbl td{text-align:right;padding:6px 4px;border-bottom:1px solid var(--hair)}.tbl th:first-child,.tbl td:first-child{text-align:left;color:var(--tx2)}
.tip{position:fixed;z-index:50;pointer-events:none;background:var(--glass);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border:1px solid var(--hair2);border-radius:12px;padding:9px 11px;box-shadow:var(--shadow);min-width:130px;font-size:12px}
.tip .d{color:var(--tx2);margin-bottom:5px}.tip .r{display:flex;align-items:center;gap:7px;margin-top:3px}.tip .r i{width:10px;height:3px;border-radius:2px}.tip .r b{margin-left:auto;font-size:13.5px;padding-left:12px}

/* ---- aniqlik halqasi ---- */
.acc{display:flex;align-items:center;gap:18px}
.ring{position:relative;width:118px;height:118px;flex:none}
.ring svg{transform:rotate(-90deg)}.ring .c{position:absolute;inset:0;display:grid;place-content:center;text-align:center}
.ring .c b{font-size:28px;letter-spacing:-.02em}.ring .c span{font-size:11px;color:var(--tx3);margin-top:-2px}
.rows{flex:1;min-width:0;display:grid;gap:12px}
.kv{display:flex;align-items:center;gap:10px}.kv .m{width:30px;height:30px;border-radius:10px;display:grid;place-items:center;flex:none}
.kv .m .ic{width:16px;height:16px;stroke-width:2.4}.kv small{display:block;color:var(--tx3);font-size:12px}.kv b{font-size:18px;letter-spacing:-.01em}

/* ---- podium ---- */
.podium{display:grid;grid-template-columns:1fr 1.12fr 1fr;gap:8px;align-items:end;padding:6px 0 0}
.pod{position:relative;text-align:center;cursor:pointer;padding:12px 6px 12px;border-radius:18px;background:linear-gradient(180deg,var(--surface2),transparent);border:1px solid var(--hair);transition:transform .15s}
.pod:active{transform:scale(.97)}.pod.p1{padding-top:18px;background:linear-gradient(180deg,rgba(246,193,90,.22),transparent);border-color:rgba(246,193,90,.4)}
.pod .av{margin:0 auto 8px}.pod .nm{font-weight:650;font-size:13.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:0 4px}
.pod .sc{font-size:19px;font-weight:800;letter-spacing:-.02em;margin-top:2px}.pod .sb{font-size:11.5px;color:var(--tx3)}
.medal{position:absolute;top:-10px;left:50%;transform:translateX(-50%);width:26px;height:26px;border-radius:50%;display:grid;place-items:center;font-size:12px;font-weight:800;color:#2b1a00;border:2px solid var(--surface)}
.m1{background:linear-gradient(145deg,#ffe9a8,#f1b43e)}.m2{background:linear-gradient(145deg,#f1f4f8,#b5bfcd)}.m3{background:linear-gradient(145deg,#f7c8a1,#cf8248)}

/* ---- foydalanuvchi qatorlari ---- */
.av{width:44px;height:44px;border-radius:50%;display:grid;place-items:center;font-weight:750;color:#fff;font-size:17px;flex:none;box-shadow:inset 0 0 0 2px rgba(255,255,255,.14)}
.pod .av{width:54px;height:54px;font-size:21px}.pod.p1 .av{width:64px;height:64px;font-size:25px;box-shadow:0 0 0 3px rgba(246,193,90,.55),0 8px 22px rgba(246,193,90,.25)}
.urow{display:grid;grid-template-columns:44px 1fr auto;gap:12px;align-items:center;padding:12px 14px;border-radius:18px;background:var(--surface);border:1px solid var(--hair);cursor:pointer;transition:transform .12s,background .2s;animation:rise .45s cubic-bezier(.2,.8,.2,1) backwards}
.urow:active{transform:scale(.985);background:var(--surface2)}.urow+.urow{margin-top:8px}
@keyframes rise{from{opacity:0;transform:translateY(10px)}}
.u-n{display:flex;align-items:center;gap:6px;min-width:0}.u-n b{font-weight:650;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.u-s{font-size:12.5px;color:var(--tx3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.u-s a{color:var(--tx2)}
.tag{font-size:10.5px;font-weight:650;border-radius:6px;padding:2px 6px;flex:none;letter-spacing:.02em}
.tag.off{background:var(--hair2);color:var(--tx2)}.tag.wd{background:rgba(246,193,90,.18);color:var(--warn)}
.u-r{text-align:right}.u-r .a{display:flex;align-items:center;justify-content:flex-end;gap:5px;font-weight:750;font-size:15px}
.u-r .b{display:flex;align-items:center;justify-content:flex-end;gap:5px;font-size:12.5px;color:var(--tx2);margin-top:1px}
.u-r .ic{width:13px;height:13px;stroke-width:2.6}.u-bar{grid-column:1/-1;display:flex;gap:2px;height:4px;margin-top:2px}
.u-bar i{display:block;height:100%;border-radius:3px}.u-meta{grid-column:1/-1;display:flex;gap:12px;font-size:12px;color:var(--tx3);margin-top:-2px}
.u-meta b{color:var(--tx2);font-weight:600}
.ubar{position:sticky;top:0;z-index:20;margin:0 -16px 12px;padding:8px 16px 10px;background:var(--glass);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);border-bottom:1px solid var(--hair)}
.search{display:flex;align-items:center;gap:10px;background:var(--surface2);border:1px solid var(--hair);border-radius:14px;padding:0 12px;color:var(--tx3)}
.search input{flex:1;min-width:0;background:none;border:0;outline:0;color:var(--tx);font:inherit;padding:12px 0}
.search:focus-within{border-color:var(--blue)}
.fl{display:flex;gap:7px;overflow-x:auto;padding:10px 0 0;scrollbar-width:none}.fl::-webkit-scrollbar{display:none}
.chip{flex:none;border:1px solid var(--hair2);background:none;color:var(--tx2);border-radius:999px;padding:6px 13px;font:inherit;font-size:13px;cursor:pointer;transition:all .15s}
.chip.on{background:var(--tx);color:var(--bg);border-color:var(--tx);font-weight:650}
.cnt{display:flex;justify-content:space-between;font-size:12.5px;color:var(--tx3);margin:2px 4px 10px}
.more{display:block;width:100%;margin:14px 0 0;border:1px solid var(--hair2);border-radius:14px;background:none;color:var(--tx);padding:12px;font:inherit;font-weight:600;cursor:pointer}
.empty{text-align:center;padding:44px 18px;color:var(--tx2)}.empty .big{width:64px;height:64px;border-radius:20px;margin:0 auto 14px;display:grid;place-items:center;background:var(--surface);border:1px solid var(--hair);color:var(--tx3)}
.empty .big .ic{width:28px;height:28px}.empty b{display:block;color:var(--tx);font-size:16px;margin-bottom:4px}
.btn{margin-top:14px;border:0;border-radius:12px;padding:10px 18px;background:var(--tx);color:var(--bg);font:inherit;font-weight:650;cursor:pointer}

/* ---- skelet ---- */
.sk{background:linear-gradient(100deg,var(--surface) 30%,var(--surface2) 50%,var(--surface) 70%);background-size:200% 100%;animation:sh 1.3s infinite;border-radius:16px;border:1px solid var(--hair)}
@keyframes sh{from{background-position:120% 0}to{background-position:-80% 0}}

/* ---- pastki menyu ---- */
.dock{position:fixed;left:50%;bottom:calc(14px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:30;display:flex;padding:5px;border-radius:22px;background:var(--glass);backdrop-filter:blur(20px);-webkit-backdrop-filter:blur(20px);border:1px solid var(--hair2);box-shadow:0 14px 40px rgba(0,0,0,.4);width:min(340px,calc(100% - 32px))}
.dock button{position:relative;z-index:1;flex:1;border:0;background:none;color:var(--tx3);font:inherit;font-size:11.5px;font-weight:600;display:flex;flex-direction:column;align-items:center;gap:3px;padding:9px 0 8px;cursor:pointer;transition:color .25s}
.dock button.on{color:var(--tx)}.dock .slider{position:absolute;top:5px;bottom:5px;left:5px;width:calc(50% - 5px);border-radius:17px;background:var(--surface2);box-shadow:inset 0 0 0 1px var(--hair2);transition:transform .35s cubic-bezier(.3,1.2,.4,1)}
.dock.u .slider{transform:translateX(100%)}
.view{display:none}.view.on{display:block;animation:fade .35s ease}@keyframes fade{from{opacity:0;transform:translateY(8px)}}
@media (prefers-reduced-motion:reduce){*,*:before{animation:none!important;transition:none!important}}
</style></head><body>
<div class="aurora"></div>
<div class="app">
  <div class="top">
    <div class="logo" id="logo"></div>
    <div class="ttl"><b>Qoshiq Pullari</b><span>Admin panel</span></div>
    <div class="live"><i class="dot"></i><span id="upd">jonli</span></div>
    <button class="rf" id="rf" aria-label="Yangilash"></button>
  </div>
  <section class="view on" id="v-stats"></section>
  <section class="view" id="v-users"></section>
</div>
<nav class="dock" id="dock"><i class="slider"></i><button class="on" data-t="stats" id="b-stats"></button><button data-t="users" id="b-users"></button></nav>
<div class="tip" id="tip" hidden></div>
<script>
var tg = window.Telegram && Telegram.WebApp;
if (tg) { try { tg.ready(); tg.expand(); if (tg.disableVerticalSwipes) tg.disableVerticalSwipes(); } catch (e) {} }
var INIT = tg ? tg.initData : '';
var REDUCED = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
function applyTheme(){ var t = (tg && tg.colorScheme === 'light') ? 'light' : 'dark'; document.documentElement.setAttribute('data-theme', t);
  try { if (tg) { tg.setHeaderColor(t === 'light' ? '#f2f3f8' : '#080b11'); tg.setBackgroundColor(t === 'light' ? '#f2f3f8' : '#080b11'); } } catch (e) {} }
applyTheme(); if (tg && tg.onEvent) tg.onEvent('themeChanged', function(){ applyTheme(); if (STATS) renderStats(STATS); });
function haptic(k){ try { if (tg && tg.HapticFeedback) { k === 'sel' ? tg.HapticFeedback.selectionChanged() : tg.HapticFeedback.impactOccurred('light'); } } catch (e) {} }

// ---------- yordamchilar ----------
var NS = 'http://www.w3.org/2000/svg';
function $(id){ return document.getElementById(id); }
function h(tag, cls, text){ var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined && text !== null) e.textContent = text; return e; }
function sv(tag, attrs){ var e = document.createElementNS(NS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); return e; }
function num(n){ return String(Math.trunc(n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }
function cnum(n){ n = n || 0; if (n >= 1e6) return (n / 1e6).toFixed(n >= 1e7 ? 0 : 1).replace('.0', '') + 'M'; if (n >= 1e3) return (n / 1e3).toFixed(n >= 1e4 ? 0 : 1).replace('.0', '') + 'k'; return String(n); }
function pct(a, b){ return a + b > 0 ? Math.round(a * 100 / (a + b)) : 0; }
function mmdd(d){ return d.slice(8, 10) + '.' + d.slice(5, 7); }
var P = {
  users: 'M17 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2|M16 3.13a4 4 0 0 1 0 7.75|M21 21v-2a4 4 0 0 0-3-3.87|C9,7,4',
  bars: 'M18 20V10|M12 20V4|M6 20v-6', wallet: 'M20 12V8H6a2 2 0 0 1-2-2c0-1.1.9-2 2-2h12v4|M4 6v12c0 1.1.9 2 2 2h14v-4|M18 12a2 2 0 0 0 0 4h4v-4z',
  userplus: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2|M19 8v6|M22 11h-6|C9,7,4', music: 'M9 18V5l12-2v13|C6,18,3|C18,16,3',
  clock: 'C12,12,10|M12 6v6l4 2', check: 'M20 6 9 17l-5-5', x: 'M18 6 6 18|M6 6l12 12', search: 'C11,11,8|M21 21l-4.3-4.3',
  refresh: 'M21 12a9 9 0 1 1-3-6.7L21 8|M21 3v5h-5', lock: 'M7 11V7a5 5 0 0 1 10 0v4|R3,11,18,11', play: 'M5 3l14 9-14 9z',
  zap: 'M13 2 3 14h9l-1 8 10-12h-9l1-8z', target: 'C12,12,10|C12,12,6|C12,12,2', calendar: 'R3,5,18,16|M16 3v4|M8 3v4|M3 11h18'
};
function icon(name, cls){ var s = sv('svg', { 'class': 'ic' + (cls ? ' ' + cls : ''), viewBox: '0 0 24 24' });
  P[name].split('|').forEach(function(d){
    if (d.charAt(0) === 'C') { var a = d.slice(1).split(','); s.appendChild(sv('circle', { cx: a[0], cy: a[1], r: a[2] })); }
    else if (d.charAt(0) === 'R') { var r = d.slice(1).split(','); s.appendChild(sv('rect', { x: r[0], y: r[1], width: r[2], height: r[3], rx: 3 })); }
    else s.appendChild(sv('path', { d: d })); });
  return s; }
function countUp(el, to, fmt, dur){ fmt = fmt || num; if (REDUCED || to < 2) { el.textContent = fmt(to); return; }
  var t0 = null; dur = dur || 1000; function f(ts){ if (!t0) t0 = ts; var p = Math.min(1, (ts - t0) / dur), e = 1 - Math.pow(1 - p, 4); el.textContent = fmt(Math.round(to * e)); if (p < 1) requestAnimationFrame(f); } requestAnimationFrame(f); }
function avatar(u, big){ var hue = (Number(String(u.id).slice(-6)) * 47) % 360; var shown = u.name || (u.username ? u.username : ''); var ch = (shown.replace(/^@/, '').trim()[0] || '#').toUpperCase();
  var a = h('div', 'av', ch); a.style.background = 'linear-gradient(145deg,hsl(' + hue + ' 72% 58%),hsl(' + ((hue + 48) % 360) + ' 70% 42%))'; return a; }
function openProfile(u){ haptic(); if (u.username) { var l = 'https://t.me/' + u.username; if (tg && tg.openTelegramLink) tg.openTelegramLink(l); else window.open(l, '_blank'); return; }
  window.location.href = 'tg://user?id=' + u.id; }

// ---------- tooltip ----------
var TIP = $('tip');
function tipShow(x, y, date, rows){ TIP.textContent = ''; TIP.appendChild(h('div', 'd', date));
  rows.forEach(function(r){ var row = h('div', 'r'); var k = h('i'); k.style.background = r.color; row.appendChild(k); row.appendChild(h('span', '', r.label)); row.appendChild(h('b', 'num', r.value)); TIP.appendChild(row); });
  TIP.hidden = false; var w = TIP.offsetWidth, hh = TIP.offsetHeight; var L = Math.min(Math.max(8, x - w / 2), window.innerWidth - w - 8); var T = y - hh - 14; if (T < 8) T = y + 22; TIP.style.left = L + 'px'; TIP.style.top = T + 'px'; }
function tipHide(){ TIP.hidden = true; }

// ---------- grafiklar ----------
function smooth(pts){ var d = 'M' + pts[0][0] + ',' + pts[0][1]; for (var i = 0; i < pts.length - 1; i++) { var p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
  var c1x = p1[0] + (p2[0] - p0[0]) / 6, c1y = p1[1] + (p2[1] - p0[1]) / 6, c2x = p2[0] - (p3[0] - p1[0]) / 6, c2y = p2[1] - (p3[1] - p1[1]) / 6; d += 'C' + c1x + ',' + c1y + ' ' + c2x + ',' + c2y + ' ' + p2[0] + ',' + p2[1]; } return d; }
var GID = 0;
function area(host, data, label){ host.textContent = ''; var W = host.clientWidth || 300, H = 92, pad = 6, n = data.length; var max = Math.max.apply(null, data.map(function(x){ return x.v; })) || 1; max *= 1.12;
  var xs = function(i){ return pad + i * (W - 2 * pad) / (n - 1); }, ys = function(v){ return H - pad - 6 - v / max * (H - 2 * pad - 6); };
  var pts = data.map(function(x, i){ return [xs(i), ys(x.v)]; }); var id = 'g' + (++GID);
  var s = sv('svg', { width: W, height: H, viewBox: '0 0 ' + W + ' ' + H }); var defs = sv('defs', {}); var g = sv('linearGradient', { id: id, x1: 0, y1: 0, x2: 0, y2: 1 });
  g.appendChild(sv('stop', { offset: '0', 'stop-color': 'var(--blue)', 'stop-opacity': '.38' })); g.appendChild(sv('stop', { offset: '1', 'stop-color': 'var(--blue)', 'stop-opacity': '0' })); defs.appendChild(g); s.appendChild(defs);
  var line = smooth(pts); s.appendChild(sv('path', { d: line + 'L' + pts[n - 1][0] + ',' + H + 'L' + pts[0][0] + ',' + H + 'Z', fill: 'url(#' + id + ')' }));
  var ln = sv('path', { d: line, fill: 'none', stroke: 'var(--blue)', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }); s.appendChild(ln);
  var cross = sv('line', { y1: 4, y2: H, stroke: 'var(--hair2)', 'stroke-width': 1, opacity: 0 }); s.appendChild(cross);
  var dot = sv('circle', { cx: pts[n - 1][0], cy: pts[n - 1][1], r: 4.5, fill: 'var(--blue)', stroke: 'var(--surface)', 'stroke-width': 2 }); s.appendChild(dot);
  if (!REDUCED && ln.getTotalLength) { var L = ln.getTotalLength(); ln.style.strokeDasharray = L; ln.style.strokeDashoffset = L; ln.getBoundingClientRect(); ln.style.transition = 'stroke-dashoffset 1.1s cubic-bezier(.3,.7,.2,1)'; ln.style.strokeDashoffset = 0; }
  var hit = sv('rect', { x: 0, y: 0, width: W, height: H, fill: 'transparent' }); s.appendChild(hit);
  function move(ev){ var r = s.getBoundingClientRect(), x = (ev.touches ? ev.touches[0].clientX : ev.clientX) - r.left; var i = Math.round((x - pad) / ((W - 2 * pad) / (n - 1))); i = Math.max(0, Math.min(n - 1, i));
    cross.setAttribute('x1', pts[i][0]); cross.setAttribute('x2', pts[i][0]); cross.setAttribute('opacity', 1); dot.setAttribute('cx', pts[i][0]); dot.setAttribute('cy', pts[i][1]);
    tipShow(r.left + pts[i][0], r.top + pts[i][1], mmdd(data[i].d), [{ color: 'var(--blue)', label: label, value: num(data[i].v) }]); }
  function leave(){ cross.setAttribute('opacity', 0); dot.setAttribute('cx', pts[n - 1][0]); dot.setAttribute('cy', pts[n - 1][1]); tipHide(); }
  hit.addEventListener('pointermove', move); hit.addEventListener('pointerdown', move); hit.addEventListener('pointerleave', leave); hit.addEventListener('pointerup', function(){ setTimeout(leave, 900); });
  host.appendChild(s); }

function niceMax(v){ if (v <= 4) return 4; var p = Math.pow(10, Math.floor(Math.log(v) / Math.LN10)), f = v / p, n = f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10; return n * p; }
function topRound(x, y, w, hgt, r){ r = Math.min(r, w / 2, hgt); return 'M' + x + ',' + (y + hgt) + 'L' + x + ',' + (y + r) + 'Q' + x + ',' + y + ' ' + (x + r) + ',' + y + 'L' + (x + w - r) + ',' + y + 'Q' + (x + w) + ',' + y + ' ' + (x + w) + ',' + (y + r) + 'L' + (x + w) + ',' + (y + hgt) + 'Z'; }
function columns(host, daily){ host.textContent = ''; var W = host.clientWidth || 300, H = 176, L = 34, R = 2, T = 8, B = 22, n = daily.length; var plotH = H - T - B, plotW = W - L - R; var gap = 5, cw = (plotW - gap * (n - 1)) / n;
  var max = niceMax(Math.max.apply(null, daily.map(function(x){ return x.correct + x.wrong; })) || 1); var y = function(v){ return T + plotH - v / max * plotH; };
  var s = sv('svg', { width: W, height: H, viewBox: '0 0 ' + W + ' ' + H });
  [0, .5, 1].forEach(function(f){ var v = max * f, yy = y(v); s.appendChild(sv('line', { x1: L, x2: W - R, y1: yy, y2: yy, stroke: 'var(--hair)', 'stroke-width': 1 }));
    var t = sv('text', { x: L - 8, y: yy + 4, 'text-anchor': 'end', fill: 'var(--tx3)', 'font-size': 10.5 }); t.textContent = cnum(Math.round(v)); s.appendChild(t); });
  var cols = [];
  daily.forEach(function(d, i){ var x = L + i * (cw + gap), grp = sv('g', {}); var okH = d.correct / max * plotH, wrH = d.wrong / max * plotH; var base = T + plotH;
    var gp = (okH > 0 && wrH > 0) ? 2 : 0;
    if (okH > 0) grp.appendChild(sv('path', { d: (wrH > 0 ? 'M' + x + ',' + base + 'L' + x + ',' + (base - okH) + 'L' + (x + cw) + ',' + (base - okH) + 'L' + (x + cw) + ',' + base + 'Z' : topRound(x, base - okH, cw, okH, 4)), fill: 'var(--ok)' }));
    if (wrH > 0) grp.appendChild(sv('path', { d: topRound(x, base - okH - gp - wrH, cw, wrH, 4), fill: 'var(--bad)' }));
    var hit = sv('rect', { x: x - gap / 2, y: 0, width: cw + gap, height: H - B, fill: 'transparent' });
    function show(ev){ var r = s.getBoundingClientRect(); cols.forEach(function(c, j){ c.style.opacity = j === i ? 1 : .45; });
      tipShow(r.left + x + cw / 2, r.top + base - (okH + wrH + gp), mmdd(d.d), [{ color: 'var(--ok)', label: 'To\'g\'ri', value: num(d.correct) }, { color: 'var(--bad)', label: 'Noto\'g\'ri', value: num(d.wrong) }]); }
    hit.addEventListener('pointerenter', show); hit.addEventListener('pointerdown', show);
    hit.addEventListener('pointerleave', function(){ cols.forEach(function(c){ c.style.opacity = 1; }); tipHide(); });
    cols.push(grp); s.appendChild(grp); s.appendChild(hit);
    if (i % 2 === (n - 1) % 2 || i === n - 1) { var tx = sv('text', { x: x + cw / 2, y: H - 5, 'text-anchor': 'middle', fill: 'var(--tx3)', 'font-size': 10.5 }); tx.textContent = d.d.slice(8, 10); s.appendChild(tx); }
    if (!REDUCED) { grp.style.transformOrigin = (x + cw / 2) + 'px ' + base + 'px'; grp.style.animation = 'grow2 .7s cubic-bezier(.2,.8,.2,1) ' + (i * 28) + 'ms backwards'; } });
  host.appendChild(s); }
var st = document.createElement('style'); st.textContent = '@keyframes grow2{from{transform:scaleY(0)}}'; document.head.appendChild(st);

function ring(pctv){ var R = 50, C = 2 * Math.PI * R; var box = h('div', 'ring'); var s = sv('svg', { width: 118, height: 118, viewBox: '0 0 118 118' });
  s.appendChild(sv('circle', { cx: 59, cy: 59, r: R, fill: 'none', stroke: 'var(--hair2)', 'stroke-width': 10 }));
  var arc = sv('circle', { cx: 59, cy: 59, r: R, fill: 'none', stroke: 'var(--ok)', 'stroke-width': 10, 'stroke-linecap': 'round', 'stroke-dasharray': C, 'stroke-dashoffset': C }); arc.style.transition = REDUCED ? 'none' : 'stroke-dashoffset 1.2s cubic-bezier(.3,.7,.2,1)'; s.appendChild(arc);
  box.appendChild(s); var c = h('div', 'c'); var b = h('b', 'num', '0%'); c.appendChild(b); c.appendChild(h('span', '', 'to\'g\'ri')); box.appendChild(c);
  requestAnimationFrame(function(){ requestAnimationFrame(function(){ arc.setAttribute('stroke-dashoffset', C * (1 - pctv / 100)); countUp(b, pctv, function(v){ return v + '%'; }, 1100); }); }); return box; }

// ---------- statistika ----------
var STATS = null;
function api(path){ return fetch(path, { headers: { 'x-init-data': INIT } }).then(function(r){
  if (r.status === 401 || r.status === 403) { var e = new Error(r.status === 403 ? 'forbidden' : 'auth'); e.code = r.status; throw e; } return r.json(); })
  .then(function(j){ if (!j.ok) throw new Error('server'); return j; }); }
function errorCard(box, e, retry){ box.textContent = ''; var w = h('div', 'empty'); var big = h('div', 'big'); big.appendChild(icon('lock')); w.appendChild(big);
  var msgs = { forbidden: ['Faqat adminlar uchun', 'Bu bo\'limga kirish huquqingiz yo\'q.'], auth: ['Kirish tasdiqlanmadi', 'Mini ilovani bot ichidagi tugma orqali oching.'] };
  var m = msgs[e.message] || ['Xatolik yuz berdi', 'Ulanishni tekshirib, qayta urinib ko\'ring.']; w.appendChild(h('b', '', m[0])); w.appendChild(h('div', '', m[1]));
  if (retry) { var b = h('button', 'btn', 'Qayta urinish'); b.onclick = retry; w.appendChild(b); } box.appendChild(w); }
function skeletonStats(box){ box.textContent = ''; [150, 96, 96, 180].forEach(function(hh){ var k = h('div', 'sk'); k.style.height = hh + 'px'; k.style.marginBottom = '12px'; box.appendChild(k); }); }
function tile(ic, label, valHtml, sub, opt){ var c = h('div', 'card tile' + (opt && opt.cls ? ' ' + opt.cls : '')); var hd = h('div', 'hd'); var b = h('div', 'bubble'); b.appendChild(icon(ic)); hd.appendChild(b); hd.appendChild(h('span', '', label)); c.appendChild(hd);
  var v = h('div', 'val num', '0'); c.appendChild(v); c.appendChild(h('div', 'sub', sub || '')); if (opt && opt.meter !== undefined) { var m = h('div', 'meter'); var i = h('i'); i.style.width = Math.max(2, Math.min(100, opt.meter)) + '%'; m.appendChild(i); c.appendChild(m); }
  c._count = function(){ countUp(v, valHtml); }; return c; }
function podiumItem(t, rank){ var d = h('div', 'pod p' + rank); d.onclick = function(){ openProfile(t); }; d.appendChild(h('div', 'medal m' + rank, String(rank))); d.appendChild(avatar(t));
  d.appendChild(h('div', 'nm', t.name || (t.username ? '@' + t.username : 'ID ' + String(t.id).slice(-5)))); d.appendChild(h('div', 'sc num', num(t.correct))); d.appendChild(h('div', 'sb', 'to\'g\'ri · ' + pct(t.correct, t.wrong) + '%')); return d; }

function renderStats(s){
  STATS = s; var box = $('v-stats'); box.textContent = ''; var counters = [];
  // hero
  var hero = h('div', 'card hero'); hero.appendChild(h('div', 'eyebrow', 'Jami balans')); var bal = h('div', 'bal num'); var bv = h('span', '', '0'); bal.appendChild(bv); bal.appendChild(h('small', '', 'so\'m')); hero.appendChild(bal); counters.push(function(){ countUp(bv, s.balance_total, num, 1300); });
  var chips = h('div', 'chips'); var c1 = h('span', 'pill'); c1.appendChild(icon('users')); c1.appendChild(h('b', 'num', num(s.users.total))); c1.appendChild(document.createTextNode('foydalanuvchi')); chips.appendChild(c1);
  var c2 = h('span', 'pill up'); c2.appendChild(icon('zap')); c2.appendChild(h('b', 'num', '+' + num(s.users.today))); c2.appendChild(document.createTextNode('bugun')); chips.appendChild(c2); hero.appendChild(chips);
  var cap = h('div', 'head'); cap.style.marginTop = '12px'; cap.style.marginBottom = '0'; var cl = h('div', 'ckey'); var ck = h('i'); ck.style.background = 'var(--blue)'; cl.appendChild(ck); cl.appendChild(document.createTextNode('Yangi foydalanuvchilar · 14 kun')); cap.appendChild(cl); hero.appendChild(cap);
  var sp = h('div', 'chart'); sp.style.margin = '4px -6px 0'; hero.appendChild(sp); box.appendChild(hero);
  // KPI
  var g = h('div', 'grid'); g.style.marginTop = '12px';
  var tiles = [
    tile('users', 'Faol', s.users.active, num(s.users.inactive) + ' nofaol', { meter: s.users.total ? s.users.active * 100 / s.users.total : 0 }),
    tile('target', 'O\'yinchilar', s.users.players, pct(s.users.players, s.users.total - s.users.players) + '% foydalanuvchi', { meter: s.users.total ? s.users.players * 100 / s.users.total : 0 }),
    tile('calendar', 'Bu hafta', s.users.week, num(s.users.month) + ' ta shu oy'),
    tile('userplus', 'Takliflar', s.refs_total, 'jami taklif qilinganlar', { cls: 'gold' }),
    tile('music', 'Savollar', s.questions, 'faol savol'),
    tile('clock', 'Pul yechish', s.withdrawals_pending, s.withdrawals_pending ? 'tasdiq kutmoqda' : 'so\'rov yo\'q', { cls: s.withdrawals_pending ? 'gold warn' : 'gold' })
  ]; tiles.forEach(function(t){ g.appendChild(t); counters.push(t._count); }); box.appendChild(g);
  // aniqlik
  var acc = h('div', 'card'); acc.style.marginTop = '12px'; var ah = h('div', 'head'); var at = h('div'); at.appendChild(h('h4', '', 'Javoblar aniqligi')); at.appendChild(h('p', '', num(s.answers.total) + ' ta javob asosida')); ah.appendChild(at); acc.appendChild(ah);
  var ar = h('div', 'acc'); ar.appendChild(ring(pct(s.answers.correct, s.answers.wrong))); var rows = h('div', 'rows');
  [['check', 'var(--ok)', 'To\'g\'ri javoblar', s.answers.correct], ['x', 'var(--bad)', 'Noto\'g\'ri javoblar', s.answers.wrong]].forEach(function(r){ var kv = h('div', 'kv'); var m = h('div', 'm'); m.style.background = 'color-mix(in srgb,' + r[1] + ' 18%,transparent)'; m.style.color = r[1]; m.appendChild(icon(r[0])); kv.appendChild(m);
    var tx = h('div'); tx.appendChild(h('small', '', r[2])); var b = h('b', 'num', '0'); tx.appendChild(b); kv.appendChild(tx); rows.appendChild(kv); counters.push(function(){ countUp(b, r[3]); }); });
  ar.appendChild(rows); acc.appendChild(ar); box.appendChild(acc);
  // dinamika
  var dyn = h('div', 'card'); var dh = h('div', 'head'); var dt = h('div'); dt.appendChild(h('h4', '', 'Javoblar dinamikasi')); dt.appendChild(h('p', '', 'Oxirgi 14 kun, kunlik')); dh.appendChild(dt);
  var seg = h('div', 'seg'); var bg = h('button', 'on', 'Grafik'), bt = h('button', '', 'Jadval'); seg.appendChild(bg); seg.appendChild(bt); dh.appendChild(seg); dyn.appendChild(dh);
  var lg = h('div', 'legend'); [['var(--ok)', 'To\'g\'ri'], ['var(--bad)', 'Noto\'g\'ri']].forEach(function(l){ var k = h('div', 'ckey'); var i = h('i'); i.style.background = l[0]; k.appendChild(i); k.appendChild(document.createTextNode(l[1])); lg.appendChild(k); }); dyn.appendChild(lg);
  var ch = h('div', 'chart'); dyn.appendChild(ch); var tb = h('div'); tb.hidden = true; dyn.appendChild(tb);
  var table = h('table', 'tbl'); var th = h('tr'); ['Sana', 'To\'g\'ri', 'Noto\'g\'ri', 'Yangi'].forEach(function(x){ th.appendChild(h('th', '', x)); }); table.appendChild(th);
  s.daily.slice().reverse().forEach(function(d){ var tr = h('tr'); [mmdd(d.d), num(d.correct), num(d.wrong), num(d.users)].forEach(function(x){ tr.appendChild(h('td', 'num', x)); }); table.appendChild(tr); }); tb.appendChild(table);
  bg.onclick = function(){ haptic('sel'); bg.className = 'on'; bt.className = ''; ch.hidden = false; lg.hidden = false; tb.hidden = true; }; bt.onclick = function(){ haptic('sel'); bt.className = 'on'; bg.className = ''; ch.hidden = true; lg.hidden = true; tb.hidden = false; };
  box.appendChild(dyn);
  // peshqadamlar
  var sc = h('div', 'sec'); sc.appendChild(h('h3', '', 'Peshqadamlar')); box.appendChild(sc);
  var top = s.top.filter(function(t){ return t.correct > 0; });
  if (top.length >= 3) { var pd = h('div', 'podium'); pd.appendChild(podiumItem(top[1], 2)); pd.appendChild(podiumItem(top[0], 1)); pd.appendChild(podiumItem(top[2], 3)); box.appendChild(pd);
    var rest = h('div'); rest.style.marginTop = '14px'; top.slice(3).forEach(function(t, i){ var r = userRow(t, i); rest.appendChild(r); }); box.appendChild(rest); }
  else top.forEach(function(t, i){ box.appendChild(userRow(t, i)); });
  // chizish (o'lchamlar tayyor bo'lgach)
  function draw(){ area(sp, s.daily.map(function(d){ return { d: d.d, v: d.users }; }), 'Yangi foydalanuvchi'); columns(ch, s.daily); }
  requestAnimationFrame(function(){ draw(); counters.forEach(function(c){ c(); }); });
  if (window.ResizeObserver) { var last = box.clientWidth; new ResizeObserver(function(){ if (box.clientWidth && Math.abs(box.clientWidth - last) > 2) { last = box.clientWidth; if (!ch.hidden) draw(); } }).observe(box); }
}

// ---------- foydalanuvchilar ----------
function userRow(u, i){
  var r = h('div', 'urow'); r.style.animationDelay = Math.min(i || 0, 12) * 28 + 'ms'; r.onclick = function(){ openProfile(u); };
  r.appendChild(avatar(u));
  var mid = h('div'); mid.style.minWidth = 0; var n = h('div', 'u-n'); n.appendChild(h('b', '', u.name || (u.username ? '@' + u.username : 'ID ' + u.id)));
  if (u.active === false) n.appendChild(h('span', 'tag off', 'NOFAOL')); if (u.withdrawal) n.appendChild(h('span', 'tag wd', 'YECHISH'));
  mid.appendChild(n); mid.appendChild(h('div', 'u-s', (u.username ? '@' + u.username : 'username yo\'q') + ' · ' + u.id)); r.appendChild(mid);
  var rt = h('div', 'u-r'); var a = h('div', 'a num'); var ai = icon('check'); ai.style.color = 'var(--ok)'; a.appendChild(ai); a.appendChild(document.createTextNode(num(u.correct))); rt.appendChild(a);
  var b = h('div', 'b num'); var bi = icon('x'); bi.style.color = 'var(--bad)'; b.appendChild(bi); b.appendChild(document.createTextNode(num(u.wrong))); rt.appendChild(b); r.appendChild(rt);
  var tot = u.correct + u.wrong;
  if (tot > 0) { var bar = h('div', 'u-bar'); var o = h('i'); o.style.cssText = 'background:var(--ok);flex:' + u.correct; var w = h('i'); w.style.cssText = 'background:var(--bad);flex:' + u.wrong; bar.appendChild(o); if (u.wrong) bar.appendChild(w); r.appendChild(bar); }
  if (u.balance !== undefined && u.balance !== null && (u.balance || u.refs !== undefined)) { var m = h('div', 'u-meta num'); var m1 = h('span'); m1.appendChild(h('b', '', num(u.balance))); m1.appendChild(document.createTextNode(' so\'m')); m.appendChild(m1);
    if (u.refs !== undefined) { var m2 = h('span'); m2.appendChild(h('b', '', String(u.refs))); m2.appendChild(document.createTextNode(' taklif')); m.appendChild(m2); }
    var m3 = h('span'); m3.appendChild(h('b', '', pct(u.correct, u.wrong) + '%')); m3.appendChild(document.createTextNode(' aniq')); m.appendChild(m3); r.appendChild(m); }
  return r; }

var S = { q: '', sort: 'correct', active: '', offset: 0, total: 0, busy: false, built: false, timer: null, gen: 0 };
var SORTS = [['correct', 'Eng to\'g\'ri'], ['wrong', 'Noto\'g\'ri'], ['answers', 'Faollik'], ['balance', 'Balans'], ['refs', 'Takliflar'], ['new', 'Yangi']];
function buildUsers(){
  if (S.built) return; S.built = true; var box = $('v-users');
  var bar = h('div', 'ubar'); var sr = h('div', 'search'); sr.appendChild(icon('search')); var inp = h('input'); inp.type = 'search'; inp.placeholder = 'Ism, @username yoki ID'; inp.autocomplete = 'off'; inp.setAttribute('enterkeyhint', 'search'); sr.appendChild(inp);
  inp.oninput = function(){ clearTimeout(S.timer); S.timer = setTimeout(function(){ S.q = inp.value; reload(); }, 280); };
  var fl = h('div', 'fl'); var chipEls = [];
  SORTS.forEach(function(x){ var c = h('button', 'chip' + (x[0] === S.sort ? ' on' : ''), x[1]); c.onclick = function(){ haptic('sel'); S.sort = x[0]; chipEls.forEach(function(k){ k.classList.remove('on'); }); c.classList.add('on'); reload(); }; chipEls.push(c); fl.appendChild(c); });
  var act = h('button', 'chip', 'Faqat faol'); act.onclick = function(){ haptic('sel'); S.active = S.active ? '' : '1'; act.classList.toggle('on', !!S.active); reload(); }; fl.appendChild(act);
  bar.appendChild(sr); bar.appendChild(fl); box.appendChild(bar);
  var cnt = h('div', 'cnt'); cnt.id = 'ucnt'; cnt.appendChild(h('span', '', '')); cnt.appendChild(h('span', '', '')); box.appendChild(cnt);
  var list = h('div'); list.id = 'ulist'; box.appendChild(list); var more = h('button', 'more', 'Yana yuklash'); more.id = 'umore'; more.hidden = true; more.onclick = function(){ load(false); }; box.appendChild(more);
  var sent = h('div'); sent.style.height = '1px'; box.appendChild(sent);
  if (window.IntersectionObserver) new IntersectionObserver(function(es){ if (es[0].isIntersecting && !more.hidden && !S.busy) load(false); }, { rootMargin: '400px' }).observe(sent);
  reload(); }
function reload(){ S.gen++; S.offset = 0; var list = $('ulist'); list.textContent = ''; for (var i = 0; i < 6; i++) { var k = h('div', 'sk'); k.style.height = '78px'; k.style.marginTop = '8px'; list.appendChild(k); } S.busy = false; load(true); }
function load(first){
  if (S.busy) return; S.busy = true; var gen = S.gen, list = $('ulist'), more = $('umore');
  api('/api/admin/users?sort=' + S.sort + '&limit=40&offset=' + S.offset + '&q=' + encodeURIComponent(S.q) + (S.active ? '&active=1' : '')).then(function(r){
    if (gen !== S.gen) return; if (first) list.textContent = '';
    var base = S.offset; r.items.forEach(function(u, i){ list.appendChild(userRow(u, i)); }); S.offset += r.items.length; S.total = r.total;
    var c = $('ucnt'); c.children[0].textContent = num(r.total) + ' ta foydalanuvchi'; c.children[1].textContent = 'ko\'rsatilgan: ' + num(S.offset);
    if (!r.items.length && first) { var w = h('div', 'empty'); var big = h('div', 'big'); big.appendChild(icon('search')); w.appendChild(big); w.appendChild(h('b', '', 'Hech narsa topilmadi')); w.appendChild(h('div', '', 'Boshqa so\'z bilan qidirib ko\'ring.')); list.appendChild(w); }
    more.hidden = S.offset >= S.total; S.busy = false;
  }).catch(function(e){ if (gen !== S.gen) return; S.busy = false; if (first) errorCard(list, e, reload); else if (tg && tg.showAlert) tg.showAlert('Yuklab bo\'lmadi'); }); }

// ---------- ilova ----------
function loadStats(silent){
  var box = $('v-stats'); if (!silent || !STATS) skeletonStats(box); else box.style.opacity = .6; $('rf').classList.add('spin');
  api('/api/admin/stats').then(function(s){ box.style.opacity = 1; renderStats(s); var d = new Date(); $('upd').textContent = d.toTimeString().slice(0, 5); })
    .catch(function(e){ box.style.opacity = 1; errorCard(box, e, function(){ loadStats(); }); }).then(function(){ $('rf').classList.remove('spin'); }); }
var TAB = 'stats';
function setTab(t){ if (t === TAB) return; haptic('sel'); TAB = t; $('dock').className = 'dock' + (t === 'users' ? ' u' : ''); $('b-stats').className = t === 'stats' ? 'on' : ''; $('b-users').className = t === 'users' ? 'on' : '';
  $('v-stats').className = 'view' + (t === 'stats' ? ' on' : ''); $('v-users').className = 'view' + (t === 'users' ? ' on' : ''); window.scrollTo(0, 0); tipHide(); if (t === 'users') buildUsers(); else if (STATS && $('v-stats').clientWidth) renderStats(STATS); }
$('logo').appendChild(icon('music')); $('rf').appendChild(icon('refresh'));
[['b-stats', 'bars', 'Statistika'], ['b-users', 'users', 'Foydalanuvchilar']].forEach(function(x){ var b = $(x[0]); b.appendChild(icon(x[1])); b.appendChild(h('span', '', x[2])); b.onclick = function(){ setTab(x[0] === 'b-stats' ? 'stats' : 'users'); }; });
$('rf').onclick = function(){ haptic(); if (TAB === 'stats') loadStats(true); else reload(); };
document.addEventListener('scroll', tipHide, { passive: true });
loadStats();
</script></body></html>`;
