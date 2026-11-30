// Yangilanishlarni (update) mos handlerga yo'naltiradi. Hech qachon throw qilmaydi.
import { tg, q1, qr, getState, putState, parseAdmins, touchProfile } from './lib.js';
import * as U from './user.js';
import * as A from './admin.js';
import * as B from './broadcast.js';

const { BTN } = U;
const MENU_TEXTS = ['📊 Statistika', '💬 Xabar yuborish', '📜 Yuborish tarixi', '📢 Kanallarni boshqarish', '⚙️ Sozlamalar', BTN.BACK, BTN.CANCEL];

export function makeCx(env) {
  const admins = parseAdmins(env);
  return { env, db: env.DB, admins, isAdmin: id => admins.includes(Number(id)) };
}

export async function handleUpdate(upd, env, ctx) {
  try {
    if (!upd || typeof upd !== 'object') return;
    const cx = makeCx(env);
    // profilni handlerdan KEYIN yangilaymiz: yangi foydalanuvchi qatori /start da yaratiladi
    if (upd.poll_answer) { await U.onPollAnswer(cx, upd.poll_answer); return await touchProfile(cx.db, upd.poll_answer.user); }
    if (upd.message) { await onMessage(cx, upd.message, ctx); return await touchProfile(cx.db, upd.message.from); }
    if (upd.callback_query) { await onCallback(cx, upd.callback_query, ctx); return await touchProfile(cx.db, upd.callback_query.from); }
    if (upd.my_chat_member) {
      const m = upd.my_chat_member;
      if (m.new_chat_member?.status === 'kicked') await qr(cx.db, 'UPDATE users SET is_active = 0 WHERE id = ?', m.from.id);
      return;
    }
    if (upd.chat_join_request) {
      const r = upd.chat_join_request;
      await qr(cx.db, 'INSERT OR IGNORE INTO join_requests (channel_id, user_id) VALUES (?, ?)', String(r.chat.id), r.from.id);
    }
  } catch (e) {
    console.error('Update xatosi:', e?.stack || e);
  }
}

async function onMessage(cx, m, ctx) {
  const chat = m.chat.id, text = m.text || '', audio = m.audio || m.voice;
  const st = await getState(cx.db, chat);
  await U.checkOffer(cx, chat, st);

  if (audio && cx.isAdmin(chat) && st.step === 'admin_adding_audio') return A.adminAudio(cx, chat, audio, st);

  switch (st.step) {
    case 'change_wallet': return U.onWalletText(cx, chat, text, st);
    case 'change_placeholder': return U.onPlaceholderText(cx, chat, text, st);
    case 'send_message':
      if (cx.isAdmin(chat) && !MENU_TEXTS.includes(text)) { st.step = null; await putState(cx.db, chat, st); await B.createBroadcast(cx, chat, m.message_id); return; }
      break;
    case 'channel_id': return cx.isAdmin(chat) && A.channelIdStep(cx, chat, text, m, st);
    case 'channel_link': return cx.isAdmin(chat) && A.channelLinkStep(cx, chat, text, st);
    case 'change_settings': return cx.isAdmin(chat) && A.changeSettingText(cx, chat, text, st);
    case 'admin_adding_question': return cx.isAdmin(chat) && A.adminQuestionText(cx, chat, text, st);
    case 'admin_adding_option_a': case 'admin_adding_option_b': case 'admin_adding_option_c': case 'admin_adding_option_d':
      return cx.isAdmin(chat) && A.adminOption(cx, chat, text, st.step.slice(-1), st);
    case 'admin_deleting_question': return cx.isAdmin(chat) && A.deleteQuestionById(cx, chat, text, st);
  }
  if (!text) return;

  if (text === '/start') { st.step = null; await putState(cx.db, chat, st); return U.sendMainMenu(cx, chat, st); }
  if (text.startsWith('/start ')) return U.startWithRef(cx, chat, text.slice(7).trim(), st);
  if (text === BTN.BACK || text === BTN.CANCEL) { st.step = null; await putState(cx.db, chat, st); return U.sendMainMenu(cx, chat, st); }
  if (text === BTN.LISTEN) return U.sendNextQuestion(cx, chat, st);
  if (text === BTN.ACCOUNT) return U.sendUserStats(cx, chat, st);
  if (text === BTN.BONUS) return U.sendBonusMenu(cx, chat);
  if (text === BTN.OFFERS) return U.sendOffersMenu(cx, chat, st);
  if (!cx.isAdmin(chat)) return;
  if (text === '/admin') return A.sendAdminMenu(cx, chat);
  if (text === '📊 Statistika') return A.sendStatistics(cx, chat);
  if (text === '📢 Kanallarni boshqarish') return A.sendChannelManage(cx, chat);
  if (text === '💬 Xabar yuborish') { if (await B.sendMessageMenu(cx, chat)) { st.step = 'send_message'; await putState(cx.db, chat, st); } return; }
  if (text === '📜 Yuborish tarixi') return B.sendHistory(cx, chat);
  if (text === '⚙️ Sozlamalar') return A.sendSettingsMenu(cx, chat);
}

