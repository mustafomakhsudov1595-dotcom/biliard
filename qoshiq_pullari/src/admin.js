// Admin panel: statistika, savollar, kanallar, sozlamalar.
import { tg, html, esc, q1, qa, qr, getSettings, setSetting, putState, dropSubsCache, tashkent } from './lib.js';
import { BTN, sendMainMenu } from './user.js';

const cancelKb = { resize_keyboard: true, keyboard: [[{ text: BTN.CANCEL }]] };
const backKb = { resize_keyboard: true, keyboard: [[{ text: BTN.BACK }]] };
const answerCb = (env, id, text = '', alert = false) => tg(env, 'answerCallbackQuery', { callback_query_id: id, text, ...(alert ? { show_alert: true } : {}) });

export async function sendAdminMenu(cx, chat) {
  if (!cx.isAdmin(chat)) return;
  const app = cx.env.PUBLIC_URL ? `${cx.env.PUBLIC_URL}/app` : null;
  const keyboard = [[{ text: '📊 Statistika' }, { text: '💬 Xabar yuborish' }], [{ text: '📜 Yuborish tarixi' }], [{ text: '📢 Kanallarni boshqarish' }], [{ text: '⚙️ Sozlamalar' }, { text: BTN.BACK }]];
  if (app) {
    keyboard.unshift([{ text: '📱 Mini ilova', web_app: { url: app } }]);
    // faqat shu admin chatida pastki "menyu" tugmasi ham Mini App'ni ochadi (oddiy foydalanuvchilarda o'zgarmaydi)
    await tg(cx.env, 'setChatMenuButton', { chat_id: chat, menu_button: { type: 'web_app', text: '📊 Panel', web_app: { url: app } } });
  }
  await html(cx.env, chat, `<b>⚙️ Admin panel</b>\n\n<code>${tashkent()}</code>`, { reply_markup: { resize_keyboard: true, keyboard } });
  await html(cx.env, chat, '<b>🎵 Savollarni boshqarish:</b>', {
    reply_markup: { inline_keyboard: [[{ text: "➕ Savol qo'shish", callback_data: 'admin_add_question' }, { text: "📋 Ro'yxat", callback_data: 'admin_question_list' }], [{ text: "🗑️ Savol o'chirish", callback_data: 'admin_question_delete' }]] } });
}

export async function sendStatistics(cx, chat) {
  if (!cx.isAdmin(chat)) return;
  const db = cx.db, now = tashkent(), day = now.slice(0, 10);
  const d = new Date(day + 'T00:00:00Z'), dow = (d.getUTCDay() + 6) % 7; // dushanba = 0
  const week = new Date(d.getTime() - dow * 86400e3).toISOString().slice(0, 10);
  const u = await q1(db,
    'SELECT COUNT(*) AS total, COALESCE(SUM(is_active = 1), 0) AS active, COALESCE(SUM(is_active = 0), 0) AS inactive, ' +
    'COALESCE(SUM(substr(created_at,1,10) = ?), 0) AS today, COALESCE(SUM(substr(created_at,1,10) >= ?), 0) AS week, ' +
    'COALESCE(SUM(substr(created_at,1,7) = ?), 0) AS month, COALESCE(SUM(substr(created_at,1,4) = ?), 0) AS year FROM users',
    day, week, day.slice(0, 7), day.slice(0, 4));
  const [qs, an, meta] = await Promise.all([
    q1(db, "SELECT COUNT(*) AS n FROM questions WHERE audio_file_id != ''"),
    q1(db, 'SELECT COUNT(*) AS n, COALESCE(SUM(is_correct), 0) AS ok FROM user_answers'),
    qa(db, "SELECT key, value FROM meta WHERE key IN ('answers_baseline','correct_baseline')"),
  ]);
  const base = Object.fromEntries(meta.map(m => [m.key, m.value]));
  await html(cx.env, chat,
    `🎉📊 <b>Bot statistikasi:</b>\n\n👥 <b>Foydalanuvchilar:</b>\n  - 📅 <b>Bugun:</b> ${u.today} ta yangi foydalanuvchi qo'shildi!\n  - 🗓 <b>Bu hafta:</b> ${u.week} ta yangi foydalanuvchi qo'shildi!\n` +
    `  - 📆 <b>Bu oy:</b> ${u.month} ta yangi foydalanuvchi qo'shildi!\n  - 🏆 <b>Bu yilda:</b> ${u.year} ta yangi foydalanuvchi qo'shildi!\n\n` +
    `📊 <b>Jami foydalanuvchilar soni:</b> ${u.total} ta.\n❌ <b>Tark etgan foydalanuvchilar soni:</b> ${u.inactive} ta.\n✅ <b>Hozirda faol foydalanuvchilar soni:</b> ${u.active} ta.\n\n` +
    `🎵 <b>Musiqa savollar:</b> ${qs.n} ta.\n📝 <b>Jami javoblar:</b> ${an.n + (base.answers_baseline || 0)} ta.\n✅ <b>To'g'ri javoblar:</b> ${an.ok + (base.correct_baseline || 0)} ta.`);
}

