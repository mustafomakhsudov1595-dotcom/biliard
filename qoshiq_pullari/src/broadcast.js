// Ommaviy xabar (broadcast): admin tasdiqlaydi, cron har daqiqada bo'laklab yuboradi.
import { tg, html, num, q1, qa, qr, changes, nowSec, sleep, tashkent, REAL_ID_MAX } from './lib.js';

const RATE_PER_SEC = 25;       // Telegram limiti ~30/s — xavfsiz past
const TICK_BUDGET_MS = 50_000; // bitta cron ishga tushishida maksimal vaqt

const BAR = 12;
export const bar = p => { const f = Math.max(0, Math.min(BAR, Math.round(p / 100 * BAR))); return '█'.repeat(f) + '░'.repeat(BAR - f); };
export function duration(s) {
  if (s === null || s === undefined) return 'hisoblanmoqda...';
  s = Math.floor(s);
  if (s < 60) return `${s} soniya`;
  const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), r = s % 60;
  if (h > 0) return m > 0 ? `${h} soat ${m} daqiqa` : `${h} soat`;
  return r > 0 ? `${m} daqiqa ${r} soniya` : `${m} daqiqa`;
}
const processed = b => b.sent + b.failed + b.blocked;
const percent = b => b.total <= 0 ? 0 : Math.min(100, Math.round(processed(b) / b.total * 1000) / 10);
const isFinished = b => b.status === 'done' || b.status === 'cancelled';
const elapsed = b => b.started_at ? (b.finished_at ?? nowSec()) - b.started_at : 0;
const speed = b => b.started_at ? Math.round(processed(b) / Math.max(1, elapsed(b)) * 10) / 10 : 0;
const eta = b => { const sp = speed(b); return sp > 0 ? Math.ceil(Math.max(0, b.total - processed(b)) / sp) : null; };
const hms = d => tashkent(d).slice(11);

export function render(b) {
  const status = { pending: '⏳ <b>Navbatda...</b>', running: '🚀 <b>Yuborilmoqda...</b>', paused: "⏸ <b>Vaqtincha to'xtadi</b> <i>(limit kutilmoqda)</i>",
    cancelled: '🛑 <b>Bekor qilindi</b>', done: '✅ <b>Yakunlandi!</b>' }[b.status] || `❔ <b>${b.status}</b>`;
  const left = Math.max(0, b.total - processed(b)), e = eta(b);
  let t = `📣 <b>XABAR YUBORISH</b>  <code>#${b.id}</code>\n➖➖➖➖➖➖➖➖➖➖➖\n\n${status}\n\n<code>[${bar(percent(b))}]</code>  <b>${percent(b)}%</b>\n\n` +
    `👥 <b>Jami:</b> ${num(b.total)} ta\n✅ <b>Yuborildi:</b> ${num(b.sent)} ta\n🚫 <b>Bloklagan:</b> ${num(b.blocked)} ta\n❌ <b>Xatolik:</b> ${num(b.failed)} ta\n⏳ <b>Qoldi:</b> ${num(left)} ta\n\n` +
    `➖➖➖➖➖➖➖➖➖➖➖\n⚡️ <b>Tezlik:</b> ${speed(b)} ta/sek\n🕒 <b>Ketgan vaqt:</b> ${duration(elapsed(b))}\n`;
  if (isFinished(b)) t += `🏁 <b>Tugadi:</b> ${tashkent(new Date((b.finished_at ?? nowSec()) * 1000))}\n`;
  else { t += `⏰ <b>Taxminan qoldi:</b> ${duration(e)}\n`; if (e) t += `📅 <b>Tugash vaqti:</b> ~${hms(new Date(Date.now() + e * 1000))}\n`; }
  if (b.status === 'done' && b.total > 0) t += `\n➖➖➖➖➖➖➖➖➖➖➖\n🎯 <b>Yetib borish darajasi: ${Math.round(b.sent / b.total * 1000) / 10}%</b>`;
  return t;
}
export const keyboard = b => isFinished(b) ? { inline_keyboard: [] }
  : { inline_keyboard: [[{ text: '🔄 Yangilash', callback_data: `bc_refresh_${b.id}` }, { text: "🛑 To'xtatish", callback_data: `bc_cancel_${b.id}` }]] };

const getB = (db, id) => q1(db, 'SELECT * FROM broadcasts WHERE id = ?', id);
const answerCb = (env, id, text, alert = false) => tg(env, 'answerCallbackQuery', { callback_query_id: id, text, ...(alert ? { show_alert: true } : {}) });
export const countBroadcastable = async db => (await q1(db, 'SELECT COUNT(*) AS n FROM users WHERE is_active = 1 AND id < ?', REAL_ID_MAX)).n;

