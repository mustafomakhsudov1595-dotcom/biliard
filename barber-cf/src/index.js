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
async function api(req, env, url, ctx) {
  const user = await verify(env, req.headers.get('X-Init-Data') || '');
  if (!user) return fail('Telegram orqali oching', 401);
  if (url.pathname === '/api/roads' || url.pathname === '/api/tilecheck') { // xarita backend (E): DB yozuvisiz, auth'dan keyin
    if (req.method !== 'GET') return fail("Usul noto'g'ri", 405);
    return url.pathname === '/api/roads' ? roadsRoute(env, url, ctx, user) : tilecheckRoute(env);
  }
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


/* ======================================================================================================
   XARITA BACKEND (E): plitka proksisi (/tiles/**), vektor yo'llar (/api/roads), diagnostika (/api/tilecheck)
   Holat (NET) — faqat oddiy ma'lumotlar (Map/satr), so'rovlar orasida bo'lishilishi xavfsiz; Cache API (caches.default) asosiy kesh.
   Eslatma: workers.dev domenida Cache API no-op bo'lishi mumkin — shuning uchun yo'l bo'laklari uchun izolyat xotira keshi ham bor.
   ====================================================================================================== */
const UA_TILE = 'BarberBook/1.0 (Telegram Mini App)';
const UA_OVP = 'BarberBook/1.0';
const NET = { brk: new Map(), neg: new Map(), cells: new Map(), rl: new Map(), lastOk: {}, tc: null };

// Timeout bilan fetch: taymer javob TANASI o'qilgunicha ham amal qiladi. kind: 'buf' | 'text' | 'none'
async function fetchRead(url, init, ms, kind) {
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), ms);
  try {
    const r = await fetch(url, { ...init, signal: ctl.signal });
    const out = { status: r.status, ok: r.ok, headers: r.headers };
    if (kind === 'buf' && r.ok) out.buf = await r.arrayBuffer();
    else if (kind === 'text' && r.ok) out.text = await r.text();
    else if (r.body) await r.body.cancel().catch(() => {});
    return out;
  } finally { clearTimeout(t); }
}
// Provayder "avtomat o'chirgich": ketma-ket 4 xato -> 20 soniya o'tkazib yuboriladi (o'lik server urib qo'yilmasin); keyin bitta sinov
const brkOpen = id => { const b = NET.brk.get(id); return !!b && b.n >= 4 && Date.now() < b.until; };
const brkFail = id => { const b = NET.brk.get(id) || { n: 0, until: 0 }; b.n++; if (b.n >= 4) b.until = Date.now() + 20000; NET.brk.set(id, b); };
const brkOk = id => NET.brk.delete(id);
const memCap = (map, max) => { while (map.size > max) map.delete(map.keys().next().value); };
const cacheKey = (url, path) => new Request(`${url.origin}/__cache/${path}`);

