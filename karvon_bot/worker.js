import D from './data.json';

const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const fmt = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => (o[k] ?? ''));
const money = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
const admins = env => String(env.ADMIN_IDS || '').split(',').map(s => s.trim()).filter(Boolean);
const isAdmin = (env, id) => admins(env).includes(String(id));

async function tg(env, method, body) {
  const r = await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/${method}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body || {}),
  });
  return r.json().catch(() => ({ ok: false }));
}
const send = (env, chat_id, text, extra = {}) =>
  tg(env, 'sendMessage', { chat_id, text, parse_mode: 'HTML', disable_web_page_preview: true, ...extra });

const getJ = async (env, k) => { const v = await env.DB.get(k); return v ? JSON.parse(v) : null; };
const putJ = (env, k, v, opt) => env.DB.put(k, JSON.stringify(v), opt);

const lang = async (env, id) => (await env.DB.get('u:' + id)) || null;

function contactVars(l) {
  const c = D.contacts;
  return { ...c, address: c['address_' + l] };
}

function mainKb(env, l, origin) {
  const b = D.t[l].btn;
  const rows = [[{ text: b.book }, { text: b.tariffs }], [{ text: b.menu }, { text: b.contacts }], [{ text: b.address }, { text: b.lang }]];
  if (origin) rows.unshift([{ text: b.app, web_app: { url: origin + '/' } }]);
  return { reply_markup: { keyboard: rows, resize_keyboard: true } };
}

const langKb = { reply_markup: { inline_keyboard: [[{ text: "🇺🇿 O'zbekcha", callback_data: 'lang:uz' }, { text: '🇷🇺 Русский', callback_data: 'lang:ru' }]] } };