export async function sendMessageMenu(cx, chat) {
  const { env, db } = cx;
  const running = await q1(db, "SELECT * FROM broadcasts WHERE status IN ('pending','running','paused') ORDER BY id DESC LIMIT 1");
  if (running) { await html(env, chat, `⚠️ <b>Hozirda yuborish davom etmoqda!</b>\n\n${render(running)}`, { reply_markup: keyboard(running) }); return false; }
  const total = await countBroadcastable(db);
  await html(env, chat, `💬 <b>XABAR YUBORISH</b>\n➖➖➖➖➖➖➖➖➖➖➖\n\n👥 <b>Qabul qiluvchilar:</b> ${num(total)} ta faol foydalanuvchi\n\n📝 Yubormoqchi bo'lgan xabaringizni tashlang.\n\n` +
    "<i>Matn, rasm, video, audio, fayl — barchasi mumkin.\nTugmali xabar ham xuddi o'zidek yuboriladi.</i>",
    { reply_markup: { resize_keyboard: true, keyboard: [[{ text: '◀️ Orqaga' }]] } });
  return true; // keyingi xabar yuboriladigan xabar sifatida kutiladi
}

// Admin xabarni tashladi — darhol yubormaymiz, tasdiq so'raymiz
export async function createBroadcast(cx, chat, msgId) {
  const { env, db } = cx, total = await countBroadcastable(db);
  if (total === 0) { await html(env, chat, '⛔ <b>Faol foydalanuvchi topilmadi!</b>'); return null; }
  const r = await qr(db, "INSERT INTO broadcasts (admin_id, from_chat_id, message_id, total, status, created_at) VALUES (?, ?, ?, ?, 'pending', ?)", chat, chat, msgId, total, tashkent());
  const id = r.meta.last_row_id;
  await html(env, chat, `❓ <b>TASDIQLASH</b>\n➖➖➖➖➖➖➖➖➖➖➖\n\n👆 Yuqoridagi xabar <b>${num(total)} ta</b> foydalanuvchiga yuboriladi.\n\n⏰ <b>Taxminiy vaqt:</b> ${duration(Math.ceil(total / RATE_PER_SEC))}\n\n<i>Boshlashni tasdiqlaysizmi?</i>`,
    { reply_markup: { inline_keyboard: [[{ text: '✅ Ha, yuborish', callback_data: `bc_start_${id}` }, { text: '⛔ Bekor qilish', callback_data: `bc_cancel_${id}` }]] } });
  return id;
}

export async function startBroadcast(cx, chat, msgId, cbId, id, ctx) {
  if (!cx.isAdmin(chat)) return;
  const { env, db } = cx;
  // atomar: faqat 'pending' bo'lsa boshlanadi (qo'sh bosish himoyasi)
  const r = await qr(db, "UPDATE broadcasts SET status = 'running', started_at = ? WHERE id = ? AND status = 'pending'", nowSec(), id);
  if (!changes(r)) return answerCb(env, cbId, "⛔ Bu so'rov eskirgan.", true);
  await tg(env, 'editMessageReplyMarkup', { chat_id: chat, message_id: msgId, reply_markup: { inline_keyboard: [] } });
  await answerCb(env, cbId, '🚀 Boshlandi!');
  const b = await getB(db, id);
  const p = await html(env, chat, render(b), { reply_markup: keyboard(b) });
  if (p.ok) await qr(db, 'UPDATE broadcasts SET progress_message_id = ? WHERE id = ?', p.result.message_id, id);
  const kick = broadcastTick(env);
  if (ctx?.waitUntil) ctx.waitUntil(kick); else await kick;
}

export async function refreshBroadcast(cx, chat, msgId, cbId, id) {
  if (!cx.isAdmin(chat)) return;
  const b = await getB(cx.db, id); if (!b) return;
  await tg(cx.env, 'editMessageText', { chat_id: chat, message_id: msgId, text: render(b), parse_mode: 'HTML', reply_markup: keyboard(b) });
  await answerCb(cx.env, cbId, `📊 ${percent(b)}% — ${num(b.sent)} ta yuborildi`);
}

export async function cancelBroadcast(cx, chat, msgId, cbId, id) {
  if (!cx.isAdmin(chat)) return;
  const { env, db } = cx, b0 = await getB(db, id); if (!b0) return;
  await qr(db, "UPDATE broadcasts SET status = 'cancelled', finished_at = ? WHERE id = ? AND status IN ('pending','running','paused')", nowSec(), id);
  await answerCb(env, cbId, "🛑 To'xtatildi");
  const b = await getB(db, id);
  await tg(env, 'editMessageText', { chat_id: chat, message_id: msgId, parse_mode: 'HTML', reply_markup: { inline_keyboard: [] },
    text: b0.status === 'pending' ? "⛔ <b>Bekor qilindi.</b>\n\n<i>Hech kimga yuborilmadi.</i>" : render(b) });
}

