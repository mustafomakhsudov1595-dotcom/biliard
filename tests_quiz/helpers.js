import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';

// Haqiqiy migratsiya SQL'ini ishlatadigan D1 o'rnini bosuvchi
export function fakeD1() {
  const sql = new DatabaseSync(':memory:');
  sql.exec('PRAGMA foreign_keys = ON');
  sql.exec(readFileSync(new URL('../migrations/0001_init.sql', import.meta.url), 'utf8'));
  const make = (st, a = []) => ({
    bind: (...b) => make(st, b),
    async run() { const r = st.run(...a); return { meta: { changes: Number(r.changes), last_row_id: Number(r.lastInsertRowid) } }; },
    async first() { const r = st.get(...a); return r ? { ...r } : null; },
    async all() { return { results: st.all(...a).map(r => ({ ...r })) }; },
  });
  return { prepare: s => make(sql.prepare(s)) };
}

// fetch mock: barcha Telegram chaqiruvlarini yozib boradi
export function mockTelegram({ failMethods = [] } = {}) {
  const calls = []; let pollN = 0;
  globalThis.fetch = async (url, init) => {
    const method = String(url).split('/').pop(), body = JSON.parse(init.body);
    calls.push({ method, body });
    if (failMethods.includes(method)) return new Response(JSON.stringify({ ok: false, description: 'boom' }));
    const result = method === 'sendPoll' ? { poll: { id: `poll-${++pollN}` } } : {};
    return new Response(JSON.stringify({ ok: true, result }));
  };
  return { calls, of: m => calls.filter(c => c.method === m), last: m => calls.filter(c => c.method === m).at(-1)?.body };
}

export const makeEnv = (extra = {}) => ({ QUIZ_DB: fakeD1(), QUIZ_BOT_TOKEN: 't', ADMIN_IDS: '1', ...extra });
export const msg = (id, text, extra = {}) => ({ message: { chat: { id }, from: { id, username: 'u' + id }, text, ...extra } });
export async function seed(db, artists) {
  const { addSong } = await import('../quiz/db.js');
  for (const [i, a] of artists.entries()) await addSong(db, `Song ${i}`, a, `file_${i}`);
}
