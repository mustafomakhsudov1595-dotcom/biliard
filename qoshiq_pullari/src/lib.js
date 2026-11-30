// Umumiy yordamchilar: Telegram, D1, sozlamalar, holat (state), majburiy obuna.
export const REAL_ID_MAX = 10_000_000_000;
export const SUB_CACHE_SECONDS = 300; // obuna tekshiruvi natijasi shuncha soniya eslab qolinadi

export const esc = s => String(s ?? '').replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
export const num = n => String(Math.trunc(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
export const nowSec = () => Math.floor(Date.now() / 1000);
export const sleep = ms => new Promise(r => setTimeout(r, ms));
// Toshkent vaqti (UTC+5) "YYYY-MM-DD HH:MM:SS" — eski baza formati bilan bir xil
export const tashkent = (d = new Date()) => new Date(d.getTime() + 5 * 3600e3).toISOString().slice(0, 19).replace('T', ' ');
export const parseAdmins = env => String(env.ADMIN_IDS || '').split(',').map(s => Number(s.trim())).filter(Boolean);

// ---- Telegram (hech qachon throw qilmaydi) ----
export async function tg(env, method, body = {}) {
  for (let attempt = 0; attempt < 2; attempt++) {
    let j;
    try {
      const r = await fetch(`${env.TG_API || 'https://api.telegram.org'}/bot${env.BOT_TOKEN}/${method}`, {
        method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
      j = await r.json();
    } catch (e) { return { ok: false, error_code: 0, description: String(e) }; }
    if (!j.ok && j.error_code === 429 && attempt === 0) { await sleep(Math.min(j.parameters?.retry_after ?? 1, 5) * 1000); continue; }
    if (!j.ok && !['answerCallbackQuery', 'deleteMessage', 'editMessageText', 'editMessageReplyMarkup'].includes(method))
      console.warn(`Telegram ${method}: ${j.error_code} ${j.description}`);
    return j;
  }
}
export const html = (env, chat, text, extra = {}) => tg(env, 'sendMessage', { chat_id: chat, text, parse_mode: 'HTML', ...extra });

// ---- D1 ----
export const q1 = (db, sql, ...a) => db.prepare(sql).bind(...a.map(v => v ?? null)).first();
export const qa = async (db, sql, ...a) => (await db.prepare(sql).bind(...a.map(v => v ?? null)).all()).results;
export const qr = (db, sql, ...a) => db.prepare(sql).bind(...a.map(v => v ?? null)).run();
export const changes = r => r?.meta?.changes ?? 0;

// ---- Sozlamalar (admin o'zgartiradi). Isolyatda qisqa muddat keshlanadi ----
export const DEFAULT_SETTINGS = { offers_cost: 1000, proof_channel: '@qoshiqpullari', minimum_offers: 15, correct_answer_amount: 10000 };
const caches = new WeakMap(); // db -> { settings, subs }
const cacheOf = db => { let c = caches.get(db); if (!c) caches.set(db, c = {}); return c; };

export async function getSettings(db) {
  const c = cacheOf(db);
  if (c.settings && Date.now() - c.settings.at < 15000) return c.settings.v;
  const v = { ...DEFAULT_SETTINGS };
  for (const { key, value } of await qa(db, 'SELECT key, value FROM settings'))
    v[key] = typeof DEFAULT_SETTINGS[key] === 'number' ? Number(value) : value;
  c.settings = { at: Date.now(), v };
  return v;
}
export async function setSetting(db, key, value) {
  await qr(db, 'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value', key, String(value));
  delete cacheOf(db).settings;
}

// ---- Foydalanuvchi holati ----
export async function getState(db, uid) {
  const r = await q1(db, 'SELECT step, data, pending_ref, sub_ok_until FROM user_state WHERE user_id = ?', uid);
  let data = {}; try { data = JSON.parse(r?.data || '{}'); } catch { /* buzilgan bo'lsa bo'sh */ }
  return { step: r?.step ?? null, data, pending_ref: r?.pending_ref ?? null, sub_ok_until: r?.sub_ok_until ?? 0 };
}
export const putState = (db, uid, st) => qr(db,
  'INSERT INTO user_state (user_id, step, data, pending_ref, sub_ok_until) VALUES (?, ?, ?, ?, ?) ' +
  'ON CONFLICT(user_id) DO UPDATE SET step = excluded.step, data = excluded.data, pending_ref = excluded.pending_ref, sub_ok_until = excluded.sub_ok_until',
  uid, st.step, JSON.stringify(st.data || {}), st.pending_ref, st.sub_ok_until || 0);

// ---- Majburiy obuna kanallari ----
export async function getSubs(db) {
  const c = cacheOf(db);
  if (c.subs && Date.now() - c.subs.at < 20000) return c.subs.v;
  const v = await qa(db, 'SELECT id, type, channel_id, link FROM mandatory_subscriptions ORDER BY id');
  c.subs = { at: Date.now(), v };
  return v;
}
export const dropSubsCache = db => { delete cacheOf(db).subs; };

// Barcha kanallarga obuna bo'lganmi? notify=true bo'lsa, tugmali ogohlantirish yuboradi.
export async function mandatory(cx, uid, st, notify = true) {
  const { env, db } = cx;
  const subs = await getSubs(db);
  if (!subs.length || cx.isAdmin(uid)) return true;
  if (st.sub_ok_until > nowSec()) return true;

  const priv = subs.filter(s => s.type === 'private').map(s => s.channel_id);
  const [pubRes, reqs] = await Promise.all([
    Promise.all(subs.map(async s => {
      if (s.type !== 'public') return null;
      const r = await tg(env, 'getChatMember', { chat_id: s.channel_id, user_id: uid });
      if (!r.ok) return 'skip'; // kanalga yetib bo'lmadi — o'tkazib yuboramiz
      return ['member', 'administrator', 'creator'].includes(r.result?.status);
    })),
    priv.length ? qa(db, `SELECT channel_id FROM join_requests WHERE user_id = ? AND channel_id IN (${priv.map(() => '?').join(',')})`, uid, ...priv) : [],
  ]);
  const requested = new Set(reqs.map(r => r.channel_id));

  const buttons = []; let missing = 0, n = 1;
  subs.forEach((s, i) => {
    if (s.type === 'link') { buttons.push([{ text: `${n++} - kanal`, url: s.link }]); }
    else if (s.type === 'public') { if (pubRes[i] === false) { buttons.push([{ text: `${n++} - kanal`, url: s.link }]); missing++; } }
    else if (s.type === 'private') { if (!requested.has(s.channel_id)) { buttons.push([{ text: `${n++} - kanal`, url: s.link }]); missing++; } }
  });
  if (missing > 0) {
    if (notify) {
      buttons.push([{ text: '✅ Tekshirish', callback_data: 'check_subscription' }]);
      await html(env, uid, `<b>❗ Iltimos, quyidagi kanallarga obuna bo'ling: (${missing})</b>`, { reply_markup: { inline_keyboard: buttons } });
    }
    return false;
  }
  st.sub_ok_until = nowSec() + SUB_CACHE_SECONDS;
  await putState(db, uid, st);
  return true;
}

// ---- Telegram profili (Mini App'da ism va @username ko'rsatish uchun) ----
const PROFILE_TTL = 86400;
export const fullName = u => [u?.first_name, u?.last_name].filter(Boolean).join(' ').trim() || null;

// Foydalanuvchi yozganda: kuniga bir martadan ko'p yozmaydi (WHERE shartiga mos kelmasa yozuv bo'lmaydi)
export async function touchProfile(db, from) {
  if (!from?.id || from.is_bot) return;
  const t = nowSec();
  await qr(db, 'UPDATE users SET tg_username = ?, tg_name = ?, profile_checked_at = ? WHERE id = ? AND (profile_checked_at IS NULL OR profile_checked_at < ?)',
    from.username ?? null, fullName(from), t, from.id, t - PROFILE_TTL);
}

// Cron: profili hali so'ralmagan eski foydalanuvchilarni Telegram'dan to'ldiradi
export async function fillProfiles(env, limit = 120, concurrency = 20) {
  const db = env.DB;
  const rows = await qa(db, 'SELECT id FROM users WHERE profile_checked_at IS NULL ORDER BY is_active DESC, id LIMIT ?', limit);
  for (let i = 0; i < rows.length; i += concurrency) {
    await Promise.all(rows.slice(i, i + concurrency).map(async ({ id }) => {
      const r = await tg(env, 'getChat', { chat_id: id });
      const c = r.ok ? r.result : null;
      // xato bo'lsa ham belgilaymiz — qayta-qayta so'ralmasin (foydalanuvchi yozsa o'zi to'ladi)
      await qr(db, 'UPDATE users SET tg_username = ?, tg_name = ?, profile_checked_at = ? WHERE id = ?', c?.username ?? null, fullName(c), nowSec(), id);
    }));
  }
  return rows.length;
}