/* ---------- Plitkalar ---------- */
// Har bir uslub uchun nomzod manbalar. `own` — shu uslubning o'zi (zaxira subdomen/yo'l bilan), `alt` — boshqa uslub (oxirgi chora).
// cv1 — CARTO hujjatlashtirilgan yo'l (rastertiles), cv2 — eski yo'l (rastr) boshqa subdomenda: qaysi biri ishlasa, o'shani eslab qolamiz.
const TILE_SRC = {
  cv1: (z, x, y) => `https://${'abc'[(x + y) % 3]}.basemaps.cartocdn.com/rastertiles/voyager/${z}/${x}/${y}.png`,
  cv2: (z, x, y) => `https://${'abc'[(x + y + 1) % 3]}.basemaps.cartocdn.com/rastr/voyager/${z}/${x}/${y}.png`,
  cd1: (z, x, y) => `https://${'abc'[(x + y) % 3]}.basemaps.cartocdn.com/dark_all/${z}/${x}/${y}.png`,
  cd2: (z, x, y) => `https://${'abc'[(x + y + 1) % 3]}.basemaps.cartocdn.com/dark_all/${z}/${x}/${y}.png`,
  osm: (z, x, y) => `https://tile.openstreetmap.org/${z}/${x}/${y}.png`,
  cl1: (z, x, y) => `https://${'abc'[(x + y) % 3]}.basemaps.cartocdn.com/light_all/${z}/${x}/${y}.png`,
  est: (z, x, y) => `https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/${z}/${y}/${x}`,
  esri1: (z, x, y) => `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${x}`,
  esri2: (z, x, y) => `https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${x}`,
};
const TILE_CHAIN = {
  voyager: { own: ['cv1', 'cv2'], alt: ['cl1', 'osm', 'est'] },
  dark: { own: ['cd1', 'cd2'], alt: ['osm', 'est'] },
  osm: { own: ['osm'], alt: ['cv1', 'cl1', 'est'] },
  sat: { own: ['esri1', 'esri2'], alt: [] },
};
// env.TILE_STUB (faqat lokal test): har bir manba id si uchun `${TILE_STUB}/${id}/z/x/y`
const tileUrl = (env, id, z, x, y) => env.TILE_STUB ? `${env.TILE_STUB}/${id}/${z}/${x}/${y}` : TILE_SRC[id](z, x, y);
const tileOrder = style => {
  const c = TILE_CHAIN[style], last = NET.lastOk[style], own = c.own.slice();
  if (last && own.includes(last) && own[0] !== last) own.unshift(...own.splice(own.indexOf(last), 1));
  return { own, ids: [...own, ...c.alt] };
};
// Magic-bayt bo'yicha haqiqiy rasm turini aniqlash (provayder noto'g'ri content-type yoki HTML xato sahifa bersa ham to'g'ri bo'ladi)
function sniffImg(b) {
  const u = new Uint8Array(b, 0, Math.min(12, b.byteLength));
  if (u[0] === 0x89 && u[1] === 0x50 && u[2] === 0x4e && u[3] === 0x47) return 'image/png';
  if (u[0] === 0xff && u[1] === 0xd8 && u[2] === 0xff) return 'image/jpeg';
  if (u[0] === 0x52 && u[1] === 0x49 && u[2] === 0x46 && u[3] === 0x46 && u[8] === 0x57 && u[9] === 0x45 && u[10] === 0x42 && u[11] === 0x50) return 'image/webp';
  return null;
}
const TILE_CORS = { 'access-control-allow-origin': '*', 'cross-origin-resource-policy': 'cross-origin', 'timing-allow-origin': '*', 'x-content-type-options': 'nosniff' };
const tileFail = (status, msg, extra = {}) => new Response(msg, { status, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store', ...TILE_CORS, ...extra } });

// Yuqoridagi manbalarni ketma-ket sinaydi (429/5xx/timeout/rasm emas -> keyingisi). Natija: {buf,ct,src,fallback} yoki {fail:404|502}
async function fetchTileUp(env, style, z, x, y) {
  const t0 = Date.now(), { own, ids } = tileOrder(style);
  let saw404 = false, sawErr = false;
  for (const id of ids) {
    if (Date.now() - t0 > 12000) { sawErr = true; break; }       // umumiy muddat
    if (brkOpen(id)) { sawErr = true; continue; }
    try {
      const r = await fetchRead(tileUrl(env, id, z, x, y), {
        headers: { 'User-Agent': UA_TILE, Accept: 'image/png,image/jpeg,image/webp,image/*;q=0.8' },
        // Cloudflare CDN keshi: faqat muvaffaqiyatli javob 7 kun; 404 qisqa (60s); 429/5xx hech qachon (-1: xato javob kesh zaharlanmasin)
        cf: { cacheEverything: true, cacheTtlByStatus: { '200-299': 604800, 404: 60, '400-403': -1, '405-599': -1 } },
      }, 5000, 'buf');
      if (r.ok) {
        const ct = r.buf.byteLength > 16 && r.buf.byteLength < 2e6 ? sniffImg(r.buf) : null;
        if (ct) { brkOk(id); if (own.includes(id)) NET.lastOk[style] = id; return { buf: r.buf, ct, src: id, fallback: !own.includes(id) }; }
        brkFail(id); sawErr = true;                                // 200, lekin rasm emas (HTML/bo'sh)
      } else if (r.status === 404) saw404 = true;
      else { brkFail(id); sawErr = true; }                         // 429, 5xx, boshqa
    } catch { brkFail(id); sawErr = true; }                        // timeout / tarmoq xatosi
  }
  return { fail: saw404 && !sawErr ? 404 : 502 };
}

async function tileRoute(req, url, ctx, env) {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...TILE_CORS, 'access-control-allow-methods': 'GET, HEAD, OPTIONS', 'access-control-max-age': '86400' } });
  if (req.method !== 'GET' && req.method !== 'HEAD') return tileFail(405, 'usul noto\'g\'ri', { allow: 'GET, HEAD, OPTIONS' });
  const m = url.pathname.match(/^\/tiles\/(voyager|dark|osm|sat)\/(\d+)\/(\d+)\/(\d+)$/);
  if (!m) return tileFail(404, 'yo\'q', { 'cache-control': 'public, max-age=3600' });
  const [style, z, x, y] = [m[1], +m[2], +m[3], +m[4]], n = 2 ** z;
  if (z > 19 || x >= n || y >= n) return tileFail(404, 'yo\'q', { 'cache-control': 'public, max-age=3600' });
  if (z >= 7) { // ochiq proksi bo'lib qolmasligi uchun: faqat O'rta Osiyo hududi
    const lng = (x + 0.5) / n * 360 - 180, lat = Math.atan(Math.sinh(Math.PI * (1 - 2 * (y + 0.5) / n))) * 180 / Math.PI;
    if (lat < 34 || lat > 48 || lng < 52 || lng > 78) return tileFail(404, 'yo\'q', { 'cache-control': 'public, max-age=3600' });
  }
  const path = `${style}/${z}/${x}/${y}`; // kanonik (011 -> 11): kesh bo'linib ketmasin
  const cache = caches.default, key = new Request(`${url.origin}/tiles/${path}`), nkey = cacheKey(url, `tneg/${path}`);
  try {
    const hit = await cache.match(key);
    if (hit) return new Response(hit.body, { status: 200, headers: new Headers({ ...Object.fromEntries(hit.headers), ...TILE_CORS, 'x-tile-cache': 'HIT' }) });
  } catch { /* kesh ishlamasa ham davom etamiz */ }
  // qisqa manfiy kesh: o'lik provayder qayta-qayta urilmasin
  const ng = NET.neg.get(path);
  if (ng && ng.until > Date.now()) return tileFail(ng.status, 'plitka yo\'q', { 'retry-after': String(Math.ceil((ng.until - Date.now()) / 1000)), 'x-tile-cache': 'NEG' });
  try {
    const nh = await cache.match(nkey);
    if (nh) { const st = +nh.headers.get('x-neg-status') || 502; return tileFail(st, 'plitka yo\'q', { 'retry-after': '30', 'x-tile-cache': 'NEG' }); }
  } catch { /* */ }

  const got = await fetchTileUp(env, style, z, x, y);
  if (got.fail) {
    const ttl = got.fail === 404 ? 120 : 30;
    NET.neg.set(path, { status: got.fail, until: Date.now() + ttl * 1000 }); memCap(NET.neg, 2000);
    ctx.waitUntil(cache.put(nkey, new Response('x', { headers: { 'cache-control': `public, max-age=${ttl}`, 'x-neg-status': String(got.fail) } })).catch(() => {}));
    return tileFail(got.fail, 'plitka yo\'q', { 'retry-after': String(ttl), 'x-tile-src': 'none', 'x-tile-cache': 'MISS' });
  }
  // zaxira manbadan (masalan dark -> osm) olingan plitka qisqa saqlanadi: asosiy manba tiklanganda o'zi tuzaladi
  const ttl = got.fallback ? 600 : 604800;
  const head = { 'content-type': got.ct, 'cache-control': `public, max-age=${ttl}${got.fallback ? '' : ', stale-while-revalidate=86400'}`, 'x-tile-src': got.src, 'content-length': String(got.buf.byteLength) };
  ctx.waitUntil(cache.put(key, new Response(got.buf, { headers: head })).catch(() => {}));
  return new Response(got.buf, { status: 200, headers: { ...head, ...TILE_CORS, 'x-tile-cache': 'MISS' } });
}

