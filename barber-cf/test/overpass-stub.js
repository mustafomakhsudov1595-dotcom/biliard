#!/usr/bin/env node
// Overpass + plitka STUB serveri (sandboxda tashqi tarmoq yo'q, shuning uchun /api/roads va /tiles/** ni oflayn sinash uchun).
//
//   node test/overpass-stub.js            (port 8799, PORT=... bilan o'zgartiriladi)
//   npx wrangler@4 dev --local --port 8788 --var OVERPASS_URL:http://127.0.0.1:8799/api/interpreter --var TILE_STUB:http://127.0.0.1:8799/tile
//
// Overpass: POST /api/interpreter (data=<QL> yoki xom matn). So'ralgan bbox (ixtiyoriy) uchun ishonarli sintetik geometriya qaytaradi.
//   Geometriya ABSOLYUT koordinatalarga bog'langan (qo'shni bo'laklarda bir xil `id`), shuning uchun Worker dedupe/kesish/soddalashtirishni sinash mumkin.
//   Yo'l sinflari QL dagi highway=~ ro'yxatiga mos filtrlanadi (z bo'yicha sinf filtri sinaladi).
//   "Maxsus zonalar" (bbox janubiy kengligi s bo'yicha):
//     43 <= s < 44  : ZICH ko'cha to'ri (javob hajmi limitini sinash)
//     44 <= s < 45  : 504 Gateway Timeout
//     45 <= s < 46  : 429 Too Many Requests
//     46 <= s < 47  : 12 soniya osilib qoladi (mijoz timeouti sinovi)
//     47 <= s       : 200, lekin `remark: runtime error` (bo'sh) — keyingi provayderga o'tish sinovi
// GET /api/status : oddiy matn (tilecheck uchun emas, qo'shimcha).
// Plitka: GET /tile/<id>/<z>/<x>/<y>  (id: cv1 cv2 cd1 cd2 osm esri1 esri2) — haqiqiy PNG/JPEG.
//   Rejim: POST /ctl {"cv1":"503","osm":"ok"}  (ok | 404 | 429 | 503 | html | hang | slow) ; GET /ctl — joriy holat; POST /ctl/reset
// Hisob: GET /stats  (provayder bo'yicha so'rovlar soni), POST /stats/reset
const http = require('http'), zlib = require('zlib');
const PORT = +process.env.PORT || 8799;

/* ---------------- sintetik geometriya ---------------- */
const NAMES = ['Amir Temur', 'Navoiy', 'Bobur', 'Mustaqillik', 'Shota Rustaveli', "Mirzo Ulug'bek", 'Olmazor', 'Chilonzor', 'Yunusobod', 'Sharof Rashidov',
  'Abdulla Qodiriy', "Buyuk Ipak Yo'li", 'Furqat', 'Muqimiy', 'Qatortol', 'Taraqqiyot', 'Gagarin', 'Bunyodkor', "Farg'ona yo'li", 'Oybek', 'Lutfiy', 'Zulfiyaxonim'];
const hash = (a, b = 0, c = 0) => { let v = (a * 73856093) ^ (b * 19349663) ^ (c * 83492791); v = Math.imul(v ^ (v >>> 13), 1274126177); return ((v ^ (v >>> 16)) >>> 0) / 4294967295; };
const r5 = v => +v.toFixed(5);
const pt = (la, ln) => ({ lat: r5(la), lon: r5(ln) });
const way = (id, tags, pts) => ({ type: 'way', id, tags, geometry: pts.map(p => pt(p[0], p[1])) });
const name = (h, i) => h < 0.08 ? undefined : `${NAMES[i % NAMES.length]} ${h > 0.7 ? "shoh ko'chasi" : "ko'chasi"}`;
const tg = o => { const t = {}; for (const k in o) if (o[k] !== undefined) t[k] = o[k]; return t; };

