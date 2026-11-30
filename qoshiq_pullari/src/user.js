// Foydalanuvchi oqimi: menyu, viktorina, hisob, taklif, hamyon, pul yechish.
import { tg, html, esc, q1, qr, changes, getSettings, getState, putState, mandatory, tashkent } from './lib.js';

export const BTN = { LISTEN: '🎵 Tinglashni boshlash', ACCOUNT: '💰 Hisobim', BONUS: 'Bonus 🏵', OFFERS: "Do'stlarni taklif qilish 🗣", CANCEL: '⛔ Bekor qilish', BACK: '◀️ Orqaga' };
const cancelKb = { resize_keyboard: true, keyboard: [[{ text: BTN.CANCEL }]] };
const answerCb = (env, id, text = '', alert = false) => tg(env, 'answerCallbackQuery', { callback_query_id: id, text, ...(alert ? { show_alert: true } : {}) });

export async function sendMainMenu(cx, chat, st) {
  if (!(await mandatory(cx, chat, st))) return;
  const t = tashkent();
  await qr(cx.db,
    'INSERT INTO users (id, is_active, created_at, updated_at) VALUES (?, 1, ?, ?) ' +
    'ON CONFLICT(id) DO UPDATE SET is_active = 1, updated_at = excluded.updated_at WHERE users.is_active = 0', chat, t, t);
  const keyboard = [[{ text: BTN.LISTEN }], [{ text: BTN.ACCOUNT }, { text: BTN.BONUS }], [{ text: BTN.OFFERS }]];
  if (cx.isAdmin(chat) && cx.env.PUBLIC_URL) {   // adminlar uchun Mini App tugmasi (oddiy foydalanuvchilar ko'rmaydi)
    const url = `${cx.env.PUBLIC_URL}/app`;
    keyboard.push([{ text: '📱 Admin panel (Mini ilova)', web_app: { url } }]);
    await tg(cx.env, 'setChatMenuButton', { chat_id: chat, menu_button: { type: 'web_app', text: '📊 Panel', web_app: { url } } });
  }
  await html(cx.env, chat, "<b>🎵 Qo'shiq muallifini yoki nomini topib pul ishlash!\n\nAsosiy menyu 👇</b>", { reply_markup: { resize_keyboard: true, keyboard } });
}

// ---- Taklif (referal) ----
export async function checkOffer(cx, chat, st) {
  if (!st.pending_ref) return;
  if (!(await mandatory(cx, chat, st, false))) return;
  const S = await getSettings(cx.db), ref = st.pending_ref;
  st.pending_ref = null;
  await putState(cx.db, chat, st);
  const r = await qr(cx.db, 'UPDATE users SET ref_count = ref_count + 1, balance = balance + ? WHERE id = ?', S.offers_cost, ref);
  if (changes(r)) await html(cx.env, ref, "✅ <b>Do'stingiz ro'yxatdan o'tdi, sizga +1 taklif yozildi!</b>");
}

export async function startWithRef(cx, chat, refId, st) {
  if (!/^\d+$/.test(refId) || Number(refId) === chat) return sendMainMenu(cx, chat, st);
  if (await mandatory(cx, chat, st)) {
    const exists = await q1(cx.db, 'SELECT 1 AS x FROM users WHERE id = ?', chat);
    if (!exists) {
      const r = await qr(cx.db, 'UPDATE users SET ref_count = ref_count + 1 WHERE id = ?', Number(refId));
      if (changes(r)) await html(cx.env, Number(refId), "✅ <b>Do'stingiz ro'yxatdan o'tdi, sizga +1 taklif yozildi!</b>");
    }
    return sendMainMenu(cx, chat, st);
  }
  st.pending_ref = Number(refId);
  await putState(cx.db, chat, st);
  await html(cx.env, Number(refId), "<b>🔥 Do'stingiz kanallarga obuna bo'lsa, sizga +1 taklif yoziladi!</b>");
}

// ---- Viktorina ----
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

