// Telegram Mini App (faqat adminlar uchun): API va kirish tekshiruvi.
import { q1, qa, tashkent, parseAdmins } from './lib.js';
import { APP_HTML } from './miniapp_html.js';

const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
export const appPage = () => new Response(APP_HTML, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });

// Telegram Mini App initData imzosini tekshirish (soxta so'rovdan himoya)
export async function verifyInitData(initData, botToken, maxAgeSec = 86400, nowMs = Date.now()) {
  try {
    const p = new URLSearchParams(initData), hash = p.get('hash');
    if (!hash || !botToken) return null;
    p.delete('hash');
    const data = [...p.entries()].map(([k, v]) => `${k}=${v}`).sort().join('\n');
    const enc = new TextEncoder();
    const hmac = async (key, msg) => crypto.subtle.sign('HMAC', await crypto.subtle.importKey('raw', key, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']), msg);
    const secret = await hmac(enc.encode('WebAppData'), enc.encode(botToken));
    const hex = [...new Uint8Array(await hmac(secret, enc.encode(data)))].map(b => b.toString(16).padStart(2, '0')).join('');
    if (hex.length !== hash.length) return null;
    let diff = 0; for (let i = 0; i < hex.length; i++) diff |= hex.charCodeAt(i) ^ hash.charCodeAt(i); // doimiy vaqtda solishtirish
    if (diff !== 0) return null;
    if (nowMs / 1000 - Number(p.get('auth_date') || 0) > maxAgeSec) return null;
    return JSON.parse(p.get('user') || 'null');
  } catch { return null; }
}

const SORTS = { correct: 'correct_count', wrong: 'wrong_count', balance: 'balance', refs: 'ref_count', new: 'created_at', answers: '(correct_count + wrong_count)' };
const esc = s => String(s).replace(/[\\%_]/g, c => '\\' + c);

async function stats(db) {
  const now = tashkent(), day = now.slice(0, 10);
  const d = new Date(day + 'T00:00:00Z'), week = new Date(d.getTime() - ((d.getUTCDay() + 6) % 7) * 86400e3).toISOString().slice(0, 10);
  const since = new Date(d.getTime() - 13 * 86400e3).toISOString().slice(0, 10); // oxirgi 14 kun (bugun bilan)
  const [u, a, meta, top, wd, dUsers, dAns] = await Promise.all([
    q1(db, 'SELECT COUNT(*) AS total, COALESCE(SUM(is_active = 1), 0) AS active, COALESCE(SUM(substr(created_at,1,10) = ?), 0) AS today, ' +
      'COALESCE(SUM(substr(created_at,1,10) >= ?), 0) AS week, COALESCE(SUM(substr(created_at,1,7) = ?), 0) AS month, ' +
      'COALESCE(SUM(balance), 0) AS balance, COALESCE(SUM(ref_count), 0) AS refs, COALESCE(SUM(correct_count), 0) AS correct, ' +
      'COALESCE(SUM(wrong_count), 0) AS wrong, COALESCE(SUM(correct_count + wrong_count > 0), 0) AS players FROM users', day, week, day.slice(0, 7)),
    q1(db, "SELECT COUNT(*) AS n FROM questions WHERE audio_file_id != ''"),
    qa(db, "SELECT key, value FROM meta WHERE key IN ('answers_baseline','correct_baseline')"),
    qa(db, 'SELECT id, tg_username, tg_name, correct_count, wrong_count FROM users ORDER BY correct_count DESC, id LIMIT 10'),
    q1(db, 'SELECT COUNT(*) AS n FROM users WHERE is_withdrawal = 1'),
    qa(db, 'SELECT substr(created_at, 1, 10) AS d, COUNT(*) AS n FROM users WHERE created_at >= ? GROUP BY d', since),
    qa(db, 'SELECT substr(created_at, 1, 10) AS d, COALESCE(SUM(is_correct), 0) AS ok, COUNT(*) AS n FROM user_answers WHERE created_at >= ? GROUP BY d', since),
  ]);
  const uMap = Object.fromEntries(dUsers.map(r => [r.d, r.n])), aMap = Object.fromEntries(dAns.map(r => [r.d, r]));
  const daily = Array.from({ length: 14 }, (_, i) => {
    const date = new Date(d.getTime() - (13 - i) * 86400e3).toISOString().slice(0, 10), r = aMap[date];
    return { d: date, users: uMap[date] || 0, correct: r ? r.ok : 0, wrong: r ? r.n - r.ok : 0 };
  });
  const base = Object.fromEntries(meta.map(m => [m.key, m.value]));
  const answers = u.correct + u.wrong, baseAns = base.answers_baseline || 0, baseOk = base.correct_baseline || 0;
  return {
    users: { total: u.total, active: u.active, inactive: u.total - u.active, today: u.today, week: u.week, month: u.month, players: u.players },
    answers: { total: answers + baseAns, correct: u.correct + baseOk, wrong: u.wrong + (baseAns - baseOk) },
    balance_total: u.balance, refs_total: u.refs, questions: a.n, withdrawals_pending: wd.n,
    daily,
    top: top.map(t => ({ id: t.id, username: t.tg_username, name: t.tg_name, correct: t.correct_count, wrong: t.wrong_count })),
  };
}

async function users(db, url) {
  const sp = url.searchParams;
  const sort = SORTS[sp.get('sort')] || SORTS.correct, order = sp.get('order') === 'asc' ? 'ASC' : 'DESC';
  const limit = Math.min(Math.max(parseInt(sp.get('limit') || '50', 10) || 50, 1), 100), offset = Math.max(parseInt(sp.get('offset') || '0', 10) || 0, 0);
  const q = (sp.get('q') || '').trim().replace(/^@/, '').slice(0, 64);
  const where = []; const args = [];
  if (q) { const like = `%${esc(q.toLowerCase())}%`; where.push("(CAST(id AS TEXT) LIKE ? ESCAPE '\\' OR LOWER(COALESCE(tg_username,'')) LIKE ? ESCAPE '\\' OR LOWER(COALESCE(tg_name,'')) LIKE ? ESCAPE '\\')"); args.push(like, like, like); }
  if (sp.get('active') === '1') where.push('is_active = 1');
  const w = where.length ? 'WHERE ' + where.join(' AND ') : '';
  const [rows, total] = await Promise.all([
    qa(db, `SELECT id, tg_username, tg_name, balance, ref_count, correct_count, wrong_count, is_active, is_withdrawal, created_at FROM users ${w} ORDER BY ${sort} ${order}, id LIMIT ? OFFSET ?`, ...args, limit, offset),
    q1(db, `SELECT COUNT(*) AS n FROM users ${w}`, ...args),
  ]);
  return {
    total: total.n, offset, limit,
    items: rows.map(r => ({ id: r.id, username: r.tg_username, name: r.tg_name, balance: r.balance, refs: r.ref_count, correct: r.correct_count, wrong: r.wrong_count,
      active: !!r.is_active, withdrawal: !!r.is_withdrawal, created_at: r.created_at })),
  };
}

export async function handleAdminApi(req, env, url) {
  const me = await verifyInitData(req.headers.get('x-init-data') || '', env.BOT_TOKEN);
  if (!me) return json({ ok: false, error: 'auth' }, 401);
  if (!parseAdmins(env).includes(Number(me.id))) return json({ ok: false, error: 'forbidden' }, 403);
  try {
    if (url.pathname === '/api/admin/stats') return json({ ok: true, ...(await stats(env.DB)) });
    if (url.pathname === '/api/admin/users') return json({ ok: true, ...(await users(env.DB, url)) });
  } catch (e) { console.error('Admin API xatosi:', e?.stack || e); return json({ ok: false, error: 'server' }, 500); }
  return json({ ok: false, error: 'not_found' }, 404);
}
