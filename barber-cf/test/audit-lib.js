// AUDIT yordamchisi (faqat hisobot uchun): imzolangan initData (ixtiyoriy auth_date), xom so'rov, foydalanuvchi id oralig'i 3550-3599.
const crypto = require('crypto');
const { initData, BASE, TOKEN, open } = require('./lib');

function sign(user, { authDate, extra = {}, dropAuthDate = false } = {}) {
  const p = new URLSearchParams();
  if (!dropAuthDate) p.set('auth_date', String(authDate ?? Math.floor(Date.now() / 1000)));
  p.set('query_id', 'AAH'); p.set('user', JSON.stringify(user));
  for (const [k, v] of Object.entries(extra)) p.set(k, v);
  const check = [...p.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([k, v]) => `${k}=${v}`).join('\n');
  const secret = crypto.createHmac('sha256', 'WebAppData').update(TOKEN).digest();
  p.set('hash', crypto.createHmac('sha256', secret).update(check).digest('hex'));
  return p.toString();
}
const U = (id, extra = {}) => ({ id, first_name: 'Aud' + id, last_name: 'Test', username: 'aud' + id, language_code: 'uz', ...extra });

// raw: { init: string|null, method, body (object|string), headers }
async function raw(path, { init, method, body, headers = {}, user, authDate } = {}) {
  const h = { ...headers };
  if (init === undefined && user) init = sign(user, { authDate });
  if (init) h['X-Init-Data'] = init;
  const o = { method: method || (body !== undefined ? 'POST' : 'GET'), headers: h };
  if (body !== undefined) { h['Content-Type'] = h['Content-Type'] || 'application/json'; o.body = typeof body === 'string' ? body : JSON.stringify(body); }
  const r = await fetch(BASE + path, o);
  const txt = await r.text(); let j = null; try { j = JSON.parse(txt); } catch { }
  return { status: r.status, body: j, text: txt };
}
const call = (path, body, user, o = {}) => raw('/api' + path, { user, body, ...o });

module.exports = { sign, U, raw, call, open, BASE, initData };