export async function sendNextQuestion(cx, chat, st) {
  if (!(await mandatory(cx, chat, st))) return;
  const { env, db } = cx;
  const qu = await q1(db,
    "SELECT * FROM questions WHERE audio_file_id != '' AND id NOT IN (SELECT question_id FROM user_answers WHERE user_id = ?) ORDER BY RANDOM() LIMIT 1", chat);
  if (!qu) {
    const total = (await q1(db, "SELECT COUNT(*) AS n FROM questions WHERE audio_file_id != ''")).n;
    await html(env, chat, total === 0
      ? '<b>⚠️ Faol savollar mavjud emas.\n\nAdmin tez orada yangi savollar qo\'shadi!</b>'
      : "<b>🎉 Barcha savollarga javob berdingiz!\n\nYangi savollar tez orada qo'shiladi. Kuting!</b>");
    return sendMainMenu(cx, chat, st);
  }
  let r = await tg(env, 'sendAudio', { chat_id: chat, audio: qu.audio_file_id });
  if (!r.ok) r = await tg(env, 'sendVoice', { chat_id: chat, voice: qu.audio_file_id });
  if (!r.ok) console.warn(`Savol ${qu.id} audiosini yuborib bo'lmadi: ${r.description}`);

  const options = { a: qu.option_a, b: qu.option_b, c: qu.option_c, d: qu.option_d };
  const shuffled = shuffle(Object.values(options));
  const correct = shuffled.indexOf(options[qu.correct_option]);
  const p = await tg(env, 'sendPoll', {
    chat_id: chat, question: qu.question, options: shuffled, type: 'quiz', correct_option_id: correct,
    is_anonymous: false, open_period: 30, reply_markup: { inline_keyboard: [[{ text: 'Keyingi ➡️', callback_data: 'next_question' }]] } });
  if (!p.ok || !p.result?.poll) { console.error(`sendPoll xatosi (savol ${qu.id}): ${p.description}`); return; }
  await qr(db,
    'INSERT INTO current_poll (user_id, poll_id, question_id, correct_option, answered) VALUES (?, ?, ?, ?, 0) ' +
    'ON CONFLICT(user_id) DO UPDATE SET poll_id = excluded.poll_id, question_id = excluded.question_id, correct_option = excluded.correct_option, answered = 0',
    chat, p.result.poll.id, qu.id, correct);
}

export async function onPollAnswer(cx, a) {
  const uid = a.user?.id, opt = a.option_ids?.[0];
  if (!uid || opt === undefined) return;
  const { env, db } = cx;
  // bitta atomar so'rov: faqat shu poll va faqat bir marta
  const cur = await q1(db, 'UPDATE current_poll SET answered = 1 WHERE user_id = ? AND poll_id = ? AND answered = 0 RETURNING question_id, correct_option', uid, a.poll_id);
  if (!cur) return;
  const S = await getSettings(db), ok = opt === cur.correct_option, t = tashkent();
  const res = await db.batch([
    db.prepare('INSERT OR IGNORE INTO users (id, created_at, updated_at) VALUES (?, ?, ?)').bind(uid, t, t),
    ok ? db.prepare('UPDATE users SET balance = balance + ?, correct_count = correct_count + 1 WHERE id = ?').bind(S.correct_answer_amount, uid)
       : db.prepare('UPDATE users SET wrong_count = wrong_count + 1 WHERE id = ?').bind(uid),
    db.prepare('INSERT OR IGNORE INTO user_answers (user_id, question_id, is_correct, created_at) VALUES (?, ?, ?, ?)').bind(uid, cur.question_id, ok ? 1 : 0, t),
    db.prepare('SELECT balance FROM users WHERE id = ?').bind(uid),
  ]);
  const balance = res[3].results[0]?.balance ?? 0;
  await html(env, uid, ok ? `✅ <b>To'g'ri javob!</b>\n\n💰 Balans: <b>${balance} so'm</b>`
                          : "❌ <b>Noto'g'ri javob!</b>\n\nKeyingi savolga o'tish uchun ➡️ tugmasini bosing.");
}

// ---- Hisob, bonus, taklif menyusi ----
async function ensureUser(db, id) { const t = tashkent(); await qr(db, 'INSERT OR IGNORE INTO users (id, created_at, updated_at) VALUES (?, ?, ?)', id, t, t); return q1(db, 'SELECT * FROM users WHERE id = ?', id); }

