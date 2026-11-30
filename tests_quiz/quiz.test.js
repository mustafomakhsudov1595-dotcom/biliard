import test from 'node:test';
import assert from 'node:assert/strict';
import { CFG } from '../quiz/config.js';
import * as q from '../quiz/db.js';
import { buildOptions, generateQuestion, processAnswer, claimBonus, money, NotEnoughArtistsError } from '../quiz/service.js';
import { handleQuizUpdate, BTN } from '../quiz/bot.js';
import { makeEnv, mockTelegram, msg, seed } from './helpers.js';

const ARTISTS = ['A', 'B', 'C', 'D', 'E'];
const withUser = async (db, id = 1) => { await q.upsertUser(db, id, 'u'); return id; };

// ---- savol generatsiyasi ----
test('4 variant, to\'g\'ri javob ichida, dublikat yo\'q', () => {
  for (let i = 0; i < 100; i++) {
    const { options, correctIndex } = buildOptions('A', ARTISTS);
    assert.equal(options.length, 4);
    assert.equal(new Set(options.map(o => o.toLowerCase())).size, 4);
    assert.equal(options[correctIndex], 'A');
  }
});
test('katta-kichik harfli dublikatlar olib tashlanadi', () => {
  const { options } = buildOptions('A', ['a', 'B', 'b', 'C', 'D']);
  assert.equal(new Set(options.map(o => o.toLowerCase())).size, 4);
});
test('4 tadan kam xil artist -> xato', async () => {
  for (const artists of [[], ['A'], ['A', 'B', 'C'], ['A', 'a', 'B', 'C'], ['A', 'A', 'A', 'A', 'B']]) {
    const env = makeEnv(); await seed(env.QUIZ_DB, artists); const id = await withUser(env.QUIZ_DB);
    await assert.rejects(generateQuestion(env.QUIZ_DB, id), NotEnoughArtistsError);
  }
});
test('eshitilgan qo\'shiq takrorlanmaydi, hammasi tugasa qaytadan', async () => {
  const env = makeEnv(), db = env.QUIZ_DB; await seed(db, ['A', 'B', 'C', 'D']); const id = await withUser(db);
  const seen = new Set();
  for (let i = 0; i < 4; i++) { const { song } = await generateQuestion(db, id); assert.ok(!seen.has(song.id)); seen.add(song.id); await q.createQuestion(db, id, song.id, 'p' + i, 0); }
  assert.ok((await generateQuestion(db, id)).song);
});

// ---- balans ----
async function asked(correct = 2) {
  const env = makeEnv(), db = env.QUIZ_DB; await seed(db, ARTISTS); const id = await withUser(db);
  await q.createQuestion(db, id, 1, 'p1', correct); return { db, id };
}
test('to\'g\'ri javobda balans oshadi', async () => {
  const { db, id } = await asked();
  const r = await processAnswer(db, 'p1', id, [2]);
  assert.deepEqual([r.isCorrect, r.balance], [true, CFG.REWARD_CORRECT]);
});
test('noto\'g\'ri javobda balans o\'zgarmaydi', async () => {
  const { db, id } = await asked();
  const r = await processAnswer(db, 'p1', id, [0]);
  assert.deepEqual([r.isCorrect, r.balance, r.correctAnswer], [false, 0, 'A']);
  assert.equal((await q.getUser(db, id)).wrong, 1);
});
test('qayta javobda ikki marta qo\'shilmaydi (parallel ham)', async () => {
  const { db, id } = await asked();
  const rs = await Promise.all([1, 2, 3].map(() => processAnswer(db, 'p1', id, [2])));
  assert.equal(rs.filter(Boolean).length, 1);
  assert.equal((await q.getUser(db, id)).balance, CFG.REWARD_CORRECT);
});
test('noma\'lum, begona va qaytarilgan ovoz e\'tiborsiz', async () => {
  const { db, id } = await asked();
  assert.equal(await processAnswer(db, 'nope', id, [2]), null);
  assert.equal(await processAnswer(db, 'p1', 999, [2]), null);
  assert.equal(await processAnswer(db, 'p1', id, []), null);
  assert.ok(await processAnswer(db, 'p1', id, [2]));
});

