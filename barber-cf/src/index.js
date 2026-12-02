// Barber Book — Cloudflare Worker (D1) : Mini App API + Telegram bot webhook + eslatmalar (cron)
const PLANS = { 7: 49000, 30: 149000 };
const PHONE = /^\+?\d[\d\s\-()]{7,16}$/;
const ST = { pending: '⏳ Kutilmoqda', confirmed: '✅ Tasdiqlangan', cancelled: '❌ Bekor qilingan', done: '✔️ Bajarilgan', noshow: '🚫 Kelmadi' };

/* ---------- yordamchilar ---------- */
const p2 = n => String(n).padStart(2, '0');
function nowT() {
  const d = new Date(Date.now() + 5 * 3600e3); // Asia/Tashkent
  const date = `${d.getUTCFullYear()}-${p2(d.getUTCMonth() + 1)}-${p2(d.getUTCDate())}`;
  const min = d.getUTCHours() * 60 + d.getUTCMinutes();
  return { date, min, wd: (d.getUTCDay() + 6) % 7, str: `${date} ${p2(d.getUTCHours())}:${p2(d.getUTCMinutes())}` };
}
const wdOf = date => (new Date(date + 'T00:00:00Z').getUTCDay() + 6) % 7;
const hm = m => `${p2(Math.floor(m / 60))}:${p2(m % 60)}`;
const toMin = s => { const [h, m] = s.split(':'); return +h * 60 + +m; };
const esc = s => String(s ?? '').replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const clean = (s, n) => String(s ?? '').trim().slice(0, n);
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
const fail = (m, s = 400) => json({ error: m }, s);
const fmt = k => { const [y, m, d] = k.date.split('-'); return `${d}.${m}.${y} · ${hm(k.start)}`; };
const money = n => Number(n).toLocaleString('ru-RU').replace(/ /g, ' ');

function dist(a, b, c, d) {
  if ([a, b, c, d].some(x => x == null)) return null;
  const p = Math.PI / 180;
  const x = 0.5 - Math.cos((c - a) * p) / 2 + Math.cos(a * p) * Math.cos(c * p) * (1 - Math.cos((d - b) * p)) / 2;
  return 12742 * Math.asin(Math.sqrt(x));
}
const isOpen = (b, t) => b.work_start && b.days[t.wd] === '1' && toMin(b.work_start) <= t.min && t.min < toMin(b.work_end);
const isPromo = (b, t) => !!b.promo_until && b.promo_until > t.str;
const bayes = (avg, n, m = 5, c = 4.0) => +((n / (n + m)) * avg + (m / (n + m)) * c).toFixed(3);

const q = (env, sql, ...a) => env.DB.prepare(sql).bind(...a).all().then(r => r.results);
const one = (env, sql, ...a) => env.DB.prepare(sql).bind(...a).first();
const run = (env, sql, ...a) => env.DB.prepare(sql).bind(...a).run();

/* ---------- Telegram ---------- */
async function tg(env, method, body) {
  try {
    const r = await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/${method}`, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    return await r.json();
  } catch { return null; }
}
const say = (env, chat, text, kb) => tg(env, 'sendMessage', { chat_id: chat, text, parse_mode: 'HTML', reply_markup: kb });
const ikb = rows => ({ inline_keyboard: rows });

async function notifyNew(env, b, k) {
  await say(env, b.tg_id, `🔔 <b>Yangi bron #${k.id}</b>\n\n👤 ${esc(k.client_name)}\n📞 ${esc(k.client_phone)}\n✂️ ${esc(k.services)}\n🕐 ${fmt(k)} (${k.minutes} daq)\n💰 ${money(k.total)} so'm` + (k.note ? `\n💬 ${esc(k.note)}` : ''),
    ikb([[{ text: '✅ Tasdiqlash', callback_data: `bk:confirmed:${k.id}` }, { text: '❌ Rad etish', callback_data: `bk:cancelled:${k.id}` }]]));
  await say(env, k.client_id, `📨 Bronlash so'rovi yuborildi.\n\n💈 <b>${esc(b.name)}</b>\n🕐 ${fmt(k)}\n✂️ ${esc(k.services)}\n💰 ${money(k.total)} so'm\n\nBarber tasdiqlashi bilan xabar beramiz.`);
}
async function notifyStatus(env, b, k) {
  const t = {
    confirmed: `✅ <b>Bron tasdiqlandi!</b>\n\n💈 ${esc(b.name)}\n🕐 ${fmt(k)}\n📍 ${esc(b.address || '')}\n📞 ${esc(b.phone)}\n\nBir soat oldin eslatamiz.`,
    cancelled: `❌ Afsuski, barber bronni bekor qildi.\n\n💈 ${esc(b.name)} · ${fmt(k)}\nBoshqa vaqt yoki barber tanlang.`,
    done: `✔️ Xizmat uchun rahmat! <b>${esc(b.name)}</b> ni baholang — Mini App → Bronlar.`,
  }[k.status];
  if (t) await say(env, k.client_id, t);
}

async function freed(env, barberId, date, origin) {
  const rows = await q(env, 'SELECT tg_id FROM waitlist WHERE barber_id=? AND date=?', barberId, date);
  if (!rows.length) return;
  const b = await barber(env, { id: barberId }); if (!b) return;
  await run(env, 'DELETE FROM waitlist WHERE barber_id=? AND date=?', barberId, date);
  for (const r of rows) await say(env, r.tg_id, `🔔 <b>Vaqt bo'shadi!</b>\n💈 ${esc(b.name)} · ${date.split('-').reverse().join('.')}\nTez bron qiling — boshqalar ham kutmoqda 👇`, ikb([[{ text: '📅 Bron qilish', web_app: wa(origin || ORIGIN, `?barber=${b.id}`) }]]));
}
const ORIGIN = 'https://barber-book.uchrashuvlar-mini-app.workers.dev';

/* ---------- auth ---------- */
const hex = buf => [...new Uint8Array(buf)].map(x => x.toString(16).padStart(2, '0')).join('');
async function verify(env, initData) {
  try {
    const p = new URLSearchParams(initData); const hash = p.get('hash'); if (!hash) return null; p.delete('hash');
    const check = [...p.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([k, v]) => `${k}=${v}`).join('\n');
    const enc = new TextEncoder();
    const hm_ = async (key, data) => crypto.subtle.sign('HMAC', await crypto.subtle.importKey('raw', key, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']), data);
    const secret = await hm_(enc.encode('WebAppData'), enc.encode(env.BOT_TOKEN));
    if (hex(await hm_(secret, enc.encode(check))) !== hash) return null;
    if (Date.now() / 1000 - +p.get('auth_date') > 7 * 86400) return null;
    return JSON.parse(p.get('user'));
  } catch { return null; }
}

/* ---------- ma'lumot ---------- */
async function barbers(env, lat, lng, search) {
  const t = nowT();
  const rows = await q(env, `SELECT b.*, COALESCE(r.avg,0) rating, COALESCE(r.cnt,0) reviews,
    (SELECT MIN(price) FROM services WHERE barber_id=b.id) price_from,
    (SELECT 1 FROM verified WHERE barber_id=b.id) verified, (SELECT first_discount FROM deals WHERE barber_id=b.id) discount FROM barbers b
    LEFT JOIN (SELECT barber_id, AVG(rating) avg, COUNT(*) cnt FROM reviews GROUP BY barber_id) r ON r.barber_id=b.id
    WHERE b.active=1 AND b.lat IS NOT NULL`);
  const out = [];
  for (const b of rows) {
    if (search && !`${b.name} ${b.shop || ''} ${b.address || ''}`.toLowerCase().includes(search.toLowerCase())) continue;
    b.distance = lat != null ? dist(lat, lng, b.lat, b.lng) : null;
    b.open_now = isOpen(b, t); b.promoted = isPromo(b, t); b.score = bayes(b.rating, b.reviews);
    b.rating = Math.round(b.rating * 10) / 10; delete b.tg_id; out.push(b);
  }
  out.sort((a, b) => (a.distance == null) - (b.distance == null) || (a.distance ?? 0) - (b.distance ?? 0) || b.rating - a.rating);
  return out;
}
async function barber(env, { id, tg_id }) {
  const b = id != null ? await one(env, 'SELECT * FROM barbers WHERE id=?', id) : await one(env, 'SELECT * FROM barbers WHERE tg_id=?', tg_id);
  if (!b) return null;
  const t = nowT();
  b.services = await q(env, 'SELECT id,name,price,minutes FROM services WHERE barber_id=? ORDER BY price', b.id);
  const st = await one(env, 'SELECT AVG(rating) a, COUNT(*) c FROM reviews WHERE barber_id=?', b.id);
  b.rating = Math.round((st.a || 0) * 10) / 10; b.reviews_count = st.c;
  b.open_now = isOpen(b, t); b.promoted = isPromo(b, t);
  b.verified = !!(await one(env, 'SELECT 1 x FROM verified WHERE barber_id=?', b.id));
  b.discount = (await one(env, 'SELECT first_discount d FROM deals WHERE barber_id=?', b.id))?.d || 0;
  return b;
}
async function freeSlots(env, b, date, minutes, excludeId = 0) {
  if (b.days[wdOf(date)] !== '1') return [];
  if (await one(env, 'SELECT 1 x FROM days_off WHERE barber_id=? AND date=?', b.id, date)) return [];
  const t = nowT(); if (date < t.date) return [];
  const cutoff = date === t.date ? t.min + 10 : -1;
  const busy = await q(env, "SELECT start, minutes FROM bookings WHERE barber_id=? AND date=? AND status IN ('pending','confirmed') AND id!=?", b.id, date, excludeId);
  const out = []; const we = toMin(b.work_end);
  for (let s = toMin(b.work_start); s + minutes <= we; s += 30)
    if (s > cutoff && busy.every(x => s + minutes <= x.start || s >= x.start + x.minutes)) out.push(hm(s));
  return out;
}


/* ---------- AI stilist ---------- */
const CLAUDE_MODEL = 'claude-sonnet-5-5';
const bytesOf = b64 => Uint8Array.from(atob(b64), c => c.charCodeAt(0));
const parseImg = d => { const m = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(d || ''); return m && m[1].length < 1_500_000 ? m[1] : null; };
async function aiLimit(env, uid, kind, max) {
  const day = nowT().date;
  await run(env, 'INSERT INTO ai_usage(tg_id,day,kind,n) VALUES(?,?,?,1) ON CONFLICT(tg_id,day,kind) DO UPDATE SET n=n+1', uid, day, kind);
  return (await one(env, 'SELECT n FROM ai_usage WHERE tg_id=? AND day=? AND kind=?', uid, day, kind)).n <= max;
}
async function claude(env, { system, messages, max = 900 }) {
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({ model: CLAUDE_MODEL, max_tokens: max, system, messages }) });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error?.message || 'Claude xatosi');
  return j.content.filter(c => c.type === 'text').map(c => c.text).join('');
}
const imgBlock = b64 => ({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: b64 } });
const jsonOf = t => { const m = t.match(/\{[\s\S]*\}/); if (!m) throw new Error('AI javobi tushunarsiz'); return JSON.parse(m[0]); };