function parseDate(s) {
  const m = /^(\d{1,2})[./](\d{1,2})(?:[./](\d{4}))?$/.exec(s.trim());
  if (!m) return null;
  const now = new Date();
  const y = m[3] ? +m[3] : now.getFullYear();
  const d = +m[1], mo = +m[2];
  const dt = new Date(Date.UTC(y, mo - 1, d));
  if (dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null;
  return `${String(d).padStart(2, '0')}.${String(mo).padStart(2, '0')}.${y}`;
}
function parseTime(s) {
  const m = /^(\d{1,2})[:.](\d{2})$/.exec(s.trim());
  if (!m || +m[1] > 23 || +m[2] > 59) return null;
  return `${String(m[1]).padStart(2, '0')}:${m[2]}`;
}
function parsePhone(s) {
  const d = s.replace(/[^\d+]/g, '');
  return /^\+?\d{9,13}$/.test(d) ? d : null;
}

const tariffName = (id, l) => { const t = D.tariffs.find(x => x.id === id); return t ? `${t[l]} — ${money(t.price)} ${D.t[l].som}` : id; };

async function saveBooking(env, uid, l, data) {
  const id = (parseInt((await env.DB.get('cnt')) || '0', 10) || 0) + 1;
  await env.DB.put('cnt', String(id));
  const b = { id, uid, lang: l, status: 'new', ts: Date.now(), ...data };
  await putJ(env, 'b:' + id, b);
  const list = (await getJ(env, 'ub:' + uid)) || [];
  list.push(id);
  await putJ(env, 'ub:' + uid, list);
  return b;
}

async function notifyAdmins(env, b) {
  const text = `🆕 <b>Bron №${b.id}</b>\n📅 ${esc(b.date)} ${esc(b.time)}\n👥 ${esc(b.guests)}\n👤 ${esc(b.name)}\n📞 ${esc(b.phone)}\n💎 ${esc(tariffName(b.tariff, 'uz'))}\nTG: <a href="tg://user?id=${b.uid}">${b.uid}</a>`;
  const kb = { reply_markup: { inline_keyboard: [[{ text: '✅ Tasdiqlash', callback_data: `ok:${b.id}` }, { text: '❌ Rad etish', callback_data: `no:${b.id}` }]] } };
  await Promise.all(admins(env).map(a => send(env, a, text, kb)));
}

async function startBooking(env, id, l) {
  await putJ(env, 's:' + id, { step: 'date', d: {} }, { expirationTtl: 86400 });
  await send(env, id, D.t[l].ask_date, { reply_markup: { remove_keyboard: true } });
}

async function bookingStep(env, id, l, text, st, origin) {
  const t = D.t[l];
  const bad = () => send(env, id, t.bad);
  const next = async (step, ask, extra) => {
    st.step = step;
    await putJ(env, 's:' + id, st, { expirationTtl: 86400 });
    await send(env, id, ask, extra);
  };
  switch (st.step) {
    case 'date': { const v = parseDate(text); if (!v) return bad(); st.d.date = v; return next('time', t.ask_time); }
    case 'time': { const v = parseTime(text); if (!v) return bad(); st.d.time = v; return next('guests', t.ask_guests); }
    case 'guests': { const n = parseInt(text, 10); if (!(n >= 1 && n <= 30) || String(n) !== text.trim()) return bad(); st.d.guests = n; return next('name', t.ask_name); }
    case 'name': { const v = text.trim(); if (v.length < 2 || v.length > 60) return bad(); st.d.name = v; return next('phone', t.ask_phone); }
    case 'phone': {
      const v = parsePhone(text); if (!v) return bad(); st.d.phone = v;
      const kb = D.tariffs.map(x => [{ text: `${x[l]} — ${money(x.price)}`, callback_data: 'tf:' + x.id }]);
      return next('tariff', t.ask_tariff, { reply_markup: { inline_keyboard: kb } });
    }
    default: return bad();
  }
}

async function showConfirm(env, id, l, st) {
  const t = D.t[l];
  st.step = 'confirm';
  await putJ(env, 's:' + id, st, { expirationTtl: 86400 });
  const d = st.d;
  await send(env, id, fmt(t.confirm, { date: esc(d.date), time: esc(d.time), guests: d.guests, name: esc(d.name), phone: esc(d.phone), tariff: esc(tariffName(d.tariff, l)) }),
    { reply_markup: { inline_keyboard: [[{ text: t.yes, callback_data: 'cf:yes' }, { text: t.cancel, callback_data: 'cf:no' }]] } });
}

async function finish(env, id, l, origin, data) {
  const b = await saveBooking(env, id, l, data);
  await notifyAdmins(env, b);
  await env.DB.delete('s:' + id);
  await send(env, id, fmt(D.t[l].sent, { id: b.id }), mainKb(env, l, origin));
}

async function onMessage(env, m, origin) {
  const id = m.from.id;
  const text = (m.text || '').trim();

  if (m.web_app_data) {
    const l = (await lang(env, id)) || 'uz';
    let p; try { p = JSON.parse(m.web_app_data.data); } catch { return; }
    const date = parseDate(String(p.date || '')) || String(p.date || '').slice(0, 20);
    const time = parseTime(String(p.time || '')) || String(p.time || '').slice(0, 10);
    const guests = Math.min(30, Math.max(1, parseInt(p.guests, 10) || 1));
    const name = String(p.name || '').trim().slice(0, 60);
    const phone = parsePhone(String(p.phone || ''));
    const tariff = D.tariffs.some(x => x.id === p.tariff) ? p.tariff : String(p.tariff || '').slice(0, 40);
    if (!date || !time || !name || !phone) return send(env, id, D.t[l].bad);
    return finish(env, id, l, origin, { date, time, guests, name, phone, tariff });
  }

  const cmd = text.startsWith('/') ? text.split(/[\s@]/)[0].toLowerCase() : '';
  const arg = text.replace(/^\/\S+\s*/, '');

  if (cmd === '/id') return send(env, id, `ID: <code>${id}</code>`);

  if (cmd === '/start' || cmd === '/lang') {
    await env.DB.delete('s:' + id);
    return send(env, id, D.t.uz.choose_lang, langKb);
  }

  if (isAdmin(env, id)) {
    if (cmd === '/stats') {
      const n = parseInt((await env.DB.get('cnt')) || '0', 10) || 0;
      const c = { new: 0, ok: 0, no: 0 };
      for (let i = 1; i <= n; i++) { const b = await getJ(env, 'b:' + i); if (b) c[b.status] = (c[b.status] || 0) + 1; }
      return send(env, id, `📊 Jami: ${n}\nYangi: ${c.new}\nTasdiqlangan: ${c.ok}\nRad: ${c.no}`);
    }
    if (cmd === '/orders') {
      const n = parseInt((await env.DB.get('cnt')) || '0', 10) || 0;
      const want = arg ? parseDate(arg) : null;
      const out = [];
      for (let i = n; i >= 1 && out.length < 20; i--) {
        const b = await getJ(env, 'b:' + i);
        if (!b || (want && b.date !== want)) continue;
        const ic = { new: '🆕', ok: '✅', no: '❌' }[b.status] || '•';
        out.push(`${ic} №${b.id} ${esc(b.date)} ${esc(b.time)} · ${b.guests} · ${esc(b.name)} · ${esc(b.phone)}`);
      }
      return send(env, id, out.length ? out.join('\n') : 'Bo‘sh');
    }
    if (cmd === '/broadcast') {
      if (!arg) return send(env, id, '/broadcast matn');
      let sent = 0, cursor;
      do {
        const r = await env.DB.list({ prefix: 'u:', cursor });
        for (const k of r.keys) { const ok = await send(env, k.name.slice(2), esc(arg)); if (ok.ok) sent++; }
        cursor = r.list_complete ? undefined : r.cursor;
      } while (cursor);
      return send(env, id, `Yuborildi: ${sent}`);
    }
  }

  const l = await lang(env, id);
  if (!l) return send(env, id, D.t.uz.choose_lang, langKb);
  const t = D.t[l];

  const st = await getJ(env, 's:' + id);
  const isMenuBtn = Object.values(t.btn).includes(text);
  if (st && !isMenuBtn && !cmd) {
    if (st.step === 'tariff' || st.step === 'confirm') return; // inline tugmalar kutilmoqda
    return bookingStep(env, id, l, text, st, origin);
  }
  if (st) await env.DB.delete('s:' + id);

  switch (text) {
    case t.btn.book: return startBooking(env, id, l);
    case t.btn.tariffs:
      return send(env, id, t.tariffs_head + '\n\n' + D.tariffs.map(x => `• ${esc(x[l])} — <b>${money(x.price)}</b> ${t.som}`).join('\n'));
    case t.btn.menu: return send(env, id, t.menu_head + '\n' + D.dishes[l].map(x => '• ' + esc(x)).join('\n'));
    case t.btn.contacts: return send(env, id, fmt(t.contacts, contactVars(l)));
    case t.btn.address: return send(env, id, fmt(t.address, contactVars(l)));
    case t.btn.lang: return send(env, id, t.choose_lang, langKb);
  }
  return send(env, id, t.welcome, mainKb(env, l, origin));
}

async function onCallback(env, q, origin) {
  const id = q.from.id;
  const data = q.data || '';
  const ack = (text) => tg(env, 'answerCallbackQuery', { callback_query_id: q.id, ...(text ? { text } : {}) });
  const msg = q.message;

  if (data.startsWith('lang:')) {
    const l = data.slice(5) === 'ru' ? 'ru' : 'uz';
    await env.DB.put('u:' + id, l);
    await ack();
    return send(env, id, D.t[l].welcome, mainKb(env, l, origin));
  }

  if (data.startsWith('ok:') || data.startsWith('no:')) {
    if (!isAdmin(env, id)) return ack('⛔');
    const [act, bid] = data.split(':');
    const b = await getJ(env, 'b:' + bid);
    if (!b) return ack('?');
    if (b.status !== 'new') return ack('Allaqachon: ' + b.status);
    b.status = act;
    await putJ(env, 'b:' + bid, b);
    await ack('OK');
    if (msg) await tg(env, 'editMessageReplyMarkup', { chat_id: msg.chat.id, message_id: msg.message_id, reply_markup: { inline_keyboard: [] } });
    if (msg) await send(env, msg.chat.id, `№${b.id}: ${act === 'ok' ? '✅ tasdiqlandi' : '❌ rad etildi'}`);
    const t = D.t[b.lang] || D.t.uz;
    return send(env, b.uid, fmt(act === 'ok' ? t.st_ok : t.st_no, { id: b.id, phone: D.contacts.phone }));
  }

  const l = (await lang(env, id)) || 'uz';
  const st = await getJ(env, 's:' + id);
  if (data.startsWith('tf:') && st && st.step === 'tariff') {
    const tid = data.slice(3);
    if (!D.tariffs.some(x => x.id === tid)) return ack();
    st.d.tariff = tid;
    await ack();
    return showConfirm(env, id, l, st);
  }
  if (data === 'cf:yes' && st && st.step === 'confirm') { await ack(); return finish(env, id, l, origin, st.d); }
  if (data === 'cf:no') { await ack(); await env.DB.delete('s:' + id); return send(env, id, D.t[l].cancelled, mainKb(env, l, origin)); }
  return ack();
}

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    const p = url.pathname;

    if (p.startsWith('/webhook/')) {
      if (req.method !== 'POST' || !env.WEBHOOK_SECRET || p.slice(9) !== env.WEBHOOK_SECRET ||
          req.headers.get('X-Telegram-Bot-Api-Secret-Token') !== env.WEBHOOK_SECRET) return new Response('forbidden', { status: 403 });
      const u = await req.json().catch(() => null);
      if (!u) return new Response('ok');
      const run = (async () => {
        try {
          if (u.message) await onMessage(env, u.message, url.origin);
          else if (u.callback_query) await onCallback(env, u.callback_query, url.origin);
        } catch (e) { console.error('update error', e && e.message); }
      })();
      ctx.waitUntil(run);
      return new Response('ok');
    }

    if (p.startsWith('/setup/')) {
      if (!env.WEBHOOK_SECRET || p.slice(7) !== env.WEBHOOK_SECRET) return new Response('forbidden', { status: 403 });
      const hook = await tg(env, 'setWebhook', {
        url: `${url.origin}/webhook/${env.WEBHOOK_SECRET}`,
        secret_token: env.WEBHOOK_SECRET,
        allowed_updates: ['message', 'callback_query'],
        drop_pending_updates: true,
      });
      const cmds = await tg(env, 'setMyCommands', { commands: [
        { command: 'start', description: 'Boshlash / Начать' },
        { command: 'lang', description: 'Til / Язык' },
        { command: 'id', description: 'ID' },
      ] });
      const menu = await tg(env, 'setChatMenuButton', { menu_button: { type: 'web_app', text: 'Karvon', web_app: { url: url.origin + '/' } } });
      return Response.json({ ok: !!(hook.ok && cmds.ok && menu.ok), webhook: hook.ok, commands: cmds.ok, menu: menu.ok });
    }

    return env.ASSETS ? env.ASSETS.fetch(req) : new Response('not found', { status: 404 });
  },
};