// ---- bonus ----
const T0 = new Date('2026-01-01T12:00:00Z'), H = 3600e3;
test('bonus: 24 soat ichida ikkinchi marta berilmaydi', async () => {
  const env = makeEnv(), db = env.QUIZ_DB, id = await withUser(db);
  assert.equal((await claimBonus(db, id, T0)).granted, true);
  const r = await claimBonus(db, id, new Date(+T0 + 23.99 * H));
  assert.equal(r.granted, false); assert.equal(r.balance, CFG.DAILY_BONUS); assert.ok(r.retryAfterMs > 0);
  const r2 = await claimBonus(db, id, new Date(+T0 + 24 * H));
  assert.deepEqual([r2.granted, r2.balance], [true, 2 * CFG.DAILY_BONUS]);
});

test('money formati', () => { assert.equal(money(10000), "10 000 so'm"); assert.equal(money(0), "0 so'm"); });

// ---- handlerlar (Telegram mock) ----
test('/start foydalanuvchini qo\'shadi va menyu chiqaradi', async () => {
  const env = makeEnv(), tg = mockTelegram();
  await handleQuizUpdate(msg(5, '/start'), env);
  assert.ok(await q.getUser(env.QUIZ_DB, 5));
  assert.equal(tg.last('sendMessage').reply_markup.keyboard.flat().length, 3);
});
test('Tinglash: audio, keyin quiz poll; savol bazaga yoziladi', async () => {
  const env = makeEnv(), tg = mockTelegram(); await seed(env.QUIZ_DB, ARTISTS);
  await handleQuizUpdate(msg(5, BTN.LISTEN), env);
  assert.equal(tg.of('sendAudio').length, 1);
  const p = tg.last('sendPoll');
  assert.equal(p.type, 'quiz'); assert.equal(p.is_anonymous, false); assert.equal(p.open_period, 30);
  assert.equal(p.options.length, 4); assert.equal(p.reply_markup.inline_keyboard[0][0].text, 'Keyingi ➡️');
  assert.equal((await q.getQuestionByPoll(env.QUIZ_DB, 'poll-1')).correct_option, p.correct_option_id);
});
test('4 tadan kam artist: tushunarli xabar, audio/poll yuborilmaydi', async () => {
  const env = makeEnv(), tg = mockTelegram(); await seed(env.QUIZ_DB, ['A', 'B', 'C']);
  await handleQuizUpdate(msg(5, BTN.LISTEN), env);
  assert.equal(tg.of('sendPoll').length + tg.of('sendAudio').length, 0);
  assert.match(tg.last('sendMessage').text, /kamida 4/);
});
test('Telegram xatosi: bot qulamaydi, savol saqlanmaydi', async () => {
  const env = makeEnv(), tg = mockTelegram({ failMethods: ['sendAudio'] }); await seed(env.QUIZ_DB, ARTISTS);
  await handleQuizUpdate(msg(5, BTN.LISTEN), env);
  assert.match(tg.last('sendMessage').text, /yuborib bo'lmadi/);
  assert.equal(await q.getQuestionByPoll(env.QUIZ_DB, 'poll-1'), null);
});
test('handler ichidagi kutilmagan xato yutiladi (log qilinadi)', async () => {
  mockTelegram(); const env = makeEnv(); env.QUIZ_DB = null;
  await handleQuizUpdate(msg(5, BTN.LISTEN), env); // throw qilmasligi kerak
});
test('Keyingi tugmasi yangi savol beradi', async () => {
  const env = makeEnv(), tg = mockTelegram(); await seed(env.QUIZ_DB, ARTISTS);
  await handleQuizUpdate({ callback_query: { id: 'c', data: 'next', from: { id: 5, username: 'u' }, message: { chat: { id: 5 } } } }, env);
  assert.equal(tg.of('answerCallbackQuery').length, 1); assert.equal(tg.of('sendPoll').length, 1);
});
test('poll_answer: to\'g\'ri bir marta to\'laydi, noto\'g\'ri to\'g\'ri javobni ko\'rsatadi', async () => {
  const env = makeEnv(), tg = mockTelegram(); await seed(env.QUIZ_DB, ARTISTS);
  await handleQuizUpdate(msg(5, BTN.LISTEN), env);
  const right = tg.last('sendPoll').correct_option_id;
  const ans = o => ({ poll_answer: { poll_id: 'poll-1', user: { id: 5 }, option_ids: [o] } });
  await handleQuizUpdate(ans(right), env); await handleQuizUpdate(ans(right), env);
  const texts = tg.of('sendMessage').map(c => c.body.text);
  assert.equal(texts.filter(t => t.startsWith("✅ To'g'ri javob! 💰 Balans: 10 000 so'm")).length, 1);
  await handleQuizUpdate(msg(5, BTN.LISTEN), env);
  const wrong = (tg.last('sendPoll').correct_option_id + 1) % 4;
  await handleQuizUpdate({ poll_answer: { poll_id: 'poll-2', user: { id: 5 }, option_ids: [wrong] } }, env);
  assert.match(tg.last('sendMessage').text, /^❌ Noto'g'ri, to'g'ri javob: /);
  assert.equal((await q.getUser(env.QUIZ_DB, 5)).balance, CFG.REWARD_CORRECT);
});
test('Hisobim va Bonus', async () => {
  const env = makeEnv(), tg = mockTelegram();
  await handleQuizUpdate(msg(5, BTN.BONUS), env);
  assert.match(tg.last('sendMessage').text, /Kunlik bonus berildi/);
  await handleQuizUpdate(msg(5, BTN.BONUS), env);
  assert.match(tg.last('sendMessage').text, /allaqachon olingan/);
  await handleQuizUpdate(msg(5, BTN.ACCOUNT), env);
  assert.match(tg.last('sendMessage').text, /2 000 so'm[\s\S]*Aniqlik: 0%/);
});

// ---- admin ----
test('admin bo\'lmagan /add_song va /songs ga javob olmaydi', async () => {
  const env = makeEnv(), tg = mockTelegram();
  await handleQuizUpdate(msg(2, '/add_song'), env); await handleQuizUpdate(msg(2, '/songs'), env);
  assert.equal(tg.calls.length, 0);
});
test('/add_song: metadata to\'liq bo\'lsa avtomatik saqlanadi', async () => {
  const env = makeEnv(), tg = mockTelegram();
  await handleQuizUpdate(msg(1, '/add_song'), env);
  await handleQuizUpdate(msg(1, undefined, { audio: { performer: 'Art', title: 'Tit', file_id: 'F' } }), env);
  assert.deepEqual((await q.listSongs(env.QUIZ_DB)).map(s => [s.artist, s.title, s.file_id]), [['Art', 'Tit', 'F']]);
  assert.match(tg.last('sendMessage').text, /Qo'shildi: #1/);
  assert.equal(await q.getState(env.QUIZ_DB, 1), null);
});
test('/add_song: metadata yo\'q bo\'lsa artist va nom so\'raladi', async () => {
  const env = makeEnv(); mockTelegram();
  await handleQuizUpdate(msg(1, '/add_song'), env);
  await handleQuizUpdate(msg(1, undefined, { audio: { file_id: 'F' } }), env);
  await handleQuizUpdate(msg(1, 'Ali'), env); await handleQuizUpdate(msg(1, "Qo'shiq"), env);
  assert.deepEqual((await q.listSongs(env.QUIZ_DB)).map(s => [s.artist, s.title]), [['Ali', "Qo'shiq"]]);
});
test('/add_song: faqat artist yetishmasa', async () => {
  const env = makeEnv(); mockTelegram();
  await handleQuizUpdate(msg(1, '/add_song'), env);
  await handleQuizUpdate(msg(1, undefined, { audio: { title: 'T', file_id: 'F' } }), env);
  await handleQuizUpdate(msg(1, 'Ali'), env);
  assert.deepEqual((await q.listSongs(env.QUIZ_DB)).map(s => [s.artist, s.title]), [['Ali', 'T']]);
});
test('/cancel holatni tozalaydi; /songs va /delete_song', async () => {
  const env = makeEnv(), tg = mockTelegram(); await seed(env.QUIZ_DB, ['A', 'B']);
  await handleQuizUpdate(msg(1, '/add_song'), env); await handleQuizUpdate(msg(1, '/cancel'), env);
  assert.equal(await q.getState(env.QUIZ_DB, 1), null);
  await handleQuizUpdate(msg(1, '/songs'), env);
  assert.match(tg.last('sendMessage').text, /2 ta[\s\S]*#1 A/);
  for (const [a, re] of [['', /Ishlatilishi/], ['abc', /Ishlatilishi/], ['99', /topilmadi/], ['1', /O'chirildi/]]) {
    await handleQuizUpdate(msg(1, `/delete_song ${a}`.trim()), env); assert.match(tg.last('sendMessage').text, re);
  }
  assert.equal((await q.listSongs(env.QUIZ_DB)).length, 1);
});