function parseQL(ql) {
  const bb = /\(\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\)/.exec(ql);
  if (!bb) return null;
  const hw = /\["highway"~"\^\(([^)]*)\)\$"\]/.exec(ql);
  return { s: +bb[1], w: +bb[2], n: +bb[3], e: +bb[4], hw: new Set(hw ? hw[1].split('|') : []), parks: /leisure/.test(ql), water: /natural|waterway/.test(ql) };
}

function generate(q) {
  const { s, w, n, e } = q, out = [];
  const dense = s >= 43 && s < 44;
  const LS = dense ? 0.00055 : 0.0026, GS = dense ? 0.0007 : 0.0032, D = 0.05;
  const ok = c => q.hw.has(c);
  // E-W ko'chalar (har bir 0.05° uzunlikdagi bo'lak alohida way), N-S ko'chalar
  for (let k = Math.ceil(s / LS); k <= Math.floor(n / LS); k++) {
    const cls = k % 8 === 0 ? 'secondary' : k % 4 === 0 ? 'tertiary' : k % 5 === 0 ? 'unclassified' : 'residential';
    if (!ok(cls)) continue;
    for (let d = Math.floor(w / D); d <= Math.floor(e / D); d++) {
      const pts = []; let off = 0;
      for (let ln = d * D; ln <= (d + 1) * D + 1e-9; ln += 0.001) { off += (hash(k, d, Math.round(ln * 1e4)) - 0.5) * 0.00006; off *= 0.9; pts.push([k * LS + off + 0.0004 * Math.sin(ln * 900 + k), ln]); }
      out.push(way(2e12 + k * 1e6 + d + 1000, tg({ highway: cls, name: name(hash(k, 1), k * 7) }), pts));
    }
  }
  for (let m = Math.ceil(w / GS); m <= Math.floor(e / GS); m++) {
    const cls = m % 7 === 0 ? 'secondary' : m % 3 === 0 ? 'tertiary' : 'residential';
    if (!ok(cls)) continue;
    for (let d = Math.floor(s / D); d <= Math.floor(n / D); d++) {
      const pts = []; let off = 0;
      for (let la = d * D; la <= (d + 1) * D + 1e-9; la += 0.001) { off += (hash(m, d, Math.round(la * 1e4)) - 0.5) * 0.00007; off *= 0.9; pts.push([la, m * GS + off + 0.0004 * Math.sin(la * 800 + m)]); }
      out.push(way(3e12 + m * 1e6 + d + 1000, tg({ highway: cls, name: name(hash(m, 2), m * 11 + 3) }), pts));
    }
  }
  // xizmat yo'llari (service) va piyoda yo'llar (footway) — har bir blokda
  if (ok('service') || ok('footway') || ok('path')) {
    const bk = dense ? 1 : 1;
    for (let k = Math.ceil(s / LS) - 1; k <= Math.floor(n / LS); k += bk) for (let m = Math.ceil(w / GS) - 1; m <= Math.floor(e / GS); m += bk) {
      const h = hash(k, m, 7);
      const la0 = k * LS, ln0 = m * GS;
      if (ok('service') && h > 0.45) out.push(way(4e12 + k * 1e6 + m + 1000, tg({ highway: 'service', service: h > 0.9 ? 'parking_aisle' : undefined, name: undefined }),
        [[la0 + LS * 0.5, ln0 + GS * 0.05], [la0 + LS * 0.5 + 0.0001, ln0 + GS * 0.5], [la0 + LS * 0.5, ln0 + GS * 0.95]]));
      if (ok('footway') && h < 0.4) out.push(way(5e12 + k * 1e6 + m + 1000, tg({ highway: h < 0.1 ? 'steps' : 'footway' }),
        [[la0 + LS * 0.1, ln0 + GS * 0.2], [la0 + LS * 0.4, ln0 + GS * 0.5], [la0 + LS * 0.8, ln0 + GS * 0.7]]));
    }
  }
  // diagonal prospektlar: lat = m*(lng-69) + c
  for (const [slope, sp, cls, nm, kind] of [[0.55, 0.09, 'primary', 'prospekti', 6], [-0.8, 0.13, 'trunk', "shoh yo'li", 7]]) {
    if (!ok(cls)) continue;
    const cs = [[s, w], [s, e], [n, w], [n, e]].map(([la, ln]) => la - slope * (ln - 69));
    for (let a = Math.ceil(Math.min(...cs) / sp); a <= Math.floor(Math.max(...cs) / sp); a++) {
      for (let d = Math.floor(w / D); d <= Math.floor(e / D); d++) {
        const pts = []; for (let ln = d * D; ln <= (d + 1) * D + 1e-9; ln += 0.002) pts.push([slope * (ln - 69) + a * sp + 0.0006 * Math.sin(ln * 300), ln]);
        out.push(way(kind * 1e12 + (a + 100000) * 1e4 + d + 1000, tg({ highway: cls, name: `${NAMES[(a + 100000) % NAMES.length]} ${nm}`, ref: kind === 7 ? 'A' + Math.abs(a % 9) : undefined }), pts));
      }
    }
  }
  // magistral (motorway): lat = 0.4*b + 0.1 + to'lqin
  if (ok('motorway')) for (let b = Math.floor((s - 0.13) / 0.4); b <= Math.floor((n + 0.03) / 0.4); b++) {
    const c = 0.4 * b + 0.1; if (c + 0.03 < s || c - 0.03 > n) continue;
    for (let d = Math.floor(w / D); d <= Math.floor(e / D); d++) {
      const pts = []; for (let ln = d * D; ln <= (d + 1) * D + 1e-9; ln += 0.002) pts.push([c + 0.02 * Math.sin(ln * 35) + 0.0008 * Math.sin(ln * 500), ln]);
      out.push(way(8e12 + (b + 1000) * 1e4 + d + 1000, tg({ highway: 'motorway', name: "Katta halqa yo'li", ref: 'M' + (b % 90) }), pts));
    }
  }
  if (q.water) {
    // daryo: lat = 0.25*b + 0.06 + to'lqin ; kanal
    for (const [off, amp, fq, cls, nm, kind] of [[0.06, 0.012, 60, 'river', 'Daryo', 9], [0.17, 0.008, 80, 'canal', 'Kanal', 10]]) {
      for (let b = Math.floor((s - off - amp - 0.01) / 0.25); b <= Math.floor((n - off + amp + 0.01) / 0.25); b++) {
        const c = 0.25 * b + off; if (c + amp + 0.005 < s || c - amp - 0.005 > n) continue;
        for (let d = Math.floor(w / D); d <= Math.floor(e / D); d++) {
          const pts = []; for (let ln = d * D; ln <= (d + 1) * D + 1e-9; ln += 0.001) pts.push([c + amp * Math.sin(ln * fq) + 0.004 * Math.sin(ln * 200), ln]);
          out.push(way(kind * 1e12 + (b + 1000) * 1e4 + d + 1000, tg({ waterway: cls, name: `${nm} ${b % 7}` }), pts));
        }
      }
    }
    // ko'llar (yopiq poligon): markazlar 0.3° x 0.4° to'rida
    for (let a = Math.floor((s - 0.02) / 0.3); a <= Math.floor((n + 0.02) / 0.3); a++) for (let b = Math.floor((w - 0.03) / 0.4); b <= Math.floor((e + 0.03) / 0.4); b++) {
      const cla = 0.3 * a + 0.05, cln = 0.4 * b + 0.1;
      if (cla + 0.013 < s || cla - 0.013 > n || cln + 0.019 < w || cln - 0.019 > e) continue;
      const ring = []; for (let k = 0; k < 28; k++) { const t = k / 28 * 2 * Math.PI; ring.push([cla + 0.012 * Math.sin(t) * (1 + 0.1 * Math.sin(t * 5)), cln + 0.018 * Math.cos(t)]); }
      ring.push(ring[0]);
      out.push(way(11e12 + (a + 1000) * 1e4 + b + 1000, tg({ natural: 'water', name: `Ko'l ${a % 5}` }), ring));
    }
  }
  if (q.parks) {
    // parklar: har 0.02° blokda hash bo'yicha
    for (let a = Math.floor(s / 0.02) - 1; a <= Math.floor(n / 0.02); a++) for (let b = Math.floor(w / 0.02) - 1; b <= Math.floor(e / 0.02); b++) {
      const h = hash(a, b, 99); if (h > 0.2) continue;
      const la = a * 0.02 + 0.003, ln = b * 0.02 + 0.003, hh = 0.008 + h * 0.03, ww = 0.01 + h * 0.04;
      const A = [la, ln], B = [la, ln + ww], C = [la + hh, ln + ww], Dd = [la + hh, ln];
      if (la + hh < s || la > n || ln + ww < w || ln > e) continue;
      if (h < 0.15) out.push(way(12e12 + (a + 1000) * 1e4 + b + 1000, tg({ leisure: 'park', name: `Bog' ${(a + b) % 9}` }), [A, B, C, Dd, A]));
      else { // multipolygon: ikki outer way (biri teskari yo'nalishda) — halqa yig'ish (stitch) sinovi
        out.push({ type: 'relation', id: 13e12 + (a + 1000) * 1e4 + b + 1000, tags: tg({ type: 'multipolygon', leisure: 'park', name: `Markaziy bog' ${(a + b) % 9}` }),
          members: [{ type: 'way', ref: 1, role: 'outer', geometry: [A, B, C].map(p => pt(p[0], p[1])) }, { type: 'way', ref: 2, role: 'outer', geometry: [A, Dd, C].map(p => pt(p[0], p[1])) },
            { type: 'way', ref: 3, role: 'inner', geometry: [[la + hh * 0.3, ln + ww * 0.3], [la + hh * 0.3, ln + ww * 0.6], [la + hh * 0.6, ln + ww * 0.6], [la + hh * 0.3, ln + ww * 0.3]].map(p => pt(p[0], p[1])) }] });
      }
    }
  }
  return out;
}