const CHAT_SYS = `Siz "Barber Book" ilovasining AI stilistisiz: soch turmagi, soqol, yuz shakliga mos uslub va soch parvarishi bo'yicha mutaxassis.
Qoidalar: o'zbek tilida (lotin yozuvi) javob bering; do'stona, aniq va qisqa (6-8 gapdan oshmasin); kerak bo'lsa 2-3 ta aniq variant bering va nega mos kelishini yuz shakli/soch turiga bog'lab tushuntiring.
Narx, barber yoki bo'sh vaqtlarni o'ylab topmang — bron uchun foydalanuvchini ilovadagi "Barberlar" va "Xarita" bo'limiga yo'naltiring. Tibbiy tashxis qo'ymang (jiddiy soch/teri muammosida shifokorga murojaat qilishni tavsiya qiling). Mavzudan chetga chiqmang.`;

const ANALYZE_SYS = `Siz professional stilistsiz. Foydalanuvchi selfi yuboradi. Faqat JSON qaytaring (boshqa matn yo'q):
{"usable":bool,"reason":"usable=false bo'lsa o'zbekcha sabab (yuz ko'rinmaydi / bir nechta odam / juda qorong'i yoki xira / bosh kiyim sochni yopgan / yuz yon tomondan)",
"gender":"male|female|unknown","face_shape":"oval|round|square|rectangle|heart|diamond|triangle","face_shape_uz":"o'zbekcha nom","confidence":0..1,
"hair":{"type":"o'zbekcha: tekis/to'lqinli/jingalak","length":"qisqa/o'rta/uzun","density":"siyrak/o'rtacha/qalin"},"facial_hair":"o'zbekcha tavsif yoki yo'q",
"summary_uz":"2-3 gap: yuz shakli, peshona/jag' xususiyati va nimaga e'tibor berish kerakligi",
"styles":[{"name_uz":"uslub nomi","why_uz":"1-2 gap nega aynan shu yuzga mos","edit_prompt_en":"inglizcha aniq tavsif: soch uzunligi, yon tomonlar, tepa qismi, fade/taper, soch yo'nalishi, soqol o'zgarmaydi"}]}
Aynan 4 ta turli, amalda ishlaydigan uslub bering (qisqa/o'rta/klassik/zamonaviy xilma-xil), foydalanuvchining soch turi va zichligiga REAL mos bo'lsin. Aniq bilmasangiz confidence ni pasaytiring — o'ylab topmang.`;


async function analyzeFace(env, img) {
  const out = jsonOf(await claude(env, { system: ANALYZE_SYS, max: 1500, messages: [{ role: 'user', content: [imgBlock(img), { type: 'text', text: 'Yuzni tahlil qiling.' }] }] }));
  if (out.usable && (!Array.isArray(out.styles) || out.styles.length < 4)) { out.usable = false; out.reason = "Tahlil to'liq bo'lmadi, qayta urinib ko'ring"; }
  if (out.styles) out.styles = out.styles.slice(0, 4).map(s => ({ name_uz: clean(s.name_uz, 60), why_uz: clean(s.why_uz, 300), edit_prompt_en: clean(s.edit_prompt_en, 500) }));
  return out;
}
// Rasmda uslubni chizadi; Claude asl rasm bilan solishtirib tekshiradi (bir marta qayta urinadi)
async function genStyle(env, img, style, size) {
  const prompt = `Edit this photo: change ONLY the hairstyle to: ${style}. Keep the exact same person: identical face, facial features, skin tone and texture, facial hair, expression, age, head pose and angle, clothing, background and lighting. Photorealistic result with natural hair texture, realistic hairline and natural shading — no stylization, no cartoon look, no text, no watermark.`;
  let best = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    const fd = new FormData();
    fd.append('model', 'gpt-image-1'); fd.append('prompt', prompt); fd.append('size', size); fd.append('quality', 'medium'); fd.append('input_fidelity', 'high'); fd.append('output_format', 'jpeg'); fd.append('output_compression', '85'); fd.append('n', '1');
    fd.append('image', new Blob([bytesOf(img)], { type: 'image/jpeg' }), 'photo.jpg');
    const r = await fetch('https://api.openai.com/v1/images/edits', { method: 'POST', headers: { Authorization: `Bearer ${env.OPENAI_API_KEY}` }, body: fd });
    const j = await r.json();
    if (!r.ok) { if (best) break; throw new Error(j.error?.message?.slice(0, 160) || 'Rasm yaratilmadi'); }
    const out = j.data[0].b64_json;
    let v = null;
    try {
      v = jsonOf(await claude(env, { max: 300, system: `Siz qat'iy sifat nazoratchisisiz. 1-rasm asl, 2-rasm AI tahriri. Faqat JSON: {"same_person":bool,"only_hair_changed":bool,"matches_style":bool,"realistic":bool,"issues":"qisqa"}. same_person faqat yuz aniq o'sha odam bo'lsa true (yosh, qosh, ko'z, burun, jag', soqol). Shubha bo'lsa false.`,
        messages: [{ role: 'user', content: [imgBlock(img), { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: out } }, { type: 'text', text: `Kerakli uslub: ${style}` }] }] }));
    } catch { /* tekshiruv ishlamasa ham natijani qaytaramiz */ }
    const ok = !!v && v.same_person && v.only_hair_changed && v.matches_style && v.realistic;
    if (!best || ok) best = { image: out, verified: ok, checked: !!v };
    if (ok) break;
  }
  return best;
}

