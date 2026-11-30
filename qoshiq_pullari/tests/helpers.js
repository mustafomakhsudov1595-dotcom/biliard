import { DatabaseSync } from 'node:sqlite';
import { readFileSync, readdirSync } from 'node:fs';

// D1 o'rnini bosuvchi: haqiqiy migratsiya SQL'i bilan ishlaydi (batch — bitta tranzaksiya)
export function fakeD1() {
  const sql = new DatabaseSync(':memory:');
  sql.exec('PRAGMA foreign_keys = ON');
  const dir = new URL('../migrations/', import.meta.url);
  for (const f of readdirSync(dir).filter(f => f.endsWith('.sql')).sort()) sql.exec(readFileSync(new URL(f, dir), 'utf8'));
  const exec = (st, a, mode) => {
    if (mode === 'run') { const r = st.run(...a); return { meta: { changes: Number(r.changes), last_row_id: Number(r.lastInsertRowid) }, results: [] }; }
    if (mode === 'first') { const r = st.get(...a); return r ? { ...r } : null; }
    return { results: st.all(...a).map(r => ({ ...r })) };
  };
  const make = (text, a = []) => {
    const st = sql.prepare(text);
    return {
      _run: () => { if (/^\s*(SELECT|WITH)/i.test(text)) return { results: st.all(...a).map(r => ({ ...r })), meta: {} }; return exec(st, a, 'run'); },
      bind: (...b) => make(text, b),
      async run() { return exec(st, a, 'run'); },
      async first() { return exec(st, a, 'first'); },
      async all() { return exec(st, a, 'all'); },
    };
  };
  return {
    prepare: t => make(t),
    async batch(list) { sql.exec('BEGIN'); try { const out = list.map(s => s._run()); sql.exec('COMMIT'); return out; } catch (e) { sql.exec('ROLLBACK'); throw e; } },
    raw: sql,
  };
}

// Telegram mock: barcha chaqiruvlar yoziladi; xatolarni sozlash mumkin
export function mockTelegram(opts = {}) {
  const calls = []; let pollN = 0, msgN = 100;
  const handlers = opts.handlers || {};
  globalThis.fetch = async (url, init) => {
    const method = String(url).split('/').pop(), body = JSON.parse(init.body);
    calls.push({ method, body });
    const h = handlers[method];
    if (h) { const r = h(body, calls.length); if (r) return new Response(JSON.stringify(r)); }
    let result = true;
    if (method === 'sendPoll') result = { message_id: ++msgN, poll: { id: `poll-${++pollN}` } };
    else if (method === 'sendMessage') result = { message_id: ++msgN };
    else if (method === 'createChatInviteLink') result = { invite_link: 'https://t.me/+invite' };
    else if (method === 'getChatMember') result = { status: 'left' };
    else if (method === 'getMe') result = { username: 'qoshiq_pullari_bot' };
    return new Response(JSON.stringify({ ok: true, result }));
  };
  const of = m => calls.filter(c => c.method === m);
  return { calls, of, last: m => of(m).at(-1)?.body, texts: () => of('sendMessage').map(c => c.body.text) };
}

export const ADMIN = 7671311066;
export const makeEnv = (extra = {}) => ({ DB: fakeD1(), BOT_TOKEN: 't', WEBHOOK_SECRET: 's', ADMIN_IDS: `${ADMIN},999`, BOT_USERNAME: 'qoshiq_pullari_bot', ...extra });
export const msg = (id, text, extra = {}) => ({ message: { message_id: 1, chat: { id: id, type: 'private' }, from: { id }, text, ...extra } });
export const cb = (id, data, msgId = 55) => ({ callback_query: { id: 'cb' + data, data, from: { id }, message: { message_id: msgId, chat: { id } } } });
export const pollAns = (id, pollId, opt) => ({ poll_answer: { poll_id: pollId, user: { id }, option_ids: [opt] } });

export async function seedQuestion(db, o = {}) {
  const q = { question: 'Bu qo’shiqning muallifi kim ?', audio: 'AUDIO', a: 'A1', b: 'B1', c: 'C1', d: 'D1', correct: 'a', ...o };
  const r = await db.prepare("INSERT INTO questions (question, audio_file_id, option_a, option_b, option_c, option_d, correct_option) VALUES (?,?,?,?,?,?,?)")
    .bind(q.question, q.audio, q.a, q.b, q.c, q.d, q.correct).run();
  return r.meta.last_row_id;
}
export const seedUser = (db, id, f = {}) => db.prepare('INSERT OR REPLACE INTO users (id, name, balance, wallet, ref_count, is_active, is_withdrawal, created_at) VALUES (?,?,?,?,?,?,?,?)')
  .bind(id, f.name ?? null, f.balance ?? 0, f.wallet ?? null, f.ref_count ?? 0, f.is_active ?? 1, f.is_withdrawal ?? 0, f.created_at ?? '2026-11-17 10:00:00').run();
export const user = (db, id) => db.prepare('SELECT * FROM users WHERE id = ?').bind(id).first();