// ---- Savollar ----
export async function startAddQuestion(cx, chat, cbId, st) {
  st.step = 'admin_adding_audio'; st.data = {}; await putState(cx.db, chat, st);
  await answerCb(cx.env, cbId);
  await html(cx.env, chat, "<b>🎵 1-qadam: Musiqa faylini yuboring</b>\n\n<i>MP3, OGG yoki Voice xabarini yuboring.</i>", { reply_markup: cancelKb });
}
export async function adminAudio(cx, chat, audio, st) {
  if (!audio?.file_id) return;
  st.data = { audio: audio.file_id }; st.step = 'admin_adding_question'; await putState(cx.db, chat, st);
  await html(cx.env, chat, "<b>✅ Audio qabul qilindi!\n\n📝 2-qadam: Savol matnini kiriting</b>\n<i>Misol: Bu qo'shiqning muallifi kim?</i>");
}
export async function cancelAdd(cx, chat, st) { st.step = null; st.data = {}; await putState(cx.db, chat, st); }

export async function adminQuestionText(cx, chat, text, st) {
  if (text === BTN.CANCEL) { await cancelAdd(cx, chat, st); return sendAdminMenu(cx, chat); }
  if (!text.trim()) return;
  st.data.question = text; st.step = 'admin_adding_option_a'; await putState(cx.db, chat, st);
  await html(cx.env, chat, '<b>📝 3-qadam: A variantini kiriting:</b>');
}
export async function adminOption(cx, chat, text, letter, st) {
  if (text === BTN.CANCEL) { await cancelAdd(cx, chat, st); return sendAdminMenu(cx, chat); }
  if (!text.trim()) return;
  st.data['option_' + letter] = text;
  const next = { a: 'b', b: 'c', c: 'd', d: null }[letter], n = { a: 4, b: 5, c: 6 }[letter];
  if (!next) {
    st.step = 'admin_waiting_correct'; await putState(cx.db, chat, st);
    const o = st.data;
    return html(cx.env, chat, `<b>✅ To'g'ri javobni tanlang:</b>\n\nA: ${esc(o.option_a)}\nB: ${esc(o.option_b)}\nC: ${esc(o.option_c)}\nD: ${esc(o.option_d)}`,
      { reply_markup: { inline_keyboard: [['a', 'b', 'c', 'd'].map(l => ({ text: l.toUpperCase(), callback_data: 'admin_correct_' + l }))] } });
  }
  st.step = 'admin_adding_option_' + next; await putState(cx.db, chat, st);
  await html(cx.env, chat, `<b>📝 ${n}-qadam: ${next.toUpperCase()} variantini kiriting:</b>`);
}
export async function saveQuestion(cx, chat, msgId, correct, st) {
  const o = st.data;
  if (!['a', 'b', 'c', 'd'].includes(correct) || !o.audio || !o.question || !o.option_a || !o.option_b || !o.option_c || !o.option_d) { await cancelAdd(cx, chat, st); return; }
  const r = await qr(cx.db, "INSERT INTO questions (category, question, audio_file_id, option_a, option_b, option_c, option_d, correct_option, created_at) VALUES ('music', ?, ?, ?, ?, ?, ?, ?, ?)",
    o.question, o.audio, o.option_a, o.option_b, o.option_c, o.option_d, correct, tashkent());
  await cancelAdd(cx, chat, st);
  const text = `✅ <b>Savol #${r.meta.last_row_id} saqlandi!</b>`;
  const e = await tg(cx.env, 'editMessageText', { chat_id: chat, message_id: msgId, text, parse_mode: 'HTML' });
  if (!e.ok) await html(cx.env, chat, text);
  await sendAdminMenu(cx, chat);
}
export async function questionList(cx, chat, cbId) {
  const total = (await q1(cx.db, "SELECT COUNT(*) AS n FROM questions WHERE audio_file_id != ''")).n;
  const list = await qa(cx.db, "SELECT id, question FROM questions WHERE audio_file_id != '' ORDER BY id DESC LIMIT 10");
  await answerCb(cx.env, cbId);
  await html(cx.env, chat, `<b>📋 Savollar (jami: ${total})</b>\n\n` + list.map(q => `#${q.id} — ${esc([...q.question].slice(0, 60).join(''))}`).join('\n'));
}
export async function startDeleteQuestion(cx, chat, cbId, st) {
  st.step = 'admin_deleting_question'; await putState(cx.db, chat, st);
  await answerCb(cx.env, cbId);
  await html(cx.env, chat, "<b>🗑️ O'chirmoqchi bo'lgan savolning ID raqamini kiriting:</b>", { reply_markup: cancelKb });
}
export async function deleteQuestionById(cx, chat, text, st) {
  if (text === BTN.CANCEL) { st.step = null; await putState(cx.db, chat, st); return sendAdminMenu(cx, chat); }
  if (!/^\d+$/.test(text.trim())) return html(cx.env, chat, '<b>⛔ Faqat raqam kiriting!</b>');
  const r = await qr(cx.db, 'DELETE FROM questions WHERE id = ?', Number(text));
  if (!r.meta.changes) return html(cx.env, chat, `<b>❌ #${esc(text)} topilmadi!</b>`);
  st.step = null; await putState(cx.db, chat, st);
  await html(cx.env, chat, `<b>✅ #${esc(text)} o'chirildi!</b>`);
  await sendAdminMenu(cx, chat);
}