/* ---------- /api/tilecheck: masofadan diagnostika ---------- */
const OVERPASS = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter', 'https://lz4.overpass-api.de/api/interpreter'];
const overpassUrls = env => env.OVERPASS_URL ? String(env.OVERPASS_URL).split(',').map(s => s.trim()).filter(Boolean) : OVERPASS;
const hostOf = u => { try { return new URL(u).host; } catch { return 'noma\'lum'; } };

async function tilecheckRoute(env) {
  if (NET.tc && Date.now() - NET.tc.at < 10000) return json(NET.tc.body); // 10s kesh: diagnostika upstreamni urib yubormasin
  const tz = 10, tn = 2 ** tz, tx = Math.floor((69.28 + 180) / 360 * tn);
  const ty = Math.floor((1 - Math.log(Math.tan(41.31 * Math.PI / 180) + 1 / Math.cos(41.31 * Math.PI / 180)) / Math.PI) / 2 * tn);
  const probe = async (fn) => {
    const t0 = Date.now();
    try { const r = await fn(); return { ok: r.ok, status: r.status, ms: Date.now() - t0, ...(r.extra || {}) }; }
    catch (e) { return { ok: false, status: 0, ms: Date.now() - t0, err: e && e.name === 'AbortError' ? 'timeout' : 'network' }; }
  };
  // uslubning o'z manbalarini ketma-ket sinaydi (route ham shunday ishlaydi): birinchi ishlagani ok. src — qaysi manba ishladi
  const tileProbe = style => probe(async () => {
    let last = { ok: false, status: 0 };
    for (const id of TILE_CHAIN[style].own) {
      try {
        const r = await fetchRead(tileUrl(env, id, tz, tx, ty), { headers: { 'User-Agent': UA_TILE, Accept: 'image/*' } }, 5000, 'none');
        const ok = r.ok && (/^image\//.test(r.headers.get('content-type') || '') || !!env.TILE_STUB);
        last = { ok, status: r.status, extra: { src: id } };
        if (ok) break;
      } catch (e) { last = { ok: false, status: 0, extra: { src: id, err: e && e.name === 'AbortError' ? 'timeout' : 'network' } }; }
    }
    return last;
  });
  const ovpProbe = () => probe(async () => {
    const tried = [];
    let last = { ok: false, status: 0 };
    for (const u of overpassUrls(env)) {
      const t0 = Date.now();
      try {
        const r = await fetchRead(u, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', 'user-agent': UA_OVP, accept: 'application/json' },
          body: 'data=' + encodeURIComponent('[out:json][timeout:5];node(41.3111,69.2797,41.3112,69.2798);out ids 1;') }, 5000, 'text');
        let ok = r.ok; if (ok) { try { ok = Array.isArray(JSON.parse(r.text).elements); } catch { ok = false; } }
        tried.push({ host: hostOf(u), ok, status: r.status, ms: Date.now() - t0 }); last = { ok, status: r.status };
        if (ok) break;
      } catch (e) { tried.push({ host: hostOf(u), ok: false, status: 0, ms: Date.now() - t0, err: e && e.name === 'AbortError' ? 'timeout' : 'network' }); last = { ok: false, status: 0 }; }
    }
    return { ...last, extra: { tried } };
  });
  const [voyager, dark, osm, sat, overpass] = await Promise.all([tileProbe('voyager'), tileProbe('dark'), tileProbe('osm'), tileProbe('sat'), ovpProbe()]);
  const body = { voyager, dark, osm, sat, overpass, at: new Date().toISOString() };
  NET.tc = { at: Date.now(), body };
  return json(body);
}