export async function sendUserStats(cx, chat, st) {
  if (!(await mandatory(cx, chat, st))) return;
  const u = await ensureUser(cx.db, chat), S = await getSettings(cx.db);
  const wallet = u.wallet ? u.wallet.replace(/(.{4})(?=.)/g, '$1 ') : "o'rnatilmagan";
  await html(cx.env, chat,
    `<b>🛡️ Hisobingiz 🛡️\n\n💰 Balans: ${u.balance} so'm\n👥 Takliflar: ${u.ref_count} nafar\n📢 To'lovlar kanali: ${esc(S.proof_channel)}\n💳 Hamyon: ${wallet}\n\n` +
    "<i>⚠️ Hamyoningiz to'g'ri ekaniga ishonch hosil qilib so'rov yuboring.</i></b>",
    { reply_markup: { inline_keyboard: [[{ text: 'Pul yechish 🚀', callback_data: 'withdrawal' }], [{ text: 'Hamyoni yangilash 💳', callback_data: 'change_wallet' }]] } });
}

export const sendBonusMenu = (cx, chat) => html(cx.env, chat, '<b>😊 Yangiliklarni kutib qoling!\n\n<i>🔥 Tez kunlarda tayyorlanadi.</i></b>');

let botUsername = null;
async function getBotUsername(env) {
  if (env.BOT_USERNAME) return env.BOT_USERNAME;
  if (!botUsername) botUsername = (await tg(env, 'getMe')).result?.username || 'qoshiq_pullari_bot';
  return botUsername;
}

export async function sendOffersMenu(cx, chat, st) {
  if (!(await mandatory(cx, chat, st))) return;
  const S = await getSettings(cx.db), link = `https://t.me/${await getBotUsername(cx.env)}?start=${chat}`;
  await html(cx.env, chat,
    `<b>💵 Do'stlarni taklif qilib pul ishlang!\n\nHar bir do'st uchun <b>${S.offers_cost} so'm</b>\nPul yechish uchun kamida <b>${S.minimum_offers}</b> taklif kerak\nIsbotlar: ${esc(S.proof_channel)}\n\n🔗 Havolangiz:\n${link}</b>`,
    { reply_markup: { inline_keyboard: [[{ text: '📤 Maktub yuborish', url: `https://t.me/share/url?url=${link}&text=Qo%27shiq%20topib%20pul%20ishlang!` }]] } });
}

// ---- Pul yechish ----
export async function withdrawalRequest(cx, chat, cbId) {
  const { env, db } = cx, S = await getSettings(db), u = await ensureUser(db, chat);
  if (u.ref_count < S.minimum_offers) return answerCb(env, cbId, `❗ Pul yechish uchun kamida ${S.minimum_offers} taklif kerak.\nSiz: ${u.ref_count} ta`, true);
  if (!u.wallet) return answerCb(env, cbId, '⛔ Avval hamyoningizni kiriting!', true);
  // atomar: qo'sh bosish ikki so'rov yaratmasin
  const claimed = await qr(db, 'UPDATE users SET is_withdrawal = 1 WHERE id = ? AND is_withdrawal = 0', chat);
  if (!changes(claimed)) return answerCb(env, cbId, "⛔ Siz allaqachon so'rov yuborgansiz!", true);
  await answerCb(env, cbId);
  await html(env, cx.admins[0], `💰 <b>Pul yechish so'rovi!</b>\n\n👤 ${esc(u.name)}\n💳 ${esc(u.wallet)}\n💰 ${u.balance} so'm`,
    { reply_markup: { inline_keyboard: [[{ text: '✅ Tasdiqlash', callback_data: `withdrawal_confirm=${chat}` }]] } });
  await html(env, chat, "✅ <b>So'rovingiz yuborildi! Tez orada to'lov amalga oshiriladi.</b>");
}