// ---- Majburiy obuna kanallari ----
export async function sendChannelManage(cx, chat) {
  if (!cx.isAdmin(chat)) return;
  await html(cx.env, chat, '<b>📢 Kanallarni boshqarish:</b>', { reply_markup: { inline_keyboard: [
    [{ text: "➕ Qo'shish", callback_data: 'channel_add' }, { text: "🗑️ O'chirish", callback_data: 'channel_delete' }], [{ text: "📃 Ro'yxat", callback_data: 'channel_list' }]] } });
}
export const addChannel = (cx, chat, msgId, cbId) => (answerCb(cx.env, cbId), tg(cx.env, 'editMessageText', { chat_id: chat, message_id: msgId, text: '<b>Kanal turini tanlang:</b>', parse_mode: 'HTML',
  reply_markup: { inline_keyboard: [[{ text: 'Ommaviy', callback_data: 'handleChannel=public' }], [{ text: "So'rov", callback_data: 'handleChannel=private' }], [{ text: 'Havola', callback_data: 'handleChannel=link' }]] } }));
export async function pickChannelType(cx, chat, msgId, data, st) {
  const type = data.replace('handleChannel=', '');
  st.data = { channel_type: type }; st.step = type === 'link' ? 'channel_link' : 'channel_id'; await putState(cx.db, chat, st);
  await tg(cx.env, 'deleteMessage', { chat_id: chat, message_id: msgId });
  await html(cx.env, chat, type === 'link' ? '<b>Havolani yuboring:</b>' : '<b>Kanaldan xabar uzating:</b>', { reply_markup: backKb });
}
export async function channelIdStep(cx, chat, text, message, st) {
  if (text === BTN.BACK) { st.step = null; await putState(cx.db, chat, st); return sendAdminMenu(cx, chat); }
  const channelId = message.forward_from_chat?.id ?? message.forward_origin?.chat?.id ?? null;
  if (!channelId) return html(cx.env, chat, "<b>❗ Kanaldan xabar uzating!\n\nBot kanalda admin bo'lishi kerak.</b>");
  const r = await tg(cx.env, 'createChatInviteLink', { chat_id: channelId, creates_join_request: st.data.channel_type === 'private' });
  const link = r.result?.invite_link;
  if (!r.ok || !link) return html(cx.env, chat, `<b>❌ Xatolik:</b> ${esc(r.description || 'Havola olinmadi')}\n\n<i>Bot kanalga admin sifatida qo'shilgan va invite link yaratish huquqi borligini tekshiring.</i>`);
  st.data.channel_id = String(channelId); st.step = 'channel_link';
  return channelLinkStep(cx, chat, link, st);
}
export async function channelLinkStep(cx, chat, text, st) {
  if (text === BTN.BACK) { st.step = null; await putState(cx.db, chat, st); return sendAdminMenu(cx, chat); }
  if (!text.startsWith('http')) return html(cx.env, chat, "<b>❌ Noto'g'ri havola!</b>");
  await qr(cx.db, 'INSERT INTO mandatory_subscriptions (type, channel_id, link) VALUES (?, ?, ?)', st.data.channel_type, st.data.channel_id ?? '', text);
  st.step = null; st.data = {}; await putState(cx.db, chat, st); dropSubsCache(cx.db);
  await html(cx.env, chat, "<b>✅ Kanal qo'shildi!</b>");
  await sendAdminMenu(cx, chat);
}
const typeLabel = { link: 'Havola', public: 'Ommaviy', private: "So'rov" };
export async function channelList(cx, chat, cbId) {
  const ch = await qa(cx.db, 'SELECT * FROM mandatory_subscriptions ORDER BY id');
  if (!ch.length) return answerCb(cx.env, cbId, "Kanallar yo'q!", true);
  await answerCb(cx.env, cbId);
  await html(cx.env, chat, "<b>Kanallar ro'yxati:</b>\n\n" + ch.map((c, i) => `${i + 1}. ${esc(c.link)} (${typeLabel[c.type] || c.type})`).join('\n'), { disable_web_page_preview: true });
}
export async function channelDeleteMenu(cx, chat, msgId, cbId) {
  const ch = await qa(cx.db, 'SELECT * FROM mandatory_subscriptions ORDER BY id');
  if (!ch.length) return answerCb(cx.env, cbId, "Kanallar yo'q!", true);
  await answerCb(cx.env, cbId);
  const buttons = ch.map((c, i) => ({ text: String(i + 1), callback_data: `channel_del${c.id}` })), rows = [];
  for (let i = 0; i < buttons.length; i += 5) rows.push(buttons.slice(i, i + 5));
  await tg(cx.env, 'editMessageText', { chat_id: chat, message_id: msgId, parse_mode: 'HTML', disable_web_page_preview: true, reply_markup: { inline_keyboard: rows },
    text: "<b>O'chirish uchun tanlang:</b>\n\n" + ch.map((c, i) => `<b>${i + 1}.</b> ${esc(c.link)}`).join('\n') });
}
export async function channelDelete(cx, chat, cbId, id) {
  const r = await qr(cx.db, 'DELETE FROM mandatory_subscriptions WHERE id = ?', id);
  dropSubsCache(cx.db);
  return answerCb(cx.env, cbId, r.meta.changes ? "✅ O'chirildi!" : '❌ Topilmadi!', true);
}

