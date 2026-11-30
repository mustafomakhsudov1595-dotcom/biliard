// Qo'shiq viktorina boti (Cloudflare Worker, webhook). Env: QUIZ_BOT_TOKEN, ADMIN_IDS, QUIZ_DB (D1).
import { CFG } from './config.js';
import * as q from './db.js';
import { NotEnoughArtistsError, generateQuestion, processAnswer, claimBonus, money } from './service.js';

export const BTN = { LISTEN: '🎵 Tinglashni boshlash', ACCOUNT: '💰 Hisobim', BONUS: '🎁 Bonus' };
const esc = s => String(s ?? '').replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const mainKb = { keyboard: [[{ text: BTN.LISTEN }], [{ text: BTN.ACCOUNT }, { text: BTN.BONUS }]], resize_keyboard: true };
const nextKb = { inline_keyboard: [[{ text: 'Keyingi ➡️', callback_data: 'next' }]] };

export async function tg(env, method, body) {
  const r = await fetch(`https://api.telegram.org/bot${env.QUIZ_BOT_TOKEN}/${method}`, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({ ok: false }));
  if (!j.ok) console.error('Telegram xatosi', method, j.description || r.status);
  return j;
}
const send = (env, chat, text, extra = {}) => tg(env, 'sendMessage', { chat_id: chat, text, parse_mode: 'HTML', ...extra });
const isAdmin = (env, id) => String(env.ADMIN_IDS || '').split(',').map(s => s.trim()).filter(Boolean).includes(String(id));

export async function sendQuestion(env, chat, user) {
  const db = env.QUIZ_DB;
  await q.upsertUser(db, user.id, user.username);
  let qu;
  try { qu = await generateQuestion(db, user.id); }
  catch (e) {
    if (e instanceof NotEnoughArtistsError)
      return send(env, chat, `😔 Hozircha o'yin boshlanmaydi: bazada kamida ${CFG.MIN_ARTISTS} xil artist bo'lishi kerak (hozir ${e.have} ta).\nAdmin yangi qo'shiqlar qo'shgach qaytib keling.`);
    throw e;
  }
  const fail = () => send(env, chat, "⚠️ Savolni yuborib bo'lmadi, keyinroq urinib ko'ring.");
  if (!(await tg(env, 'sendAudio', { chat_id: chat, audio: qu.song.file_id, caption: "🎵 Qo'shiqni tinglang va javob bering" })).ok) return fail();
  const poll = await tg(env, 'sendPoll', {
    chat_id: chat, question: "Bu qo'shiqning muallifi kim?", options: qu.options, type: 'quiz',
    correct_option_id: qu.correctIndex, is_anonymous: false, open_period: CFG.QUESTION_TIME_SECONDS, reply_markup: nextKb });
  if (!poll.ok || !poll.result?.poll) return fail();
  await q.createQuestion(db, user.id, qu.song.id, poll.result.poll.id, qu.correctIndex);
}

async function onAccount(env, chat, user) {
  await q.upsertUser(env.QUIZ_DB, user.id, user.username);
  const u = await q.getUser(env.QUIZ_DB, user.id), total = u.correct + u.wrong;
  const pct = total ? Math.round(u.correct * 100 / total) : 0;
  return send(env, chat, `💰 <b>Hisobingiz</b>\n\nBalans: <b>${money(u.balance)}</b>\n✅ To'g'ri: ${u.correct}\n❌ Noto'g'ri: ${u.wrong}\n📊 Aniqlik: ${pct}%`);
}

async function onBonus(env, chat, user) {
  await q.upsertUser(env.QUIZ_DB, user.id, user.username);
  const r = await claimBonus(env.QUIZ_DB, user.id);
  if (r.granted) return send(env, chat, `🎁 Kunlik bonus berildi! 💰 Balans: ${money(r.balance)}`);
  const s = Math.max(Math.floor((r.retryAfterMs ?? 0) / 1000), 0);
  return send(env, chat, `⏳ Bonus allaqachon olingan. Keyingisi: ${Math.floor(s / 3600)} soat ${Math.floor(s % 3600 / 60)} daqiqa dan so'ng.`);
}

async function saveSong(env, chat, uid, title, artist, fileId) {
  const id = await q.addSong(env.QUIZ_DB, title, artist, fileId);
  await q.clearState(env.QUIZ_DB, uid);
  return send(env, chat, `✅ Qo'shildi: #${id} ${esc(artist)} — ${esc(title)}`);
}

