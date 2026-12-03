// Bot uz/ru testi. Ishga tushirish (alohida worker, TG_API capture serverga qaratilgan):
//   CAP=8793 BASE=http://127.0.0.1:8792 node test/bot-lang.js   (worker: wrangler dev --local --port 8792 --var TG_API:http://127.0.0.1:8793 ...)
const http = require('http'), { api, BASE } = require('./lib');
const CAP = +process.env.CAP || 8793, SECRET = 'whsec';
const out = [];
http.createServer((req, res) => { let b = ''; req.on('data', d => b += d); req.on('end', () => { const m = req.url.split('/').pop(); try { out.push({ m, ...JSON.parse(b) }); } catch { out.push({ m, raw: b.slice(0, 80) }); } res.setHeader('content-type', 'application/json'); res.end('{"ok":true,"result":{}}'); }); }).listen(CAP);
const wh = body => fetch(`${BASE}/tg/${SECRET}`, { method: 'POST', headers: { 'content-type': 'application/json', 'X-Telegram-Bot-Api-Secret-Token': SECRET }, body: JSON.stringify(body) });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const msg = (id, text, lc, extra = {}) => wh({ message: { chat: { id }, from: { id, first_name: 'U' + id, language_code: lc }, text, ...extra } });
const cb = (id, data, lc) => wh({ callback_query: { id: 'c', from: { id, first_name: 'U' + id, language_code: lc }, data, message: { chat: { id }, message_id: 7, text: 'x' } } });
let fails = 0;
const ok = (c, name, info) => { if (!c) fails++; console.log(c ? 'PASS' : 'FAIL', name, c ? '' : (info || '')); };
const to = id => out.filter(o => o.chat_id === id && o.m === 'sendMessage');
const last = id => to(id).slice(-1)[0] || {};
const U = (id, lc) => ({ id, first_name: 'T' + id, username: 'u' + id, language_code: lc });
(async () => {
  const R = 710001, Z = 710002, B = 710003; // ru mijoz, uz mijoz, barber
  await msg(R, '/start', 'ru'); await sleep(500);
  ok(/Добро пожаловать/.test(last(R).text) && /Найти барбера/.test(JSON.stringify(last(R).reply_markup)) && /Til \/ Язык/.test(JSON.stringify(last(R).reply_markup)), 'ru /start + ru keyboard', JSON.stringify(last(R)).slice(0, 300));
  await msg(Z, '/start', 'uz'); await sleep(500);
  ok(/xush kelibsiz/.test(last(Z).text) && /Barber topish/.test(JSON.stringify(last(Z).reply_markup)), 'uz /start + uz keyboard');
  const en = 710009; await msg(en, '/start', 'en'); await sleep(400);
  ok(/xush kelibsiz/.test(last(en).text), 'en -> uz default');
  // MENU matching in both languages
  await msg(R, '✨ AI-стилист', 'ru'); await sleep(400);
  ok(/AI-стилист/.test(last(R).text) && /селфи/.test(last(R).text), 'ru AI menu');
  await msg(Z, '✨ AI Stilist', 'uz'); await sleep(400);
  ok(/Selfi yuboring/.test(last(Z).text), 'uz AI menu');
  await msg(R, '📅 Мои записи', 'ru'); await sleep(400);
  ok(/нет активных записей/.test(last(R).text), 'ru bookings menu');
  await msg(R, 'Какая стрижка мне подойдёт?', 'ru'); await sleep(400);
  ok(/AI пока не подключён/.test(last(R).text), 'ru free text -> ru AI reply (no key)');
  // /til
  await msg(R, '/til', 'ru'); await sleep(400);
  ok(/Til|Язык/.test(last(R).text) && /lg:ru/.test(JSON.stringify(last(R).reply_markup)) && /lg:uz/.test(JSON.stringify(last(R).reply_markup)), '/til keyboard');
  await msg(R, '🌐 Til / Язык', 'ru'); await sleep(300);
  ok(/lg:uz/.test(JSON.stringify(last(R).reply_markup)), 'language menu button');
  await cb(R, 'lg:uz', 'ru'); await sleep(500);
  ok(/Asosiy menyu/.test(last(R).text) && /Barber topish/.test(JSON.stringify(last(R).reply_markup)), 'switch ru->uz via callback (explicit wins over language_code)', JSON.stringify(last(R)));
  let me = await api('/me', undefined, U(R, 'ru')); ok(me.body && me.body.lang === 'uz', 'GET /api/me lang uz after explicit choice', JSON.stringify(me.body));
  let r = await api('/lang', { lang: 'ru' }, U(R, 'ru')); ok(r.status === 200 && r.body.lang === 'ru', 'POST /api/lang ru');
  me = await api('/me', undefined, U(R, 'ru')); ok(me.body.lang === 'ru', 'GET /api/me lang ru');
  r = await api('/lang', { lang: 'de' }, U(R, 'ru')); ok(r.status === 400 && /Неверный язык/.test(r.body.error), 'bad lang -> ru error', JSON.stringify(r));
  r = await api('/lang', { lang: 'de' }, U(Z, 'uz')); ok(r.status === 400 && /noto'g'ri/.test(r.body.error), 'bad lang -> uz error');
  await msg(R, '/start', 'ru'); await sleep(400);
  ok(/Добро пожаловать/.test(last(R).text), 'after API switch bot speaks ru');
  // API errors language-aware
  me = await api('/me', undefined, U(Z, 'uz')); ok(me.body.lang === 'uz', 'uz me lang');
  r = await api('/barber/bookings', undefined, U(R, 'ru')); ok(r.status === 403 && r.body.error === 'Вы не барбер', 'ru error Вы не барбер', JSON.stringify(r));
  r = await api('/barber/bookings', undefined, U(Z, 'uz')); ok(r.status === 403 && r.body.error === 'Barber emas', 'uz error default');
  // barber registers (ru), service
  await api('/lang', { lang: 'ru' }, U(B, 'ru'));
  r = await api('/barber/save', { name: 'Алишер', phone: '+998901112233', lat: 41.31, lng: 69.28, address: 'Ташкент', services: [{ name: 'Стрижка', price: 50000, minutes: 30 }] }, U(B, 'ru'));
  ok(r.status === 200, 'barber saved', JSON.stringify(r)); const bid = r.body.id;
  const bd = await api('/barbers/' + bid, undefined, U(Z, 'uz')); const svc = bd.body.services[0].id;
  const d = new Date(Date.now() + 5 * 3600e3 + 86400e3 * 2); const date = d.toISOString().slice(0, 10);
  const slots = (await api(`/slots?barber=${bid}&date=${date}&services=${svc}`, undefined, U(Z, 'uz'))).body.slots;
  ok(slots.length > 2, 'slots exist');
  out.length = 0;
  r = await api('/book', { barber: bid, services: [svc], phone: '+998907776655', date, time: slots[0] }, U(Z, 'uz')); ok(r.status === 200, 'uz client books', JSON.stringify(r)); const k1 = r.body.id; await sleep(600);
  ok(/Новая запись/.test(last(B).text) && /мин/.test(last(B).text) && /сум/.test(last(B).text) && /Подтвердить/.test(JSON.stringify(last(B).reply_markup)), 'barber(ru) gets ru new booking', JSON.stringify(last(B)));
  ok(/Bronlash so'rovi yuborildi/.test(last(Z).text) && /so'm/.test(last(Z).text), 'uz client gets uz confirmation');
  // dup slot -> error ru for ru client
  r = await api('/book', { barber: bid, services: [svc], phone: '+998907776655', date, time: slots[0] }, U(R, 'ru')); ok(r.status === 409 && /занято/.test(r.body.error), 'ru 409 error', JSON.stringify(r));
  r = await api('/book', { barber: bid, services: [svc], phone: '+998907776655', date, time: slots[0] }, U(Z, 'uz')); ok(r.status === 409 && /band/.test(r.body.error), 'uz 409 error default');
  out.length = 0;
  r = await api('/book', { barber: bid, services: [svc], phone: '+998907776655', date, time: slots[2] }, U(R, 'ru')); ok(r.status === 200, 'ru client books'); const k2 = r.body.id; await sleep(600);
  ok(/Заявка на запись отправлена/.test(last(R).text) && /сум/.test(last(R).text), 'ru client gets ru confirmation', JSON.stringify(last(R)));
  out.length = 0;
  r = await api(`/barber/bookings/${k2}/status`, { status: 'confirmed' }, U(B, 'ru')); ok(r.status === 200, 'barber confirms'); await sleep(500);
  ok(/Запись подтверждена/.test(last(R).text), 'ru client gets ru confirmed', JSON.stringify(last(R)));
  out.length = 0;
  await api(`/barber/bookings/${k1}/status`, { status: 'confirmed' }, U(B, 'ru')); await sleep(500);
  ok(/Bron tasdiqlandi/.test(last(Z).text), 'uz client gets uz confirmed');
  out.length = 0;
  await api(`/barber/bookings/${k1}/status`, { status: 'done' }, U(B, 'ru')); await sleep(500);
  ok(/baholang/.test(last(Z).text), 'uz review request');
  out.length = 0;
  await api(`/barber/bookings/${k2}/status`, { status: 'done' }, U(B, 'ru')); await sleep(500);
  ok(/Оцените визит/.test(last(R).text), 'ru review request', JSON.stringify(last(R)));
  // client cancel via callback in ru by barber notification lang
  const slot3 = slots[4]; r = await api('/book', { barber: bid, services: [svc], phone: '+998907776655', date, time: slot3 }, U(R, 'ru')); const k3 = r.body.id; await sleep(400); out.length = 0;
  await msg(R, '📅 Мои записи', 'ru'); await sleep(400);
  ok(/Ваши активные записи/.test(last(R).text) && /Ожидает/.test(last(R).text) && /Отменить запись/.test(JSON.stringify(last(R).reply_markup)), 'ru my bookings list', JSON.stringify(last(R)));
  out.length = 0; await cb(R, 'cl:' + k3, 'ru'); await sleep(500);
  ok(/Клиент отменил запись/.test(last(B).text), 'barber(ru) gets ru cancel notice', JSON.stringify(last(B)));
  ok(out.some(o => o.m === 'editMessageText' && /Отменено/.test(o.text)), 'ru edit label');
  // waitlist + freed in ru
  await api('/waitlist', { barber: bid, date }, U(R, 'ru')); out.length = 0;
  await api(`/bookings/${k1}/cancel`, undefined, U(Z, 'uz')); // k1 done -> not cancellable, ignore
  const r4 = await api('/book', { barber: bid, services: [svc], phone: '+998907776655', date, time: slots[5] }, U(Z, 'uz')); await sleep(300);
  await api(`/bookings/${r4.body.id}/cancel`, {}, U(Z, 'uz')); await sleep(600);
  ok(to(R).some(o => /Освободилось время/.test(o.text) && /Записаться/.test(JSON.stringify(o.reply_markup))), 'waitlist freed in ru', JSON.stringify(to(R).slice(-1)));
  // announce to favourite in ru
  await api('/favorites', { barber: bid }, U(R, 'ru')); out.length = 0;
  r = await api('/barber/announce', { text: 'Скидка 10% сегодня' }, U(B, 'ru')); await sleep(500);
  ok(r.status === 200 && /Записаться/.test(JSON.stringify(last(R).reply_markup)), 'announce button ru', JSON.stringify(last(R)));
  console.log(fails ? `\n${fails} FAILED` : '\nALL OK'); process.exit(fails ? 1 : 0);
})();