// ---- Sozlamalar ----
export async function sendSettingsMenu(cx, chat) {
  if (!cx.isAdmin(chat)) return;
  const S = await getSettings(cx.db);
  await html(cx.env, chat, '<b>⚙️ Sozlamalar (tahrirlash uchun ustiga bosing):</b>', { reply_markup: { inline_keyboard: [
    [{ text: `Taklif narxi: ${S.offers_cost} so'm`, callback_data: 'change_settings_offers_cost' }],
    [{ text: `Isbot kanal: ${S.proof_channel}`, callback_data: 'change_settings_proof_channel' }],
    [{ text: `Min taklif: ${S.minimum_offers}`, callback_data: 'change_settings_minimum_offers' }],
    [{ text: `To'g'ri javob: ${S.correct_answer_amount} so'm`, callback_data: 'change_settings_correct_answer_amount' }]] } });
}
export async function pickSetting(cx, chat, msgId, type, st) {
  st.step = 'change_settings'; st.data = { set_type: type }; await putState(cx.db, chat, st);
  await tg(cx.env, 'deleteMessage', { chat_id: chat, message_id: msgId });
  await html(cx.env, chat, '<b>➡️ Yangi qiymatini kiriting:</b>', { reply_markup: backKb });
}
export async function changeSettingText(cx, chat, text, st) {
  if (text === BTN.BACK) { st.step = null; await putState(cx.db, chat, st); return sendAdminMenu(cx, chat); }
  const type = st.data.set_type;
  if (['offers_cost', 'correct_answer_amount', 'minimum_offers'].includes(type)) {
    if (!/^\d+$/.test(text.trim())) return html(cx.env, chat, '<b>Faqat raqam kiriting!</b>');
    await setSetting(cx.db, type, parseInt(text, 10));
  } else if (type === 'proof_channel') {
    if (!text.startsWith('@')) return html(cx.env, chat, '<b>@ bilan boshlang.</b>');
    await setSetting(cx.db, type, text);
  } else return;
  st.step = null; st.data = {}; await putState(cx.db, chat, st);
  await html(cx.env, chat, '<b>✅ Saqlandi!</b>');
  await sendAdminMenu(cx, chat);
}
