import test from 'node:test';
import assert from 'node:assert/strict';
import { handleUpdate } from '../src/router.js';
import { broadcastTick } from '../src/broadcast.js';
import worker, { ensureWebhook } from '../src/index.js';
import { ADMIN, makeEnv, mockTelegram, msg, cb, pollAns, seedQuestion, seedUser, user } from './helpers.js';

// har bir update'dan keyin fonda (waitUntil) boshlangan ishlarni ham kutamiz
const send = async (env, ...u) => { for (const x of u) { const bg = []; await handleUpdate(x, env, { waitUntil: p => bg.push(p) }); await Promise.all(bg); } };
const one = (db, sql, ...a) => db.prepare(sql).bind(...a).first();
const setSub = (db, type, channel, link = 'https://t.me/+x') => db.prepare('INSERT INTO mandatory_subscriptions (type, channel_id, link) VALUES (?,?,?)').bind(type, channel, link).run();
const U = 5001;

// ---------- menyu ----------
test('/start: foydalanuvchi faol bo\'ladi va 4 tugmali menyu chiqadi', async () => {
  const env = makeEnv(), tg = mockTelegram();
  await send(env, msg(U, '/start'));
  assert.equal((await user(env.DB, U)).is_active, 1);
  const m = tg.last('sendMessage');
  assert.match(m.text, /Asosiy menyu 👇/);
  assert.deepEqual(m.reply_markup.keyboard.flat().map(b => b.text), ['🎵 Tinglashni boshlash', '💰 Hisobim', 'Bonus 🏵', "Do'stlarni taklif qilish 🗣"]);
});
test('Bonus: "Yangiliklarni kutib qoling"', async () => {
  const env = makeEnv(), tg = mockTelegram();
  await send(env, msg(U, 'Bonus 🏵'));
  assert.match(tg.texts()[0], /Yangiliklarni kutib qoling/);
});

// ---------- viktorina ----------
test('Tinglash: audio, so\'ng quiz poll (30s, anonim emas, Keyingi tugmasi); to\'g\'ri indeks', async () => {
  const env = makeEnv(), tg = mockTelegram();
  await seedQuestion(env.DB, { correct: 'c' });
  await send(env, msg(U, '🎵 Tinglashni boshlash'));
  assert.equal(tg.last('sendAudio').audio, 'AUDIO');
  const p = tg.last('sendPoll');
  assert.deepEqual([p.type, p.is_anonymous, p.open_period], ['quiz', false, 30]);
  assert.deepEqual([...p.options].sort(), ['A1', 'B1', 'C1', 'D1']);
  assert.equal(p.options[p.correct_option_id], 'C1');
  assert.equal(p.reply_markup.inline_keyboard[0][0].text, 'Keyingi ➡️');
  assert.equal((await one(env.DB, 'SELECT * FROM current_poll WHERE user_id = ?', U)).poll_id, 'poll-1');
});
test('audio yuborilmasa voice sinab ko\'riladi', async () => {
  const env = makeEnv(), tg = mockTelegram({ handlers: { sendAudio: () => ({ ok: false, error_code: 400, description: 'wrong type' }) } });
  await seedQuestion(env.DB);
  await send(env, msg(U, '🎵 Tinglashni boshlash'));
  assert.equal(tg.of('sendVoice').length, 1); assert.equal(tg.of('sendPoll').length, 1);
});
test('savol yo\'q / hammasiga javob berilgan xabarlari', async () => {
  const env = makeEnv(), tg = mockTelegram();
  await send(env, msg(U, '🎵 Tinglashni boshlash'));
  assert.match(tg.texts()[0], /Faol savollar mavjud emas/);
  await seedQuestion(env.DB);
  await send(env, msg(U, '🎵 Tinglashni boshlash'), pollAns(U, 'poll-1', 0), msg(U, '🎵 Tinglashni boshlash'));
  assert.ok(tg.texts().some(t => /Barcha savollarga javob berdingiz/.test(t)));
});
test('javob bergan savol qayta berilmaydi', async () => {
  const env = makeEnv(), tg = mockTelegram();
  const ids = [await seedQuestion(env.DB), await seedQuestion(env.DB)];
  await send(env, msg(U, '🎵 Tinglashni boshlash'), pollAns(U, 'poll-1', 0), cb(U, 'next_question'));
  const first = (await one(env.DB, 'SELECT question_id FROM user_answers WHERE user_id = ?', U)).question_id;
  const secondPoll = (await one(env.DB, 'SELECT question_id FROM current_poll WHERE user_id = ?', U)).question_id;
  assert.notEqual(first, secondPoll); assert.deepEqual([first, secondPoll].sort(), ids.sort());
  assert.equal(tg.of('answerCallbackQuery').length, 1);
});
test('to\'g\'ri javob: balans oshadi, xabar formati, statistika', async () => {
  const env = makeEnv(), tg = mockTelegram();
  await seedQuestion(env.DB);
  await send(env, msg(U, '🎵 Tinglashni boshlash'));
  const idx = tg.last('sendPoll').correct_option_id;
  await send(env, pollAns(U, 'poll-1', idx));
  assert.equal(tg.texts().at(-1), "✅ <b>To'g'ri javob!</b>\n\n💰 Balans: <b>10000 so'm</b>");
  assert.equal((await user(env.DB, U)).balance, 10000);
  assert.equal((await one(env.DB, 'SELECT is_correct FROM user_answers WHERE user_id = ?', U)).is_correct, 1);
});
test('summa sozlamadan olinadi (8140)', async () => {
  const env = makeEnv(), tg = mockTelegram();
  await env.DB.prepare("INSERT INTO settings VALUES ('correct_answer_amount','8140')").run();
  await seedQuestion(env.DB);
  await send(env, msg(U, '🎵 Tinglashni boshlash'));
  await send(env, pollAns(U, 'poll-1', tg.last('sendPoll').correct_option_id));
  assert.equal((await user(env.DB, U)).balance, 8140);
});
test('noto\'g\'ri javob: balans o\'zgarmaydi, to\'g\'ri javob ko\'rsatilmaydi', async () => {
  const env = makeEnv(), tg = mockTelegram();
  await seedQuestion(env.DB);
  await send(env, msg(U, '🎵 Tinglashni boshlash'));
  await send(env, pollAns(U, 'poll-1', (tg.last('sendPoll').correct_option_id + 1) % 4));
  assert.equal(tg.texts().at(-1), "❌ <b>Noto'g'ri javob!</b>\n\nKeyingi savolga o'tish uchun ➡️ tugmasini bosing.");
  assert.equal((await user(env.DB, U)).balance, 0);
});
test('takroriy va parallel javoblarda pul faqat bir marta', async () => {
  const env = makeEnv(), tg = mockTelegram();
  await seedQuestion(env.DB);
  await send(env, msg(U, '🎵 Tinglashni boshlash'));
  const a = pollAns(U, 'poll-1', tg.last('sendPoll').correct_option_id);
  await Promise.all([1, 2, 3, 4, 5].map(() => handleUpdate(a, env, {})));
  assert.equal((await user(env.DB, U)).balance, 10000);
  assert.equal(tg.texts().filter(t => t.includes("To'g'ri javob")).length, 1);
});
test('eski (joriy bo\'lmagan) poll va begona poll uchun pul berilmaydi', async () => {
  const env = makeEnv(), tg = mockTelegram();
  await seedQuestion(env.DB); await seedQuestion(env.DB);
  await send(env, msg(U, '🎵 Tinglashni boshlash'), cb(U, 'next_question'));
  const first = tg.of('sendPoll')[0].body;
  await send(env, pollAns(U, 'poll-1', first.correct_option_id));     // eskirgan
  await send(env, pollAns(U + 1, 'poll-2', 0));                         // boshqa foydalanuvchi
  await send(env, { poll_answer: { poll_id: 'poll-2', user: { id: U }, option_ids: [] } }); // ovoz qaytarilgan
  assert.equal(await user(env.DB, U), null);
  assert.equal(await user(env.DB, U + 1), null);
});