async function onCallback(cx, c, ctx) {
  const id = c.id, data = c.data || '', chat = c.message?.chat?.id, msgId = c.message?.message_id;
  if (!chat) return;
  const admin = cx.isAdmin(chat), st = await getState(cx.db, chat);
  await U.checkOffer(cx, chat, st);

  if (data === 'next_question') { await Promise.all([tg(cx.env, 'answerCallbackQuery', { callback_query_id: id }), U.sendNextQuestion(cx, chat, st)]); return; }
  if (data === 'check_subscription') { await tg(cx.env, 'answerCallbackQuery', { callback_query_id: id }); await tg(cx.env, 'deleteMessage', { chat_id: chat, message_id: msgId }); st.sub_ok_until = 0; return U.sendMainMenu(cx, chat, st); }
  if (data === 'withdrawal') return U.withdrawalRequest(cx, chat, id);
  if (data.startsWith('withdrawal_confirm=')) return U.withdrawalConfirm(cx, chat, msgId, data.slice(19), id, st);
  if (data === 'change_wallet') return U.startChangeWallet(cx, chat, msgId, id, st);
  if (data === 'confirm_wallet') return U.confirmWallet(cx, chat, msgId, id, st);
  if (data === 'edit_wallet') return U.editWallet(cx, chat, msgId, id, st);
  if (!admin) { await tg(cx.env, 'answerCallbackQuery', { callback_query_id: id }); return; }

  if (data === 'channel_add') return A.addChannel(cx, chat, msgId, id);
  if (data.startsWith('handleChannel=')) return A.pickChannelType(cx, chat, msgId, data, st);
  if (data === 'channel_list') return A.channelList(cx, chat, id);
  if (data === 'channel_delete') return A.channelDeleteMenu(cx, chat, msgId, id);
  if (data.startsWith('channel_del')) return A.channelDelete(cx, chat, id, Number(data.slice(11)));
  if (data.startsWith('change_settings_')) return A.pickSetting(cx, chat, msgId, data.slice(16), st);
  if (data.startsWith('bc_start_')) return B.startBroadcast(cx, chat, msgId, id, Number(data.slice(9)), ctx);
  if (data.startsWith('bc_refresh_')) return B.refreshBroadcast(cx, chat, msgId, id, Number(data.slice(11)));
  if (data.startsWith('bc_cancel_')) return B.cancelBroadcast(cx, chat, msgId, id, Number(data.slice(10)));
  if (data === 'admin_add_question') return A.startAddQuestion(cx, chat, id, st);
  if (data === 'admin_question_list') return A.questionList(cx, chat, id);
  if (data === 'admin_question_delete') return A.startDeleteQuestion(cx, chat, id, st);
  if (data.startsWith('admin_correct_')) { await tg(cx.env, 'answerCallbackQuery', { callback_query_id: id }); return A.saveQuestion(cx, chat, msgId, data.slice(14), st); }
  await tg(cx.env, 'answerCallbackQuery', { callback_query_id: id });
}