/* ---------- /api/roads: vektor yo'llar (Overpass -> soddalashtirilgan JSON) ---------- */
const REGION = { s: 34, w: 52, n: 48, e: 78 };   // O'rta Osiyo (ochiq proksi bo'lmasin)
const MAX_SPAN = 0.12, MIN_SPAN = 0.001, MAX_BYTES = 400000;
const ROAD_RANK = { motorway: 0, trunk: 1, primary: 2, secondary: 3, tertiary: 4, residential: 5, service: 6, path: 7 };
const ROAD_CLASS = {
  motorway: 'motorway', motorway_link: 'motorway', trunk: 'trunk', trunk_link: 'trunk', primary: 'primary', primary_link: 'primary',
  secondary: 'secondary', secondary_link: 'secondary', tertiary: 'tertiary', tertiary_link: 'tertiary',
  residential: 'residential', unclassified: 'residential', living_street: 'residential', road: 'residential', pedestrian: 'residential',
  service: 'service', path: 'path', footway: 'path', cycleway: 'path', steps: 'path', track: 'path', bridleway: 'path',
};
// sath (tier): zoom bo'yicha sinflar to'plami. rep — soddalashtirish uchun vakil zoom
const TIERS = [null, { maxRank: 2, parks: false, rep: 12 }, { maxRank: 4, parks: true, rep: 14 }, { maxRank: 6, parks: true, rep: 16 }, { maxRank: 7, parks: true, rep: 18 }];
const tierOfZoom = z => z <= 12 ? 1 : z <= 14 ? 2 : z <= 16 ? 3 : 4;
const STEPS = [500, 1000, 2000, 4000, 8000, 12000]; // to'r qadami (1e-5 daraja birligida): 0.005 ... 0.12
const U5 = v => Math.round(v * 1e5);
const r5 = v => Math.round(v * 1e5) / 1e5;
const degPerPx = z => 360 / (256 * 2 ** z);
const utf8len = s => { let n = s.length; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); if (c > 0x7f) n += c > 0x7ff ? 2 : 1; } return n; };
class HttpErr extends Error { constructor(status, msg, extra) { super(msg); this.status = status; this.extra = extra; } }
const errRes = (status, msg, headers = {}) => { const r = json({ error: msg }, status); for (const k in headers) r.headers.set(k, headers[k]); return r; };