async function sendPhoto(env, chat, b64, caption, kb) {
  const fd = new FormData();
  fd.append('chat_id', String(chat)); fd.append('caption', caption.slice(0, 1000)); fd.append('parse_mode', 'HTML');
  if (kb) fd.append('reply_markup', JSON.stringify(kb));
  fd.append('photo', new Blob([bytesOf(b64)], { type: 'image/jpeg' }), 'style.jpg');
  try { await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/sendPhoto`, { method: 'POST', body: fd }); } catch { /* ignore */ }
}

// Uzoq ishlaydigan ish (tahlil + 4 rasm): Durable Object alarmi ichida, webhook'dan mustaqil
async function runStyleJob(env, job) {
  const { chat, img, w, h, origin } = job;
  try {
    const an = await analyzeFace(env, img);
    if (!an.usable) return void await say(env, chat, `😕 ${esc(an.reason || "Rasm mos emas")}\n\nBoshqa, aniqroq selfi yuboring.`);
    await run(env, 'INSERT OR REPLACE INTO ai_ctx(tg_id,summary) VALUES(?,?)', chat, `Yuz shakli: ${an.face_shape_uz}. Soch: ${an.hair?.type}, ${an.hair?.length}, ${an.hair?.density}. ${an.summary_uz}`);
    await say(env, chat, `🔍 <b>Tahlil natijasi</b>\n\n👤 Yuz shakli: <b>${esc(an.face_shape_uz)}</b> (aniqlik ${Math.round((an.confidence || 0) * 100)}%)\n💇 Soch: ${esc(an.hair?.type || '—')}, ${esc(an.hair?.length || '')}, ${esc(an.hair?.density || '')}\n\n${esc(an.summary_uz)}\n\n<b>Sizga mos 4 uslub:</b>\n${an.styles.map((s, i) => `${i + 1}. <b>${esc(s.name_uz)}</b> — ${esc(s.why_uz)}`).join('\n')}\n\n🎨 Rasmda chizilmoqda, 1–2 daqiqa…`);
    const size = h >= w ? '1024x1536' : '1536x1024';
    let okc = 0;
    await Promise.allSettled(an.styles.map(async (s, i) => {
      try {
        const r = await genStyle(env, img, s.edit_prompt_en, size);
        okc++;
        await sendPhoto(env, chat, r.image, `${i + 1}. <b>${esc(s.name_uz)}</b>\n${esc(s.why_uz)}\n\n${r.verified ? "✅ AI tekshiruvidan o'tdi" : "⚠️ Aniqligi past bo'lishi mumkin — yo'l-yo'riq sifatida qarang"}`,
          ikb([[{ text: '💈 Shu uslub bilan barber topish', web_app: wa(origin, `?style=${encodeURIComponent(s.name_uz)}`) }]]));
      } catch (e) { await say(env, chat, `⚠️ ${i + 1}-uslub chizilmadi: ${esc(String(e.message).slice(0, 120))}`); }
    }));
    await say(env, chat, okc ? "✅ Tayyor! Yoqqan uslub ostidagi tugma orqali barber toping. Savolingiz bo'lsa shu yerga yozing 💬" : "Afsus, rasmlar chizilmadi. Birozdan so'ng qayta urinib ko'ring.");
  } catch (e) { await say(env, chat, `⚠️ Xatolik: ${esc(String(e.message).slice(0, 150))}`); }
}

export class StyleJob {
  constructor(state, env) { this.state = state; this.env = env; }
  async fetch(req) { await this.state.storage.put('job', await req.json()); await this.state.storage.setAlarm(Date.now() + 100); return new Response('ok'); }
  async alarm() { const job = await this.state.storage.get('job'); if (!job) return; await this.state.storage.delete('job'); await runStyleJob(this.env, job); }
}

const MENU = new Set(['💈 Barber topish', '📅 Bronlarim', '📍 Yaqin barberlar', "✂️ Barber sifatida qo'shilish", '✨ AI Stilist', '👤 Profilim', '🧹 Yangi suhbat']);
const AI_INTRO = "✨ <b>AI Stilist</b>\n\n📸 <b>Selfi yuboring</b> — yuz shaklingizni aniqlab, o'zingizning rasmingizda 4 xil soch uslubini ko'rsataman.\n💬 <b>Yoki savol yozing</b> — soch, soqol va parvarish bo'yicha maslahat beraman.\n\n💡 Yuzingiz to'g'ri, yorug' joyda, sochni yopmaydigan bosh kiyimsiz va kadrda faqat siz bo'lsin.\n🔒 Rasm saqlanmaydi, faqat tahlil uchun AI xizmatiga yuboriladi. Rasm yuborish bilan shunga rozilik bildirasiz.";

async function aiPhoto(env, m, origin, ctx) {
  const chat = m.chat.id;
  if (!env.ANTHROPIC_API_KEY || !env.OPENAI_API_KEY) return say(env, chat, '🔧 AI hozircha ulanmagan. Birozdan so\'ng urinib ko\'ring.');
  if (!(await aiLimit(env, chat, 'analyze', 6))) return say(env, chat, "Bugungi rasm limiti tugadi. Ertaga davom eting 🙂");
  const ph = m.photo[m.photo.length - 1];
  await say(env, chat, '📥 Rasm qabul qilindi, yuzingiz tahlil qilinmoqda…');
  const f = await tg(env, 'getFile', { file_id: ph.file_id });
  if (!f?.ok) return say(env, chat, "Rasmni olib bo'lmadi, qayta yuboring.");
  const buf = new Uint8Array(await (await fetch(`https://api.telegram.org/file/bot${env.BOT_TOKEN}/${f.result.file_path}`)).arrayBuffer());
  if (buf.length > 3_000_000) return say(env, chat, 'Rasm juda katta. Kichikroq rasm yuboring.');
  let bin = ''; for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
  const stub = env.JOB.get(env.JOB.newUniqueId());
  await stub.fetch('https://job/run', { method: 'POST', body: JSON.stringify({ chat, img: btoa(bin), w: ph.width, h: ph.height, origin }) });
}

async function aiText(env, m) {
  const chat = m.chat.id;
  if (!env.ANTHROPIC_API_KEY) return say(env, chat, "🔧 AI hozircha ulanmagan.");
  if (!(await aiLimit(env, chat, 'chat', 60))) return say(env, chat, 'Bugungi suhbat limiti tugadi. Ertaga davom eting 🙂');
  tg(env, 'sendChatAction', { chat_id: chat, action: 'typing' });
  await run(env, 'INSERT INTO ai_chat(tg_id,role,content) VALUES(?,?,?)', chat, 'user', clean(m.text, 1500));
  const hist = (await q(env, 'SELECT role,content FROM ai_chat WHERE tg_id=? ORDER BY id DESC LIMIT 10', chat)).reverse();
  while (hist.length && hist[0].role !== 'user') hist.shift();
  const c = await one(env, 'SELECT summary FROM ai_ctx WHERE tg_id=?', chat);
  try {
    const reply = await claude(env, { system: CHAT_SYS + (c ? `\n\nFoydalanuvchi rasmi tahlili (ishoning): ${c.summary}` : '') + "\nFoydalanuvchi bilan Telegram botda suhbatlashasiz; rasm yuborsa 4 uslubni rasmda ko'rsata olishingizni eslating.", messages: hist, max: 700 });
    await run(env, 'INSERT INTO ai_chat(tg_id,role,content) VALUES(?,?,?)', chat, 'assistant', reply);
    await run(env, 'DELETE FROM ai_chat WHERE tg_id=? AND id NOT IN (SELECT id FROM ai_chat WHERE tg_id=? ORDER BY id DESC LIMIT 20)', chat, chat);
    return tg(env, 'sendMessage', { chat_id: chat, text: reply });
  } catch { return say(env, chat, "Hozir javob bera olmadim, birozdan so'ng qayta yozing."); }
}

/* ---------- API ---------- */
async function api(req, env, url) {
  const user = await verify(env, req.headers.get('X-Init-Data') || '');
  if (!user) return fail('Telegram orqali oching', 401);
  const name = `${user.first_name || ''} ${user.last_name || ''}`.trim();
  await run(env, 'INSERT INTO users(tg_id,name,username) VALUES(?,?,?) ON CONFLICT(tg_id) DO UPDATE SET name=excluded.name, username=excluded.username', user.id, name, user.username || null);
  const path = url.pathname, m = req.method;
  const body = m === 'POST' ? await req.json().catch(() => ({})) : {};
  const sp = url.searchParams;
  let g;

  if (m === 'GET' && path === '/api/barbers')
    return json(await barbers(env, sp.get('lat') ? +sp.get('lat') : null, sp.get('lng') ? +sp.get('lng') : null, sp.get('q')));

  if (m === 'GET' && path === '/api/top') {
    const rows = await barbers(env);
    return json({ ads: rows.filter(b => b.promoted), ranked: rows.filter(b => b.reviews > 0).sort((a, b) => b.score - a.score || b.reviews - a.reviews).slice(0, 50) });
  }
  if (m === 'GET' && (g = path.match(/^\/api\/barbers\/(\d+)$/))) {
    const b = await barber(env, { id: +g[1] });
    if (!b || !b.active) return fail('Topilmadi', 404);
    delete b.tg_id;
    b.reviews = await q(env, 'SELECT r.client_name,r.rating,r.text,r.created_at,(SELECT text FROM review_replies WHERE review_id=r.id) reply FROM reviews r WHERE r.barber_id=? ORDER BY r.id DESC LIMIT 20', b.id);
    b.gallery = (await q(env, 'SELECT id FROM gallery WHERE barber_id=? ORDER BY id DESC', b.id)).map(r => `/gal/${r.id}`);
    b.days_off = (await q(env, 'SELECT date FROM days_off WHERE barber_id=? AND date>=?', b.id, nowT().date)).map(r => r.date);
    return json(b);
  }
  if (m === 'GET' && path === '/api/slots') {
    const b = await barber(env, { id: +sp.get('barber') }); if (!b) return fail('Topilmadi', 404);
    const ids = (sp.get('services') || '').split(',').map(Number);
    const minutes = +sp.get('minutes') || b.services.filter(s => ids.includes(s.id)).reduce((a, s) => a + s.minutes, 0) || 30;
    return json({ slots: await freeSlots(env, b, sp.get('date'), minutes, +sp.get('exclude') || 0), minutes });
  }
  if (m === 'POST' && path === '/api/book') {
    const b = await barber(env, { id: +body.barber });
    if (!b || !b.active) return fail('Barber topilmadi', 404);
    if (b.tg_id === user.id) return fail("O'zingizga bron qila olmaysiz");
    const chosen = b.services.filter(s => (body.services || []).includes(s.id));
    if (!chosen.length) return fail('Xizmatni tanlang');
    const phone = clean(body.phone, 20); if (!PHONE.test(phone)) return fail("Telefon raqamini to'g'ri kiriting");
    const minutes = chosen.reduce((a, s) => a + s.minutes, 0);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(body.date) || !/^\d{2}:\d{2}$/.test(body.time || '')) return fail("Sana yoki vaqt noto'g'ri");
    if (!(await freeSlots(env, b, body.date, minutes)).includes(body.time)) return fail("Bu vaqt band bo'lib qoldi, boshqasini tanlang", 409);
    const n = await one(env, "SELECT COUNT(*) c FROM bookings WHERE client_id=? AND status IN ('pending','confirmed') AND date>=?", user.id, nowT().date);
    if (n.c >= 5) return fail("Faol bronlar soni 5 tadan oshmasin");
    const prev = await one(env, "SELECT 1 x FROM bookings WHERE client_id=? AND barber_id=? AND status IN ('pending','confirmed','done')", user.id, b.id);
    const gross = chosen.reduce((a, s) => a + s.price, 0), total = !prev && b.discount ? Math.round(gross * (100 - b.discount) / 100) : gross;
    const start = toMin(body.time), svc = chosen.map(s => s.name).join(', ');
    // atomik: band bo'lsa qo'shilmaydi
    const r = await run(env, `INSERT INTO bookings(barber_id,client_id,client_name,client_phone,services,total,minutes,date,start,note)
      SELECT ?,?,?,?,?,?,?,?,?,? WHERE NOT EXISTS (SELECT 1 FROM bookings WHERE barber_id=? AND date=? AND status IN ('pending','confirmed') AND start < ? AND start+minutes > ?)`,
      b.id, user.id, name, phone, svc, total, minutes, body.date, start, (!prev && b.discount ? `[−${b.discount}% birinchi tashrif] ` : '') + clean(body.note, 200), b.id, body.date, start + minutes, start);
    if (!r.meta.changes) return fail("Bu vaqt band bo'lib qoldi, boshqasini tanlang", 409);
    const k = await one(env, 'SELECT * FROM bookings WHERE id=?', r.meta.last_row_id);
    await run(env, 'INSERT INTO profiles(tg_id,phone) VALUES(?,?) ON CONFLICT(tg_id) DO UPDATE SET phone=excluded.phone', user.id, phone);
    await notifyNew(env, b, k);
    return json({ id: k.id });
  }
  if (m === 'GET' && path === '/api/my/bookings') {
    const rows = await q(env, `SELECT k.*, b.name barber_name, b.shop, b.photo, b.address, b.lat, b.lng, b.phone barber_phone,
      (SELECT rating FROM reviews WHERE booking_id=k.id) rating FROM bookings k JOIN barbers b ON b.id=k.barber_id
      WHERE k.client_id=? ORDER BY k.date DESC, k.start DESC LIMIT 100`, user.id);
    rows.forEach(r => r.time = hm(r.start));
    return json(rows);
  }
  if (m === 'POST' && (g = path.match(/^\/api\/bookings\/(\d+)\/cancel$/))) {
    const k = await one(env, 'SELECT * FROM bookings WHERE id=? AND client_id=?', +g[1], user.id);
    if (!k || !['pending', 'confirmed'].includes(k.status)) return fail('Bron topilmadi', 404);
    await run(env, "UPDATE bookings SET status='cancelled' WHERE id=?", k.id);
    const b = await barber(env, { id: k.barber_id });
    if (b) await say(env, b.tg_id, `❌ Mijoz bronni bekor qildi (#${k.id})\n👤 ${esc(k.client_name)} · ${fmt(k)}`);
    await freed(env, k.barber_id, k.date, url.origin);
    return json({ ok: true });
  }
  if (m === 'POST' && path === '/api/review') {
    const k = await one(env, 'SELECT * FROM bookings WHERE id=? AND client_id=?', +body.booking, user.id);
    if (!k || k.status !== 'done') return fail('Faqat yakunlangan bronga sharh yoziladi');
    const r = Math.round(+body.rating); if (!(r >= 1 && r <= 5)) return fail('Baho 1-5');
    await run(env, 'INSERT OR REPLACE INTO reviews(booking_id,barber_id,client_id,client_name,rating,text) VALUES(?,?,?,?,?,?)', k.id, k.barber_id, user.id, k.client_name, r, clean(body.text, 400));
    return json({ ok: true });
  }
  if (m === 'GET' && path === '/api/me') return json({ id: user.id, barber: await barber(env, { tg_id: user.id }) });

  if (m === 'POST' && path === '/api/barber/save') {
    const nm = clean(body.name, 60); if (nm.length < 2) return fail('Ismingizni kiriting');
    const phone = clean(body.phone, 20); if (!PHONE.test(phone)) return fail("Telefon raqamini to'g'ri kiriting");
    const lat = parseFloat(body.lat), lng = parseFloat(body.lng);
    if (!isFinite(lat) || !isFinite(lng)) return fail("Joylashuvni belgilang ('Joylashuvim' tugmasi)");
    if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return fail("Joylashuv noto'g'ri");
    const ws = body.work_start || '09:00', we = body.work_end || '20:00';
    if (!/^\d{2}:\d{2}$/.test(ws) || !/^\d{2}:\d{2}$/.test(we) || toMin(ws) >= toMin(we)) return fail("Ish vaqti noto'g'ri");
    const days = body.days || '1111110'; if (!/^[01]{7}$/.test(days) || !days.includes('1')) return fail('Kamida bitta ish kunini tanlang');
    const svcs = (body.services || []).slice(0, 20).map(s => ({ name: clean(s.name, 50), price: Math.round(+s.price), minutes: Math.round(+s.minutes || 30) }))
      .filter(s => s.name && s.price > 0 && s.minutes >= 10 && s.minutes <= 480);
    if (!svcs.length) return fail("Kamida bitta xizmat qo'shing (nom, narx, vaqt)");
    const active = body.active === false || body.active === 0 ? 0 : 1;
    let b = await one(env, 'SELECT id FROM barbers WHERE tg_id=?', user.id);
    const vals = [nm, clean(body.shop, 80), phone, clean(body.bio, 500), clean(body.address, 160), lat, lng, ws, we, days, active];
    if (b) await run(env, 'UPDATE barbers SET name=?,shop=?,phone=?,bio=?,address=?,lat=?,lng=?,work_start=?,work_end=?,days=?,active=? WHERE id=?', ...vals, b.id);
    else b = { id: (await run(env, 'INSERT INTO barbers(name,shop,phone,bio,address,lat,lng,work_start,work_end,days,active,tg_id) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)', ...vals, user.id)).meta.last_row_id };
    await env.DB.batch([env.DB.prepare('DELETE FROM services WHERE barber_id=?').bind(b.id),
      ...svcs.map(s => env.DB.prepare('INSERT INTO services(barber_id,name,price,minutes) VALUES(?,?,?,?)').bind(b.id, s.name, s.price, s.minutes))]);
    const disc = Math.max(0, Math.min(50, Math.round(+body.discount || 0)));
    await run(env, 'INSERT INTO deals(barber_id,first_discount) VALUES(?,?) ON CONFLICT(barber_id) DO UPDATE SET first_discount=excluded.first_discount', b.id, disc);
    return json({ id: b.id });
  }
  if (m === 'POST' && path === '/api/barber/photo') {
    const b = await barber(env, { tg_id: user.id }); if (!b) return fail("Avval ro'yxatdan o'ting");
    const mm = /^data:image\/jpeg;base64,(.+)$/.exec(body.image || ''); if (!mm || mm[1].length > 1_400_000) return fail("Rasm noto'g'ri yoki juda katta");
    await run(env, 'INSERT OR REPLACE INTO photos(barber_id,data) VALUES(?,?)', b.id, mm[1]);
    const url_ = `/img/${b.id}?v=${Date.now()}`;
    await run(env, 'UPDATE barbers SET photo=? WHERE id=?', url_, b.id);
    return json({ photo: url_ });
  }
  if (m === 'GET' && path === '/api/barber/bookings') {
    const b = await barber(env, { tg_id: user.id }); if (!b) return fail('Barber emas', 403);
    const t = nowT(), y = new Date(Date.now() + 5 * 3600e3 - 86400e3).toISOString().slice(0, 10), m30 = new Date(Date.now() + 5 * 3600e3 - 30 * 86400e3).toISOString().slice(0, 10);
    const rows = await q(env, 'SELECT * FROM bookings WHERE barber_id=? AND date>=? ORDER BY date,start LIMIT 200', b.id, y);
    rows.forEach(r => r.time = hm(r.start));
    const st = await one(env, "SELECT COUNT(*) n, COALESCE(SUM(total),0) s FROM bookings WHERE barber_id=? AND status='done' AND date>=?", b.id, m30);
    return json({ bookings: rows, month_done: st.n, month_sum: st.s });
  }
  if (m === 'POST' && (g = path.match(/^\/api\/barber\/bookings\/(\d+)\/status$/))) {
    const b = await barber(env, { tg_id: user.id }); const k = await one(env, 'SELECT * FROM bookings WHERE id=?', +g[1]);
    if (!b || !k || k.barber_id !== b.id) return fail('Topilmadi', 404);
    const ok = { pending: ['confirmed', 'cancelled'], confirmed: ['done', 'cancelled', 'noshow'] }[k.status] || [];
    if (!ok.includes(body.status)) return fail('Bu amal mumkin emas');
    await run(env, 'UPDATE bookings SET status=? WHERE id=?', body.status, k.id); k.status = body.status;
    await notifyStatus(env, b, k);
    if (['cancelled', 'noshow'].includes(body.status)) await freed(env, b.id, k.date, url.origin);
    return json({ ok: true });
  }


  if (path === '/api/profile') {
    if (m === 'POST') {
      const phone = clean(body.phone, 20);
      if (phone && !PHONE.test(phone)) return fail("Telefon raqamini to'g'ri kiriting");
      await run(env, 'INSERT INTO profiles(tg_id,phone,notify) VALUES(?,?,?) ON CONFLICT(tg_id) DO UPDATE SET phone=excluded.phone, notify=excluded.notify', user.id, phone || null, body.notify === false || body.notify === 0 ? 0 : 1);
      return json({ ok: true });
    }
    const p = await one(env, 'SELECT phone,notify FROM profiles WHERE tg_id=?', user.id);
    const st = await one(env, `SELECT COUNT(*) total, COALESCE(SUM(status='done'),0) done, COALESCE(SUM(status IN ('pending','confirmed') AND date>=?),0) upcoming FROM bookings WHERE client_id=?`, nowT().date, user.id);
    const fv = await one(env, 'SELECT COUNT(*) c FROM favorites WHERE tg_id=?', user.id);
    const first = await one(env, 'SELECT created_at FROM users WHERE tg_id=?', user.id);
    return json({ id: user.id, name, username: user.username || null, photo: user.photo_url || null, phone: p?.phone || '', notify: p ? !!p.notify : true,
      total: st.total, done: st.done, upcoming: st.upcoming, favs: fv.c, since: first?.created_at?.slice(0, 10) || null });
  }
  if (m === 'POST' && path === '/api/profile/delete') {
    if (!body.confirm) return fail('Tasdiqlang');
    for (const k of await q(env, "SELECT * FROM bookings WHERE client_id=? AND status IN ('pending','confirmed')", user.id)) {
      await run(env, "UPDATE bookings SET status='cancelled' WHERE id=?", k.id);
      const bb = await barber(env, { id: k.barber_id }); if (bb) await say(env, bb.tg_id, `❌ Mijoz bronni bekor qildi (#${k.id}) — hisobini o'chirdi\\n${fmt(k)}`);
    }
    const mine = await barber(env, { tg_id: user.id });
    if (mine) {
      for (const k of await q(env, "SELECT * FROM bookings WHERE barber_id=? AND status IN ('pending','confirmed')", mine.id)) {
        await run(env, "UPDATE bookings SET status='cancelled' WHERE id=?", k.id);
        const pf = await one(env, 'SELECT notify FROM profiles WHERE tg_id=?', k.client_id);
    if (k.client_id > 0 && (!pf || pf.notify)) await say(env, k.client_id, `❌ Afsuski, ${esc(mine.name)} hisobini o'chirdi, bron bekor qilindi (${fmt(k)}).`);
      }
      for (const t of ['services', 'gallery', 'photos', 'days_off', 'promos']) await run(env, `DELETE FROM ${t} WHERE barber_id=?`, mine.id);
      await run(env, 'DELETE FROM favorites WHERE barber_id=?', mine.id); await run(env, 'DELETE FROM barbers WHERE id=?', mine.id);
    }
    await run(env, "UPDATE bookings SET client_name='O''chirilgan', client_phone='-' WHERE client_id=?", user.id);
    await run(env, "UPDATE reviews SET client_name='O''chirilgan' WHERE client_id=?", user.id);
    for (const t of ['favorites', 'profiles', 'nudges', 'ai_chat', 'ai_ctx', 'admins']) await run(env, `DELETE FROM ${t} WHERE tg_id=?`, user.id);
    await run(env, 'DELETE FROM users WHERE tg_id=?', user.id);
    return json({ ok: true });
  }

  if (m === 'POST' && (g = path.match(/^\/api\/bookings\/(\d+)\/reschedule$/))) {
    const k = await one(env, 'SELECT * FROM bookings WHERE id=? AND client_id=?', +g[1], user.id);
    if (!k || !['pending', 'confirmed'].includes(k.status)) return fail('Bron topilmadi', 404);
    const b = await barber(env, { id: k.barber_id });
    if (!/^\d{4}-\d{2}-\d{2}$/.test(body.date || '') || !/^\d{2}:\d{2}$/.test(body.time || '')) return fail("Sana yoki vaqt noto'g'ri");
    if (!(await freeSlots(env, b, body.date, k.minutes, k.id)).includes(body.time)) return fail("Bu vaqt band, boshqasini tanlang", 409);
    const start = toMin(body.time);
    const r = await run(env, `UPDATE bookings SET date=?, start=?, status='pending', reminded=0 WHERE id=? AND NOT EXISTS (SELECT 1 FROM bookings WHERE barber_id=? AND id!=? AND date=? AND status IN ('pending','confirmed') AND start < ? AND start+minutes > ?)`,
      body.date, start, k.id, b.id, k.id, body.date, start + k.minutes, start);
    if (!r.meta.changes) return fail("Bu vaqt band bo'lib qoldi", 409);
    const nk = await one(env, 'SELECT * FROM bookings WHERE id=?', k.id);
    await say(env, b.tg_id, `🔄 <b>Bron ko'chirildi #${k.id}</b>\n\n👤 ${esc(k.client_name)} · 📞 ${esc(k.client_phone)}\n✂️ ${esc(k.services)}\n❌ Eski: ${fmt(k)}\n🕐 Yangi: ${fmt(nk)}`,
      ikb([[{ text: '✅ Tasdiqlash', callback_data: `bk:confirmed:${k.id}` }, { text: '❌ Rad etish', callback_data: `bk:cancelled:${k.id}` }]]));
    await say(env, k.client_id, `🔄 Bron yangi vaqtga ko'chirildi: <b>${fmt(nk)}</b>. Barber qayta tasdiqlashi bilan xabar beramiz.`);
    await freed(env, b.id, k.date, url.origin);
    return json({ ok: true });
  }
  if (m === 'POST' && path === '/api/waitlist') {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(body.date || '')) return fail("Sana noto'g'ri");
    await run(env, 'INSERT OR IGNORE INTO waitlist(tg_id,barber_id,date) VALUES(?,?,?)', user.id, +body.barber, body.date);
    return json({ ok: true });
  }
  if (m === 'POST' && path === '/api/report') {
    const reason = clean(body.reason, 300); if (reason.length < 3) return fail('Sababini yozing');
    const b = await barber(env, { id: +body.barber }); if (!b) return fail('Topilmadi', 404);
    await run(env, 'INSERT INTO reports(barber_id,tg_id,reason) VALUES(?,?,?)', b.id, user.id, reason);
    for (const a of await q(env, 'SELECT tg_id FROM admins')) await say(env, a.tg_id, `🚩 <b>Shikoyat</b>\n💈 ${esc(b.name)} (#${b.id})\n👤 ${user.id}\n💬 ${esc(reason)}`);
    return json({ ok: true });
  }
  if (m === 'GET' && path === '/api/barber/reviews') {
    const b = await barber(env, { tg_id: user.id }); if (!b) return fail('Barber emas', 403);
    return json(await q(env, 'SELECT r.id,r.client_name,r.rating,r.text,r.created_at,(SELECT text FROM review_replies WHERE review_id=r.id) reply FROM reviews r WHERE r.barber_id=? ORDER BY r.id DESC LIMIT 50', b.id));
  }
  if (m === 'POST' && path === '/api/barber/reply') {
    const b = await barber(env, { tg_id: user.id }); const rv = await one(env, 'SELECT * FROM reviews WHERE id=?', +body.review);
    if (!b || !rv || rv.barber_id !== b.id) return fail('Topilmadi', 404);
    const text = clean(body.text, 300); if (!text) return fail('Javob yozing');
    await run(env, 'INSERT OR REPLACE INTO review_replies(review_id,text) VALUES(?,?)', rv.id, text);
    await say(env, rv.client_id, `💬 <b>${esc(b.name)}</b> sharhingizga javob berdi:\n\n«${esc(text)}»`);
    return json({ ok: true });
  }
  if (m === 'POST' && path === '/api/barber/announce') {
    const b = await barber(env, { tg_id: user.id }); if (!b) return fail('Barber emas', 403);
    const text = clean(body.text, 200); if (text.length < 3) return fail("Matn yozing");
    const day = nowT().date;
    if (await one(env, 'SELECT 1 x FROM announces WHERE barber_id=? AND day=?', b.id, day)) return fail("Bugun e'lon allaqachon yuborilgan (kuniga 1 marta)", 429);
    await run(env, 'INSERT INTO announces(barber_id,day) VALUES(?,?)', b.id, day);
    const to = await q(env, 'SELECT f.tg_id FROM favorites f LEFT JOIN profiles p ON p.tg_id=f.tg_id WHERE f.barber_id=? AND (p.notify IS NULL OR p.notify=1)', b.id);
    for (const r of to) await say(env, r.tg_id, `📣 <b>${esc(b.name)}</b>\n${esc(text)}`, ikb([[{ text: '📅 Bron qilish', web_app: wa(url.origin, `?barber=${b.id}`) }]]));
    return json({ sent: to.length });
  }
  if (path === '/api/favorites') {
    if (m === 'GET') return json((await q(env, 'SELECT barber_id FROM favorites WHERE tg_id=?', user.id)).map(r => r.barber_id));
    const id = +body.barber;
    const ex = await one(env, 'SELECT 1 x FROM favorites WHERE tg_id=? AND barber_id=?', user.id, id);
    if (ex) await run(env, 'DELETE FROM favorites WHERE tg_id=? AND barber_id=?', user.id, id);
    else await run(env, 'INSERT INTO favorites(tg_id,barber_id) VALUES(?,?)', user.id, id);
    return json({ fav: !ex });
  }
  if (m === 'POST' && path === '/api/barber/gallery') {
    const b = await barber(env, { tg_id: user.id }); if (!b) return fail("Avval ro'yxatdan o'ting");
    if (body.delete) { await run(env, 'DELETE FROM gallery WHERE id=? AND barber_id=?', +body.delete, b.id); return json({ ok: true }); }
    const mm = /^data:image\/jpeg;base64,(.+)$/.exec(body.image || ''); if (!mm || mm[1].length > 900_000) return fail("Rasm noto'g'ri yoki katta");
    if ((await one(env, 'SELECT COUNT(*) c FROM gallery WHERE barber_id=?', b.id)).c >= 8) return fail("Ko'pi bilan 8 ta rasm");
    const id = (await run(env, 'INSERT INTO gallery(barber_id,data) VALUES(?,?)', b.id, mm[1])).meta.last_row_id;
    return json({ url: `/gal/${id}`, id });
  }
  if (path === '/api/barber/daysoff') {
    const b = await barber(env, { tg_id: user.id }); if (!b) return fail('Barber emas', 403);
    if (m === 'GET') return json((await q(env, 'SELECT date FROM days_off WHERE barber_id=? AND date>=? ORDER BY date', b.id, nowT().date)).map(r => r.date));
    if (!/^\d{4}-\d{2}-\d{2}$/.test(body.date || '')) return fail("Sana noto'g'ri");
    if (body.off) {
      const clash = await one(env, "SELECT COUNT(*) c FROM bookings WHERE barber_id=? AND date=? AND status IN ('pending','confirmed')", b.id, body.date);
      if (clash.c) return fail(`Bu kunda ${clash.c} ta faol bron bor. Avval ularni bekor qiling`, 409);
      await run(env, 'INSERT OR IGNORE INTO days_off(barber_id,date) VALUES(?,?)', b.id, body.date);
    } else await run(env, 'DELETE FROM days_off WHERE barber_id=? AND date=?', b.id, body.date);
    return json({ ok: true });
  }
  if (m === 'POST' && path === '/api/barber/manual') {
    const b = await barber(env, { tg_id: user.id }); if (!b) return fail('Barber emas', 403);
    const chosen = b.services.filter(s => (body.services || []).includes(s.id)); if (!chosen.length) return fail('Xizmatni tanlang');
    const minutes = chosen.reduce((a, s) => a + s.minutes, 0);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(body.date || '') || !/^\d{2}:\d{2}$/.test(body.time || '')) return fail("Sana yoki vaqt noto'g'ri");
    if (!(await freeSlots(env, b, body.date, minutes)).includes(body.time)) return fail('Bu vaqt band yoki ish vaqtidan tashqarida', 409);
    const start = toMin(body.time);
    const r = await run(env, `INSERT INTO bookings(barber_id,client_id,client_name,client_phone,services,total,minutes,date,start,note,status)
      SELECT ?,0,?,?,?,?,?,?,?,?,'confirmed' WHERE NOT EXISTS (SELECT 1 FROM bookings WHERE barber_id=? AND date=? AND status IN ('pending','confirmed') AND start < ? AND start+minutes > ?)`,
      b.id, clean(body.name, 60) || 'Mijoz', clean(body.phone, 20) || '-', chosen.map(s => s.name).join(', '), chosen.reduce((a, s) => a + s.price, 0), minutes, body.date, start, 'Qo\'lda qo\'shilgan', b.id, body.date, start + minutes, start);
    if (!r.meta.changes) return fail('Bu vaqt band bo\'lib qoldi', 409);
    return json({ id: r.meta.last_row_id });
  }
  if (m === 'GET' && path === '/api/barber/stats') {
    const b = await barber(env, { tg_id: user.id }); if (!b) return fail('Barber emas', 403);
    const from = new Date(Date.now() + 5 * 3600e3 - 90 * 86400e3).toISOString().slice(0, 10);
    const rows = await q(env, "SELECT client_id,services,start,total FROM bookings WHERE barber_id=? AND status='done' AND date>=?", b.id, from);
    const svc = {}, hrs = {}, cl = {}; let sum = 0;
    for (const r of rows) {
      sum += r.total; hrs[Math.floor(r.start / 60)] = (hrs[Math.floor(r.start / 60)] || 0) + 1;
      r.services.split(', ').forEach(x => svc[x] = (svc[x] || 0) + 1); if (r.client_id > 0) cl[r.client_id] = (cl[r.client_id] || 0) + 1;
    }
    const top = o => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, 3);
    const clients = Object.values(cl);
    const noshow = (await one(env, "SELECT COUNT(*) c FROM bookings WHERE barber_id=? AND status='noshow' AND date>=?", b.id, from)).c;
    return json({ total: rows.length, sum, avg: rows.length ? Math.round(sum / rows.length) : 0, services: top(svc), hours: top(hrs).map(([h, n]) => [`${p2(h)}:00`, n]),
      repeat_pct: clients.length ? Math.round(100 * clients.filter(n => n > 1).length / clients.length) : 0, noshow });
  }
  if (path === '/api/barber/promo') {
    const b = await barber(env, { tg_id: user.id });
    const pending = b ? await one(env, "SELECT id FROM promos WHERE barber_id=? AND status='pending'", b.id) : null;
    if (m === 'GET') return json({ plans: PLANS, pay: env.PAY_INFO || '', until: b?.promo_until, active: !!b?.promoted, pending: !!pending });
    const days = +body.days; if (!b || !PLANS[days]) return fail("Tarif noto'g'ri");
    const admins = await q(env, 'SELECT tg_id FROM admins'); if (!admins.length) return fail('Reklama hozircha mavjud emas');
    if (pending) return fail("Oldingi so'rovingiz ko'rib chiqilmoqda");
    const id = (await run(env, 'INSERT INTO promos(barber_id,days,price) VALUES(?,?,?)', b.id, days, PLANS[days])).meta.last_row_id;
    for (const a of admins) await say(env, a.tg_id, `📣 <b>Reklama so'rovi #${id}</b>\n💈 ${esc(b.name)} (${esc(b.shop || '')})\n📞 ${esc(b.phone)}\n⏱ ${days} kun · 💰 ${money(PLANS[days])} so'm\n\nTo'lov kelganini tekshirib, tasdiqlang.`,
      ikb([[{ text: "✅ To'lov keldi — yoqish", callback_data: `pr:ok:${id}` }, { text: '❌ Rad', callback_data: `pr:no:${id}` }]]));
    await say(env, b.tg_id, `📣 Reklama so'rovi yuborildi: <b>${days} kun — ${money(PLANS[days])} so'm</b>\n\n💳 ${esc(env.PAY_INFO || "Rekvizitlar admin tomonidan yuboriladi")}\n\nTo'lovdan so'ng admin TOP'ni yoqadi, sizga xabar keladi.`);
    return json({ id });
  }
  return fail('Topilmadi', 404);
}