async function onAdmin(env, m, cmd, args) {
  const db = env.QUIZ_DB, chat = m.chat.id, uid = m.from.id;
  if (cmd === '/add_song') { await q.setState(db, uid, 'audio'); await send(env, chat, '🎧 Audio faylni yuboring. Bekor qilish: /cancel'); return true; }
  if (cmd === '/cancel') { await q.clearState(db, uid); await send(env, chat, 'Bekor qilindi.'); return true; }
  if (cmd === '/songs') {
    const items = await q.listSongs(db);
    if (!items.length) { await send(env, chat, "Baza bo'sh. /add_song bilan qo'shing."); return true; }
    const text = `🎵 Qo'shiqlar: ${items.length} ta, artistlar: ${(await q.listArtists(db)).length} ta\n\n` +
      items.map(s => `#${s.id} ${esc(s.artist)} — ${esc(s.title)}`).join('\n');
    for (let i = 0; i < text.length; i += 4000) await send(env, chat, text.slice(i, i + 4000));
    return true;
  }
  if (cmd === '/delete_song') {
    if (!/^\d+$/.test(args)) { await send(env, chat, 'Ishlatilishi: /delete_song <id>\nID larni /songs dan ko\'ring.'); return true; }
    await send(env, chat, (await q.deleteSong(db, Number(args))) ? "🗑 O'chirildi." : 'Bunday ID topilmadi.');
    return true;
  }
  const st = await q.getState(db, uid);
  if (!st) return false;
  const data = JSON.parse(st.data || '{}'), text = (m.text || '').trim();
  if (st.state === 'audio') {
    if (!m.audio) { await send(env, chat, 'Iltimos, audio fayl yuboring (yoki /cancel).'); return true; }
    const artist = (m.audio.performer || '').trim(), title = (m.audio.title || '').trim();
    if (artist && title) { await saveSong(env, chat, uid, title, artist, m.audio.file_id); return true; }
    await q.setState(db, uid, artist ? 'title' : 'artist', { file_id: m.audio.file_id, artist, title });
    await send(env, chat, artist ? "🎼 Qo'shiq nomini kiriting:" : '🎤 Artist ismini kiriting:');
    return true;
  }
  if (st.state === 'artist' || st.state === 'title') {
    if (!text) { await send(env, chat, "Matn bo'sh bo'lmasligi kerak."); return true; }
    if (st.state === 'artist') {
      if (data.title) { await saveSong(env, chat, uid, data.title, text, data.file_id); return true; }
      await q.setState(db, uid, 'title', { ...data, artist: text });
      await send(env, chat, "🎼 Qo'shiq nomini kiriting:");
    } else await saveSong(env, chat, uid, text, data.artist, data.file_id);
    return true;
  }
  return false;
}

async function onMessage(env, m) {
  if (!m.from) return;
  const chat = m.chat.id, text = m.text || '';
  const cmd = text.startsWith('/') ? text.split(/[\s@]/)[0].toLowerCase() : '';
  const sp = text.indexOf(' '), args = sp === -1 ? '' : text.slice(sp + 1).trim();
  if (isAdmin(env, m.from.id) && await onAdmin(env, m, cmd, args)) return;
  if (cmd === '/start') {
    await q.upsertUser(env.QUIZ_DB, m.from.id, m.from.username);
    return send(env, chat, "🎶 <b>Qo'shiq viktorinasi</b>ga xush kelibsiz!\n\nQo'shiqni tinglang, muallifini toping va pul yutib oling.\n\n<b>Asosiy menyu</b>", { reply_markup: mainKb });
  }
  if (text === BTN.LISTEN) return sendQuestion(env, chat, m.from);
  if (text === BTN.ACCOUNT) return onAccount(env, chat, m.from);
  if (text === BTN.BONUS) return onBonus(env, chat, m.from);
}

async function onPollAnswer(env, a) {
  if (!a.user) return;
  const r = await processAnswer(env.QUIZ_DB, a.poll_id, a.user.id, a.option_ids);
  if (!r) return;
  return send(env, a.user.id, r.isCorrect ? `✅ To'g'ri javob! 💰 Balans: ${money(r.balance)}` : `❌ Noto'g'ri, to'g'ri javob: ${esc(r.correctAnswer)}`);
}

// Kirish nuqtasi: har qanday xato log qilinadi, Telegram'ga doim 200 qaytadi.
export async function handleQuizUpdate(upd, env) {
  try {
    if (upd.poll_answer) return await onPollAnswer(env, upd.poll_answer);
    if (upd.callback_query) {
      const c = upd.callback_query;
      await tg(env, 'answerCallbackQuery', { callback_query_id: c.id });
      if (c.data === 'next' && c.message) return await sendQuestion(env, c.message.chat.id, c.from);
      return;
    }
    if (upd.message) return await onMessage(env, upd.message);
  } catch (e) { console.error('Quiz handler xatosi:', e && e.stack || e); }
}

export async function setupQuizBot(env, site) {
  return {
    webhook: await tg(env, 'setWebhook', { url: `${site}/api/quiz/${env.QUIZ_WEBHOOK_SECRET}`, allowed_updates: ['message', 'callback_query', 'poll_answer'], drop_pending_updates: true }),
    commands: await tg(env, 'setMyCommands', { commands: [{ command: 'start', description: 'Boshlash' }] }),
  };
}
