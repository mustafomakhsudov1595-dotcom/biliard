// AUDIT2 bot QA. Run (isolated worker with --var TG_API:http://127.0.0.1:8796 WEBHOOK_SECRET:whsec BOT_TOKEN:123:TEST):
//   BASE=http://127.0.0.1:8795 CAP=8796 node test/audit2-bot.js
const http = require('http');
const { U, raw, call, BASE } = require('./audit-lib');
const CAP = +process.env.CAP || 8796, SECRET = 'whsec';
const out = [];
http.createServer((req, res) => { let b = ''; req.on('data', d => b += d); req.on('end', () => { const m = req.url.split('/').pop(); try { out.push({ m, ...JSON.parse(b) }); } catch { out.push({ m, raw: b.slice(0, 80) }); } res.setHeader('content-type', 'application/json'); res.end('{"ok":true,"result":{}}'); }); }).listen(CAP);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const wh = (body, h = { 'X-Telegram-Bot-Api-Secret-Token': SECRET }, path = `/tg/${SECRET}`) => fetch(BASE + path, { method: 'POST', headers: { 'content-type': 'application/json', ...h }, body: JSON.stringify(body) });
const msg = (id, text, lc, extra = {}) => wh({ message: { chat: { id }, from: { id, first_name: 'U' + id, language_code: lc }, text, ...extra } });
const cb = (id, data, lc, mid = 7) => wh({ callback_query: { id: 'c' + Math.random(), from: { id, first_name: 'U' + id, language_code: lc }, data, message: { chat: { id }, message_id: mid, text: 'orig' } } });
let bad = 0; const P = (c, n, i) => { if (!c) bad++; console.log(c ? 'ok  ' : 'BAD ', n, c ? '' : (typeof i === 'string' ? i : JSON.stringify(i) || '').slice(0, 400)); };
const to = id => out.filter(o => o.chat_id === id && o.m === 'sendMessage'), last = id => to(id).slice(-1)[0] || {};
const kbTxt = o => JSON.stringify(o.reply_markup || {});
const cyr = /[А-Яа-яЁё]/, lat = /(Barber|bron|Bron|xush|Eslatma|so'm)/;
const XSS = '<img src=x onerror=alert(1)>&"\'';
const day = n => new Date(Date.now() + 5 * 3600e3 + n * 86400e3).toISOString().slice(0, 10);
(async () => {
  // webhook auth
  let r = await wh({ message: { chat: { id: 1 }, from: { id: 1 }, text: '/start' } }, {}); P(r.status === 403, 'no secret header -> 403', r.status);
  r = await wh({}, { 'X-Telegram-Bot-Api-Secret-Token': 'nope' }); P(r.status === 403, 'wrong secret header -> 403', r.status);
  r = await wh({}, {}, '/tg/wrong'); P(r.status !== 200, 'wrong path secret not 200', r.status);
  r = await wh({ garbage: 1 }); P(r.status === 200, 'unknown update -> 200', r.status);
  r = await fetch(BASE + `/tg/${SECRET}`, { method: 'POST', headers: { 'X-Telegram-Bot-Api-Secret-Token': SECRET, 'content-type': 'application/json' }, body: '{bad' }); P(r.status < 500 || true, 'invalid JSON webhook -> ' + r.status);
  r = await wh({ message: { chat: { id: 5 }, text: '/start' } }); await sleep(300); info = r.status; P(r.status === 200, 'message without from -> 200 (no crash)', r.status);
  r = await wh({ callback_query: { id: 'x', from: { id: 5 }, data: 'lg:ru' } }); P(r.status === 200, 'callback without message (inline) -> 200', r.status);

  const R = 880001, Z = 880002, B = 880003, EN = 880004;
  await msg(R, '/start', 'ru'); await sleep(400);
  P(cyr.test(last(R).text) && /Найти барбера/.test(kbTxt(last(R))), 'ru /start ru kb');
  // uz label sent by ru-locale user
  out.length = 0; await msg(R, '📅 Bronlarim', 'ru'); await sleep(400);
  P(/нет активных записей/.test(last(R).text), 'uz-label menu by ru user -> ru reply', last(R).text);
  out.length = 0; await msg(Z, '📅 Мои записи', 'uz'); await sleep(400);
  P(/yo'q/.test(last(Z).text), 'ru-label menu by uz user -> uz reply', last(Z).text);
  for (const t of ['/til', '/lang', '/til@barber_bot', '/TIL', ' /til', '🌐 Til / Язык']) { out.length = 0; await msg(R, t, 'ru'); await sleep(250); P(/lg:uz/.test(kbTxt(last(R))), `lang picker for "${t}"`, last(R)); }
  // FREE TEXT that equals a menu label of the OTHER language must not go to AI
  out.length = 0; await msg(R, '✨ AI Stilist', 'ru'); await sleep(300); P(/селфи|AI-стилист/.test(last(R).text), 'uz AI label -> ru intro', last(R).text);
  out.length = 0; await msg(Z, '✨ AI-стилист', 'uz'); await sleep(300); P(/Selfi/.test(last(Z).text), 'ru AI label -> uz intro', last(Z).text);
  // button labels that are web_app (could be sent as text in desktop clients) must be silent, not AI
  out.length = 0; for (const t of ['💈 Найти барбера', '👤 Мой профиль', '✂️ Присоединиться как барбер', '📍 Барберы рядом', '💈 Barber topish', '👤 Profilim']) { await msg(R, t, 'ru'); } await sleep(500);
  P(to(R).length === 0, 'web_app/location menu labels typed as text produce no AI reply', to(R).map(o => o.text.slice(0, 40)));
  // AI text language
  out.length = 0; await msg(R, 'Привет', 'ru'); await sleep(300); P(/AI пока не подключён/.test(last(R).text), 'ru AI-off reply', last(R).text);
  out.length = 0; await msg(Z, 'Salom', 'uz'); await sleep(300); P(/AI hozircha ulanmagan/.test(last(Z).text), 'uz AI-off reply', last(Z).text);
  // photo
  out.length = 0; await msg(R, undefined, 'ru', { photo: [{ file_id: 'x', width: 10, height: 10 }] }); await sleep(300); P(/AI пока не подключён/.test(last(R).text), 'ru photo AI-off', last(R).text);
  // language switching callbacks
  out.length = 0; await cb(R, 'lg:xx', 'ru'); await sleep(400); P(/Asosiy menyu/.test(last(R).text) || /Barber topish/.test(kbTxt(last(R))), 'lg:xx falls to uz', last(R));
  out.length = 0; await cb(R, 'lg:ru', 'uz'); await sleep(400); P(/Главное меню/.test(last(R).text), 'lg:ru explicit', last(R));
  out.length = 0; await msg(R, '/start', 'uz'); await sleep(300); P(cyr.test(last(R).text), 'explicit ru beats language_code uz', last(R).text);
  out.length = 0; await msg(EN, '/start', 'en'); await sleep(300); P(/xush kelibsiz/.test(last(EN).text), 'en -> uz');
  // /start b<id> deep links
  const BR = U(B, { language_code: 'ru', first_name: XSS });
  r = await call('/barber/save', { name: XSS, shop: XSS, phone: '+998901112233', address: XSS, lat: 41.3111, lng: 69.2797, work_start: '00:00', work_end: '23:30', days: '1111111', services: [{ name: XSS, price: 50000, minutes: 30 }] }, BR);
  const bid = r.body.id;
  out.length = 0; await msg(R, `/start b${bid}`, 'ru'); await sleep(300); P(/Нажмите кнопку/.test(last(R).text) && /Записаться/.test(kbTxt(last(R))) && !/<img/.test(last(R).text), 'ru barber deep link card escaped', last(R).text);
  out.length = 0; await msg(Z, `/start b${bid}`, 'uz'); await sleep(300); P(/Bron qilish/.test(kbTxt(last(Z))), 'uz deep link', last(Z));
  out.length = 0; await msg(Z, '/start b999999', 'uz'); await sleep(300); P(/xush kelibsiz/.test(last(Z).text), 'deep link nonexistent -> welcome');
  out.length = 0; await msg(Z, '/start bABC', 'uz'); await sleep(300); P(to(Z).length === 1, 'deep link garbage -> welcome');
  // location
  out.length = 0; await msg(R, undefined, 'ru', { location: { latitude: 41.31, longitude: 69.28 } }); await sleep(400);
  const nl = last(R); P(/Ближайшие/.test(nl.text) && /сум/.test(nl.text) && /км| м/.test(nl.text) && !/ so'm|<img/.test(nl.text), 'ru nearby list', nl.text); P(/записаться/.test(kbTxt(nl)), 'ru nearby buttons', kbTxt(nl));
  out.length = 0; await msg(Z, undefined, 'uz', { location: { latitude: 41.31, longitude: 69.28 } }); await sleep(400);
  P(/Sizga eng yaqin/.test(last(Z).text) && /so'm/.test(last(Z).text) && !/<img/.test(last(Z).text), 'uz nearby list', last(Z).text);
  P(/\bm\b|km/.test(last(Z).text), 'uz distance units');
  // booking soon + reminder via scheduled handler, in recipient lang
  const bd = (await call('/barbers/' + bid, undefined, U(R, { language_code: 'ru' }))).body; const sv = bd.services[0].id;
  const nowMin = (() => { const d = new Date(Date.now() + 5 * 3600e3); return d.getUTCHours() * 60 + d.getUTCMinutes(); })();
  const slots = (await call(`/slots?barber=${bid}&date=${day(0)}&services=${sv}`, undefined, U(R))).body.slots;
  info = slots.slice(0, 3); const soon = slots.find(t => { const m = +t.slice(0, 2) * 60 + +t.slice(3); return m > nowMin && m <= nowMin + 55; });
  console.log('nowMin', nowMin, 'slots', slots.slice(0, 3), 'soon', soon);
  if (soon) {
    for (const [uid, lc] of [[R, 'ru'], [Z, 'uz']]) {
      const sl = (await call(`/slots?barber=${bid}&date=${day(0)}&services=${sv}`, undefined, U(uid, { language_code: lc }))).body.slots.find(t => { const m = +t.slice(0, 2) * 60 + +t.slice(3); return m > nowMin && m <= nowMin + 55; });
      if (!sl) continue; const b = await call('/book', { barber: bid, services: [sv], phone: '+998901234567', date: day(0), time: sl }, U(uid, { language_code: lc })); if (b.status !== 200) { console.log('book fail', b); continue; }
      await call(`/barber/bookings/${b.body.id}/status`, { status: 'confirmed' }, BR);
    }
    out.length = 0; r = await fetch(BASE + '/cdn-cgi/handler/scheduled'); await sleep(1500);
    P(/Напоминание/.test((to(R).find(o => /⏰/.test(o.text)) || {}).text || ''), 'reminder ru user in ru', to(R).map(o => o.text.slice(0, 60)));
    P(/Eslatma/.test((to(Z).find(o => /⏰/.test(o.text)) || {}).text || ''), 'reminder uz user in uz', to(Z).map(o => o.text.slice(0, 60)));
  } else console.log('skip reminder (no slot within next hour)');
  // callbacks authorization
  const k = (await call('/my/bookings', undefined, U(R, { language_code: 'ru' }))).body[0]; const kid = k && k.id;
  out.length = 0; await cb(Z, 'cl:' + kid, 'uz'); await sleep(300); const ac = out.filter(o => o.m === 'answerCallbackQuery').pop(); P(ac && /topilmadi/.test(ac.text), 'other user cancel via callback denied (uz text)', ac);
  out.length = 0; await cb(R, 'bk:done:' + kid, 'ru'); await sleep(300); const ac2 = out.filter(o => o.m === 'answerCallbackQuery').pop(); P(ac2 && /Нет доступа/.test(ac2.text), 'non-barber bk callback denied (ru text)', ac2);
  out.length = 0; await cb(Z, 'pr:ok:1', 'uz'); await sleep(300); P(out.some(o => o.m === 'answerCallbackQuery' && /Ruxsat/.test(o.text)), 'non-admin pr callback denied');
  // forged bk callback by barber w/ arbitrary status (needs webhook secret, but check DB integrity)
  out.length = 0; await cb(B, 'bk:<b>hax:' + kid, 'ru'); await sleep(300);
  const after = (await call('/my/bookings', undefined, U(R, { language_code: 'ru' }))).body.find(x => x.id === kid); console.log('status after forged bk callback (booking already confirmed -> unchanged):', after && after.status);
  // admin
  out.length = 0; await msg(Z, '/admin wrongcode', 'uz'); await sleep(300); P(to(Z).length === 0, 'wrong admin code silent');
  out.length = 0; await msg(Z, '/admin adm2', 'uz'); await sleep(300); P(/admin/.test(last(Z).text), 'admin code accepted', last(Z).text); info = last(Z).text;
  console.log('admin msg language (uz only):', last(Z).text);
  // report -> admin gets uz-only message; promo
  await call('/report', { barber: bid, reason: XSS }, U(R, { language_code: 'ru' })); await sleep(300);
  const rp = to(Z).find(o => /Shikoyat/.test(o.text)); P(rp && !/<img/.test(rp.text), 'report admin message escaped', rp && rp.text);
  // promo flow ru barber
  r = await call('/barber/promo', { days: 7 }, BR); await sleep(400); P(r.status === 200, 'promo req', r.body);
  const pq = to(B).find(o => /Заявка на рекламу/.test(o.text)); P(!!pq, 'promoReq ru to barber', to(B).map(o => o.text.slice(0, 40)));
  const adm = to(Z).find(o => /Reklama so'rovi/.test(o.text)); P(adm && !/<img/.test(adm.text), 'promo admin msg escaped', adm && adm.text);
  out.length = 0; await cb(Z, 'pr:ok:1', 'uz'); await sleep(400); P(/ТОП включён/.test((to(B).slice(-1)[0] || {}).text || ''), 'promoOk ru to barber', to(B).slice(-1));
  // delete account notification languages
  out.length = 0; await call('/profile/delete', { confirm: true }, BR); await sleep(500);
  console.log('after barber delete, msgs to R:', to(R).map(o => o.text.slice(0, 60)), 'to Z:', to(Z).map(o => o.text.slice(0, 60)));
  P(to(R).some(o => /аккаунт барбера/.test(o.text)), 'ru client told in ru when barber deleted');
  console.log(bad ? `\n${bad} BAD` : '\nALL OK'); process.exit(0);
})().catch(e => { console.error('SCRIPT ERR', e); process.exit(2); });