// Douglas-Peucker (iterativ, tsiklsiz). Koordinatalar [lat,lng]; x ni cos(lat) ga ko'paytiramiz (taxminan metrik)
function dp(pts, tol) {
  const n = pts.length; if (n < 3) return pts;
  const k = Math.cos(pts[0][0] * Math.PI / 180), keep = new Uint8Array(n), t2 = tol * tol; keep[0] = keep[n - 1] = 1;
  const st = [[0, n - 1]];
  while (st.length) {
    const [a, b] = st.pop();
    const ax = pts[a][1] * k, ay = pts[a][0], dx = pts[b][1] * k - ax, dy = pts[b][0] - ay, l2 = dx * dx + dy * dy;
    let dm = 0, ix = -1;
    for (let i = a + 1; i < b; i++) {
      const px = pts[i][1] * k - ax, py = pts[i][0] - ay;
      let d2;
      if (l2 === 0) d2 = px * px + py * py;
      else { let t = (px * dx + py * dy) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t; const qx = px - t * dx, qy = py - t * dy; d2 = qx * qx + qy * qy; }
      if (d2 > dm) { dm = d2; ix = i; }
    }
    if (dm > t2) { keep[ix] = 1; st.push([a, ix], [ix, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}
// nuqtalar soni cheklovdan oshsa — tolerantlikni oshirib qayta soddalashtiramiz
function simplify(pts, tol, max) {
  let out = dp(pts, tol);
  for (let i = 0; out.length > max && i < 8; i++) out = dp(pts, tol *= 2);
  return out.map(p => [r5(p[0]), r5(p[1])]);
}
const same = (a, b) => a[0] === b[0] && a[1] === b[1];
const extent = pts => { let s = 90, w = 180, n = -90, e = -180; for (const p of pts) { if (p[0] < s) s = p[0]; if (p[0] > n) n = p[0]; if (p[1] < w) w = p[1]; if (p[1] > e) e = p[1]; } return [s, w, n, e]; };
// Multipolygon outer a'zolarini yopiq halqalarga yig'ish (chetki nuqtalar mos tushadi)
function stitch(ways) {
  const pool = ways.filter(w => w.length > 1).map(w => w.slice()), rings = [];
  while (pool.length) {
    let cur = pool.pop();
    for (let guard = 0; !same(cur[0], cur[cur.length - 1]) && pool.length && guard < 500; guard++) {
      const end = cur[cur.length - 1];
      let k = pool.findIndex(w => same(w[0], end));
      if (k >= 0) { cur = cur.concat(pool.splice(k, 1)[0].slice(1)); continue; }
      k = pool.findIndex(w => same(w[w.length - 1], end));
      if (k >= 0) { cur = cur.concat(pool.splice(k, 1)[0].reverse().slice(1)); continue; }
      break;
    }
    if (cur.length >= 4 && same(cur[0], cur[cur.length - 1])) rings.push(cur);
  }
  return rings;
}

// Bitta bo'lak (cell) uchun Overpass so'rovi: faqat shu sathdagi sinflar
function cellQuery(c) {
  const T = TIERS[c.t], bb = `(${c.s.toFixed(5)},${c.w.toFixed(5)},${c.n.toFixed(5)},${c.e.toFixed(5)})`;
  const hw = Object.keys(ROAD_CLASS).filter(k => ROAD_RANK[ROAD_CLASS[k]] <= T.maxRank).join('|');
  const q = [
    `way["highway"~"^(${hw})$"]["area"!="yes"]["service"!~"^(parking_aisle|driveway|drive-through)$"]["footway"!~"^(sidewalk|crossing)$"]${bb};`,
    `way["waterway"~"^(river|canal|riverbank)$"]${bb};`,
    `way["natural"="water"]${bb};`,
    `rel["natural"="water"]["type"="multipolygon"]${bb};`,
  ];
  if (T.parks) q.push(`way["leisure"="park"]${bb};`, `rel["leisure"="park"]["type"="multipolygon"]${bb};`);
  return `[out:json][timeout:20][maxsize:67108864];(${q.join('')});out geom;`;
}

// Overpass JSON -> ixcham bo'lak: {roads:[{i,c,n,p}], water:[{i,p}], parks:[{i,p}]}  (i — dedupe uchun, javobda yo'q)
function processCell(elements, c) {
  const T = TIERS[c.t], k = Math.cos((c.s + c.n) / 2 * Math.PI / 180), px = degPerPx(T.rep) * k;
  const roads = [], water = [], parks = [];
  const geo = g => (g || []).filter(Boolean).map(q => [q.lat, q.lon]);
  const nameOf = tg => clean(tg['name:uz'] || tg.name || '', 60);
  const poly = (pts, id, into) => {
    if (pts.length < 4 || !same(pts[0], pts[pts.length - 1])) return;
    const ex = extent(pts); if (Math.max(ex[2] - ex[0], (ex[3] - ex[1]) * k) < px * 5) return; // juda mayda
    const p = simplify(pts, px * 0.7, 1500); if (p.length >= 4) into.push({ i: id, p });
  };
  for (const el of elements) {
    const tg = el.tags || {};
    if (el.type === 'way' && el.geometry) {
      const pts = geo(el.geometry); if (pts.length < 2) continue;
      if (tg.highway) {
        const cl = ROAD_CLASS[tg.highway]; if (!cl || ROAD_RANK[cl] > T.maxRank) continue;
        const ex = extent(pts); if (Math.max(ex[2] - ex[0], (ex[3] - ex[1]) * k) < px * 1.5) continue;
        const p = simplify(pts, px * 0.7, 600); if (p.length >= 2) roads.push({ i: 'w' + el.id, c: cl, n: nameOf(tg), p });
      } else if (tg.waterway === 'river' || tg.waterway === 'canal') {
        const ex = extent(pts); if (Math.max(ex[2] - ex[0], (ex[3] - ex[1]) * k) < px * 3) continue;
        const p = simplify(pts, px * 0.7, 800); if (p.length >= 2) water.push({ i: 'w' + el.id, p });
      } else if (tg.waterway === 'riverbank' || tg.natural === 'water') poly(pts, 'w' + el.id, water);
      else if (tg.leisure === 'park' && T.parks) poly(pts, 'w' + el.id, parks);
    } else if (el.type === 'relation' && Array.isArray(el.members) && (tg.natural === 'water' || (tg.leisure === 'park' && T.parks))) {
      const outer = el.members.filter(m => m.type === 'way' && m.role !== 'inner' && m.geometry).slice(0, 300).map(m => geo(m.geometry));
      stitch(outer).forEach((ring, j) => poly(ring, `r${el.id}#${j}`, tg.natural === 'water' ? water : parks));
    }
  }
  return { v: 1, roads, water, parks };
}

// Overpass'ga ketma-ket murojaat: har biri ~8s; 429/5xx/timeout/runtime error -> keyingisi
async function overpass(env, ql) {
  const t0 = Date.now(), body = 'data=' + encodeURIComponent(ql);
  for (const u of overpassUrls(env)) {
    if (Date.now() - t0 > 24000) break;
    if (brkOpen(u)) continue;
    try {
      const r = await fetchRead(u, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', 'user-agent': UA_OVP, accept: 'application/json' }, body }, 8000, 'text');
      if (!r.ok) { if (r.status === 429 || r.status >= 500) brkFail(u); continue; }
      const j = JSON.parse(r.text);
      if (!Array.isArray(j.elements) || (j.remark && /runtime error|timed out|out of memory/i.test(j.remark))) { brkFail(u); continue; }
      brkOk(u); return j;
    } catch { brkFail(u); }
  }
  throw new HttpErr(502, "Yo'llar serveri hozircha javob bermadi, birozdan so'ng urinib ko'ring", { 'retry-after': '10' });
}

// Foydalanuvchiga ko'ra cheklov: 5 daqiqada ko'pi bilan 240 ta YANGI (keshda yo'q, Overpass'ga boriladigan) bo'lak; keshdagilar hisobga kirmaydi
function rlTake(uid, n) {
  const now = Date.now(); let b = NET.rl.get(uid);
  if (!b || now - b.t0 > 300000) b = { t0: now, n: 0 };
  b.n += n; NET.rl.set(uid, b); memCap(NET.rl, 2000);
  return b.n <= 240;
}

async function cellFromCache(url, c, key) {
  const mem = NET.cells.get(key);
  if (mem && Date.now() - mem.at < 3600e3) { NET.cells.delete(key); NET.cells.set(key, mem); return { cell: JSON.parse(mem.s), via: 'mem' }; }
  try {
    const hit = await caches.default.match(cacheKey(url, `roads/v1/${key}`));
    if (hit) { const s = await hit.text(); NET.cells.set(key, { s, at: Date.now() }); memCap(NET.cells, 24); return { cell: JSON.parse(s), via: 'cache' }; }
  } catch { /* */ }
  return null;
}
async function cellFromUpstream(env, ctx, url, c, key) {
  const ng = NET.neg.get('r' + key);
  if (ng && ng.until > Date.now()) throw new HttpErr(502, "Yo'llar serveri hozircha javob bermadi, birozdan so'ng urinib ko'ring", { 'retry-after': '10' });
  let j;
  try { j = await overpass(env, cellQuery(c)); }
  catch (e) { NET.neg.set('r' + key, { until: Date.now() + 8000 }); memCap(NET.neg, 2000); throw e; } // juda qisqa manfiy kesh (8s)
  const cell = processCell(j.elements, c), s = JSON.stringify(cell);
  NET.cells.set(key, { s, at: Date.now() }); memCap(NET.cells, 24);
  const put = caches.default.put(cacheKey(url, `roads/v1/${key}`), new Response(s, { headers: { 'content-type': 'application/json', 'cache-control': 'public, max-age=604800' } })).catch(() => {});
  if (ctx && ctx.waitUntil) ctx.waitUntil(put);
  return { cell, via: 'up' };
}
async function mapPool(items, n, fn) {
  const out = new Array(items.length); let k = 0;
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => { while (k < items.length) { const i = k++; out[i] = await fn(items[i]); } }));
  return out;
}

// Diapazonni kesish: chiziqni oyna (padded bbox) bilan kesishgan kesmalar bo'yicha bo'laklarga ajratamiz
function clipLine(p, win) {
  const out = []; let run = [];
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[i], b = p[i + 1];
    const hit = Math.min(a[0], b[0]) <= win[2] && Math.max(a[0], b[0]) >= win[0] && Math.min(a[1], b[1]) <= win[3] && Math.max(a[1], b[1]) >= win[1];
    if (hit) { if (!run.length) run.push(a); run.push(b); } else { if (run.length > 1) out.push(run); run = []; }
  }
  if (run.length > 1) out.push(run);
  return out;
}
const touches = (ex, win) => ex[0] <= win[2] && ex[2] >= win[0] && ex[1] <= win[3] && ex[3] >= win[1];

async function roadsRoute(env, url, ctx, user) {
  try {
    const sp = url.searchParams;
    const num = k => { const v = sp.get(k); return v == null || v.trim() === '' ? NaN : Number(v); };
    let [s, w, n, e] = ['s', 'w', 'n', 'e'].map(num);
    if (![s, w, n, e].every(Number.isFinite)) throw new HttpErr(400, "s, w, n, e koordinatalari kerak (raqam)");
    const zr = sp.get('z'), zn = zr == null || zr.trim() === '' ? 14 : Number(zr);
    if (!Number.isFinite(zn)) throw new HttpErr(400, "z (zoom) raqam bo'lishi kerak");
    const z = Math.max(0, Math.min(22, Math.floor(zn)));
    if (Math.abs(s) > 90 || Math.abs(n) > 90 || Math.abs(w) > 180 || Math.abs(e) > 180) throw new HttpErr(400, "Koordinatalar noto'g'ri");
    if (!(s < n) || !(w < e)) throw new HttpErr(400, "bbox noto'g'ri: s<n va w<e bo'lishi kerak");
    if (n < REGION.s || s > REGION.n || e < REGION.w || w > REGION.e) throw new HttpErr(400, "Bu hudud qo'llab-quvvatlanmaydi (faqat O'rta Osiyo)");
    if (n - s > MAX_SPAN + 1e-6 || e - w > MAX_SPAN + 1e-6) throw new HttpErr(400, `bbox juda katta (har tomoni ko'pi bilan ${MAX_SPAN}°)`);
    s = Math.max(s, REGION.s); n = Math.min(n, REGION.n); w = Math.max(w, REGION.w); e = Math.min(e, REGION.e);
    if (n - s < MIN_SPAN) { const c = (s + n) / 2; s = c - MIN_SPAN / 2; n = c + MIN_SPAN / 2; }
    if (e - w < MIN_SPAN) { const c = (w + e) / 2; w = c - MIN_SPAN / 2; e = c + MIN_SPAN / 2; }

    // sath: zoom bo'yicha, lekin bbox juda katta bo'lsa pastroq (Overpass yuki cheklanadi)
    const span = Math.max(n - s, e - w);
    const t = Math.min(tierOfZoom(z), span <= 0.04 + 1e-6 ? 4 : span <= 0.08 + 1e-6 ? 3 : 2);
    // to'r qadami: bbox 2x2 bo'lakdan oshmasin
    const st = STEPS.find(v => v >= Math.ceil(span * 1e5 - 1e-6)) || STEPS[STEPS.length - 1];
    const i0 = Math.floor(U5(s) / st), i1 = Math.floor((U5(n) - 1) / st), j0 = Math.floor(U5(w) / st), j1 = Math.floor((U5(e) - 1) / st);
    const cells = [];
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) cells.push({ t, st, i, j, s: i * st / 1e5, w: j * st / 1e5, n: (i + 1) * st / 1e5, e: (j + 1) * st / 1e5, key: `${t}/${st}/${i}/${j}` });
    if (cells.length > 4) throw new HttpErr(400, 'bbox juda katta');

    // 1) keshdan, 2) yetishmaganlarini Overpass'dan (parallel 2 ta)
    const got = await mapPool(cells, 2, c => cellFromCache(url, c, c.key));
    const missing = cells.filter((_, i) => !got[i]);
    if (missing.length && !rlTake(user.id, missing.length)) throw new HttpErr(429, "So'rovlar juda ko'p, birozdan so'ng urinib ko'ring", { 'retry-after': '30' });
    await mapPool(missing, 2, async c => { const r = await cellFromUpstream(env, ctx, url, c, c.key); got[cells.indexOf(c)] = r; });

    // bo'laklarni birlashtirish (id bo'yicha dedupe), oynaga kesish
    const U = { s: cells[0].s, w: cells[0].w, n: cells[cells.length - 1].n, e: cells[cells.length - 1].e };
    const pad = Math.max(n - s, e - w) * 0.1;
    const win = [Math.max(s - pad, U.s, REGION.s), Math.max(w - pad, U.w, REGION.w), Math.min(n + pad, U.n, REGION.n), Math.min(e + pad, U.e, REGION.e)];
    const seen = new Set(), items = [];
    for (const { cell } of got) {
      for (const r of cell.roads) {
        if (seen.has(r.i)) continue; seen.add(r.i);
        if (!touches(extent(r.p), win)) continue;
        for (const p of clipLine(r.p, win)) items.push({ prio: ROAD_RANK[r.c], kind: 0, len: p.length, str: JSON.stringify({ c: r.c, n: r.n, p }), rank: ROAD_RANK[r.c] });
      }
      for (const [list, kind, prio] of [[cell.water, 1, 2.5], [cell.parks, 2, 4.5]]) {
        for (const r of list) {
          if (seen.has(r.i)) continue; seen.add(r.i);
          if (!touches(extent(r.p), win)) continue;
          items.push({ prio, kind, len: r.p.length, str: JSON.stringify(r.p) });
        }
      }
    }
    // hajm limiti: muhimlik tartibida (magistral -> ... -> yo'lak), bir xil sinfda uzunroqlari oldin
    items.sort((a, b) => a.prio - b.prio || b.len - a.len);
    const budget = MAX_BYTES - 400; let bytes = 0, cut = Infinity, trunc = false;
    const keep = [];
    for (const it of items) {
      if (it.prio > cut) break;
      const sz = utf8len(it.str) + 1;
      if (bytes + sz > budget) { trunc = true; cut = it.prio; continue; }
      bytes += sz; keep.push(it);
    }
    const roads = keep.filter(i => i.kind === 0).sort((a, b) => b.rank - a.rank); // chizish tartibi: mayda yo'llar birinchi, magistral oxirgi (ustida)
    const water = keep.filter(i => i.kind === 1), parks = keep.filter(i => i.kind === 2);
    const bbox = [r5(win[0]), r5(win[1]), r5(win[2]), r5(win[3])];
    const out = `{"v":1,"bbox":[${bbox.join(',')}],"roads":[${roads.map(i => i.str).join(',')}],"water":[${water.map(i => i.str).join(',')}],"parks":[${parks.map(i => i.str).join(',')}],"z":${z},"t":${t}${trunc ? ',"trunc":true' : ''}}`;
    const hits = got.filter(g => g.via !== 'up').length;
    return new Response(out, { status: 200, headers: {
      'content-type': 'application/json; charset=utf-8', 'cache-control': 'private, max-age=600',
      'x-roads-cells': String(cells.length), 'x-roads-hit': String(hits), 'x-roads-cache': hits === cells.length ? 'HIT' : hits ? 'PARTIAL' : 'MISS',
      'x-roads-bytes': String(utf8len(out)), 'x-roads-src': got.map(g => g.via).join(','),
    } });
  } catch (err) {
    if (err instanceof HttpErr) return errRes(err.status, err.message, err.extra);
    console.log('roads error', err && err.message);
    return errRes(500, 'Server xatosi');
  }
}

/* ---------- kirish nuqtasi ---------- */
export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    try {
      if (url.pathname.startsWith('/tiles/')) return await tileRoute(req, url, ctx, env);
      if (url.pathname.startsWith('/api/')) return await api(req, env, url, ctx);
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