// ---------- majburiy obuna ----------
test('private kanal: so\'rov yuborilmaguncha menyu yo\'q, keyin ochiladi', async () => {
  const env = makeEnv(), tg = mockTelegram();
  await setSub(env.DB, 'private', '-100111');
  await send(env, msg(U, '/start'));
  assert.match(tg.last('sendMessage').text, /kanallarga obuna bo'ling: \(1\)/);
  assert.equal(tg.last('sendMessage').reply_markup.inline_keyboard.at(-1)[0].callback_data, 'check_subscription');
  assert.equal(await user(env.DB, U), null);
  await send(env, { chat_join_request: { chat: { id: -100111 }, from: { id: U } } }, cb(U, 'check_subscription'));
  assert.match(tg.last('sendMessage').text, /Asosiy menyu/);
});
test('public kanal: getChatMember, natija keshlanadi', async () => {
  const env = makeEnv(); let status = 'left';
  const tg = mockTelegram({ handlers: { getChatMember: () => ({ ok: true, result: { status } }) } });
  await setSub(env.DB, 'public', '-100222');
  await send(env, msg(U, '/start'));
  assert.match(tg.last('sendMessage').text, /obuna bo'ling/);
  status = 'member';
  await send(env, msg(U, '/start'));
  assert.match(tg.last('sendMessage').text, /Asosiy menyu/);
  const n = tg.of('getChatMember').length;
  await send(env, msg(U, '💰 Hisobim'));
  assert.equal(tg.of('getChatMember').length, n, 'keshdan foydalanishi kerak');
});
test('admin va faqat-havola kanallar bloklamaydi', async () => {
  const env = makeEnv(), tg = mockTelegram();
  await setSub(env.DB, 'private', '-100111'); await setSub(env.DB, 'link', '', 'https://example.com');
  await send(env, msg(ADMIN, '/start'));
  assert.match(tg.last('sendMessage').text, /Asosiy menyu/);
  const env2 = makeEnv(), tg2 = mockTelegram();
  await setSub(env2.DB, 'link', '', 'https://example.com');
  await send(env2, msg(U, '/start'));
  assert.match(tg2.last('sendMessage').text, /Asosiy menyu/);
});

// ---------- taklif ----------
test('taklif: yangi foydalanuvchi ro\'yxatdan o\'tsa taklif +1, o\'zini taklif qila olmaydi', async () => {
  const env = makeEnv(), tg = mockTelegram();
  await seedUser(env.DB, 777);
  await send(env, msg(777, '/start 777'));
  assert.equal((await user(env.DB, 777)).ref_count, 0);
  await send(env, msg(U, '/start 777'));
  assert.equal((await user(env.DB, 777)).ref_count, 1);
  assert.ok(tg.calls.some(c => c.method === 'sendMessage' && c.body.chat_id === 777 && /\+1 taklif/.test(c.body.text)));
  await send(env, msg(U, '/start 777'));  // mavjud foydalanuvchi qayta bosdi
  assert.equal((await user(env.DB, 777)).ref_count, 1);
});
test('taklif: obuna keyin bajarilsa taklif +1 va taklif narxi balansga', async () => {
  const env = makeEnv(), tg = mockTelegram();
  await env.DB.prepare("INSERT INTO settings VALUES ('offers_cost','15000')").run();
  await seedUser(env.DB, 777); await setSub(env.DB, 'private', '-100111');
  await send(env, msg(U, '/start 777'));
  assert.match(tg.texts().at(-1), /kanallarga obuna bo'lsa/);
  await send(env, { chat_join_request: { chat: { id: -100111 }, from: { id: U } } }, msg(U, '💰 Hisobim'));
  const r = await user(env.DB, 777);
  assert.deepEqual([r.ref_count, r.balance], [1, 15000]);
  await send(env, msg(U, '💰 Hisobim'));
  assert.equal((await user(env.DB, 777)).ref_count, 1, 'ikki marta yozilmasin');
});
test('taklif menyusi havolasi', async () => {
  const env = makeEnv(), tg = mockTelegram();
  await send(env, msg(U, "Do'stlarni taklif qilish 🗣"));
  assert.match(tg.last('sendMessage').text, new RegExp(`https://t.me/qoshiq_pullari_bot\\?start=${U}`));
});

// ---------- hisob, hamyon, pul yechish ----------
test('Hisobim: balans, takliflar, kanal, hamyon bo\'shliqlar bilan', async () => {
  const env = makeEnv(), tg = mockTelegram();
  await seedUser(env.DB, U, { balance: 90000, ref_count: 3, wallet: '8600123412341234' });
  await send(env, msg(U, '💰 Hisobim'));
  const t = tg.last('sendMessage').text;
  assert.match(t, /Balans: 90000 so'm/); assert.match(t, /Takliflar: 3 nafar/); assert.match(t, /8600 1234 1234 1234/);
  assert.deepEqual(tg.last('sendMessage').reply_markup.inline_keyboard.flat().map(b => b.text), ['Pul yechish 🚀', 'Hamyoni yangilash 💳']);
});
test('hamyon oqimi: 16 raqam, ism-familiya, tasdiqlash', async () => {
  const env = makeEnv(), tg = mockTelegram();
  await seedUser(env.DB, U);
  await send(env, cb(U, 'change_wallet'), msg(U, '123'));
  assert.match(tg.texts().at(-1), /16 ta bo'lishi kerak/);
  await send(env, msg(U, '8600 1234 1234 1234'));
  assert.match(tg.texts().at(-1), /ism familiyasini/);
  await send(env, msg(U, 'Ali'));
  assert.match(tg.texts().at(-1), /to'liq kiriting/);
  await send(env, msg(U, 'Ali Valiyev'));
  assert.match(tg.texts().at(-1), /Ali Valiyev/);
  await send(env, cb(U, 'confirm_wallet'));
  const u = await user(env.DB, U);
  assert.deepEqual([u.wallet, u.name], ['8600123412341234', 'Ali Valiyev']);
});
test('hamyon: bekor qilish', async () => {
  const env = makeEnv(), tg = mockTelegram();
  await seedUser(env.DB, U);
  await send(env, cb(U, 'change_wallet'), msg(U, '⛔ Bekor qilish'));
  assert.match(tg.texts().at(-1), /Asosiy menyu/);
  assert.equal((await env.DB.prepare('SELECT step FROM user_state WHERE user_id = ?').bind(U).first()).step, null);
});
test('pul yechish: shartlar, bir martalik so\'rov, admin tasdig\'i balansni nollaydi', async () => {
  const env = makeEnv(), tg = mockTelegram();
  await seedUser(env.DB, U, { balance: 120000, ref_count: 14, wallet: '8600123412341234', name: 'Ali Valiyev' });
  await send(env, cb(U, 'withdrawal'));
  assert.match(tg.last('answerCallbackQuery').text, /kamida 15 taklif[\s\S]*Siz: 14 ta/);
  await env.DB.prepare('UPDATE users SET ref_count = 15 WHERE id = ?').bind(U).run();
  await send(env, cb(U, 'withdrawal'));
  const req = tg.of('sendMessage').find(c => c.body.chat_id === ADMIN).body;
  assert.match(req.text, /Pul yechish so'rovi[\s\S]*Ali Valiyev[\s\S]*8600123412341234[\s\S]*120000 so'm/);
  await send(env, cb(U, 'withdrawal'));
  assert.match(tg.last('answerCallbackQuery').text, /allaqachon/);
  assert.equal(tg.of('sendMessage').filter(c => c.body.chat_id === ADMIN).length, 1);

  await send(env, cb(U, `withdrawal_confirm=${U}`));                    // oddiy foydalanuvchi — e'tiborsiz
  assert.equal((await user(env.DB, U)).balance, 120000);
  await send(env, cb(ADMIN, `withdrawal_confirm=${U}`), cb(ADMIN, `withdrawal_confirm=${U}`));
  const u = await user(env.DB, U);
  assert.deepEqual([u.balance, u.is_withdrawal], [0, 0]);
  assert.equal(tg.texts().filter(t => /Pul yechish amalga oshirildi/.test(t)).length, 1);
});
test('pul yechish: hamyonsiz rad etiladi', async () => {
  const env = makeEnv(), tg = mockTelegram();
  await seedUser(env.DB, U, { ref_count: 20 });
  await send(env, cb(U, 'withdrawal'));
  assert.match(tg.last('answerCallbackQuery').text, /Avval hamyoningizni kiriting/);
});

// ---------- admin ----------
test('admin buyruqlari oddiy foydalanuvchiga ishlamaydi', async () => {
  const env = makeEnv(), tg = mockTelegram();
  await send(env, msg(U, '/admin'), msg(U, '📊 Statistika'), msg(U, '⚙️ Sozlamalar'), cb(U, 'admin_add_question'), cb(U, 'bc_start_1'));
  assert.equal(tg.of('sendMessage').length, 0);
});
test('/admin: panel va savollar menyusi', async () => {
  const env = makeEnv(), tg = mockTelegram();
  await send(env, msg(ADMIN, '/admin'));
  assert.equal(tg.of('sendMessage').length, 2);
  assert.match(tg.texts()[0], /Admin panel/);
});
test('savol qo\'shish oqimi, ro\'yxat va o\'chirish', async () => {
  const env = makeEnv(), tg = mockTelegram();
  await send(env, cb(ADMIN, 'admin_add_question'), msg(ADMIN, undefined, { audio: { file_id: 'FID' } }), msg(ADMIN, 'Muallif kim?'),
    msg(ADMIN, 'Bir'), msg(ADMIN, 'Ikki'), msg(ADMIN, 'Uch'), msg(ADMIN, 'To\'rt'), cb(ADMIN, 'admin_correct_c'));
  const q = await one(env.DB, 'SELECT * FROM questions');
  assert.deepEqual([q.question, q.audio_file_id, q.option_a, q.option_d, q.correct_option], ['Muallif kim?', 'FID', 'Bir', "To'rt", 'c']);
  await send(env, cb(ADMIN, 'admin_question_list'));
  assert.match(tg.texts().at(-1), /jami: 1[\s\S]*#1 — Muallif kim\?/);
  await send(env, cb(ADMIN, 'admin_question_delete'), msg(ADMIN, 'abc'), msg(ADMIN, '99'), msg(ADMIN, '1'));
  assert.equal(await one(env.DB, 'SELECT * FROM questions'), null);
});
test('voice ham qabul qilinadi; bekor qilish holatni tozalaydi', async () => {
  const env = makeEnv(); mockTelegram();
  await send(env, cb(ADMIN, 'admin_add_question'), msg(ADMIN, undefined, { voice: { file_id: 'V' } }), msg(ADMIN, '⛔ Bekor qilish'));
  const st = await one(env.DB, 'SELECT step, data FROM user_state WHERE user_id = ?', ADMIN);
  assert.equal(st.step, null); assert.equal(st.data, '{}');
  assert.equal(await one(env.DB, 'SELECT * FROM questions'), null);
});
test('sozlamalar o\'zgaradi va qo\'llanadi', async () => {
  const env = makeEnv(), tg = mockTelegram();
  await send(env, cb(ADMIN, 'change_settings_offers_cost'), msg(ADMIN, 'abc'));
  assert.match(tg.texts().at(-1), /Faqat raqam/);
  await send(env, msg(ADMIN, '20000'), cb(ADMIN, 'change_settings_proof_channel'), msg(ADMIN, 'kanal'), msg(ADMIN, '@yangi'));
  await send(env, msg(ADMIN, '⚙️ Sozlamalar'));
  const kb = tg.last('sendMessage').reply_markup.inline_keyboard.flat().map(b => b.text);
  assert.deepEqual(kb, ["Taklif narxi: 20000 so'm", 'Isbot kanal: @yangi', 'Min taklif: 15', "To'g'ri javob: 10000 so'm"]);
});
test('kanal qo\'shish (havola), ro\'yxat, o\'chirish', async () => {
  const env = makeEnv(), tg = mockTelegram();
  await send(env, cb(ADMIN, 'channel_add'), cb(ADMIN, 'handleChannel=link'), msg(ADMIN, 'noto\'g\'ri'), msg(ADMIN, 'https://t.me/kanal'));
  assert.equal((await one(env.DB, 'SELECT * FROM mandatory_subscriptions')).type, 'link');
  await send(env, cb(ADMIN, 'channel_list'));
  assert.match(tg.texts().at(-1), /1\. https:\/\/t\.me\/kanal \(Havola\)/);
  await send(env, cb(ADMIN, 'channel_del1'));
  assert.equal(await one(env.DB, 'SELECT * FROM mandatory_subscriptions'), null);
});
test('kanal qo\'shish (so\'rovli): xabar uzatib, invite link yaratiladi', async () => {
  const env = makeEnv(), tg = mockTelegram();
  await send(env, cb(ADMIN, 'handleChannel=private'), msg(ADMIN, 'xabar'),
    msg(ADMIN, 'fwd', { forward_origin: { type: 'channel', chat: { id: -100999 } } }));
  assert.equal(tg.last('createChatInviteLink').creates_join_request, true);
  const s = await one(env.DB, 'SELECT * FROM mandatory_subscriptions');
  assert.deepEqual([s.type, s.channel_id, s.link], ['private', '-100999', 'https://t.me/+invite']);
});
test('statistika', async () => {
  const env = makeEnv(), tg = mockTelegram();
  await seedUser(env.DB, 1, { is_active: 1, created_at: '2020-01-01 00:00:00' }); await seedUser(env.DB, 2, { is_active: 0, created_at: '2020-01-02 00:00:00' });
  await seedQuestion(env.DB);
  await env.DB.prepare("INSERT INTO meta VALUES ('answers_baseline', 100), ('correct_baseline', 60)").run();
  await env.DB.prepare('INSERT INTO user_answers VALUES (1, 1, 1, NULL)').run();
  await send(env, msg(ADMIN, '📊 Statistika'));
  const t = tg.last('sendMessage').text;
  assert.match(t, /Jami foydalanuvchilar soni:<\/b> 2 ta/); assert.match(t, /Tark etgan[^\n]*1 ta/); assert.match(t, /Jami javoblar:<\/b> 101 ta/); assert.match(t, /To'g'ri javoblar:<\/b> 61 ta/);
});
test('bot bloklansa foydalanuvchi nofaol bo\'ladi', async () => {
  const env = makeEnv(); mockTelegram();
  await seedUser(env.DB, U);
  await send(env, { my_chat_member: { from: { id: U }, new_chat_member: { status: 'kicked' } } });
  assert.equal((await user(env.DB, U)).is_active, 0);
});

// ---------- broadcast ----------
async function bcSetup(n = 30) {
  const env = makeEnv({ BC_PACE_MS: 0 }), tg = mockTelegram();
  for (let i = 1; i <= n; i++) await seedUser(env.DB, 1000 + i, { is_active: i % 10 === 0 ? 0 : 1 });
  return { env, tg };
}
test('broadcast: tasdiqlash, boshlash, faqat faollarga yuborish, yakun', async () => {
  const { env, tg } = await bcSetup(30);                                   // 27 faol
  await send(env, msg(ADMIN, '💬 Xabar yuborish'), msg(ADMIN, 'Salom hammaga', { message_id: 77 }));
  assert.match(tg.texts().at(-1), /27 ta<\/b> foydalanuvchiga/);
  await send(env, cb(ADMIN, 'bc_start_1'));
  await broadcastTick(env);
  const copies = tg.of('copyMessage');
  assert.equal(copies.length, 27);
  assert.ok(copies.every(c => c.body.from_chat_id === ADMIN && c.body.message_id === 77));
  const b = await one(env.DB, 'SELECT * FROM broadcasts WHERE id = 1');
  assert.deepEqual([b.status, b.sent, b.failed, b.blocked], ['done', 27, 0, 0]);
  assert.match(tg.texts().at(-1), /Yakunlandi/);
});
test('broadcast: bloklagan foydalanuvchi nofaol qilinadi, xatolar sanaladi', async () => {
  const { env } = await bcSetup(0);
  const tg = mockTelegram({ handlers: { copyMessage: b => b.chat_id === 1002 ? { ok: false, error_code: 403, description: 'Forbidden: bot was blocked by the user' } : b.chat_id === 1003 ? { ok: false, error_code: 400, description: 'bad' } : null } });
  for (const id of [1001, 1002, 1003, 1004]) await seedUser(env.DB, id);
  await send(env, msg(ADMIN, '💬 Xabar yuborish'), msg(ADMIN, 'x', { message_id: 5 }), cb(ADMIN, 'bc_start_1'));
  await broadcastTick(env);
  const b = await one(env.DB, 'SELECT * FROM broadcasts');
  assert.deepEqual([b.sent, b.blocked, b.failed], [2, 1, 1]);
  assert.equal((await user(env.DB, 1002)).is_active, 0);
  assert.ok(tg);
});
test('broadcast: ikki marta boshlab bo\'lmaydi, bekor qilingan yuborilmaydi, tarix', async () => {
  const { env, tg } = await bcSetup(5);
  await send(env, msg(ADMIN, '💬 Xabar yuborish'), msg(ADMIN, 'x', { message_id: 5 }), cb(ADMIN, 'bc_cancel_1'));
  assert.equal((await one(env.DB, 'SELECT status FROM broadcasts')).status, 'cancelled');
  await send(env, cb(ADMIN, 'bc_start_1'));
  assert.match(tg.last('answerCallbackQuery').text, /eskirgan/);
  await broadcastTick(env);
  assert.equal(tg.of('copyMessage').length, 0);
  await send(env, msg(ADMIN, '📜 Yuborish tarixi'));
  assert.match(tg.texts().at(-1), /OXIRGI YUBORISHLAR[\s\S]*🛑 <code>#1<\/code>/);
});
test('broadcast: parallel tick bir xabarni ikki marta yubormaydi (qulf)', async () => {
  const { env, tg } = await bcSetup(20);
  await send(env, msg(ADMIN, '💬 Xabar yuborish'), msg(ADMIN, 'x', { message_id: 5 }), cb(ADMIN, 'bc_start_1'));
  await env.DB.prepare("UPDATE broadcasts SET cursor = 0, sent = 0, status = 'running', lock_until = 0, finished_at = NULL").run();
  tg.calls.length = 0;
  await Promise.all([broadcastTick(env), broadcastTick(env), broadcastTick(env)]);
  const ids = tg.of('copyMessage').map(c => c.body.chat_id);
  assert.equal(new Set(ids).size, ids.length);
});

// ---------- Worker kirish nuqtasi ----------
test('webhook: noto\'g\'ri secret rad etiladi; to\'g\'ri secret darhol 200 qaytaradi', async () => {
  const env = makeEnv(), tg = mockTelegram(); const pending = [];
  const ctx = { waitUntil: p => pending.push(p) };
  const post = (path, body) => worker.fetch(new Request('https://x.dev' + path, { method: 'POST', body: JSON.stringify(body) }), env, ctx);
  assert.equal((await post('/tg/yomon', msg(U, '/start'))).status, 200);
  await Promise.all(pending); assert.equal(tg.calls.length, 0);
  const r = await post('/tg/s', msg(U, '/start'));
  assert.equal(r.status, 200); assert.equal(pending.length, 1);
  await Promise.all(pending);
  assert.match(tg.last('sendMessage').text, /Asosiy menyu/);
  assert.equal((await post('/tg/s', null)).status, 200);
});
test('scheduled: broadcast tick ishga tushadi', async () => {
  const { env, tg } = await bcSetup(3);
  await send(env, msg(ADMIN, '💬 Xabar yuborish'), msg(ADMIN, 'x', { message_id: 5 }));
  await env.DB.prepare("UPDATE broadcasts SET status = 'running', started_at = 1").run();
  const ps = []; await worker.scheduled({}, env, { waitUntil: p => ps.push(p) }); await Promise.all(ps);
  assert.equal(tg.of('copyMessage').length, 3);
});

// ---------- chidamlilik ----------
test('xato (buzilgan DB, Telegram uzilishi) botni yiqitmaydi', async () => {
  const env = makeEnv(); mockTelegram();
  env.DB = { prepare() { throw new Error('D1 down'); }, batch() { throw new Error('D1 down'); } };
  await handleUpdate(msg(U, '/start'), env, {});
  await handleUpdate(pollAns(U, 'p', 0), env, {});
  globalThis.fetch = async () => { throw new Error('network'); };
  const env2 = makeEnv();
  await handleUpdate(msg(U, '/start'), env2, {});
  assert.ok(true);
});

test('ensureWebhook: o\'chirilgan webhook qayta o\'rnatiladi, to\'g\'risiga tegmaydi', async () => {
  const env = makeEnv({ PUBLIC_URL: 'https://x.dev' });
  let current = '';
  const tg = mockTelegram({ handlers: { getWebhookInfo: () => ({ ok: true, result: { url: current } }) } });
  await ensureWebhook(env);
  assert.equal(tg.of('setWebhook').length, 1);
  assert.equal(tg.last('setWebhook').url, 'https://x.dev/tg/s');
  assert.ok(tg.last('setWebhook').allowed_updates.includes('poll_answer'));
  current = 'https://x.dev/tg/s';
  await ensureWebhook(env);
  assert.equal(tg.of('setWebhook').length, 1, 'to\'g\'ri webhook qayta o\'rnatilmasin');
});

// ---------- Mini App ----------
import { verifyInitData } from '../src/miniapp.js';
import { fillProfiles, touchProfile } from '../src/lib.js';

async function signedInit(token, user, authDate = Math.floor(Date.now() / 1000)) {
  const p = new URLSearchParams({ auth_date: String(authDate), query_id: 'q', user: JSON.stringify(user) });
  const data = [...p.entries()].map(([k, v]) => `${k}=${v}`).sort().join('\n'), enc = new TextEncoder();
  const hm = async (k, m) => crypto.subtle.sign('HMAC', await crypto.subtle.importKey('raw', k, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']), m);
  const hex = [...new Uint8Array(await hm(await hm(enc.encode('WebAppData'), enc.encode(token)), enc.encode(data)))].map(b => b.toString(16).padStart(2, '0')).join('');
  p.set('hash', hex); return p.toString();
}
const api = (env, path, init) => worker.fetch(new Request('https://x.dev' + path, { headers: init ? { 'x-init-data': init } : {} }), env, { waitUntil() {} });

test('Mini App: sahifa ochiladi, ma\'lumot imzosiz berilmaydi', async () => {
  const env = makeEnv(); mockTelegram();
  const page = await api(env, '/app');
  assert.equal(page.status, 200); assert.match(await page.text(), /telegram-web-app\.js/);
  assert.equal((await api(env, '/api/admin/stats')).status, 401);
  assert.equal((await api(env, '/api/admin/users', 'hash=bad&auth_date=1')).status, 401);
});
test('Mini App: faqat adminlar; imzo va muddat tekshiriladi', async () => {
  const env = makeEnv(); mockTelegram();
  assert.equal((await api(env, '/api/admin/stats', await signedInit('t', { id: ADMIN }))).status, 200);
  assert.equal((await api(env, '/api/admin/stats', await signedInit('t', { id: 424242 }))).status, 403, 'oddiy foydalanuvchi');
  assert.equal((await api(env, '/api/admin/stats', await signedInit('boshqa-token', { id: ADMIN }))).status, 401, 'soxta imzo');
  assert.equal((await api(env, '/api/admin/stats', await signedInit('t', { id: ADMIN }, 1000))).status, 401, 'eskirgan');
  const tampered = (await signedInit('t', { id: 424242 })).replace('424242', String(ADMIN));
  assert.equal((await api(env, '/api/admin/stats', tampered)).status, 401, 'ID almashtirilgan');
  assert.deepEqual((await verifyInitData(await signedInit('t', { id: 5 }), 't')).id, 5);
});
test('Mini App: statistika to\'g\'ri sanaydi', async () => {
  const env = makeEnv(); mockTelegram();
  await seedUser(env.DB, 1); await seedUser(env.DB, 2, { is_active: 0 }); await seedUser(env.DB, 3, { balance: 500 });
  await env.DB.prepare('UPDATE users SET correct_count = 7, wrong_count = 3 WHERE id = 1').run();
  await env.DB.prepare('UPDATE users SET correct_count = 2, wrong_count = 8 WHERE id = 3').run();
  await env.DB.prepare('UPDATE users SET is_withdrawal = 1 WHERE id = 3').run();
  await env.DB.prepare("INSERT INTO meta VALUES ('answers_baseline', 10), ('correct_baseline', 4)").run();
  const j = await (await api(env, '/api/admin/stats', await signedInit('t', { id: ADMIN }))).json();
  assert.deepEqual([j.users.total, j.users.active, j.users.inactive, j.users.players], [3, 2, 1, 2]);
  assert.deepEqual(j.answers, { total: 20 + 10, correct: 9 + 4, wrong: 11 + 6 });
  assert.deepEqual([j.balance_total, j.withdrawals_pending], [500, 1]);
  assert.equal(j.top[0].id, 1);
});
test('Mini App: ro\'yxat — saralash, qidiruv, sahifalash, username yo\'q foydalanuvchi', async () => {
  const env = makeEnv(); mockTelegram(); const init = await signedInit('t', { id: ADMIN });
  for (let i = 1; i <= 120; i++) await seedUser(env.DB, 9000 + i);
  await env.DB.prepare("UPDATE users SET correct_count = id - 9000, wrong_count = 120 - (id - 9000)").run();
  await env.DB.prepare("UPDATE users SET tg_username = 'ali_v', tg_name = 'Ali Valiyev' WHERE id = 9050").run();
  const get = async q => (await api(env, '/api/admin/users?' + q, init)).json();
  let j = await get('sort=correct&limit=50');
  assert.equal(j.total, 120); assert.equal(j.items.length, 50); assert.equal(j.items[0].id, 9120); assert.equal(j.items[0].username, null);
  j = await get('sort=correct&limit=50&offset=100'); assert.equal(j.items.length, 20);
  j = await get('sort=wrong'); assert.equal(j.items[0].id, 9001);
  j = await get('q=@ali_v'); assert.deepEqual(j.items.map(i => [i.id, i.username, i.name]), [[9050, 'ali_v', 'Ali Valiyev']]);
  j = await get('q=valiy'); assert.equal(j.total, 1);
  j = await get('q=9007'); assert.equal(j.items[0].id, 9007);
  j = await get('q=%25'); assert.equal(j.total, 0, '% belgisi hammasini topmasligi kerak');
  j = await get('limit=9999'); assert.equal(j.items.length, 100);
  j = await get("q=';DROP TABLE users;--"); assert.equal(j.total, 0);
  assert.ok(await env.DB.prepare('SELECT COUNT(*) n FROM users').first());
});
test('javob hisoblagichlari va profil yangilanishi', async () => {
  const env = makeEnv(), tg = mockTelegram();
  await seedQuestion(env.DB); await seedQuestion(env.DB);
  const from = { id: U, username: 'ali_v', first_name: 'Ali', last_name: 'Valiyev' };
  await send(env, { message: { message_id: 1, chat: { id: U }, from, text: '/start' } });
  await send(env, msg(U, '🎵 Tinglashni boshlash'));
  await send(env, pollAns(U, 'poll-1', tg.last('sendPoll').correct_option_id));
  await send(env, cb(U, 'next_question'));
  await send(env, pollAns(U, 'poll-2', (tg.last('sendPoll').correct_option_id + 1) % 4));
  const u = await user(env.DB, U);
  assert.deepEqual([u.correct_count, u.wrong_count, u.tg_username, u.tg_name], [1, 1, 'ali_v', 'Ali Valiyev']);
  await touchProfile(env.DB, { id: U, username: 'yangi' });   // kuniga bir marta — hozir o'zgarmaydi
  assert.equal((await user(env.DB, U)).tg_username, 'ali_v');
});
test('fillProfiles: eski foydalanuvchilar profili Telegram\'dan to\'ldiriladi', async () => {
  const env = makeEnv();
  const tg = mockTelegram({ handlers: { getChat: b => b.chat_id === 2 ? { ok: false, error_code: 400, description: 'chat not found' } : { ok: true, result: { id: b.chat_id, first_name: 'Ism' + b.chat_id, username: b.chat_id === 1 ? 'bor' : undefined } } } });
  for (const id of [1, 2, 3]) await seedUser(env.DB, id);
  assert.equal(await fillProfiles(env), 3);
  assert.deepEqual((await user(env.DB, 1)).tg_username, 'bor');
  assert.equal((await user(env.DB, 3)).tg_username, null); assert.equal((await user(env.DB, 3)).tg_name, 'Ism3');
  assert.ok((await user(env.DB, 2)).profile_checked_at, 'xato bo\'lsa ham qayta so\'ralmasin');
  tg.calls.length = 0; assert.equal(await fillProfiles(env), 0); assert.equal(tg.calls.length, 0);
});
test('/admin: Mini ilova tugmasi va menyu tugmasi', async () => {
  const env = makeEnv({ PUBLIC_URL: 'https://x.dev' }), tg = mockTelegram();
  await send(env, msg(ADMIN, '/admin'));
  assert.equal(tg.of('sendMessage')[0].body.reply_markup.keyboard[0][0].web_app.url, 'https://x.dev/app');
  assert.equal(tg.last('setChatMenuButton').chat_id, ADMIN);
});

test('/start: admin asosiy menyusida Mini ilova tugmasi bor, oddiy foydalanuvchida yo\'q', async () => {
  const env = makeEnv({ PUBLIC_URL: 'https://x.dev' }), tg = mockTelegram();
  await send(env, msg(ADMIN, '/start'));
  const kb = tg.last('sendMessage').reply_markup.keyboard;
  assert.equal(kb.at(-1)[0].web_app.url, 'https://x.dev/app');
  assert.equal(tg.last('setChatMenuButton').chat_id, ADMIN);
  await send(env, msg(U, '/start'));
  assert.equal(tg.last('sendMessage').reply_markup.keyboard.flat().some(b => b.web_app), false);
  assert.equal(tg.of('setChatMenuButton').length, 1, 'oddiy foydalanuvchida menyu tugmasi o\'zgarmasin');
});

test('Mini App: 14 kunlik dinamika (yangi foydalanuvchi, to\'g\'ri/noto\'g\'ri)', async () => {
  const env = makeEnv(); mockTelegram();
  const day = n => new Date(Date.now() + 5 * 3600e3 - n * 86400e3).toISOString().slice(0, 10) + ' 12:00:00';
  await seedUser(env.DB, 1, { created_at: day(0) }); await seedUser(env.DB, 2, { created_at: day(0) }); await seedUser(env.DB, 3, { created_at: day(3) });
  await seedUser(env.DB, 4, { created_at: day(40) });                     // oynadan tashqarida
  await seedQuestion(env.DB); await seedQuestion(env.DB); await seedQuestion(env.DB);
  for (const [u, q, ok, at] of [[1, 1, 1, day(0)], [1, 2, 0, day(0)], [2, 1, 1, day(0)], [3, 3, 0, day(5)]])
    await env.DB.prepare('INSERT INTO user_answers VALUES (?,?,?,?)').bind(u, q, ok, at).run();
  const j = await (await api(env, '/api/admin/stats', await signedInit('t', { id: ADMIN }))).json();
  assert.equal(j.daily.length, 14);
  assert.deepEqual(j.daily.at(-1), { d: day(0).slice(0, 10), users: 2, correct: 2, wrong: 1 });
  assert.deepEqual([j.daily[10].users, j.daily[8].wrong], [1, 1]);
  assert.equal(j.daily.reduce((s, x) => s + x.users, 0), 3);
});