export async function withdrawalConfirm(cx, adminChat, msgId, userId, cbId, st) {
  if (!cx.isAdmin(adminChat)) return;
  const { env, db } = cx;
  // atomar va bir martalik: faqat so'rov kutilayotgan bo'lsa balans nollanadi
  const r = await qr(db, 'UPDATE users SET balance = 0, is_withdrawal = 0 WHERE id = ? AND is_withdrawal = 1', Number(userId));
  if (!changes(r)) return answerCb(env, cbId, "Bu so'rov allaqachon tasdiqlangan.", true);
  await answerCb(env, cbId);
  await html(env, Number(userId), '<b>✅ Pul yechish amalga oshirildi!</b>');
  await tg(env, 'editMessageText', { chat_id: adminChat, message_id: msgId, text: '<b>✅ Tasdiqlandi!</b>', parse_mode: 'HTML' });
  await sendMainMenu(cx, Number(userId), await getState(db, Number(userId)));
}

// ---- Hamyon ----
export async function startChangeWallet(cx, chat, msgId, cbId, st) {
  st.step = 'change_wallet'; await putState(cx.db, chat, st);
  await answerCb(cx.env, cbId);
  await tg(cx.env, 'deleteMessage', { chat_id: chat, message_id: msgId });
  await html(cx.env, chat, '<b>💳 Hamyon raqamini kiriting (16 ta raqam):</b>', { reply_markup: cancelKb });
}

export async function onWalletText(cx, chat, text, st) {
  if (text === BTN.CANCEL || text.toLowerCase() === '/cancel') { st.step = null; await putState(cx.db, chat, st); return sendMainMenu(cx, chat, st); }
  const clean = text.replace(/\s/g, '');
  if (/^\d{16}$/.test(clean)) {
    st.data = { ...st.data, wallet: clean }; st.step = 'change_placeholder'; await putState(cx.db, chat, st);
    return html(cx.env, chat, '<b>✅ Karta egasining ism familiyasini kiriting:</b>\n\n<i>Namuna: Palonchiyev Pistonchi</i>');
  }
  return html(cx.env, chat, "<b>⛔ Raqam 16 ta bo'lishi kerak!</b>");
}

export async function onPlaceholderText(cx, chat, text, st) {
  if (text === BTN.CANCEL || text.toLowerCase() === '/cancel') { st.step = null; await putState(cx.db, chat, st); return sendMainMenu(cx, chat, st); }
  if (text.trim().split(/\s+/).length >= 2) {
    st.data = { ...st.data, placeholder: text }; st.step = null; await putState(cx.db, chat, st);
    return html(cx.env, chat, `<b>❓ To'g'ri yozdingizmi?</b>\n\n<i>Kiritdingiz: <b>${esc(text)}</b></i>`,
      { reply_markup: { inline_keyboard: [[{ text: '✅ Tasdiqlash', callback_data: 'confirm_wallet' }, { text: '✏️ Tahrirlash', callback_data: 'edit_wallet' }]] } });
  }
  return html(cx.env, chat, "<b>⛔ Ism familiyani to'liq kiriting!</b>\n<i>Namuna: Palonchiyev Pistonchi</i>");
}

export async function editWallet(cx, chat, msgId, cbId, st) {
  st.step = 'change_placeholder'; await putState(cx.db, chat, st);
  await answerCb(cx.env, cbId);
  await tg(cx.env, 'deleteMessage', { chat_id: chat, message_id: msgId });
  await html(cx.env, chat, '<b>➡️ Ism familiyani qayta kiriting:</b>', { reply_markup: cancelKb });
}

export async function confirmWallet(cx, chat, msgId, cbId, st) {
  await answerCb(cx.env, cbId);
  const { wallet, placeholder } = st.data;
  if (!wallet || !placeholder) return; // eskirgan tugma
  await ensureUser(cx.db, chat);
  await qr(cx.db, 'UPDATE users SET name = ?, wallet = ? WHERE id = ?', placeholder, wallet, chat);
  st.data = {}; await putState(cx.db, chat, st);
  await tg(cx.env, 'editMessageText', { chat_id: chat, message_id: msgId, text: '<b>✅ Hamyon saqlandi!</b>', parse_mode: 'HTML' });
}