/* ---------- bot ---------- */
const wa = (origin, path = '') => ({ url: `${origin}/${path}` });
const mainKb = o => ({ resize_keyboard: true, keyboard: [
  [{ text: '💈 Barber topish', web_app: wa(o) }],
  [{ text: '📍 Yaqin barberlar', request_location: true }, { text: '📅 Bronlarim' }],
  [{ text: '✨ AI Stilist' }, { text: '👤 Profilim', web_app: wa(o, '?tab=profile') }],
  [{ text: "✂️ Barber sifatida qo'shilish", web_app: wa(o, '?tab=profile') }]] });

async function myBookings(env, chat, o) {
  const rows = await q(env, "SELECT k.*, b.name bn FROM bookings k JOIN barbers b ON b.id=k.barber_id WHERE client_id=? AND status IN ('pending','confirmed') AND date>=? ORDER BY date,start", chat, nowT().date);
  if (!rows.length) return say(env, chat, "Faol bronlaringiz yo'q.", ikb([[{ text: '💈 Barber topish', web_app: wa(o) }]]));
  return say(env, chat, '📅 <b>Faol bronlaringiz:</b>\n\n' + rows.map(k => `#${k.id} · ${ST[k.status]}\n💈 ${esc(k.bn)}\n🕐 ${fmt(k)}\n✂️ ${esc(k.services)} · ${money(k.total)} so'm`).join('\n\n'),
    ikb(rows.map(k => [{ text: `❌ #${k.id} ni bekor qilish`, callback_data: `cl:${k.id}` }])));
}