/* ---------------- PNG / JPEG ---------------- */
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = b => { let c = 0xffffffff; for (const x of b) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function chunk(type, data) { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td)); return Buffer.concat([len, td, crc]); }
function png(w, h, fn) {
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (w * 3 + 1)] = 0; for (let x = 0; x < w; x++) { const [r, g, b] = fn(x, y); const o = y * (w * 3 + 1) + 1 + x * 3; raw[o] = r; raw[o + 1] = g; raw[o + 2] = b; } }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
const JPG = Buffer.from('/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=', 'base64');
const HUE = { cv1: [243, 239, 233], cv2: [233, 243, 239], cd1: [28, 28, 34], cd2: [34, 28, 28], osm: [242, 239, 230], esri1: [60, 80, 50], esri2: [50, 70, 60] };
function tileImg(id, z, x, y) {
  if (id.startsWith('esri')) return { ct: 'image/jpeg', buf: JPG };
  const base = HUE[id] || [200, 200, 200];
  return { ct: 'image/png', buf: png(64, 64, (px, py) => { const g = (px % 16 === 0 || py % 16 === 0) ? 18 : 0; const h = Math.round(hash(z, x, y) * 30); return [Math.min(255, base[0] - g + h), Math.min(255, base[1] - g + h), Math.min(255, base[2] - g)]; }) };
}