export async function sendHistory(cx, chat) {
  const list = await qa(cx.db, 'SELECT * FROM broadcasts ORDER BY id DESC LIMIT 10');
  if (!list.length) return html(cx.env, chat, "📜 <b>Tarix bo'sh.</b>\n\n<i>Hali xabar yuborilmagan.</i>");
  const icon = { done: '✅', cancelled: '🛑', paused: '⏸', running: '🚀' };
  let t = '📜 <b>OXIRGI YUBORISHLAR</b>\n➖➖➖➖➖➖➖➖➖➖➖\n\n';
  for (const b of list) {
    const d = b.created_at ? `${b.created_at.slice(8, 10)}.${b.created_at.slice(5, 7)}.${b.created_at.slice(0, 4)} ${b.created_at.slice(11, 16)}` : '-';
    t += `${icon[b.status] || '⏳'} <code>#${b.id}</code> · <i>${d}</i>\n    ✅ ${num(b.sent)}  🚫 ${num(b.blocked)}  ❌ ${num(b.failed)}  (${percent(b)}%)\n\n`;
  }
  return html(cx.env, chat, t);
}

// ---- Cron: bo'lak-bo'lak yuborish ----
export async function broadcastTick(env, budgetMs = TICK_BUDGET_MS) {
  const db = env.DB, started = Date.now();
  const b = await q1(db, "SELECT * FROM broadcasts WHERE status IN ('running','paused') ORDER BY id LIMIT 1");
  if (!b) return;
  // bir vaqtda ikki ishga tushish bo'lmasin
  const locked = await q1(db, 'UPDATE broadcasts SET lock_until = ? WHERE id = ? AND lock_until < ? RETURNING id', nowSec() + Math.ceil(budgetMs / 1000) + 20, b.id, nowSec());
  if (!locked) return;

  let cursor = b.cursor, sent = b.sent, failed = b.failed, blocked = b.blocked, cancelled = false, finished = false;
  const persist = async () => qr(db, 'UPDATE broadcasts SET sent = ?, failed = ?, blocked = ?, cursor = ? WHERE id = ?', sent, failed, blocked, cursor, b.id);
  const progress = async () => {
    const cur = await getB(db, b.id);
    if (cur.progress_message_id)
      await tg(env, 'editMessageText', { chat_id: cur.admin_id, message_id: cur.progress_message_id, text: render(cur), parse_mode: 'HTML', reply_markup: keyboard(cur) });
    return cur;
  };

  try {
    while (Date.now() - started < budgetMs && !finished && !cancelled) {
      const users = await qa(db, 'SELECT id FROM users WHERE is_active = 1 AND id < ? AND id > ? ' + (b.stop_at ? 'AND id <= ' + Number(b.stop_at) + ' ' : '') + 'ORDER BY id LIMIT 200', REAL_ID_MAX, cursor);
      if (!users.length) { finished = true; break; }
      for (let i = 0; i < users.length && Date.now() - started < budgetMs; i += RATE_PER_SEC) {
        const group = users.slice(i, i + RATE_PER_SEC), t0 = Date.now();
        const results = await Promise.all(group.map(u => tg(env, 'copyMessage', { chat_id: u.id, from_chat_id: b.from_chat_id, message_id: b.message_id })));
        const dead = [];
        results.forEach((r, k) => {
          if (r.ok) sent++;
          else if (r.error_code === 403 || /blocked|deactivated|chat not found/i.test(r.description || '')) { blocked++; dead.push(group[k].id); }
          else failed++;
        });
        cursor = group[group.length - 1].id;
        if (dead.length) await qr(db, `UPDATE users SET is_active = 0 WHERE id IN (${dead.map(() => '?').join(',')})`, ...dead);
        await persist();
        const cur = await getB(db, b.id);
        if (cur.status === 'cancelled') { cancelled = true; break; }
        if ((i / RATE_PER_SEC) % 4 === 3) await progress();
        const wait = Number(env.BC_PACE_MS ?? 1000) - (Date.now() - t0); if (wait > 0) await sleep(wait);
      }
    }
    if (finished) {
      await qr(db, "UPDATE broadcasts SET status = 'done', finished_at = ? WHERE id = ? AND status != 'cancelled'", nowSec(), b.id);
      const cur = await progress();
      await html(env, cur.admin_id, render(cur));
    } else if (cancelled) await progress();
  } finally {
    await qr(db, 'UPDATE broadcasts SET lock_until = 0 WHERE id = ?', b.id);
  }
}