async function onMessage(env, m, o) {
  const chat = m.chat.id, text = m.text || '';
  if (m.from) await run(env, 'INSERT OR IGNORE INTO users(tg_id,name,username) VALUES(?,?,?)', m.from.id, m.from.first_name || '', m.from.username || null);
  const sp = text.match(/^\/start b(\d+)/);
  if (sp) {
    const b = await barber(env, { id: +sp[1] });
    if (b && b.active) return say(env, chat, `💈 <b>${esc(b.name)}</b>${b.shop ? ' — ' + esc(b.shop) : ''}\n⭐ ${b.rating || '—'} · ${esc(b.address || '')}\n\nBron qilish uchun tugmani bosing 👇`, ikb([[{ text: '📅 Bron qilish', web_app: wa(o, `?barber=${b.id}`) }]]));
  }
  if (m.photo) return aiPhoto(env, m, o);
  if (text === '✨ AI Stilist' || text.startsWith('/ai') || text === '/start ai') return say(env, chat, AI_INTRO);
  if (text === '🧹 Yangi suhbat') { await run(env, 'DELETE FROM ai_chat WHERE tg_id=?', chat); await run(env, 'DELETE FROM ai_ctx WHERE tg_id=?', chat); return say(env, chat, '🧹 Suhbat tozalandi.'); }
  if (text.startsWith('/start')) return say(env, chat, "💈 <b>Barber Book</b>ga xush kelibsiz!\n\n• Eng yaqin barberlarni toping\n• Xizmat va vaqtni tanlab, bir daqiqada bron qiling\n• Bron haqida eslatma oling\n\n<i>Barbermisiz? «Barber sifatida qo'shilish» tugmasi orqali ro'yxatdan o'ting va mijozlar oling.</i>", mainKb(o));
  if (m.location) {
    const rows = await barbers(env, m.location.latitude, m.location.longitude);
    if (!rows.length) return say(env, chat, 'Hozircha barberlar topilmadi.');
    const top = rows.slice(0, 5);
    return say(env, chat, '📍 <b>Sizga eng yaqin barberlar:</b>\n\n' + top.map((b, i) => `${i + 1}. ${b.open_now ? '🟢' : '⚪️'} <b>${esc(b.name)}</b> — ${esc(b.shop || '')}\n   ⭐ ${b.rating || '—'} · ${b.distance < 1 ? Math.round(b.distance * 1000) + ' m' : b.distance.toFixed(1) + ' km'} · ${money(b.price_from || 0)} so'mdan`).join('\n'),
      ikb(top.map((b, i) => [{ text: `${i + 1}. ${b.name} — bron qilish`, web_app: wa(o, `?barber=${b.id}&lat=${m.location.latitude}&lng=${m.location.longitude}`) }])));
  }
  if (text === '📅 Bronlarim' || text.startsWith('/bronlarim')) return myBookings(env, chat, o);
  if (text.startsWith('/admin')) {
    const code = text.split(' ')[1];
    if (code && env.ADMIN_CODE && code === env.ADMIN_CODE) { await run(env, 'INSERT OR IGNORE INTO admins(tg_id) VALUES(?)', m.from.id); return say(env, chat, '✅ Siz admin bo\'ldingiz. Reklama so\'rovlari sizga keladi.'); }
    if (!await one(env, 'SELECT 1 x FROM admins WHERE tg_id=?', m.from.id)) return;
    const vm = text.match(/^\/admin verify (\d+)/);
    if (vm) { await run(env, 'INSERT OR IGNORE INTO verified(barber_id) VALUES(?)', +vm[1]); return say(env, chat, `✔️ Barber #${vm[1]} tasdiqlandi.`); }
    if (text.includes('demo_off')) { await run(env, 'DELETE FROM services WHERE barber_id IN (SELECT id FROM barbers WHERE tg_id<0)'); await run(env, 'DELETE FROM barbers WHERE tg_id<0'); return say(env, chat, "🧹 Demo barberlar o'chirildi."); }
    const s = await one(env, "SELECT (SELECT COUNT(*) FROM users) u,(SELECT COUNT(*) FROM barbers) b,(SELECT COUNT(*) FROM bookings) k,(SELECT COUNT(*) FROM bookings WHERE status='done') d");
    return say(env, chat, `📊 Foydalanuvchilar: ${s.u}\n💈 Barberlar: ${s.b}\n📅 Bronlar: ${s.k}\n✔️ Bajarilgan: ${s.d}`);
  }
  if (text && !text.startsWith('/') && !MENU.has(text)) return aiText(env, m);
}