/* ---------------- server ---------------- */
const MODE = {}, HITS = {};
const hit = k => { HITS[k] = (HITS[k] || 0) + 1; };
const send = (res, code, body, ct = 'application/json', extra = {}) => { res.writeHead(code, { 'content-type': ct, ...extra }); res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body)); };
const readBody = req => new Promise(r => { const c = []; req.on('data', d => c.push(d)); req.on('end', () => r(Buffer.concat(c).toString('utf8'))); });

http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x');
  try {
    if (u.pathname === '/api/status') return send(res, 200, 'Connected as: stub\nRate limit: 0\n2 slots available now.\n', 'text/plain');
    if (u.pathname === '/api/interpreter') {
      hit('interpreter');
      let body = await readBody(req); if (/^data=/.test(body)) body = decodeURIComponent(body.slice(5).replace(/\+/g, ' '));
      const q = parseQL(body);
      if (!q) return send(res, 400, 'bad query', 'text/plain');
      const t0 = Date.now(), zone = q.s >= 47 ? 'remark' : q.s >= 46 ? 'hang' : q.s >= 45 ? '429' : q.s >= 44 ? '504' : q.s >= 43 ? 'dense' : 'ok';
      if (zone === '504') { hit('interpreter_504'); return send(res, 504, '<html>Gateway Timeout</html>', 'text/html'); }
      if (zone === '429') { hit('interpreter_429'); return send(res, 429, 'Too Many Requests', 'text/plain', { 'retry-after': '5' }); }
      if (zone === 'hang') { hit('interpreter_hang'); return void setTimeout(() => { try { send(res, 200, { elements: [] }); } catch { /* yopilgan */ } }, 12000); }
      if (zone === 'remark') { hit('interpreter_remark'); return send(res, 200, { version: 0.6, generator: 'stub', elements: [], remark: 'runtime error: Query timed out in "query" at line 3 after 25 seconds.' }); }
      const els = generate(q);
      console.log(`[stub] ${zone} bbox=${q.s},${q.w},${q.n},${q.e} hw=${[...q.hw].length} -> ${els.length} el ${Date.now() - t0}ms`);
      return send(res, 200, { version: 0.6, generator: 'Overpass stub', osm3s: { copyright: 'synthetic' }, elements: els });
    }
    if (u.pathname === '/ctl' || u.pathname === '/ctl/reset') {
      if (u.pathname === '/ctl/reset') { for (const k in MODE) delete MODE[k]; return send(res, 200, MODE); }
      if (req.method === 'POST') Object.assign(MODE, JSON.parse((await readBody(req)) || '{}'));
      return send(res, 200, MODE);
    }
    if (u.pathname === '/stats') return send(res, 200, HITS);
    if (u.pathname === '/stats/reset') { for (const k in HITS) delete HITS[k]; return send(res, 200, HITS); }
    const tm = u.pathname.match(/^\/tile\/(\w+)\/(\d+)\/(\d+)\/(\d+)$/);
    if (tm) {
      const [id, z, x, y] = [tm[1], +tm[2], +tm[3], +tm[4]], mode = MODE[id] || 'ok';
      hit('tile:' + id); hit(`tile:${id}:${mode}`);
      if (mode === '404') return send(res, 404, 'nope', 'text/plain');
      if (mode === '429') return send(res, 429, 'slow down', 'text/plain');
      if (mode === '503') return send(res, 503, 'down', 'text/plain');
      if (mode === 'html') return send(res, 200, '<html>captive portal</html>', 'text/html');
      if (mode === 'hang') return void setTimeout(() => { try { send(res, 200, 'late', 'text/plain'); } catch { /* */ } }, 9000);
      if (mode === 'slow') await new Promise(r => setTimeout(r, 700));
      const t = tileImg(id, z, x, y);
      return send(res, 200, t.buf, 'application/octet-stream', { 'x-stub-ct': t.ct }); // content-type ataylab noto'g'ri: Worker "sniff" qilishi kerak
    }
    send(res, 404, 'yo\'q', 'text/plain');
  } catch (e) { try { send(res, 500, String(e && e.message), 'text/plain'); } catch { /* */ } }
}).listen(PORT, '127.0.0.1', () => console.log(`[stub] http://127.0.0.1:${PORT}  (Overpass: /api/interpreter, plitka: /tile/<id>/z/x/y, boshqaruv: /ctl, hisob: /stats)`));