async function onCallback(env, c) {
  const [kind, a, id] = c.data.split(':'), uid = c.from.id, ack = (text, alert) => tg(env, 'answerCallbackQuery', { callback_query_id: c.id, text, show_alert: !!alert });
  const finish = label => tg(env, 'editMessageText', { chat_id: c.message.chat.id, message_id: c.message.message_id, text: `${c.message.text}\n\n${label}` });
  if (kind === 'cl') {
    const k = await one(env, 'SELECT * FROM bookings WHERE id=? AND client_id=?', +a, uid);
    if (!k || !['pending', 'confirmed'].includes(k.status)) return ack('Bron topilmadi', true);
    await run(env, "UPDATE bookings SET status='cancelled' WHERE id=?", k.id);
    const b = await barber(env, { id: k.barber_id }); if (b) await say(env, b.tg_id, `❌ Mijoz bronni bekor qildi (#${k.id})\n👤 ${esc(k.client_name)} · ${fmt(k)}`);
    await freed(env, k.barber_id, k.date); await finish('❌ Bekor qilindi'); return ack();
  }
  if (kind === 'bk') {
    const b = await barber(env, { tg_id: uid }), k = await one(env, 'SELECT * FROM bookings WHERE id=?', +id);
    if (!b || !k || k.barber_id !== b.id) return ack("Ruxsat yo'q", true);
    if (k.status !== 'pending') return ack(`Allaqachon: ${ST[k.status]}`, true);
    await run(env, 'UPDATE bookings SET status=? WHERE id=?', a, k.id); k.status = a;
    await notifyStatus(env, b, k); if (a === 'cancelled') await freed(env, b.id, k.date); await finish(ST[a]); return ack('Bajarildi');
  }
  if (kind === 'pr') {
    if (!await one(env, 'SELECT 1 x FROM admins WHERE tg_id=?', uid)) return ack("Ruxsat yo'q", true);
    const p = await one(env, 'SELECT * FROM promos WHERE id=?', +id);
    if (!p || p.status !== 'pending') return ack("Allaqachon ko'rib chiqilgan", true);
    const b = await barber(env, { id: p.barber_id });
    if (a === 'ok') {
      const t = nowT(); const base = b.promo_until && b.promo_until > t.str ? new Date(b.promo_until.replace(' ', 'T') + ':00Z') : new Date(Date.now() + 5 * 3600e3);
      const until = new Date(base.getTime() + p.days * 86400e3).toISOString().slice(0, 16).replace('T', ' ');
      await run(env, 'UPDATE barbers SET promo_until=? WHERE id=?', until, b.id); await run(env, "UPDATE promos SET status='paid' WHERE id=?", p.id);
      await say(env, b.tg_id, `🚀 <b>TOP yoqildi!</b> Profilingiz ${until} gacha eng yuqorida ko'rsatiladi.`); await finish('✅ Yoqildi');
    } else {
      await run(env, "UPDATE promos SET status='rejected' WHERE id=?", p.id);
      await say(env, b.tg_id, "❌ Reklama so'rovi rad etildi. Savol bo'lsa admin bilan bog'laning."); await finish('❌ Rad etildi');
    }
    return ack();
  }
}

async function digest(env, o) {
  const t = nowT(); if (t.min !== 480) return; // har kuni 08:00
  const rows = await q(env, "SELECT b.tg_id, b.name, COUNT(*) n, MIN(k.start) first FROM bookings k JOIN barbers b ON b.id=k.barber_id WHERE k.date=? AND k.status IN ('pending','confirmed') AND b.tg_id>0 GROUP BY b.id", t.date);
  for (const r of rows) await say(env, r.tg_id, `☀️ Xayrli tong, <b>${esc(r.name)}</b>!\nBugun <b>${r.n} ta</b> bron bor, birinchisi ${hm(r.first)} da.`, ikb([[{ text: '📋 Panelni ochish', web_app: wa(o, '?tab=profile') }]]));
}

async function nudges(env, o) {
  const t = nowT(); if (t.min !== 600) return; // har kuni 10:00 (Toshkent)
  const d = n => new Date(Date.now() + 5 * 3600e3 - n * 86400e3).toISOString().slice(0, 10);
  const rows = await q(env, `SELECT k.client_id, k.barber_id, MAX(k.date) last, b.name bn FROM bookings k JOIN barbers b ON b.id=k.barber_id
    WHERE k.status='done' AND k.client_id>0 GROUP BY k.client_id HAVING last<=? AND last>=?`, d(21), d(35));
  for (const r of rows) {
    const n = await one(env, 'SELECT last FROM nudges WHERE tg_id=?', r.client_id); if (n && n.last > d(30)) continue;
    const pf = await one(env, 'SELECT notify FROM profiles WHERE tg_id=?', r.client_id); if (pf && !pf.notify) continue;
    await run(env, 'INSERT OR REPLACE INTO nudges(tg_id,last) VALUES(?,?)', r.client_id, t.date);
    await say(env, r.client_id, `💈 Oxirgi marta ${r.last} da <b>${esc(r.bn)}</b> huzurida bo'ldingiz. Yangilanish vaqti keldimi? 😉`, ikb([[{ text: '📅 Qayta yozilish', web_app: wa(o, `?barber=${r.barber_id}`) }]]));
  }
}

async function reminders(env) {
  const t = nowT();
  const rows = await q(env, "SELECT k.*, b.name bn, b.address ba, b.phone bp, b.lat, b.lng FROM bookings k JOIN barbers b ON b.id=k.barber_id WHERE k.status='confirmed' AND k.reminded=0 AND k.date=? AND k.start>? AND k.start<=?", t.date, t.min, t.min + 60);
  for (const k of rows) {
    await run(env, 'UPDATE bookings SET reminded=1 WHERE id=?', k.id);
    if (k.client_id > 0) await say(env, k.client_id, `⏰ <b>Eslatma:</b> ${hm(k.start)} da ${esc(k.bn)} huzurida bron!\n📍 ${esc(k.ba || '')}\n📞 ${esc(k.bp)}\n🗺 https://maps.google.com/?q=${k.lat},${k.lng}`);
  }
}


/* ---------- Xarita plitkalari proksisi (foydalanuvchi tarmog'i tashqi plitka serverlarga yetmasa ham ishlaydi) ---------- */
const TILE_UP = {
  voyager: (z, x, y) => `https://${'abc'[(x + y) % 3]}.basemaps.cartocdn.com/rastr/voyager/${z}/${x}/${y}.png`,
  dark: (z, x, y) => `https://${'abc'[(x + y) % 3]}.basemaps.cartocdn.com/dark_all/${z}/${x}/${y}.png`,
  osm: (z, x, y) => `https://tile.openstreetmap.org/${z}/${x}/${y}.png`,
  sat: (z, x, y) => `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${x}`,
};
async function tileRoute(req, url, ctx) {
  const m = url.pathname.match(/^\/tiles\/(voyager|dark|osm|sat)\/(\d+)\/(\d+)\/(\d+)$/);
  if (!m) return new Response('yo\'q', { status: 404 });
  const [style, z, x, y] = [m[1], +m[2], +m[3], +m[4]], n = 2 ** z;
  if (z > 19 || x >= n || y >= n) return new Response('yo\'q', { status: 404 });
  if (z >= 7) { // ochiq proksi bo'lib qolmasligi uchun: faqat O'rta Osiyo hududi
    const lng = (x + 0.5) / n * 360 - 180, lat = Math.atan(Math.sinh(Math.PI * (1 - 2 * (y + 0.5) / n))) * 180 / Math.PI;
    if (lat < 34 || lat > 48 || lng < 52 || lng > 78) return new Response('yo\'q', { status: 404 });
  }
  const cache = caches.default, key = new Request(url.origin + url.pathname);
  const hit = await cache.match(key); if (hit) return hit;
  const order = style === 'sat' ? ['sat'] : [style, style === 'osm' ? 'voyager' : 'osm'];
  for (const st of order) {
    try {
      const r = await fetch(TILE_UP[st](z, x, y), { headers: { 'User-Agent': 'BarberBook/1.0 (Telegram Mini App)', Accept: 'image/png,image/jpeg,*/*' }, cf: { cacheTtl: 604800, cacheEverything: true } });
      if (r.ok) {
        const res = new Response(r.body, { headers: { 'content-type': r.headers.get('content-type') || 'image/png', 'cache-control': 'public, max-age=604800', 'access-control-allow-origin': '*' } });
        ctx.waitUntil(cache.put(key, res.clone()));
        return res;
      }
    } catch { /* keyingisini sinaymiz */ }
  }
  return new Response('plitka yo\'q', { status: 404 });
}

/* ---------- kirish nuqtasi ---------- */
export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    try {
      if (url.pathname.startsWith('/tiles/')) return await tileRoute(req, url, ctx);
      if (url.pathname.startsWith('/api/')) return await api(req, env, url);
      if (url.pathname.startsWith('/gal/')) {
        const r = await one(env, 'SELECT data FROM gallery WHERE id=?', +url.pathname.slice(5));
        if (!r) return new Response('yo\'q', { status: 404 });
        return new Response(Uint8Array.from(atob(r.data), c => c.charCodeAt(0)), { headers: { 'content-type': 'image/jpeg', 'cache-control': 'public, max-age=31536000, immutable' } });
      }
      if (url.pathname.startsWith('/img/')) {
        const r = await one(env, 'SELECT data FROM photos WHERE barber_id=?', +url.pathname.slice(5));
        if (!r) return new Response('yo\'q', { status: 404 });
        const bin = Uint8Array.from(atob(r.data), c => c.charCodeAt(0));
        return new Response(bin, { headers: { 'content-type': 'image/jpeg', 'cache-control': 'public, max-age=31536000, immutable' } });
      }
      if (url.pathname === `/tg/${env.WEBHOOK_SECRET}` && req.method === 'POST') {
        if (req.headers.get('X-Telegram-Bot-Api-Secret-Token') !== env.WEBHOOK_SECRET) return new Response('no', { status: 403 });
        const u = await req.json();
        ctx.waitUntil((u.callback_query ? onCallback(env, u.callback_query) : u.message ? onMessage(env, u.message, url.origin) : Promise.resolve()).catch(e => console.log('bot error', e)));
        return new Response('ok');
      }
    } catch (e) { console.log('error', e); return fail('Server xatosi', 500); }
    return env.ASSETS.fetch(req);
  },
  async scheduled(_e, env, ctx) { ctx.waitUntil(reminders(env)); ctx.waitUntil(digest(env, env.PUBLIC_URL || ORIGIN)); ctx.waitUntil(nudges(env, env.PUBLIC_URL || 'https://barber-book.uchrashuvlar-mini-app.workers.dev')); },
};
