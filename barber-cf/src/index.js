// Barber Book — Cloudflare Worker (D1) : Mini App API + Telegram bot webhook + eslatmalar (cron)
const PLANS = { 7: 49000, 30: 149000 };
const PHONE = /^\+?\d[\d\s\-()]{7,16}$/;

/* ---------- yordamchilar ---------- */
const p2 = n => String(n).padStart(2, '0');
function nowT() {
  const d = new Date(Date.now() + 5 * 3600e3); // Asia/Tashkent
  const date = `${d.getUTCFullYear()}-${p2(d.getUTCMonth() + 1)}-${p2(d.getUTCDate())}`;
  const min = d.getUTCHours() * 60 + d.getUTCMinutes();
  return { date, min, wd: (d.getUTCDay() + 6) % 7, str: `${date} ${p2(d.getUTCHours())}:${p2(d.getUTCMinutes())}` };
}
const wdOf = date => (new Date(date + 'T00:00:00Z').getUTCDay() + 6) % 7;
const HORIZON = 60; // kun: bron/slot gorizonti
const validDate = d => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) && new Date(d + 'T00:00:00Z').toISOString().slice(0, 10) === d;
const addDays = (d, n) => new Date(new Date(d + 'T00:00:00Z').getTime() + n * 86400e3).toISOString().slice(0, 10);
const idList = v => (Array.isArray(v) ? v.map(Number) : []);
// mijoz o'zini o'chirgan: "O'chirilgan" belgisi ruscha ko'ruvchiga ruscha ko'rsatiladi
const delName = (r, L) => (L === 'ru' && r.client_name === "O'chirilgan" ? { ...r, client_name: 'Удалённый пользователь' } : r);
const hm = m => `${p2(Math.floor(m / 60))}:${p2(m % 60)}`;
const toMin = s => { const [h, m] = s.split(':'); return +h * 60 + +m; };
const esc = s => String(s ?? '').replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const clean = (s, n) => String(s ?? '').trim().slice(0, n);
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
const fail = (m, s = 400) => json({ error: m }, s);
const fmt = k => { const [y, m, d] = k.date.split('-'); return `${d}.${m}.${y} · ${hm(k.start)}`; };
const money = n => Number(n).toLocaleString('ru-RU').replace(/ /g, ' ');

/* ---------- Til (uz/ru): lug'at, foydalanuvchi tili, API xatolari ---------- */
const langOf = code => (/^ru/i.test(String(code || '')) ? 'ru' : 'uz');
let langMig;
// users.lang ustunini bir marta (har bir isolyatda) idempotent qo'shadi; "duplicate column" xatosi e'tiborsiz
const ensureLang = env => langMig || (langMig = env.DB.prepare('ALTER TABLE users ADD COLUMN lang TEXT').run().then(() => 1, e => {
  if (!/duplicate column/i.test(`${e && e.message} ${e && e.cause && e.cause.message}`)) langMig = null;
}));
async function ulang(env, id, hint) {
  const r = await one(env, 'SELECT lang FROM users WHERE tg_id=?', id).catch(() => null);
  return r && (r.lang === 'ru' || r.lang === 'uz') ? r.lang : langOf(hint);
}
const setUserLang = (env, from, l) => run(env, 'INSERT INTO users(tg_id,name,username,lang) VALUES(?,?,?,?) ON CONFLICT(tg_id) DO UPDATE SET lang=excluded.lang', from.id, from.first_name || '', from.username || null, l);

const STL = {
  uz: { pending: '⏳ Kutilmoqda', confirmed: '✅ Tasdiqlangan', cancelled: '❌ Bekor qilingan', done: '✔️ Bajarilgan', noshow: '🚫 Kelmadi' },
  ru: { pending: '⏳ Ожидает', confirmed: '✅ Подтверждена', cancelled: '❌ Отменена', done: '✔️ Выполнена', noshow: '🚫 Не пришёл' },
};
const stl = (l, s) => (STL[l] || STL.uz)[s] || s;
const dkm = (l, d) => d < 1 ? Math.round(d * 1000) + (l === 'ru' ? ' м' : ' m') : d.toFixed(1) + (l === 'ru' ? ' км' : ' km');
const noteL = (l, n) => l === 'ru' ? String(n || '').replace(/^\[−(\d+)% birinchi tashrif\] ?/, '[−$1% первый визит] ') : n;

// TX[lang][key]: matn yoki p => matn. Yetishmagan kalit uz'dan olinadi.
const TX = {
  uz: {
    mFind: '💈 Barber topish', mBookings: '📅 Bronlarim', mNearby: '📍 Yaqin barberlar', mBarber: "✂️ Barber sifatida qo'shilish", mAI: '✨ AI Stilist', mProfile: '👤 Profilim', mNew: '🧹 Yangi suhbat', mLang: '🌐 Til / Язык', // eski klaviaturalar uchun (menyudan olib tashlangan)
    langPick: 'Tilni tanlang / Выберите язык', langSet: "✅ Til: O'zbekcha", langMenu: 'Asosiy menyu yangilandi 👇', langBad: "Til noto'g'ri",
    welcome: "💈 <b>Barber Book</b>ga xush kelibsiz!\n\n• Eng yaqin barberlarni toping\n• Xizmat va vaqtni tanlab, bir daqiqada bron qiling\n• Bron haqida eslatma oling\n\n<i>Barbermisiz? «Barber sifatida qo'shilish» tugmasi orqali ro'yxatdan o'ting va mijozlar oling.</i>",
    barberCard: p => `💈 <b>${esc(p.b.name)}</b>${p.b.shop ? ' — ' + esc(p.b.shop) : ''}\n⭐ ${p.b.rating || '—'} · ${esc(p.b.address || '')}\n\nBron qilish uchun tugmani bosing 👇`,
    btnBook: '📅 Bron qilish', btnFind: '💈 Barber topish', btnPanel: '📋 Panelni ochish', btnAgain: '📅 Qayta yozilish', btnStyle: '💈 Shu uslub bilan barber topish', btnConfirm: '✅ Tasdiqlash', btnReject: '❌ Rad etish',
    cancelBtn: p => `❌ #${p.id} ni bekor qilish`, bookBtn: p => `${p.i}. ${p.name} — bron qilish`,
    noNear: 'Hozircha barberlar topilmadi.', nearTitle: '📍 <b>Sizga eng yaqin barberlar:</b>',
    nearLine: p => `${p.i}. ${p.open ? '🟢' : '⚪️'} <b>${esc(p.b.name)}</b> — ${esc(p.b.shop || '')}\n   ⭐ ${p.b.rating || '—'} · ${dkm('uz', p.b.distance)} · ${money(p.b.price_from || 0)} so'mdan`,
    noBookings: "Faol bronlaringiz yo'q.", myTitle: '📅 <b>Faol bronlaringiz:</b>\n\n',
    myLine: p => `#${p.k.id} · ${stl('uz', p.k.status)}\n💈 ${esc(p.k.bn)}\n🕐 ${fmt(p.k)}\n✂️ ${esc(p.k.services)} · ${money(p.k.total)} so'm`,
    chatCleared: '🧹 Suhbat tozalandi.',
    aiIntro: "✨ <b>AI Stilist</b>\n\n📸 <b>Selfi yuboring</b> — yuz shaklingizni aniqlab, o'zingizning rasmingizda 4 xil soch uslubini ko'rsataman.\n💬 <b>Yoki savol yozing</b> — soch, soqol va parvarish bo'yicha maslahat beraman.\n\n💡 Yuzingiz to'g'ri, yorug' joyda, sochni yopmaydigan bosh kiyimsiz va kadrda faqat siz bo'lsin.\n🔒 Rasm saqlanmaydi, faqat tahlil uchun AI xizmatiga yuboriladi. Rasm yuborish bilan shunga rozilik bildirasiz.",
    aiOffPhoto: "🔧 AI hozircha ulanmagan. Birozdan so'ng urinib ko'ring.", aiOff: '🔧 AI hozircha ulanmagan.',
    limitPhoto: 'Bugungi rasm limiti tugadi. Ertaga davom eting 🙂', limitChat: 'Bugungi suhbat limiti tugadi. Ertaga davom eting 🙂',
    photoGot: '📥 Rasm qabul qilindi, yuzingiz tahlil qilinmoqda…', noFile: "Rasmni olib bo'lmadi, qayta yuboring.", bigPhoto: 'Rasm juda katta. Kichikroq rasm yuboring.',
    aiBusy: "Hozir javob bera olmadim, birozdan so'ng qayta yozing.", aiIncomplete: "Tahlil to'liq bo'lmadi, qayta urinib ko'ring",
    badSelfie: p => `😕 ${esc(p.reason || 'Rasm mos emas')}\n\nBoshqa, aniqroq selfi yuboring.`,
    ctx: p => `Yuz shakli: ${p.shape}. Soch: ${p.hair}. ${p.summary}`,
    analysis: p => `🔍 <b>Tahlil natijasi</b>\n\n👤 Yuz shakli: <b>${esc(p.an.face_shape_uz)}</b> (aniqlik ${Math.round((p.an.confidence || 0) * 100)}%)\n💇 Soch: ${esc(p.an.hair?.type || '—')}, ${esc(p.an.hair?.length || '')}, ${esc(p.an.hair?.density || '')}\n\n${esc(p.an.summary_uz)}\n\n<b>Sizga mos 4 uslub:</b>\n${p.an.styles.map((s, i) => `${i + 1}. <b>${esc(s.name_uz)}</b> — ${esc(s.why_uz)}`).join('\n')}\n\n🎨 Rasmda chizilmoqda, 1–2 daqiqa…`,
    styleOk: "✅ AI tekshiruvidan o'tdi", styleWarn: "⚠️ Aniqligi past bo'lishi mumkin — yo'l-yo'riq sifatida qarang",
    styleFail: p => `⚠️ ${p.i}-uslub chizilmadi: ${esc(p.msg)}`, jobDone: "✅ Tayyor! Yoqqan uslub ostidagi tugma orqali barber toping. Savolingiz bo'lsa shu yerga yozing 💬",
    jobNone: "Afsus, rasmlar chizilmadi. Birozdan so'ng qayta urinib ko'ring.", jobErr: p => `⚠️ Xatolik: ${esc(p.msg)}`,
    newBk: p => `🔔 <b>Yangi bron #${p.k.id}</b>\n\n👤 ${esc(p.k.client_name)}\n📞 ${esc(p.k.client_phone)}\n✂️ ${esc(p.k.services)}\n🕐 ${fmt(p.k)} (${p.k.minutes} daq)\n💰 ${money(p.k.total)} so'm` + (p.k.note ? `\n💬 ${esc(p.k.note)}` : ''),
    bkSent: p => `📨 Bronlash so'rovi yuborildi.\n\n💈 <b>${esc(p.b.name)}</b>\n🕐 ${fmt(p.k)}\n✂️ ${esc(p.k.services)}\n💰 ${money(p.k.total)} so'm\n\nBarber tasdiqlashi bilan xabar beramiz.`,
    stConfirmed: p => `✅ <b>Bron tasdiqlandi!</b>\n\n💈 ${esc(p.b.name)}\n🕐 ${fmt(p.k)}\n📍 ${esc(p.b.address || '')}\n📞 ${esc(p.b.phone)}\n\nBir soat oldin eslatamiz.`,
    stCancelled: p => `❌ Afsuski, barber bronni bekor qildi.\n\n💈 ${esc(p.b.name)} · ${fmt(p.k)}\nBoshqa vaqt yoki barber tanlang.`,
    stDone: p => `✔️ Xizmat uchun rahmat! <b>${esc(p.b.name)}</b> ni baholang — pastdagi tugma orqali.`,
    btnRate: '⭐ Baholash',
    freed: p => `🔔 <b>Vaqt bo'shadi!</b>\n💈 ${esc(p.b.name)} · ${p.date.split('-').reverse().join('.')}\nTez bron qiling — boshqalar ham kutmoqda 👇`,
    clCancelled: p => `❌ Mijoz bronni bekor qildi (#${p.k.id})\n👤 ${esc(p.k.client_name)} · ${fmt(p.k)}`,
    clDeleted: p => `❌ Mijoz bronni bekor qildi (#${p.k.id}) — hisobini o'chirdi\n${fmt(p.k)}`,
    brDeleted: p => `❌ Afsuski, ${esc(p.name)} hisobini o'chirdi, bron bekor qilindi (${fmt(p.k)}).`,
    moved: p => `🔄 <b>Bron ko'chirildi #${p.k.id}</b>\n\n👤 ${esc(p.k.client_name)} · 📞 ${esc(p.k.client_phone)}\n✂️ ${esc(p.k.services)}\n❌ Eski: ${fmt(p.k)}\n🕐 Yangi: ${fmt(p.nk)}`,
    movedCl: p => `🔄 Bron yangi vaqtga ko'chirildi: <b>${fmt(p.nk)}</b>. Barber qayta tasdiqlashi bilan xabar beramiz.`,
    reply: p => `💬 <b>${esc(p.b.name)}</b> sharhingizga javob berdi:\n\n«${esc(p.text)}»`,
    announce: p => `📣 <b>${esc(p.b.name)}</b>\n${esc(p.text)}`,
    promoReq: p => `📣 Reklama so'rovi yuborildi: <b>${p.days} kun — ${money(p.price)} so'm</b>\n\n💳 ${esc(p.pay || 'Rekvizitlar admin tomonidan yuboriladi')}\n\nTo'lovdan so'ng admin TOP'ni yoqadi, sizga xabar keladi.`,
    promoOk: p => `🚀 <b>TOP yoqildi!</b> Profilingiz ${p.until} gacha eng yuqorida ko'rsatiladi.`,
    promoNo: "❌ Reklama so'rovi rad etildi. Savol bo'lsa admin bilan bog'laning.",
    digest: p => `☀️ Xayrli tong, <b>${esc(p.name)}</b>!\nBugun <b>${p.n} ta</b> bron bor, birinchisi ${hm(p.first)} da.`,
    nudge: p => `💈 Oxirgi marta ${p.last} da <b>${esc(p.bn)}</b> huzurida bo'ldingiz. Yangilanish vaqti keldimi? 😉`,
    remind: p => `⏰ <b>Eslatma:</b> ${hm(p.k.start)} da ${esc(p.k.bn)} huzurida bron!\n📍 ${esc(p.k.ba || '')}\n📞 ${esc(p.k.bp)}\n🗺 https://maps.google.com/?q=${p.k.lat},${p.k.lng}`,
    cbNoBooking: 'Bron topilmadi', cbCancelled: '❌ Bekor qilindi', cbNoPerm: "Ruxsat yo'q", cbAlready: p => `Allaqachon: ${stl('uz', p.s)}`, cbDone: 'Bajarildi',
  },
  ru: {
    mFind: '💈 Найти барбера', mBookings: '📅 Мои записи', mNearby: '📍 Барберы рядом', mBarber: '✂️ Присоединиться как барбер', mAI: '✨ AI-стилист', mProfile: '👤 Мой профиль', mNew: '🧹 Новый диалог', mLang: '🌐 Til / Язык',
    langSet: '✅ Язык: Русский', langMenu: 'Главное меню обновлено 👇', langBad: 'Неверный язык',
    welcome: '💈 Добро пожаловать в <b>Barber Book</b>!\n\n• Находите ближайших барберов\n• Выбирайте услугу и время — запись занимает минуту\n• Получайте напоминания о записи\n\n<i>Вы барбер? Нажмите «Присоединиться как барбер», зарегистрируйтесь и получайте клиентов.</i>',
    barberCard: p => `💈 <b>${esc(p.b.name)}</b>${p.b.shop ? ' — ' + esc(p.b.shop) : ''}\n⭐ ${p.b.rating || '—'} · ${esc(p.b.address || '')}\n\nНажмите кнопку, чтобы записаться 👇`,
    btnBook: '📅 Записаться', btnFind: '💈 Найти барбера', btnPanel: '📋 Открыть панель', btnAgain: '📅 Записаться снова', btnStyle: '💈 Найти барбера для этого стиля', btnConfirm: '✅ Подтвердить', btnReject: '❌ Отклонить',
    cancelBtn: p => `❌ Отменить запись #${p.id}`, bookBtn: p => `${p.i}. ${p.name} — записаться`,
    noNear: 'Барберов пока не найдено.', nearTitle: '📍 <b>Ближайшие к вам барберы:</b>',
    nearLine: p => `${p.i}. ${p.open ? '🟢' : '⚪️'} <b>${esc(p.b.name)}</b> — ${esc(p.b.shop || '')}\n   ⭐ ${p.b.rating || '—'} · ${dkm('ru', p.b.distance)} · от ${money(p.b.price_from || 0)} сум`,
    noBookings: 'У вас нет активных записей.', myTitle: '📅 <b>Ваши активные записи:</b>\n\n',
    myLine: p => `#${p.k.id} · ${stl('ru', p.k.status)}\n💈 ${esc(p.k.bn)}\n🕐 ${fmt(p.k)}\n✂️ ${esc(p.k.services)} · ${money(p.k.total)} сум`,
    chatCleared: '🧹 Диалог очищен.',
    aiIntro: '✨ <b>AI-стилист</b>\n\n📸 <b>Отправьте селфи</b> — я определю форму лица и покажу 4 варианта стрижки на вашем фото.\n💬 <b>Или задайте вопрос</b> — подскажу по волосам, бороде и уходу.\n\n💡 Лицо должно быть снято прямо, при хорошем освещении, без головного убора, закрывающего волосы, и в кадре только вы.\n🔒 Фото не сохраняется: оно передаётся AI-сервису только для анализа. Отправляя фото, вы соглашаетесь с этим.',
    aiOffPhoto: '🔧 AI пока не подключён. Попробуйте чуть позже.', aiOff: '🔧 AI пока не подключён.',
    limitPhoto: 'Лимит фото на сегодня исчерпан. Продолжим завтра 🙂', limitChat: 'Лимит сообщений на сегодня исчерпан. Продолжим завтра 🙂',
    photoGot: '📥 Фото получено, анализируем ваше лицо…', noFile: 'Не удалось получить фото, отправьте его ещё раз.', bigPhoto: 'Фото слишком большое. Отправьте файл поменьше.',
    aiBusy: 'Сейчас не получилось ответить, напишите чуть позже.', aiIncomplete: 'Анализ получился неполным, попробуйте ещё раз',
    badSelfie: p => `😕 ${esc(p.reason || 'Фото не подходит')}\n\nОтправьте другое, более чёткое селфи.`,
    ctx: p => `Форма лица: ${p.shape}. Волосы: ${p.hair}. ${p.summary}`,
    analysis: p => `🔍 <b>Результат анализа</b>\n\n👤 Форма лица: <b>${esc(p.an.face_shape_uz)}</b> (точность ${Math.round((p.an.confidence || 0) * 100)}%)\n💇 Волосы: ${esc(p.an.hair?.type || '—')}, ${esc(p.an.hair?.length || '')}, ${esc(p.an.hair?.density || '')}\n\n${esc(p.an.summary_uz)}\n\n<b>4 подходящих вам стиля:</b>\n${p.an.styles.map((s, i) => `${i + 1}. <b>${esc(s.name_uz)}</b> — ${esc(s.why_uz)}`).join('\n')}\n\n🎨 Рисую стили на вашем фото, это займёт 1–2 минуты…`,
    styleOk: '✅ Проверено AI', styleWarn: '⚠️ Точность может быть невысокой — воспринимайте как ориентир',
    styleFail: p => `⚠️ Стиль ${p.i} нарисовать не удалось: ${esc(p.msg)}`, jobDone: '✅ Готово! Выберите понравившийся стиль и нажмите кнопку под ним, чтобы найти барбера. Если появятся вопросы — пишите сюда 💬',
    jobNone: 'К сожалению, изображения не получились. Попробуйте ещё раз чуть позже.', jobErr: p => `⚠️ Ошибка: ${esc(p.msg)}`,
    newBk: p => `🔔 <b>Новая запись #${p.k.id}</b>\n\n👤 ${esc(p.k.client_name)}\n📞 ${esc(p.k.client_phone)}\n✂️ ${esc(p.k.services)}\n🕐 ${fmt(p.k)} (${p.k.minutes} мин)\n💰 ${money(p.k.total)} сум` + (p.k.note ? `\n💬 ${esc(noteL('ru', p.k.note))}` : ''),
    bkSent: p => `📨 Заявка на запись отправлена.\n\n💈 <b>${esc(p.b.name)}</b>\n🕐 ${fmt(p.k)}\n✂️ ${esc(p.k.services)}\n💰 ${money(p.k.total)} сум\n\nКак только барбер подтвердит запись, мы сообщим вам.`,
    stConfirmed: p => `✅ <b>Запись подтверждена!</b>\n\n💈 ${esc(p.b.name)}\n🕐 ${fmt(p.k)}\n📍 ${esc(p.b.address || '')}\n📞 ${esc(p.b.phone)}\n\nНапомним за час до визита.`,
    stCancelled: p => `❌ К сожалению, барбер отменил вашу запись.\n\n💈 ${esc(p.b.name)} · ${fmt(p.k)}\nВыберите другое время или другого барбера.`,
    stDone: p => `✔️ Спасибо, что выбрали нас! Оцените визит к <b>${esc(p.b.name)}</b> — кнопкой ниже.`,
    freed: p => `🔔 <b>Освободилось время!</b>\n💈 ${esc(p.b.name)} · ${p.date.split('-').reverse().join('.')}\nЗаписывайтесь скорее — другие тоже ждут 👇`,
    clCancelled: p => `❌ Клиент отменил запись (#${p.k.id})\n👤 ${esc(p.k.client_name)} · ${fmt(p.k)}`,
    clDeleted: p => `❌ Клиент отменил запись (#${p.k.id}) — удалил аккаунт\n${fmt(p.k)}`,
    brDeleted: p => `❌ К сожалению, аккаунт барбера ${esc(p.name)} удалён, запись отменена (${fmt(p.k)}).`,
    moved: p => `🔄 <b>Запись перенесена #${p.k.id}</b>\n\n👤 ${esc(p.k.client_name)} · 📞 ${esc(p.k.client_phone)}\n✂️ ${esc(p.k.services)}\n❌ Было: ${fmt(p.k)}\n🕐 Стало: ${fmt(p.nk)}`,
    movedCl: p => `🔄 Запись перенесена на новое время: <b>${fmt(p.nk)}</b>. Как только барбер подтвердит её снова, мы сообщим вам.`,
    reply: p => `💬 Ответ на ваш отзыв от <b>${esc(p.b.name)}</b>:\n\n«${esc(p.text)}»`,
    announce: p => `📣 <b>${esc(p.b.name)}</b>\n${esc(p.text)}`,
    promoReq: p => `📣 Заявка на рекламу отправлена: <b>${p.days} дн. — ${money(p.price)} сум</b>\n\n💳 ${esc(p.pay || 'Реквизиты пришлёт администратор')}\n\nПосле оплаты администратор включит ТОП, и мы пришлём вам уведомление.`,
    promoOk: p => `🚀 <b>ТОП включён!</b> Ваш профиль будет показан в самом верху до ${p.until}.`,
    promoNo: '❌ Заявка на рекламу отклонена. Если есть вопросы, свяжитесь с администратором.',
    digest: p => `☀️ Доброе утро, <b>${esc(p.name)}</b>!\nНа сегодня записей: <b>${p.n}</b>, первая — в ${hm(p.first)}.`,
    nudge: p => `💈 В последний раз вы были у <b>${esc(p.bn)}</b> ${p.last}. Пора обновить стрижку? 😉`,
    remind: p => `⏰ <b>Напоминание:</b> сегодня в ${hm(p.k.start)} у вас запись к ${esc(p.k.bn)}!\n📍 ${esc(p.k.ba || '')}\n📞 ${esc(p.k.bp)}\n🗺 https://maps.google.com/?q=${p.k.lat},${p.k.lng}`,
    btnRate: '⭐ Оценить',
    cbNoBooking: 'Запись не найдена', cbCancelled: '❌ Отменено', cbNoPerm: 'Нет доступа', cbAlready: p => `Уже: ${stl('ru', p.s)}`, cbDone: 'Готово',
  },
};
function T(l, key, p) {
  let v = (TX[l] || TX.uz)[key]; if (v == null) v = TX.uz[key];
  return typeof v === 'function' ? v(p || {}) : v;
}
const isMenu = (text, key) => text === TX.uz[key] || text === TX.ru[key];
const MENU = new Set(Object.keys(TX.uz).filter(k => /^m[A-Z]/.test(k)).flatMap(k => [TX.uz[k], TX.ru[k]]));
// recipient tilida xabar: kb — tayyor klaviatura yoki l => klaviatura
async function sayT(env, chat, key, p, kb, hint) {
  const l = await ulang(env, chat, hint);
  return say(env, chat, T(l, key, p), typeof kb === 'function' ? kb(l) : kb);
}

// API xatolari: standart (default) matn o'zbekcha (mijoz RU lug'ati uchun); ru foydalanuvchiga ruscha qaytariladi
const ERR_RU = {
  'Telegram orqali oching': 'Откройте через Telegram', "Usul noto'g'ri": 'Неверный метод запроса', 'Topilmadi': 'Не найдено', 'Barber topilmadi': 'Барбер не найден',
  "O'zingizga bron qila olmaysiz": 'Нельзя записаться к самому себе', 'Xizmatni tanlang': 'Выберите услугу', "Telefon raqamini to'g'ri kiriting": 'Введите корректный номер телефона',
  "Sana yoki vaqt noto'g'ri": 'Неверная дата или время', "Bu vaqt band bo'lib qoldi, boshqasini tanlang": 'Это время уже занято, выберите другое',
  'Faol bronlar soni 5 tadan oshmasin': 'Нельзя иметь больше 5 активных записей', 'Bron topilmadi': 'Запись не найдена',
  'Faqat yakunlangan bronga sharh yoziladi': 'Отзыв можно оставить только после завершённого визита', 'Baho 1-5': 'Оценка — от 1 до 5', 'Ismingizni kiriting': 'Введите ваше имя',
  "Joylashuvni belgilang ('Joylashuvim' tugmasi)": 'Укажите местоположение (кнопка «Моё место»)', "Joylashuv noto'g'ri": 'Неверное местоположение', "Ish vaqti noto'g'ri": 'Неверное рабочее время',
  'Kamida bitta ish kunini tanlang': 'Выберите хотя бы один рабочий день', "Kamida bitta xizmat qo'shing (nom, narx, vaqt)": 'Добавьте хотя бы одну услугу (название, цена, время)',
  "Avval ro'yxatdan o'ting": 'Сначала зарегистрируйтесь', "Rasm noto'g'ri yoki juda katta": 'Неверное фото или слишком большой размер', 'Barber emas': 'Вы не барбер',
  'Bu amal mumkin emas': 'Это действие недоступно', 'Xizmat vaqti hali kelmadi': 'Время визита ещё не наступило', 'Tasdiqlang': 'Подтвердите действие', 'Bu vaqt band, boshqasini tanlang': 'Это время занято, выберите другое', "Bu vaqt band bo'lib qoldi": 'Это время уже занято',
  "Sana noto'g'ri": 'Неверная дата', 'Sababini yozing': 'Укажите причину', 'Javob yozing': 'Напишите ответ', 'Matn yozing': 'Введите текст',
  "Bugun e'lon allaqachon yuborilgan (kuniga 1 marta)": 'Сегодня объявление уже отправлено (не чаще раза в сутки)', "Rasm noto'g'ri yoki katta": 'Неверное фото или слишком большой размер',
  "Ko'pi bilan 8 ta rasm": 'Не более 8 фото', 'Bu vaqt band yoki ish vaqtidan tashqarida': 'Это время занято или выходит за рабочие часы', "Tarif noto'g'ri": 'Неверный тариф',
  'Reklama hozircha mavjud emas': 'Реклама пока недоступна', "Oldingi so'rovingiz ko'rib chiqilmoqda": 'Ваша предыдущая заявка ещё на рассмотрении', 'Server xatosi': 'Ошибка сервера',
  "So'rovlar juda ko'p, birozdan so'ng urinib ko'ring": 'Слишком много запросов, попробуйте чуть позже', "Til noto'g'ri": 'Неверный язык',
  's, w, n, e koordinatalari kerak (raqam)': 'Нужны координаты s, w, n, e (числа)', "bbox noto'g'ri: s<n va w<e bo'lishi kerak": 'Неверная область: должно быть s<n и w<e',
  "Bu hudud qo'llab-quvvatlanmaydi (faqat O'rta Osiyo)": 'Эта территория не поддерживается (только Центральная Азия)', 'bbox juda katta': 'Область карты слишком большая',
  "Yo'llar serveri hozircha javob bermadi, birozdan so'ng urinib ko'ring": 'Сервер дорог пока не отвечает, попробуйте чуть позже', "juda ko'p so'rov": 'Слишком много запросов',
};
const errRu = m => ERR_RU[m] || (/^bbox juda katta \(har tomoni ko'pi bilan ([\d.]+)°\)$/.exec(m) ? `Область карты слишком большая (не более ${/([\d.]+)°/.exec(m)[1]}° по каждой стороне)` : null) || (/^Bu kunda (\d+) ta faol bron bor/.exec(m) ? `На этот день уже есть активных записей: ${/(\d+)/.exec(m)[1]}. Сначала отмените их` : m);
async function trErr(res, l) {
  if (l !== 'ru' || res.status < 400 || !/json/.test(res.headers.get('content-type') || '')) return res;
  try {
    const j = await res.clone().json(); if (!j || typeof j.error !== 'string') return res;
    const r = json({ ...j, error: errRu(j.error) }, res.status);
    res.headers.forEach((v, k) => { if (!/^content-(type|length)$/i.test(k)) r.headers.set(k, v); });
    return r;
  } catch { return res; }
}
const initLang = req => { try { return langOf(JSON.parse(new URLSearchParams(req.headers.get('X-Init-Data') || '').get('user')).language_code); } catch { return 'uz'; } };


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
    const r = await fetch(`${env.TG_API || 'https://api.telegram.org'}/bot${env.BOT_TOKEN}/${method}`, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    return await r.json();
  } catch { return null; }
}
const say = (env, chat, text, kb) => tg(env, 'sendMessage', { chat_id: chat, text, parse_mode: 'HTML', reply_markup: kb });
const ikb = rows => ({ inline_keyboard: rows });

const confirmKb = k => l => ikb([[{ text: T(l, 'btnConfirm'), callback_data: `bk:confirmed:${k.id}` }, { text: T(l, 'btnReject'), callback_data: `bk:cancelled:${k.id}` }]]);
async function notifyNew(env, b, k) {
  await sayT(env, b.tg_id, 'newBk', { k }, confirmKb(k));
  await sayT(env, k.client_id, 'bkSent', { b, k });
}
async function notifyStatus(env, b, k, origin) {
  const key = { confirmed: 'stConfirmed', cancelled: 'stCancelled', done: 'stDone' }[k.status];
  const kb = k.status === 'done' ? l => ikb([[{ text: T(l, 'btnRate'), web_app: wa(origin || ORIGIN, '?tab=bookings') }]]) : undefined;
  if (key) await sayT(env, k.client_id, key, { b, k }, kb);
}

async function freed(env, barberId, date, origin) {
  const rows = await q(env, 'SELECT tg_id FROM waitlist WHERE barber_id=? AND date=?', barberId, date);
  if (!rows.length) return;
  const b = await barber(env, { id: barberId }); if (!b) return;
  await run(env, 'DELETE FROM waitlist WHERE barber_id=? AND date=?', barberId, date);
  for (const r of rows) await sayT(env, r.tg_id, 'freed', { b, date }, l => ikb([[{ text: T(l, 'btnBook'), web_app: wa(origin || ORIGIN, `?barber=${b.id}`) }]]));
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
    const age = Date.now() / 1000 - +p.get('auth_date');
    if (!Number.isFinite(age) || age > 86400 || age < -300) return null;
    const u = JSON.parse(p.get('user'));
    return u && Number.isSafeInteger(u.id) ? u : null;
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
  if (!validDate(date) || !(minutes >= 10 && minutes <= 480)) return [];
  const t = nowT(); if (date < t.date || date > addDays(t.date, HORIZON)) return [];
  if (b.days[wdOf(date)] !== '1') return [];
  if (await one(env, 'SELECT 1 x FROM days_off WHERE barber_id=? AND date=?', b.id, date)) return [];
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
/* Kalit yo'q bo'lsa — Cloudflare Workers AI (env.AI): matn uchun Llama 3.3, rasm tahlili uchun Llama 3.2 Vision */
const CF_CHAT = '@cf/meta/llama-3.3-70b-instruct-fp8-fast', CF_VISION = '@cf/meta/llama-3.2-11b-vision-instruct', CF_IMG2IMG = '@cf/runwayml/stable-diffusion-v1-5-img2img';
const hasChat = env => !!(env.ANTHROPIC_API_KEY || env.AI);
const hasPhoto = env => !!((env.ANTHROPIC_API_KEY && env.OPENAI_API_KEY) || env.AI);
async function cfAI(env, model, input) {
  try { return await env.AI.run(model, input); }
  catch (e) {
    if (model === CF_VISION && /agree|license|5016/i.test(String(e.message))) { // Meta litsenziyasini hisob uchun bir marta qabul qilish
      await env.AI.run(model, { prompt: 'agree' }).catch(() => {});
      return await env.AI.run(model, input);
    }
    throw e;
  }
}
async function cfClaude(env, { system, messages, max }) {
  let image = null; const msgs = [{ role: 'system', content: system || '' }];
  for (const m of messages) {
    if (typeof m.content === 'string') { msgs.push({ role: m.role, content: m.content }); continue; }
    let text = '';
    for (const c of m.content) { if (c.type === 'text') text += c.text + '\n'; else if (c.type === 'image' && !image) image = Array.from(bytesOf(c.source.data)); }
    msgs.push({ role: m.role, content: text.trim() });
  }
  const r = image ? await cfAI(env, CF_VISION, { messages: msgs, image, max_tokens: max }) : await cfAI(env, CF_CHAT, { messages: msgs, max_tokens: max });
  const out = typeof r === 'string' ? r : (r.response ?? r.result?.response ?? '');
  if (typeof out === 'object') return JSON.stringify(out);
  if (!out) throw new Error('AI javob bermadi');
  return String(out);
}
async function claude(env, { system, messages, max = 900 }) {
  if (!env.ANTHROPIC_API_KEY) return cfClaude(env, { system, messages, max });
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({ model: CLAUDE_MODEL, max_tokens: max, system, messages }) });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error?.message || 'Claude xatosi');
  return j.content.filter(c => c.type === 'text').map(c => c.text).join('');
}
const imgBlock = b64 => ({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: b64 } });
const jsonOf = t => { const m = t.match(/\{[\s\S]*\}/); if (!m) throw new Error('AI javobi tushunarsiz'); return JSON.parse(m[0]); };

const CHAT_SYS_BASE = `Siz "Barber Book" ilovasining AI stilistisiz: soch turmagi, soqol, yuz shakliga mos uslub va soch parvarishi bo'yicha mutaxassis.
Qoidalar: LANGRULE; do'stona, aniq va qisqa (6-8 gapdan oshmasin); kerak bo'lsa 2-3 ta aniq variant bering va nega mos kelishini yuz shakli/soch turiga bog'lab tushuntiring.
Narx, barber yoki bo'sh vaqtlarni o'ylab topmang — bron uchun foydalanuvchini ilovadagi "Barberlar" va "Xarita" bo'limiga yo'naltiring. Tibbiy tashxis qo'ymang (jiddiy soch/teri muammosida shifokorga murojaat qilishni tavsiya qiling). Mavzudan chetga chiqmang.`;
const LANG_RULE = { uz: "o'zbek tilida (lotin yozuvi) javob bering", ru: "FAQAT rus tilida (ruscha, tabiiy va muloyim uslubda; kirill yozuvi) javob bering — foydalanuvchining tili: rus. O'zbekcha yozmang" };
const chatSys = l => CHAT_SYS_BASE.replace('LANGRULE', LANG_RULE[l] || LANG_RULE.uz);
// foydalanuvchiga ko'rinadigan matn maydonlari tili (tahlil JSON'i uchun)
const ANALYZE_LANG = { uz: '', ru: '\n\nOUTPUT LANGUAGE: the user speaks Russian. Write EVERY user-facing string value (reason, face_shape_uz, hair.type, hair.length, hair.density, facial_hair, summary_uz, styles[].name_uz, styles[].why_uz) in natural, fluent Russian (Cyrillic) — NOT Uzbek — despite the "_uz" field-name suffix and the Uzbek hints above (e.g. gender-neutral Russian: "овальное", "прямые", "средняя", "густые", "короткая"). Keep JSON keys, enum values and edit_prompt_en exactly as specified (edit_prompt_en stays English).' };

const ANALYZE_SYS_BASE = `Siz professional stilistsiz. Foydalanuvchi selfi yuboradi. Faqat JSON qaytaring (boshqa matn yo'q):
{"usable":bool,"reason":"usable=false bo'lsa o'zbekcha sabab (yuz ko'rinmaydi / bir nechta odam / juda qorong'i yoki xira / bosh kiyim sochni yopgan / yuz yon tomondan)",
"gender":"male|female|unknown","face_shape":"oval|round|square|rectangle|heart|diamond|triangle","face_shape_uz":"o'zbekcha nom","confidence":0..1,
"hair":{"type":"o'zbekcha: tekis/to'lqinli/jingalak","length":"qisqa/o'rta/uzun","density":"siyrak/o'rtacha/qalin"},"facial_hair":"o'zbekcha tavsif yoki yo'q",
"summary_uz":"2-3 gap: yuz shakli, peshona/jag' xususiyati va nimaga e'tibor berish kerakligi",
"styles":[{"name_uz":"uslub nomi","why_uz":"1-2 gap nega aynan shu yuzga mos","edit_prompt_en":"inglizcha aniq tavsif: soch uzunligi, yon tomonlar, tepa qismi, fade/taper, soch yo'nalishi, soqol o'zgarmaydi"}]}
Aynan 4 ta turli, amalda ishlaydigan uslub bering (qisqa/o'rta/klassik/zamonaviy xilma-xil), foydalanuvchining soch turi va zichligiga REAL mos bo'lsin. Aniq bilmasangiz confidence ni pasaytiring — o'ylab topmang.`;
const analyzeSys = l => ANALYZE_SYS_BASE + (ANALYZE_LANG[l] || '');


/* Kalitsiz (Workers AI) rejim: kichik model faqat yuz shakli/soch turini belgilaydi, uslublar tayyor jadvaldan tanlanadi (barqaror natija) */
const SHAPE_NAME = { oval: ['ovalsimon', 'овальное'], round: ['dumaloq', 'круглое'], square: ['kvadrat', 'квадратное'], rectangle: ["to'rtburchak", 'прямоугольное'], heart: ['yurak shaklidagi', 'сердцевидное'], diamond: ['romb shaklidagi', 'ромбовидное'], triangle: ['uchburchak', 'треугольное'] };
const HAIR_T = { straight: ['tekis', 'прямые'], wavy: ["to'lqinli", 'волнистые'], curly: ['jingalak', 'кудрявые'] };
const HAIR_L = { short: ['qisqa', 'короткие'], medium: ["o'rta", 'средние'], long: ['uzun', 'длинные'] };
const HAIR_D = { thin: ['siyrak', 'редкие'], medium: ["o'rtacha", 'средней густоты'], thick: ['qalin', 'густые'] };
const STY = {
  crop: ['Teksturali krop', 'Текстурный кроп', 'short textured crop haircut, mid skin fade on the sides, messy textured fringe', "yon tomonlari qisqa, tepasi tabiiy teksturali — yuzni toza va ochiq qiladi", 'короткие бока и фактурная чёлка — открывает лицо и выглядит аккуратно'],
  side: ['Klassik yon bo\'lak', 'Классический боковой пробор', 'classic side part haircut, tapered sides, neatly combed', "klassik va ishonchli ko'rinish, har qanday vaziyatga mos", 'классический и уверенный образ, подходит для любого случая'],
  pomp: ['Pompadur', 'Помпадур', 'modern pompadour, volume on top swept back, low fade on the sides', "tepada hajm yuzni cho'ziq ko'rsatadi va nisbatni muvozanatlaydi", 'объём сверху визуально вытягивает лицо и балансирует пропорции'],
  under: ['Andekat', 'Андеркат', 'undercut, short faded sides, longer slicked back top', "kontrastli yon tomonlar va silliq tepa — zamonaviy va kuchli", 'контрастные бока и зачёс назад — современно и выразительно'],
  buzz: ['Qisqa mashinka (buzz)', 'Короткая машинка (баззкат)', 'short even buzz cut, clean edges', "parvarishi oson, aniq jag' chizig'ini ta'kidlaydi", 'проще в уходе, подчёркивает линию челюсти'],
  quiff: ['Kvif', 'Квифф', 'quiff hairstyle, voluminous front lifted up, short tapered sides', "peshona tepasida hajm — yuzga balandlik va dinamika beradi", 'объём спереди добавляет высоту и динамику'],
  fcrop: ['Fransuz krop', 'Французский кроп', 'french crop, short forward fringe, skin fade on the sides', "qisqa peshona popugi yuzning uzun qismini muvozanatlaydi", 'короткая чёлка вперёд уравновешивает вытянутые пропорции'],
  flow: ["O'rta uzun soch", 'Средняя длина', 'medium length layered hair, swept back naturally, soft flow', "yumshoq qatlamlar chiziqlarni yumshatadi", 'мягкие слои смягчают черты лица'],
  tfringe: ['Taper fade + teksturali popuk', 'Тейпер-фейд с текстурной чёлкой', 'taper fade on the sides with a textured, slightly messy forward fringe covering the upper part of the forehead, medium-short length on top', "peshonani qisman yopib, yuz nisbatini muvozanatlaydi — hozirgi eng ommabop uslub", 'частично прикрывает лоб и балансирует пропорции — самый популярный сейчас стиль'],
  comma: ['Koreyscha comma hair', 'Корейская чёлка «запятая»', 'Korean comma hair: soft see-through fringe curving like a comma over the forehead, medium-length top, short tapered sides', "yengil egilgan popuk peshonani yumshoq ochadi, toza va yosh ko'rinish beradi", 'лёгкая чёлка-запятая мягко открывает лоб, выглядит свежо и молодо'],
  euro: ['Yevrokat (o\'rtadan ajratilgan)', 'Евро-кат (центральный пробор)', 'modern curtain hair with a center part, medium length, soft texture, tapered sides', "o'rtadan ajratilgan yumshoq soch yuz chiziqlarini ramkalaydi", 'мягкие пряди с центральным пробором обрамляют лицо'],
  twob: ['Two-block (ikki qatlamli)', 'Двухблочная стрижка', 'two-block haircut: short faded back and sides, longer textured top falling forward naturally', "yon tomonlari qisqa, tepasi uzunroq — zamonaviy va parvarishi oson", 'короткие бока и длиннее верх — современно и легко в укладке'],
  slick: ['Slick back (orqaga taralgan)', 'Слик-бэк', 'natural slicked back hair with soft texture, tapered sides, not too glossy', "toza, tartibli va ishonchli ko'rinish", 'аккуратный и уверенный образ'],
  bob: ['Kare (bob)', 'Каре (боб)', "chin length bob haircut, smooth and shiny", "jag' chizig'ini ta'kidlaydi, parvarishi oson", 'подчёркивает линию челюсти, легко укладывать'],
  layers: ['Uzun qatlamli soch', 'Длинные слои', 'long layered hair with soft face framing layers', "qatlamlar yuz atrofida yumshoq ramka hosil qiladi", 'слои мягко обрамляют лицо'],
  pixie: ['Pixie (qisqa)', 'Пикси', 'short pixie haircut with textured top', "yuz xususiyatlarini ochib, zamonaviy ko'rinish beradi", 'открывает черты лица, выглядит современно'],
  lob: ["Lob (o'rta kare)", 'Лоб (удлинённое каре)', 'long bob (lob) haircut at shoulder length, soft waves', "universal va yumshoq, ko'pchilik yuzga yarashadi", 'универсальный и мягкий, подходит большинству'],
};
const FIT = {
  crop: { oval: 3, round: 2, square: 3, rectangle: 2, heart: 2, diamond: 3, triangle: 2 }, side: { oval: 3, round: 2, square: 3, rectangle: 2, heart: 2, diamond: 1, triangle: 2 },
  pomp: { oval: 2, round: 3, square: 1, rectangle: 0, heart: 1, diamond: 1, triangle: 3 }, under: { oval: 2, round: 3, square: 2, rectangle: 0, heart: 1, diamond: 1, triangle: 2 },
  buzz: { oval: 1, round: 0, square: 3, rectangle: 1, heart: 0, diamond: 1, triangle: 0 }, quiff: { oval: 3, round: 3, square: 1, rectangle: 0, heart: 1, diamond: 1, triangle: 3 },
  fcrop: { oval: 2, round: 1, square: 3, rectangle: 3, heart: 3, diamond: 3, triangle: 1 }, flow: { oval: 2, round: 1, square: 1, rectangle: 3, heart: 3, diamond: 3, triangle: 1 },
  tfringe: { oval: 3, round: 2, square: 2, rectangle: 3, heart: 3, diamond: 3, triangle: 2 }, comma: { oval: 3, round: 1, square: 1, rectangle: 3, heart: 3, diamond: 3, triangle: 1 },
  euro: { oval: 3, round: 1, square: 1, rectangle: 3, heart: 3, diamond: 2, triangle: 1 }, twob: { oval: 3, round: 2, square: 2, rectangle: 3, heart: 2, diamond: 2, triangle: 2 },
  slick: { oval: 3, round: 2, square: 3, rectangle: 1, heart: 1, diamond: 1, triangle: 2 },
};
const TREND = { tfringe: 1.5, comma: 1.5, euro: 1.5, twob: 1.5, crop: 0.5, fcrop: 0.5 }, FRINGE = new Set(['tfringe', 'comma', 'euro', 'fcrop', 'twob']);
// Uslublarni yuz shakli + peshona + yuz uzunligi + soch turi/zichligi/uzunligi bo'yicha ballaydi; 2 ta eng mos + trend uslublar, xilma-xillik bilan
function rankStyles(shape, forehead, flen, ht, hl, hd, beard) {
  const tall = new Set(['pomp', 'quiff', 'slick', 'under']), res = [];
  for (const k of Object.keys(FIT)) {
    let sc = FIT[k][shape] + (TREND[k] || 0);
    if (forehead === 'high') sc += tall.has(k) ? -2.5 : (FRINGE.has(k) ? 1 : 0);
    if (forehead === 'low' && FRINGE.has(k)) sc -= 0.5;
    if (flen === 'long' && (k === 'pomp' || k === 'quiff')) sc -= 2;
    if (hd === 'thin' && (k === 'pomp' || k === 'quiff')) sc -= 2;
    if (ht === 'curly' && ['under', 'pomp', 'fcrop', 'comma', 'slick'].includes(k)) sc -= 2;
    if (hl === 'short' && ['flow', 'euro', 'comma'].includes(k)) sc -= 1;
    if (beard && k === 'buzz') sc -= 0.5;
    res.push([k, sc]);
  }
  res.sort((a, b) => b[1] - a[1]);
  const out = []; let fr = 0;
  for (const [k] of res) { if (FRINGE.has(k) && fr >= 2) continue; out.push(k); if (FRINGE.has(k)) fr++; if (out.length === 4) break; }
  out.more = res.map(r => r[0]).filter(k => !out.includes(k)).slice(0, 6);
  return out;
}
const pickKey = (txt, obj, def) => { const t = String(txt || '').toLowerCase(); for (const k of Object.keys(obj)) if (t.includes(k)) return k; return def; };
async function analyzeFaceCF(env, img, l) {
  const ru = l === 'ru', I = ru ? 1 : 0;
  const sys = 'You classify a selfie. Answer with ONE line of JSON only, no explanation. Format example: {"face_visible":true,"gender":"male","face_shape":"oval","hair_type":"straight","hair_length":"short","hair_density":"medium","facial_hair":"none","hair_color":"dark brown","forehead":"high","face_length":"average"} . forehead is high|average|low (high if the forehead is taller than about one third of the face); face_length is long|average|short (long if the face is much longer than it is wide). Allowed values: hair_color black|dark brown|brown|light brown|blond|red|gray; gender male|female; face_shape oval|round|square|rectangle|heart|diamond|triangle; hair_type straight|wavy|curly; hair_length short|medium|long; hair_density thin|medium|thick; facial_hair none|stubble|beard; face_visible true|false.';
  let raw = '';
  for (let a = 0; a < 2 && !raw; a++) { try { raw = await claude(env, { system: sys, max: 200, messages: [{ role: 'user', content: [imgBlock(img), { type: 'text', text: 'Classify this face. JSON only.' }] }] }); } catch (e) { if (a) throw e; } }
  let j = {}; try { j = JSON.parse((raw.match(/\{[\s\S]*?\}/) || ['{}'])[0]); } catch { /* matn bo'yicha qidiramiz */ }
  if (j.face_visible === false || /"face_visible"\s*:\s*false/.test(raw)) return { usable: false, reason: T(l, 'aiIncomplete') };
  const shape = pickKey(j.face_shape || raw, SHAPE_NAME, 'oval'), female = String(j.gender || '').toLowerCase().startsWith('f');
  const ht = pickKey(j.hair_type, HAIR_T, 'straight'), hl = pickKey(j.hair_length, HAIR_L, 'short'), hd = pickKey(j.hair_density, HAIR_D, 'medium');
  const beard = ['stubble', 'beard'].includes(String(j.facial_hair).toLowerCase());
  const fh = pickKey(j.forehead, { high: 1, average: 1, low: 1 }, 'average'), fl = pickKey(j.face_length, { long: 1, average: 1, short: 1 }, 'average'), keys = female ? ['bob', 'layers', 'pixie', 'lob'] : rankStyles(shape, fh, fl, ht, hl, hd, beard);
  const sn = SHAPE_NAME[shape][I];
  const mkSty = k => ({ name_uz: STY[k][I], why_uz: STY[k][3 + I], edit_prompt_en: STY[k][2] + `, natural uniform ${HC} hair color exactly like the original, no highlights, no streaks, no dye` + (beard ? ', keep the beard unchanged' : '') });
  const HC = pickKey(String(j.hair_color || '').replace('dark brown', 'darkbrown').replace('light brown', 'lightbrown'), { black: 1, darkbrown: 1, lightbrown: 1, brown: 1, blond: 1, red: 1, gray: 1 }, 'darkbrown').replace('darkbrown', 'dark brown').replace('lightbrown', 'light brown');
  return {
    usable: true, gender: female ? 'female' : 'male', face_shape: shape, face_shape_uz: sn, confidence: 0.6,
    hair: { type: HAIR_T[ht][I], length: HAIR_L[hl][I], density: HAIR_D[hd][I] },
    facial_hair: beard ? (ru ? 'есть' : 'bor') : (ru ? 'нет' : "yo'q"),
    summary_uz: ru ? `Форма лица: ${sn}. Волосы: ${HAIR_T[ht][1]}, ${HAIR_L[hl][1]}, ${HAIR_D[hd][1]}. Ниже стили, которые лучше всего сбалансируют ваши пропорции.` : `Yuz shakli: ${sn}. Soch: ${HAIR_T[ht][0]}, ${HAIR_L[hl][0]}, ${HAIR_D[hd][0]}. Quyida yuz nisbatlaringizni eng yaxshi muvozanatlaydigan uslublar.`,
    styles: keys.map(mkSty), more: (keys.more || []).map(mkSty),
  };
}
async function analyzeFace(env, img, l) {
  if (!env.ANTHROPIC_API_KEY) return analyzeFaceCF(env, img, l);
  const out = jsonOf(await claude(env, { system: analyzeSys(l), max: 1500, messages: [{ role: 'user', content: [imgBlock(img), { type: 'text', text: 'Yuzni tahlil qiling.' }] }] }));
  if (out.usable && (!Array.isArray(out.styles) || out.styles.length < 4)) { out.usable = false; out.reason = T(l, 'aiIncomplete'); }
  if (out.styles) out.styles = out.styles.slice(0, 4).map(s => ({ name_uz: clean(s.name_uz, 60), why_uz: clean(s.why_uz, 300), edit_prompt_en: clean(s.edit_prompt_en, 500) }));
  return out;
}
// Rasmda uslubni chizadi; Claude asl rasm bilan solishtirib tekshiradi (bir marta qayta urinadi)
let CF_IMG_OK = null; // ishlagan model (isolyat xotirasida)
const CF_EDIT_MODELS = ['@cf/black-forest-labs/flux-2-klein-4b', '@cf/black-forest-labs/flux-2-klein-9b', '@cf/black-forest-labs/flux-2-dev'];
async function cfEditFlux(env, model, img, prompt, w, h) {
  const fd = new FormData();
  fd.append('prompt', prompt); fd.append('input_image_0', new Blob([bytesOf(img)], { type: 'image/jpeg' }), 'photo.jpg');
  fd.append('width', String(w)); fd.append('height', String(h));
  const fr = new Response(fd);
  const r = await env.AI.run(model, { multipart: { body: fr.body, contentType: fr.headers.get('content-type') } });
  const b64 = typeof r === 'string' ? r : r?.image;
  if (!b64 || b64.length < 1000) throw new Error('bo\'sh javob');
  return b64;
}
async function genStyleCF(env, img, style, size) {
  const [W, H] = (size || '1024x1536').split('x').map(Number), sc = 1024 / Math.max(W, H), w = Math.round(W * sc / 16) * 16, h = Math.round(H * sc / 16) * 16;
  const prompt = `Photo edit. Change ONLY the hair on the head to: ${style}. Everything else must stay exactly identical to the input photo: the face and its exact shape, jawline, chin, cheeks, forehead, ears, nose, eyes, eyebrows, lips, skin texture and blemishes, facial hair, expression, head angle, neck, clothing, background and lighting. Do not beautify, slim, smooth or reshape the face; do not change age or skin tone. Keep the new haircut natural, moderate and wearable (not exaggerated, not glossy, no gel shine, matte finish), keep the same hair color, hair thickness and head size as the original, with a realistic hairline and fine natural hair strands. The result must look like an unedited real photograph taken with the same camera.`;
  const order = CF_IMG_OK ? [CF_IMG_OK] : CF_EDIT_MODELS; let last = null;
  for (const m of order) {
    try { const image = await cfEditFlux(env, m, img, prompt, w, h); CF_IMG_OK = m; return { image, verified: false, checked: false }; }
    catch (e) { last = e; }
  }
  CF_IMG_OK = null;
  throw new Error(String(last?.message || 'rasm modeli mavjud emas').slice(0, 120));
}
async function genStyle(env, img, style, size) {
  if (!env.OPENAI_API_KEY) return genStyleCF(env, img, style, size);
  const prompt = `Edit this photo: change ONLY the hairstyle to: ${style}. Keep the exact same person: identical face, facial features, skin tone and texture, facial hair, expression, age, head pose and angle, clothing, background and lighting. Photorealistic result with natural hair texture, realistic hairline and natural shading — no stylization, no cartoon look, no text, no watermark.`;
  let best = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    const fd = new FormData();
    fd.append('model', 'gpt-image-1'); fd.append('prompt', prompt); fd.append('size', size); fd.append('quality', 'medium'); fd.append('input_fidelity', 'high'); fd.append('output_format', 'jpeg'); fd.append('output_compression', '85'); fd.append('n', '1');
    fd.append('image', new Blob([bytesOf(img)], { type: 'image/jpeg' }), 'photo.jpg');
    const r = await fetch('https://api.openai.com/v1/images/edits', { method: 'POST', headers: { Authorization: `Bearer ${env.OPENAI_API_KEY}` }, body: fd });
    const j = await r.json();
    if (!r.ok) { if (best) break; try { return await genStyleCF(env, img, style, size); } catch (e2) { throw new Error(`OpenAI: ${(j.error?.message || 'xato').slice(0, 100)} | CF: ${String(e2.message).slice(0, 100)}`); } }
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
  try { await fetch(`${env.TG_API || 'https://api.telegram.org'}/bot${env.BOT_TOKEN}/sendPhoto`, { method: 'POST', body: fd }); } catch { /* ignore */ }
}

// Uzoq ishlaydigan ish (tahlil + 4 rasm): Durable Object alarmi ichida, webhook'dan mustaqil
async function runStyleJob(env, job) {
  const { chat, img, w, h, origin } = job, l = job.lang === 'ru' ? 'ru' : 'uz';
  try {
    const an = await analyzeFace(env, img, l);
    if (!an.usable) return void await say(env, chat, T(l, 'badSelfie', { reason: an.reason }));
    await run(env, 'INSERT OR REPLACE INTO ai_ctx(tg_id,summary) VALUES(?,?)', chat, T(l, 'ctx', { shape: an.face_shape_uz, hair: `${an.hair?.type}, ${an.hair?.length}, ${an.hair?.density}`, summary: an.summary_uz }));
    await say(env, chat, T(l, 'analysis', { an }));
    const size = h >= w ? '1024x1536' : '1536x1024';
    await aiPhotoTable(env);
    await run(env, 'INSERT OR REPLACE INTO ai_photo(tg_id,file_id,w,h,more,at) VALUES(?,?,?,?,?,?)', chat, job.file_id || null, w, h, JSON.stringify(an.more || []), Date.now());
    let okc = 0; const errs = [];
    await Promise.allSettled(an.styles.map(async (s, i) => {
      try {
        const r = await genStyle(env, img, s.edit_prompt_en, size);
        okc++;
        await sendPhoto(env, chat, r.image, `${i + 1}. <b>${esc(s.name_uz)}</b>\n${esc(s.why_uz)}\n\n${r.verified ? T(l, 'styleOk') : T(l, 'styleWarn')}`,
          ikb([[{ text: T(l, 'btnStyle'), web_app: wa(origin, `?style=${encodeURIComponent(s.name_uz)}`) }]]));
      } catch (e) { errs.push([i + 1, String(e.message).slice(0, 120)]); }
    }));
    if (okc) for (const [i, msg] of errs) await say(env, chat, T(l, 'styleFail', { i, msg }));
    else if (errs.length) await say(env, chat, l === 'ru' ? 'Не удалось нарисовать варианты: модель генерации сейчас недоступна. Анализ и советы выше остаются в силе — покажите их барберу.' : "Rasmda chizish hozircha ishlamadi: rasm modeli mavjud emas. Yuqoridagi tahlil va tavsiyalar kuchda — barberga ko'rsating.");
    await say(env, chat, T(l, okc ? 'jobDone' : 'jobNone'));
    if (okc && an.more?.length) {
      const rows = []; an.more.forEach((m, i) => { if (i % 2 === 0) rows.push([]); rows[rows.length - 1].push({ text: m.name_uz.slice(0, 28), callback_data: `ps:${i}` }); });
      await say(env, chat, l === 'ru' ? '✨ <b>Хотите примерить другой стиль?</b>\nНажмите — нарисую его на вашем фото, лицо останется прежним.' : "✨ <b>Boshqa uslubni sinab ko'rmoqchimisiz?</b>\nTugmani bosing — o'sha uslubni sizning rasmingizda chizaman, yuz o'zgarmaydi.", ikb(rows));
    }
  } catch (e) { await say(env, chat, T(l, 'jobErr', { msg: String(e.message).slice(0, 150) })); }
}

let aiPhotoMig = null;
const aiPhotoTable = env => aiPhotoMig || (aiPhotoMig = env.DB.prepare('CREATE TABLE IF NOT EXISTS ai_photo(tg_id INTEGER PRIMARY KEY, file_id TEXT, w INTEGER, h INTEGER, more TEXT, at INTEGER)').run().then(() => 1, e => { aiPhotoMig = null; throw e; }));
// Bitta tanlangan uslubni sinash (Durable Object alarmi ichida)
async function runOneStyle(env, job) {
  const { chat, img, w, h, style, origin } = job, l = job.lang === 'ru' ? 'ru' : 'uz';
  try {
    const r = await genStyle(env, img, style.edit_prompt_en, h >= w ? '1024x1536' : '1536x1024');
    await sendPhoto(env, chat, r.image, `<b>${esc(style.name_uz)}</b>\n${esc(style.why_uz)}\n\n${r.verified ? T(l, 'styleOk') : T(l, 'styleWarn')}`, ikb([[{ text: T(l, 'btnStyle'), web_app: wa(origin, `?style=${encodeURIComponent(style.name_uz)}`) }]]));
  } catch (e) { await say(env, chat, T(l, 'styleFail', { i: '', msg: String(e.message).slice(0, 120) })); }
}

export class StyleJob {
  constructor(state, env) { this.state = state; this.env = env; }
  async fetch(req) { await this.state.storage.put('job', await req.json()); await this.state.storage.setAlarm(Date.now() + 100); return new Response('ok'); }
  async alarm() { const job = await this.state.storage.get('job'); if (!job) return; await this.state.storage.delete('job'); await (job.kind === 'one' ? runOneStyle : runStyleJob)(this.env, job); }
}

async function aiPhoto(env, m, origin, l) {
  const chat = m.chat.id;
  if (!hasPhoto(env)) return say(env, chat, T(l, 'aiOffPhoto'));
  if (!(await aiLimit(env, chat, 'analyze', 6))) return say(env, chat, T(l, 'limitPhoto'));
  const ph = m.photo[m.photo.length - 1];
  await say(env, chat, T(l, 'photoGot'));
  const f = await tg(env, 'getFile', { file_id: ph.file_id });
  if (!f?.ok) return say(env, chat, T(l, 'noFile'));
  const buf = new Uint8Array(await (await fetch(`${env.TG_API || 'https://api.telegram.org'}/file/bot${env.BOT_TOKEN}/${f.result.file_path}`)).arrayBuffer());
  if (buf.length > 3_000_000) return say(env, chat, T(l, 'bigPhoto'));
  let bin = ''; for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
  const stub = env.JOB.get(env.JOB.newUniqueId());
  await stub.fetch('https://job/run', { method: 'POST', body: JSON.stringify({ chat, img: btoa(bin), w: ph.width, h: ph.height, origin, lang: l, file_id: ph.file_id }) });
}

async function aiText(env, m, l) {
  const chat = m.chat.id;
  if (!hasChat(env)) return say(env, chat, T(l, 'aiOff'));
  if (!(await aiLimit(env, chat, 'chat', 60))) return say(env, chat, T(l, 'limitChat'));
  tg(env, 'sendChatAction', { chat_id: chat, action: 'typing' });
  await run(env, 'INSERT INTO ai_chat(tg_id,role,content) VALUES(?,?,?)', chat, 'user', clean(m.text, 1500));
  const hist = (await q(env, 'SELECT role,content FROM ai_chat WHERE tg_id=? ORDER BY id DESC LIMIT 10', chat)).reverse();
  while (hist.length && hist[0].role !== 'user') hist.shift();
  const c = await one(env, 'SELECT summary FROM ai_ctx WHERE tg_id=?', chat);
  try {
    const reply = await claude(env, { system: chatSys(l) + (c ? `\n\nFoydalanuvchi rasmi tahlili (ishoning): ${c.summary}` : '') + "\nFoydalanuvchi bilan Telegram botda suhbatlashasiz; rasm yuborsa 4 uslubni rasmda ko'rsata olishingizni eslating.", messages: hist, max: 700 });
    await run(env, 'INSERT INTO ai_chat(tg_id,role,content) VALUES(?,?,?)', chat, 'assistant', reply);
    await run(env, 'DELETE FROM ai_chat WHERE tg_id=? AND id NOT IN (SELECT id FROM ai_chat WHERE tg_id=? ORDER BY id DESC LIMIT 20)', chat, chat);
    return tg(env, 'sendMessage', { chat_id: chat, text: reply });
  } catch { return say(env, chat, T(l, 'aiBusy')); }
}

/* ---------- API ---------- */
async function api(req, env, url, ctx) {
  const user = await verify(env, req.headers.get('X-Init-Data') || '');
  if (!user) return trErr(fail('Telegram orqali oching', 401), initLang(req));
  if (url.pathname === '/api/roads' || url.pathname === '/api/tilecheck') { // xarita backend (E): DB yozuvisiz, auth'dan keyin
    if (req.method !== 'GET') return trErr(fail("Usul noto'g'ri", 405), langOf(user.language_code));
    return trErr(await (url.pathname === '/api/roads' ? roadsRoute(env, url, ctx, user) : tilecheckRoute(env)), langOf(user.language_code));
  }
  await ensureLang(env);
  const name = `${user.first_name || ''} ${user.last_name || ''}`.trim();
  // birinchi murojaatda til Telegram language_code'dan; keyin saqlangan (aniq tanlov) ustun turadi
  const row = await one(env, 'INSERT INTO users(tg_id,name,username,lang) VALUES(?,?,?,?) ON CONFLICT(tg_id) DO UPDATE SET name=excluded.name, username=excluded.username, lang=COALESCE(users.lang, excluded.lang) RETURNING lang', user.id, name, user.username || null, langOf(user.language_code));
  const L = row && row.lang === 'ru' ? 'ru' : 'uz';
  return trErr(await apiCore(req, env, url, ctx, user, L, name), L);
}
// ko'rinadigan barber: mavjud va faol (yoki egasi o'zi)
async function visBarber(env, id, user) {
  const n = Number(id); if (!Number.isInteger(n)) return null;
  const b = await one(env, 'SELECT id,name,active,tg_id FROM barbers WHERE id=?', n);
  return b && (b.active || b.tg_id === user.id) ? b : null;
}
async function apiCore(req, env, url, ctx, user, L, name) {
  const path = url.pathname, m = req.method;
  let body = m === 'POST' ? await req.json().catch(() => null) : {};
  if (!body || typeof body !== 'object' || Array.isArray(body)) body = {};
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
    if (!b || (!b.active && b.tg_id !== user.id)) return fail('Topilmadi', 404);
    delete b.tg_id;
    b.reviews = (await q(env, 'SELECT r.client_name,r.rating,r.text,r.created_at,(SELECT text FROM review_replies WHERE review_id=r.id) reply FROM reviews r WHERE r.barber_id=? ORDER BY r.id DESC LIMIT 20', b.id)).map(r => delName(r, L));
    b.gallery = (await q(env, 'SELECT id FROM gallery WHERE barber_id=? ORDER BY id DESC', b.id)).map(r => `/gal/${r.id}`);
    b.days_off = (await q(env, 'SELECT date FROM days_off WHERE barber_id=? AND date>=?', b.id, nowT().date)).map(r => r.date);
    return json(b);
  }
  if (m === 'GET' && path === '/api/slots') {
    const b = await barber(env, { id: +sp.get('barber') }); if (!b || (!b.active && b.tg_id !== user.id)) return fail('Topilmadi', 404);
    const ids = (sp.get('services') || '').split(',').map(Number);
    const qm = Math.round(+sp.get('minutes'));
    const minutes = Math.min(480, Math.max(10, qm || b.services.filter(s => ids.includes(s.id)).reduce((a, s) => a + s.minutes, 0) || 30));
    return json({ slots: await freeSlots(env, b, sp.get('date'), minutes, +sp.get('exclude') || 0), minutes });
  }
  if (m === 'POST' && path === '/api/book') {
    const b = await barber(env, { id: +body.barber });
    if (!b || !b.active) return fail('Barber topilmadi', 404);
    if (b.tg_id === user.id) return fail("O'zingizga bron qila olmaysiz");
    const bids = idList(body.services), chosen = b.services.filter(s => bids.includes(s.id));
    if (!chosen.length) return fail('Xizmatni tanlang');
    const phone = clean(body.phone, 20); if (!PHONE.test(phone)) return fail("Telefon raqamini to'g'ri kiriting");
    const minutes = chosen.reduce((a, s) => a + s.minutes, 0);
    if (!validDate(body.date) || !/^\d{2}:\d{2}$/.test(body.time || '')) return fail("Sana yoki vaqt noto'g'ri");
    if (body.date > addDays(nowT().date, HORIZON)) return fail("Sana yoki vaqt noto'g'ri");
    if (!(await freeSlots(env, b, body.date, minutes)).includes(body.time)) return fail("Bu vaqt band bo'lib qoldi, boshqasini tanlang", 409);
    const n = await one(env, "SELECT COUNT(*) c FROM bookings WHERE client_id=? AND status IN ('pending','confirmed') AND date>=?", user.id, nowT().date);
    if (n.c >= 5) return fail("Faol bronlar soni 5 tadan oshmasin");
    const prev = await one(env, "SELECT 1 x FROM bookings WHERE client_id=? AND barber_id=? AND status IN ('pending','confirmed','done')", user.id, b.id);
    const gross = chosen.reduce((a, s) => a + s.price, 0), total = !prev && b.discount ? Math.round(gross * (100 - b.discount) / 100) : gross;
    const start = toMin(body.time), svc = chosen.map(s => s.name).join(', ');
    // atomik: band bo'lsa yoki faol bronlar 5 ta bo'lsa qo'shilmaydi (bitta SQL ichida — parallel so'rovlar ham o'tolmaydi)
    const today = nowT().date;
    const r = await run(env, `INSERT INTO bookings(barber_id,client_id,client_name,client_phone,services,total,minutes,date,start,note)
      SELECT ?,?,?,?,?,?,?,?,?,? WHERE NOT EXISTS (SELECT 1 FROM bookings WHERE barber_id=? AND date=? AND status IN ('pending','confirmed') AND start < ? AND start+minutes > ?)
      AND (SELECT COUNT(*) FROM bookings WHERE client_id=? AND status IN ('pending','confirmed') AND date>=?) < 5`,
      b.id, user.id, name, phone, svc, total, minutes, body.date, start, (!prev && b.discount ? `[−${b.discount}% birinchi tashrif] ` : '') + clean(body.note, 200), b.id, body.date, start + minutes, start, user.id, today);
    if (!r.meta.changes) {
      const n2 = await one(env, "SELECT COUNT(*) c FROM bookings WHERE client_id=? AND status IN ('pending','confirmed') AND date>=?", user.id, today);
      if (n2.c >= 5) return fail("Faol bronlar soni 5 tadan oshmasin");
      return fail("Bu vaqt band bo'lib qoldi, boshqasini tanlang", 409);
    }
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
    if (b) await sayT(env, b.tg_id, 'clCancelled', { k });
    await freed(env, k.barber_id, k.date, url.origin);
    return json({ ok: true });
  }
  if (m === 'POST' && path === '/api/review') {
    const k = await one(env, 'SELECT * FROM bookings WHERE id=? AND client_id=?', +body.booking, user.id);
    if (!k || k.status !== 'done') return fail('Faqat yakunlangan bronga sharh yoziladi');
    const r = Math.round(+body.rating); if (!(r >= 1 && r <= 5)) return fail('Baho 1-5');
    await run(env, 'INSERT INTO reviews(booking_id,barber_id,client_id,client_name,rating,text) VALUES(?,?,?,?,?,?) ON CONFLICT(booking_id) DO UPDATE SET rating=excluded.rating, text=excluded.text', k.id, k.barber_id, user.id, k.client_name, r, clean(body.text, 400));
    return json({ ok: true });
  }
  if (m === 'GET' && path === '/api/me') return json({ id: user.id, lang: L, barber: await barber(env, { tg_id: user.id }) });
  if (m === 'POST' && path === '/api/lang') {
    if (body.lang !== 'uz' && body.lang !== 'ru') return fail("Til noto'g'ri");
    await run(env, 'UPDATE users SET lang=? WHERE tg_id=?', body.lang, user.id);
    return json({ lang: body.lang });
  }

  if (m === 'POST' && path === '/api/barber/save') {
    const nm = clean(body.name, 60); if (nm.length < 2) return fail('Ismingizni kiriting');
    const phone = clean(body.phone, 20); if (!PHONE.test(phone)) return fail("Telefon raqamini to'g'ri kiriting");
    const lat = parseFloat(body.lat), lng = parseFloat(body.lng);
    if (!isFinite(lat) || !isFinite(lng)) return fail("Joylashuvni belgilang ('Joylashuvim' tugmasi)");
    if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return fail("Joylashuv noto'g'ri");
    const ws = String(body.work_start || '09:00'), we = String(body.work_end || '20:00'), HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;
    if (!HHMM.test(ws) || !HHMM.test(we) || toMin(ws) >= toMin(we)) return fail("Ish vaqti noto'g'ri");
    const days = String(body.days || '1111110'); if (!/^[01]{7}$/.test(days) || !days.includes('1')) return fail('Kamida bitta ish kunini tanlang');
    const svcs = (Array.isArray(body.services) ? body.services : []).slice(0, 20).filter(s => s && typeof s === 'object').map(s => ({ name: clean(s.name, 50), price: Math.round(+s.price), minutes: Math.round(+s.minutes || 30) }))
      .filter(s => s.name && Number.isFinite(s.price) && s.price > 0 && s.price <= 100_000_000 && s.minutes >= 10 && s.minutes <= 480);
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
    const mm = /^data:image\/jpeg;base64,(\/9j\/[A-Za-z0-9+/]+=*)$/.exec(typeof body.image === 'string' ? body.image : ''); if (!mm || mm[1].length > 1_400_000) return fail("Rasm noto'g'ri yoki juda katta");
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
    return json({ bookings: rows.map(r => delName(r, L)), month_done: st.n, month_sum: st.s });
  }
  if (m === 'POST' && (g = path.match(/^\/api\/barber\/bookings\/(\d+)\/status$/))) {
    const b = await barber(env, { tg_id: user.id }); const k = await one(env, 'SELECT * FROM bookings WHERE id=?', +g[1]);
    if (!b || !k || k.barber_id !== b.id) return fail('Topilmadi', 404);
    const ok = { pending: ['confirmed', 'cancelled'], confirmed: ['done', 'cancelled', 'noshow'] }[k.status] || [];
    if (!ok.includes(body.status)) return fail('Bu amal mumkin emas');
    if (body.status === 'done' || body.status === 'noshow') { // xizmat vaqti kelmaguncha yakunlab bo'lmaydi (15 daqiqa imtiyoz)
      const t = nowT();
      if (k.date > t.date || (k.date === t.date && k.start - 15 > t.min)) return fail('Xizmat vaqti hali kelmadi');
    }
    const ur = await run(env, 'UPDATE bookings SET status=? WHERE id=? AND status=?', body.status, k.id, k.status);
    if (!ur.meta.changes) return fail('Bu amal mumkin emas');
    k.status = body.status;
    await notifyStatus(env, b, k, url.origin);
    if (['cancelled', 'noshow'].includes(body.status)) await freed(env, b.id, k.date, url.origin);
    return json({ ok: true });
  }


  if (path === '/api/profile') {
    if (m === 'POST') {
      const phone = clean(body.phone, 20);
      if (phone && !PHONE.test(phone)) return fail("Telefon raqamini to'g'ri kiriting");
      const hasPhone = body.phone !== undefined ? 1 : 0, hasNotify = body.notify !== undefined ? 1 : 0; // yuborilmagan maydon o'zgarmaydi
      await run(env, 'INSERT INTO profiles(tg_id,phone,notify) VALUES(?,?,?) ON CONFLICT(tg_id) DO UPDATE SET phone=CASE WHEN ? THEN excluded.phone ELSE profiles.phone END, notify=CASE WHEN ? THEN excluded.notify ELSE profiles.notify END',
        user.id, phone || null, body.notify === false || body.notify === 0 ? 0 : 1, hasPhone, hasNotify);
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
      const bb = await barber(env, { id: k.barber_id }); if (bb) await sayT(env, bb.tg_id, 'clDeleted', { k });
    }
    const mine = await barber(env, { tg_id: user.id });
    if (mine) {
      for (const k of await q(env, "SELECT * FROM bookings WHERE barber_id=? AND status IN ('pending','confirmed')", mine.id)) {
        await run(env, "UPDATE bookings SET status='cancelled' WHERE id=?", k.id);
        const pf = await one(env, 'SELECT notify FROM profiles WHERE tg_id=?', k.client_id);
    if (k.client_id > 0 && (!pf || pf.notify)) await sayT(env, k.client_id, 'brDeleted', { name: mine.name, k });
      }
      for (const t of ['services', 'gallery', 'photos', 'days_off', 'promos']) await run(env, `DELETE FROM ${t} WHERE barber_id=?`, mine.id);
      await run(env, 'DELETE FROM favorites WHERE barber_id=?', mine.id); await run(env, 'DELETE FROM barbers WHERE id=?', mine.id);
    }
    await run(env, "UPDATE bookings SET client_name='O''chirilgan', client_phone='-', note=NULL WHERE client_id=?", user.id);
    await run(env, "UPDATE reviews SET client_name='O''chirilgan' WHERE client_id=?", user.id);
    for (const t of ['favorites', 'profiles', 'nudges', 'ai_chat', 'ai_ctx', 'admins']) await run(env, `DELETE FROM ${t} WHERE tg_id=?`, user.id);
    await run(env, 'DELETE FROM users WHERE tg_id=?', user.id);
    return json({ ok: true });
  }

  if (m === 'POST' && (g = path.match(/^\/api\/bookings\/(\d+)\/reschedule$/))) {
    const k = await one(env, 'SELECT * FROM bookings WHERE id=? AND client_id=?', +g[1], user.id);
    if (!k || !['pending', 'confirmed'].includes(k.status)) return fail('Bron topilmadi', 404);
    const b = await barber(env, { id: k.barber_id });
    if (!validDate(body.date) || !/^\d{2}:\d{2}$/.test(body.time || '')) return fail("Sana yoki vaqt noto'g'ri");
    if (!(await freeSlots(env, b, body.date, k.minutes, k.id)).includes(body.time)) return fail("Bu vaqt band, boshqasini tanlang", 409);
    const start = toMin(body.time);
    const r = await run(env, `UPDATE bookings SET date=?, start=?, status='pending', reminded=0 WHERE id=? AND NOT EXISTS (SELECT 1 FROM bookings WHERE barber_id=? AND id!=? AND date=? AND status IN ('pending','confirmed') AND start < ? AND start+minutes > ?)`,
      body.date, start, k.id, b.id, k.id, body.date, start + k.minutes, start);
    if (!r.meta.changes) return fail("Bu vaqt band bo'lib qoldi", 409);
    const nk = await one(env, 'SELECT * FROM bookings WHERE id=?', k.id);
    await sayT(env, b.tg_id, 'moved', { k, nk }, confirmKb(k));
    await sayT(env, k.client_id, 'movedCl', { nk });
    await freed(env, b.id, k.date, url.origin);
    return json({ ok: true });
  }
  if (m === 'POST' && path === '/api/waitlist') {
    if (!validDate(body.date) || body.date < nowT().date || body.date > addDays(nowT().date, HORIZON)) return fail("Sana noto'g'ri");
    const wb = await visBarber(env, body.barber, user); if (!wb) return fail('Topilmadi', 404);
    await run(env, 'INSERT OR IGNORE INTO waitlist(tg_id,barber_id,date) VALUES(?,?,?)', user.id, wb.id, body.date);
    return json({ ok: true });
  }
  if (m === 'POST' && path === '/api/report') {
    const reason = clean(body.reason, 300); if (reason.length < 3) return fail('Sababini yozing');
    const b = await visBarber(env, body.barber, user); if (!b) return fail('Topilmadi', 404);
    // cheklov: kuniga 3 ta; bitta barberga bitta (takror — jimgina e'tiborsiz)
    const nrep = await one(env, "SELECT COUNT(*) c FROM reports WHERE tg_id=? AND created_at > datetime('now','-1 day')", user.id);
    if (nrep.c >= 3) return fail("So'rovlar juda ko'p, birozdan so'ng urinib ko'ring", 429);
    const ir = await run(env, 'INSERT INTO reports(barber_id,tg_id,reason) SELECT ?,?,? WHERE NOT EXISTS (SELECT 1 FROM reports WHERE barber_id=? AND tg_id=?)', b.id, user.id, reason, b.id, user.id);
    if (!ir.meta.changes) return json({ ok: true });
    for (const a of (await q(env, 'SELECT tg_id FROM admins LIMIT 5'))) await say(env, a.tg_id, `🚩 <b>Shikoyat</b>\n💈 ${esc(b.name)} (#${b.id})\n👤 ${user.id}\n💬 ${esc(reason)}`);
    return json({ ok: true });
  }
  if (m === 'GET' && path === '/api/barber/reviews') {
    const b = await barber(env, { tg_id: user.id }); if (!b) return fail('Barber emas', 403);
    return json((await q(env, 'SELECT r.id,r.client_name,r.rating,r.text,r.created_at,(SELECT text FROM review_replies WHERE review_id=r.id) reply FROM reviews r WHERE r.barber_id=? ORDER BY r.id DESC LIMIT 50', b.id)).map(r => delName(r, L)));
  }
  if (m === 'POST' && path === '/api/barber/reply') {
    const b = await barber(env, { tg_id: user.id }); const rv = await one(env, 'SELECT * FROM reviews WHERE id=?', +body.review);
    if (!b || !rv || rv.barber_id !== b.id) return fail('Topilmadi', 404);
    const text = clean(body.text, 300); if (!text) return fail('Javob yozing');
    await run(env, 'INSERT OR REPLACE INTO review_replies(review_id,text) VALUES(?,?)', rv.id, text);
    await sayT(env, rv.client_id, 'reply', { b, text });
    return json({ ok: true });
  }
  if (m === 'POST' && path === '/api/barber/announce') {
    const b = await barber(env, { tg_id: user.id }); if (!b) return fail('Barber emas', 403);
    const text = clean(body.text, 200); if (text.length < 3) return fail("Matn yozing");
    const day = nowT().date;
    if (await one(env, 'SELECT 1 x FROM announces WHERE barber_id=? AND day=?', b.id, day)) return fail("Bugun e'lon allaqachon yuborilgan (kuniga 1 marta)", 429);
    await run(env, 'INSERT INTO announces(barber_id,day) VALUES(?,?)', b.id, day);
    const to = await q(env, 'SELECT f.tg_id FROM favorites f LEFT JOIN profiles p ON p.tg_id=f.tg_id WHERE f.barber_id=? AND (p.notify IS NULL OR p.notify=1)', b.id);
    for (const r of to) await sayT(env, r.tg_id, 'announce', { b, text }, l => ikb([[{ text: T(l, 'btnBook'), web_app: wa(url.origin, `?barber=${b.id}`) }]]));
    return json({ sent: to.length });
  }
  if (path === '/api/favorites') {
    if (m === 'GET') return json((await q(env, 'SELECT barber_id FROM favorites WHERE tg_id=?', user.id)).map(r => r.barber_id));
    const id = Number(body.barber);
    if (!Number.isInteger(id)) return fail('Barber topilmadi', 404);
    const ex = await one(env, 'SELECT 1 x FROM favorites WHERE tg_id=? AND barber_id=?', user.id, id);
    if (ex) await run(env, 'DELETE FROM favorites WHERE tg_id=? AND barber_id=?', user.id, id);
    else {
      if (!(await visBarber(env, id, user))) return fail('Barber topilmadi', 404);
      await run(env, 'INSERT OR IGNORE INTO favorites(tg_id,barber_id) VALUES(?,?)', user.id, id);
    }
    return json({ fav: !ex });
  }
  if (m === 'POST' && path === '/api/barber/gallery') {
    const b = await barber(env, { tg_id: user.id }); if (!b) return fail("Avval ro'yxatdan o'ting");
    if (body.delete) { await run(env, 'DELETE FROM gallery WHERE id=? AND barber_id=?', +body.delete, b.id); return json({ ok: true }); }
    const mm = /^data:image\/jpeg;base64,(\/9j\/[A-Za-z0-9+/]+=*)$/.exec(typeof body.image === 'string' ? body.image : ''); if (!mm || mm[1].length > 900_000) return fail("Rasm noto'g'ri yoki katta");
    // atomik: 8 tadan oshmaydi (parallel yuklashda ham)
    const gr = await run(env, 'INSERT INTO gallery(barber_id,data) SELECT ?,? WHERE (SELECT COUNT(*) FROM gallery WHERE barber_id=?) < 8', b.id, mm[1], b.id);
    if (!gr.meta.changes) return fail("Ko'pi bilan 8 ta rasm");
    const id = gr.meta.last_row_id;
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
    const mids = idList(body.services), chosen = b.services.filter(s => mids.includes(s.id)); if (!chosen.length) return fail('Xizmatni tanlang');
    const minutes = chosen.reduce((a, s) => a + s.minutes, 0);
    if (!validDate(body.date) || !/^\d{2}:\d{2}$/.test(body.time || '')) return fail("Sana yoki vaqt noto'g'ri");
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
    await say(env, b.tg_id, T(L, 'promoReq', { days, price: PLANS[days], pay: env.PAY_INFO }));
    return json({ id });
  }
  return fail('Topilmadi', 404);
}

/* ---------- bot ---------- */
const wa = (origin, path = '') => ({ url: `${origin}/${path}` });
const mainKb = (o, l) => ({ resize_keyboard: true, keyboard: [
  [{ text: T(l, 'mFind'), web_app: wa(o) }],
  [{ text: T(l, 'mNearby'), request_location: true }, { text: T(l, 'mBookings') }],
  [{ text: T(l, 'mAI') }, { text: T(l, 'mProfile'), web_app: wa(o, '?tab=profile') }],
  [{ text: T(l, 'mBarber'), web_app: wa(o, '?tab=profile') }, { text: T(l, 'mLang') }]] });
const langKb = () => ikb([[{ text: "🇺🇿 O'zbekcha", callback_data: 'lg:uz' }, { text: '🇷🇺 Русский', callback_data: 'lg:ru' }]]);

async function myBookings(env, chat, o, l) {
  const rows = await q(env, "SELECT k.*, b.name bn FROM bookings k JOIN barbers b ON b.id=k.barber_id WHERE client_id=? AND status IN ('pending','confirmed') AND date>=? ORDER BY date,start", chat, nowT().date);
  if (!rows.length) return say(env, chat, T(l, 'noBookings'), ikb([[{ text: T(l, 'btnFind'), web_app: wa(o) }]]));
  return say(env, chat, T(l, 'myTitle') + rows.map(k => T(l, 'myLine', { k })).join('\n\n'),
    ikb(rows.map(k => [{ text: T(l, 'cancelBtn', { id: k.id }), callback_data: `cl:${k.id}` }])));
}

async function onMessage(env, m, o) {
  const chat = m.chat.id, text = (m.text || '').trim().replace(/^\/\S+/, c => c.toLowerCase());
  if (m.from) {
    // birinchi aloqada til Telegram language_code'dan; mavjud (aniq tanlangan) til o'zgarmaydi
    await run(env, 'INSERT OR IGNORE INTO users(tg_id,name,username,lang) VALUES(?,?,?,?)', m.from.id, m.from.first_name || '', m.from.username || null, langOf(m.from.language_code));
    await run(env, 'UPDATE users SET lang=? WHERE tg_id=? AND lang IS NULL', langOf(m.from.language_code), m.from.id);
  }
  const l = await ulang(env, chat, m.from && m.from.language_code);
  const sp = text.match(/^\/start b(\d+)/);
  if (sp) {
    const b = await barber(env, { id: +sp[1] });
    if (b && b.active) return say(env, chat, T(l, 'barberCard', { b }), ikb([[{ text: T(l, 'btnBook'), web_app: wa(o, `?barber=${b.id}`) }]]));
  }
  if (m.photo) return aiPhoto(env, m, o, l);
  if (isMenu(text, 'mLang') || /^\/(til|lang)(@\w+)?(\s|$)/.test(text)) return say(env, chat, T('uz', 'langPick'), langKb());
  if (isMenu(text, 'mAI') || text.startsWith('/ai') || text === '/start ai') return say(env, chat, T(l, 'aiIntro'));
  if (isMenu(text, 'mNew')) { await run(env, 'DELETE FROM ai_chat WHERE tg_id=?', chat); await run(env, 'DELETE FROM ai_ctx WHERE tg_id=?', chat); return say(env, chat, T(l, 'chatCleared')); }
  if (text.startsWith('/start')) return say(env, chat, T(l, 'welcome'), mainKb(o, l));
  if (m.location) {
    const rows = await barbers(env, m.location.latitude, m.location.longitude);
    if (!rows.length) return say(env, chat, T(l, 'noNear'));
    const top = rows.slice(0, 5);
    return say(env, chat, T(l, 'nearTitle') + '\n\n' + top.map((b, i) => T(l, 'nearLine', { i: i + 1, b, open: b.open_now })).join('\n'),
      ikb(top.map((b, i) => [{ text: T(l, 'bookBtn', { i: i + 1, name: b.name }), web_app: wa(o, `?barber=${b.id}&lat=${m.location.latitude}&lng=${m.location.longitude}`) }])));
  }
  if (isMenu(text, 'mBookings') || text.startsWith('/bronlarim')) return myBookings(env, chat, o, l);
  if (text.startsWith('/admin')) { // admin xabarlari o'zbekcha
    const code = text.split(' ')[1];
    if (code && env.ADMIN_CODE && code === env.ADMIN_CODE) { await run(env, 'INSERT OR IGNORE INTO admins(tg_id) VALUES(?)', m.from.id); return say(env, chat, '✅ Siz admin bo\'ldingiz. Reklama so\'rovlari sizga keladi.'); }
    if (!await one(env, 'SELECT 1 x FROM admins WHERE tg_id=?', m.from.id)) return;
    const vm = text.match(/^\/admin verify (\d+)/);
    if (vm) { await run(env, 'INSERT OR IGNORE INTO verified(barber_id) VALUES(?)', +vm[1]); return say(env, chat, `✔️ Barber #${vm[1]} tasdiqlandi.`); }
    if (text.includes('demo_off')) { await run(env, 'DELETE FROM services WHERE barber_id IN (SELECT id FROM barbers WHERE tg_id<0)'); await run(env, 'DELETE FROM barbers WHERE tg_id<0'); return say(env, chat, "🧹 Demo barberlar o'chirildi."); }
    const s = await one(env, "SELECT (SELECT COUNT(*) FROM users) u,(SELECT COUNT(*) FROM barbers) b,(SELECT COUNT(*) FROM bookings) k,(SELECT COUNT(*) FROM bookings WHERE status='done') d");
    return say(env, chat, `📊 Foydalanuvchilar: ${s.u}\n💈 Barberlar: ${s.b}\n📅 Bronlar: ${s.k}\n✔️ Bajarilgan: ${s.d}`);
  }
  if (text && !text.startsWith('/') && !MENU.has(text)) return aiText(env, m, l);
}

async function onCallback(env, c, o) {
  const [kind, a, id] = c.data.split(':'), uid = c.from.id, ack = (text, alert) => tg(env, 'answerCallbackQuery', { callback_query_id: c.id, text, show_alert: !!alert });
  const finish = label => tg(env, 'editMessageText', { chat_id: c.message.chat.id, message_id: c.message.message_id, text: `${c.message.text}\n\n${label}` });
  if (kind === 'lg') {
    const l = a === 'ru' ? 'ru' : 'uz';
    await setUserLang(env, c.from, l);
    await ack(T(l, 'langSet'));
    await tg(env, 'editMessageText', { chat_id: c.message.chat.id, message_id: c.message.message_id, text: T(l, 'langSet') });
    return say(env, c.message.chat.id, T(l, 'langMenu'), mainKb(o || ORIGIN, l));
  }
  const l = kind === 'pr' ? 'uz' : await ulang(env, uid, c.from.language_code); // 'pr' — admin oqimi (o'zbekcha)
  if (kind === 'ps') {
    await aiPhotoTable(env);
    const row = await one(env, 'SELECT * FROM ai_photo WHERE tg_id=?', uid), more = row ? JSON.parse(row.more || '[]') : [], st = more[+a];
    if (!row || !row.file_id || !st) return ack(l === 'ru' ? 'Отправьте селфи заново' : 'Selfini qayta yuboring', true);
    if (!(await aiLimit(env, uid, 'style', 20))) return ack(l === 'ru' ? 'Лимит на сегодня исчерпан' : "Bugungi limit tugadi", true);
    const f = await tg(env, 'getFile', { file_id: row.file_id });
    if (!f?.ok) return ack(l === 'ru' ? 'Фото недоступно, отправьте заново' : "Rasm topilmadi, qayta yuboring", true);
    const buf = new Uint8Array(await (await fetch(`${env.TG_API || 'https://api.telegram.org'}/file/bot${env.BOT_TOKEN}/${f.result.file_path}`)).arrayBuffer());
    let bin = ''; for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
    await env.JOB.get(env.JOB.newUniqueId()).fetch('https://job/run', { method: 'POST', body: JSON.stringify({ kind: 'one', chat: uid, img: btoa(bin), w: row.w, h: row.h, style: st, origin: o, lang: l }) });
    return ack(l === 'ru' ? `Рисую: ${st.name_uz}… ~1 мин` : `Chizilmoqda: ${st.name_uz}… ~1 daqiqa`);
  }
  if (kind === 'cl') {
    const k = await one(env, 'SELECT * FROM bookings WHERE id=? AND client_id=?', +a, uid);
    if (!k || !['pending', 'confirmed'].includes(k.status)) return ack(T(l, 'cbNoBooking'), true);
    await run(env, "UPDATE bookings SET status='cancelled' WHERE id=?", k.id);
    const b = await barber(env, { id: k.barber_id }); if (b) await sayT(env, b.tg_id, 'clCancelled', { k });
    await freed(env, k.barber_id, k.date); await finish(T(l, 'cbCancelled')); return ack();
  }
  if (kind === 'bk') {
    const b = await barber(env, { tg_id: uid }), k = await one(env, 'SELECT * FROM bookings WHERE id=?', +id);
    if (!b || !k || k.barber_id !== b.id) return ack(T(l, 'cbNoPerm'), true);
    if (k.status !== 'pending' || (a !== 'confirmed' && a !== 'cancelled')) return ack(T(l, 'cbAlready', { s: k.status }), true);
    const ur = await run(env, "UPDATE bookings SET status=? WHERE id=? AND status='pending'", a, k.id);
    if (!ur.meta.changes) return ack(T(l, 'cbAlready', { s: 'cancelled' }), true);
    k.status = a;
    await notifyStatus(env, b, k, o); if (a === 'cancelled') await freed(env, b.id, k.date); await finish(stl(l, a)); return ack(T(l, 'cbDone'));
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
      await sayT(env, b.tg_id, 'promoOk', { until }); await finish('✅ Yoqildi');
    } else {
      await run(env, "UPDATE promos SET status='rejected' WHERE id=?", p.id);
      await sayT(env, b.tg_id, 'promoNo'); await finish('❌ Rad etildi');
    }
    return ack();
  }
}

async function digest(env, o) {
  const t = nowT(); if (t.min !== 480) return; // har kuni 08:00
  const rows = await q(env, "SELECT b.tg_id, b.name, COUNT(*) n, MIN(k.start) first FROM bookings k JOIN barbers b ON b.id=k.barber_id WHERE k.date=? AND k.status IN ('pending','confirmed') AND b.tg_id>0 GROUP BY b.id", t.date);
  for (const r of rows) await sayT(env, r.tg_id, 'digest', r, l => ikb([[{ text: T(l, 'btnPanel'), web_app: wa(o, '?tab=profile') }]]));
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
    await sayT(env, r.client_id, 'nudge', r, l => ikb([[{ text: T(l, 'btnAgain'), web_app: wa(o, `?barber=${r.barber_id}`) }]]));
  }
}

async function reminders(env) {
  const t = nowT();
  const rows = await q(env, "SELECT k.*, b.name bn, b.address ba, b.phone bp, b.lat, b.lng FROM bookings k JOIN barbers b ON b.id=k.barber_id WHERE k.status='confirmed' AND k.reminded=0 AND k.date=? AND k.start>? AND k.start<=?", t.date, t.min, t.min + 60);
  for (const k of rows) {
    await run(env, 'UPDATE bookings SET reminded=1 WHERE id=?', k.id);
    if (k.client_id > 0) await sayT(env, k.client_id, 'remind', { k });
  }
}


/* ======================================================================================================
   XARITA BACKEND (E): plitka proksisi (/tiles/**), vektor yo'llar (/api/roads), diagnostika (/api/tilecheck)

   Cloudflare Workers cheklovlari (FREE reja!) hisobga olingan:
   - CPU 10ms/so'rov: Overpass JSON'ini parse qilish + ishlov berish og'ir. Shuning uchun (1) bo'laklar (cell) KICHIK (tier bo'yicha 0.01-0.12 daraja),
     (2) ishlov O(n) (Douglas-Peucker o'rniga radial siyraklashtirish, oraliq massivlarsiz, to'g'ridan-to'g'ri satr yig'ish),
     (3) tayyor bo'lak sinf bo'yicha oldindan serializatsiya qilingan satrlar sifatida saqlanadi — keshdan o'qilganda JSON.parse/stringify YO'Q (faqat split/join).
   - workers.dev'da Cache API (caches.default) ishlamaydi: yo'l bo'laklari uchun xotira LRU + D1 jadvali (map_cells, 7 kun) — barcha foydalanuvchilarga umumiy,
     plitkalar uchun upstream fetch'dagi cf.cacheEverything/cacheTtl (CF CDN keshi) + brauzer keshi (max-age 7 kun).
   - Bitta so'rovda ≤50 subrequest (bepul): plitka ≤9 ta manba, yo'llar ≤4 bo'lak x ≤3 endpoint.
   ====================================================================================================== */
const UA_TILE = 'BarberBook/1.0 (Telegram Mini App; +https://t.me/uzb_barber_bot)';
const UA_OVP = 'BarberBook/1.0 (+https://t.me/uzb_barber_bot)';
const NET = { brk: new Map(), neg: new Map(), cells: new Map(), rl: new Map(), tl: new Map(), lastOk: {}, ovp: 0, tc: null, d1t: false, d1bad: 0, d1w: 0 };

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

/* ---------- Plitkalar ---------- */
// Haqiqiy manzillar:
//  CARTO  : https://{a|b|c|d}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}[@2x].png  (Voyager; ko'cha, rangdor)
//           https://{s}.basemaps.cartocdn.com/dark_all/...  va  light_all/...   (subdomensiz basemaps.cartocdn.com ham ishlaydi)
//  OSM    : https://tile.openstreetmap.org/{z}/{x}/{y}.png  (UA majburiy; og'ir ishlatish taqiqlangan -> faqat zaxira)
//  Esri   : .../ArcGIS/rest/services/World_Imagery|World_Street_Map/MapServer/tile/{z}/{y}/{x}   (DIQQAT: z/y/x tartibi!)
const R2 = r => r ? '@2x' : '';
const TILE_SRC = {
  cv1: (z, x, y, r) => `https://${'abc'[(x + y) % 3]}.basemaps.cartocdn.com/rastertiles/voyager/${z}/${x}/${y}${R2(r)}.png`,
  cv2: (z, x, y, r) => `https://basemaps.cartocdn.com/rastertiles/voyager/${z}/${x}/${y}${R2(r)}.png`,
  cd1: (z, x, y, r) => `https://${'abc'[(x + y) % 3]}.basemaps.cartocdn.com/dark_all/${z}/${x}/${y}${R2(r)}.png`,
  cd2: (z, x, y, r) => `https://basemaps.cartocdn.com/dark_all/${z}/${x}/${y}${R2(r)}.png`,
  cl1: (z, x, y, r) => `https://${'abc'[(x + y) % 3]}.basemaps.cartocdn.com/light_all/${z}/${x}/${y}${R2(r)}.png`,
  osm: (z, x, y) => `https://tile.openstreetmap.org/${z}/${x}/${y}.png`,
  est: (z, x, y) => `https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/${z}/${y}/${x}`,
  ed1: (z, x, y) => `https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/${z}/${y}/${x}`,
  esri1: (z, x, y) => `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${x}`,
  esri2: (z, x, y) => `https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${x}`,
  esri3: (z, x, y) => `https://clarity.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${x}`,
};
// Har bir uslub uchun nomzod manbalar. `own` — shu uslubning o'zi (zaxira domen bilan), `alt` — boshqa uslub (oxirgi chora; butun xarita bir xil bo'lib qolishi uchun faqat
// "yorug'" uslublarda). dark uchun alt YO'Q: yorug' plitka qorong'i xaritada dog' bo'lib ko'rinadi — mijoz butun qatlamni (osm + inversiya) almashtiradi.
const TILE_CHAIN = {
  // CARTO basemaps endi API kalit talab qiladi ("API KEY REQUIRED" yozuvli rasm 200 bilan qaytadi) — zanjirdan olib tashlandi
  voyager: { own: ['est', 'osm'], alt: [] },
  dark: { own: ['ed1'], alt: [] },
  osm: { own: ['osm', 'est'], alt: [] },
  sat: { own: ['esri1', 'esri2', 'esri3'], alt: [] },
};
// env.TILE_STUB (faqat lokal test): har bir manba id si uchun `${TILE_STUB}/${id}/z/x/y`
const tileUrl = (env, id, z, x, y, r) => env.TILE_STUB ? `${env.TILE_STUB}/${id}/${z}/${x}/${y}` : TILE_SRC[id](z, x, y, r);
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
// Arzon ETag: FNV-1a (katta plitkada har 4-baytdan namuna) + uzunlik. Faqat shartli so'rov (If-None-Match -> 304) uchun.
function etagOf(buf) {
  const u = new Uint8Array(buf), st = u.length > 16384 ? 4 : 1; let h = 2166136261;
  for (let i = 0; i < u.length; i += st) { h ^= u[i]; h = Math.imul(h, 16777619); }
  return `"${(h >>> 0).toString(36)}-${u.length.toString(36)}"`;
}
const TILE_CORS = { 'access-control-allow-origin': '*', 'cross-origin-resource-policy': 'cross-origin', 'timing-allow-origin': '*', 'x-content-type-options': 'nosniff' };
const tileFail = (status, msg, extra = {}) => new Response(msg, { status, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store', ...TILE_CORS, ...extra } });

// Yuqoridagi manbalarni ketma-ket sinaydi (429/5xx/timeout/rasm emas -> keyingisi). Natija: {buf,ct,src,fallback} yoki {fail:404|502}
async function fetchTileUp(env, style, z, x, y, retina, force) {
  const t0 = Date.now(), { own, ids } = tileOrder(style);
  let saw404 = false, sawErr = false, tries = 0;
  for (const id of ids) {
    if (Date.now() - t0 > 6500) { sawErr = true; break; }         // umumiy muddat (mijoz ham ~6-7s dan keyin boshqa yo'lga o'tadi)
    if (!force && brkOpen(id)) { sawErr = true; continue; }
    try {
      const r = await fetchRead(tileUrl(env, id, z, x, y, retina), {
        headers: { 'User-Agent': UA_TILE, Accept: 'image/png,image/jpeg,image/webp,image/*;q=0.8' },
        // Cloudflare CDN keshi: faqat muvaffaqiyatli javob 7 kun; 404 qisqa (60s); 429/5xx hech qachon (-1: xato javob kesh zaharlanmasin)
        cf: { cacheEverything: true, cacheTtlByStatus: { '200-299': 604800, 404: 60, '400-403': -1, '405-599': -1 } },
      }, tries++ ? 2500 : 4000, 'buf');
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
  const head_ = req.method === 'HEAD';
  const m = url.pathname.match(/^\/tiles\/(voyager|dark|osm|sat)\/(\d+)\/(\d+)\/(\d+)(@2x)?$/);
  if (!m) return tileFail(404, 'yo\'q', { 'cache-control': 'public, max-age=3600' });
  const [style, z, x, y] = [m[1], +m[2], +m[3], +m[4]], retina = !!m[5], n = 2 ** z;
  if (z > 20 || x >= n || y >= n) return tileFail(404, 'yo\'q', { 'cache-control': 'public, max-age=3600' });
  // boshqa saytlardan to'g'ridan-to'g'ri ishlatilmasin (brauzer aniq "cross-site" desa); Telegram WebView odatda sarlavha yubormaydi yoki same-origin
  if (req.headers.get('sec-fetch-site') === 'cross-site') return tileFail(403, 'ruxsat yo\'q');
  if (z >= 7) { // ochiq proksi bo'lib qolmasligi uchun: faqat O'rta Osiyo hududi
    const lng = (x + 0.5) / n * 360 - 180, lat = Math.atan(Math.sinh(Math.PI * (1 - 2 * (y + 0.5) / n))) * 180 / Math.PI;
    if (lat < 34 || lat > 48 || lng < 52 || lng > 78) return tileFail(404, 'yo\'q', { 'cache-control': 'public, max-age=3600' });
  }
  const path = `${style}/${z}/${x}/${y}${retina ? '@2x' : ''}`; // kanonik (011 -> 11): kesh bo'linib ketmasin
  const inm = req.headers.get('if-none-match');
  const done = (buf, head, extra) => {
    if (inm && head.etag && inm.split(',').some(t => t.trim().replace(/^W\//, '') === head.etag)) return new Response(null, { status: 304, headers: { etag: head.etag, 'cache-control': head['cache-control'], ...TILE_CORS, ...extra } });
    return new Response(head_ ? null : buf, { status: 200, headers: { ...head, ...TILE_CORS, ...extra } });
  };
  const cache = caches.default, key = new Request(`${url.origin}/tiles/${path}`), nkey = new Request(`${url.origin}/__cache/tneg/${path}`);
  try {
    const hit = await cache.match(key);
    if (hit) { const h = Object.fromEntries(hit.headers); return done(await hit.arrayBuffer(), h, { 'x-tile-cache': 'HIT' }); }
  } catch { /* kesh ishlamasa ham davom etamiz */ }
  // qisqa manfiy kesh: o'lik provayder qayta-qayta urilmasin. `?b=1` — mijozning "Qayta urinish" tugmasi: manfiy kesh va o'chirgichni chetlab o'tadi
  // suiiste'mol cheklovi: IP bo'yicha daqiqada ko'pi bilan 12 ta `?b` va 600 ta keshdan o'tgan (MISS) so'rov; oshsa bust e'tiborsiz, MISS esa 429
  const ip = req.headers.get('cf-connecting-ip') || 'x', nowM = Math.floor(Date.now() / 60000);
  const tk = (kind, max) => { const k = kind + ip; let r = NET.tl.get(k); if (!r || r.m !== nowM) { r = { m: nowM, n: 0 }; NET.tl.set(k, r); memCap(NET.tl, 5000); } return ++r.n <= max; };
  const bust = url.searchParams.has('b') && tk('b', 12);
  if (!tk('m', 600)) return tileFail(429, 'juda ko\'p so\'rov', { 'retry-after': '30' });
  const ng = bust ? null : NET.neg.get(path);
  if (ng && ng.until > Date.now()) return tileFail(ng.status, 'plitka yo\'q', { 'retry-after': String(Math.ceil((ng.until - Date.now()) / 1000)), 'x-tile-cache': 'NEG' });
  if (!bust) try {
    const nh = await cache.match(nkey);
    if (nh) { const st = +nh.headers.get('x-neg-status') || 502; return tileFail(st, 'plitka yo\'q', { 'retry-after': '30', 'x-tile-cache': 'NEG' }); }
  } catch { /* */ }

  const got = await fetchTileUp(env, style, z, x, y, retina, bust);
  if (got.fail) {
    const ttl = got.fail === 404 ? 120 : 20;
    NET.neg.set(path, { status: got.fail, until: Date.now() + ttl * 1000 }); memCap(NET.neg, 2000);
    ctx.waitUntil(cache.put(nkey, new Response('x', { headers: { 'cache-control': `public, max-age=${ttl}`, 'x-neg-status': String(got.fail) } })).catch(() => {}));
    return tileFail(got.fail, 'plitka yo\'q', { 'retry-after': String(ttl), 'x-tile-src': 'none', 'x-tile-cache': 'MISS' });
  }
  NET.neg.delete(path);
  // zaxira manbadan (masalan voyager -> osm) olingan plitka qisqa saqlanadi: asosiy manba tiklanganda o'zi tuzaladi
  const ttl = got.fallback ? 600 : 604800;
  const head = { 'content-type': got.ct, 'cache-control': `public, max-age=${ttl}${got.fallback ? '' : ', stale-while-revalidate=86400'}`, etag: etagOf(got.buf), 'x-tile-src': got.src, 'content-length': String(got.buf.byteLength) };
  ctx.waitUntil(cache.put(key, new Response(got.buf, { headers: head })).catch(() => {}));
  return done(got.buf, head, { 'x-tile-cache': 'MISS' });
}

/* ---------- /api/tilecheck: masofadan diagnostika ---------- */
// Overpass endpointlari (haqiqiy, ommaviy): asosiy; private.coffee; kumi; lz4 (alohida server); mail.ru (MDH'da tez). Oxirgi muvaffaqiyatlisi birinchi sinaladi.
const OVERPASS = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter', 'https://overpass.kumi.systems/api/interpreter', 'https://lz4.overpass-api.de/api/interpreter', 'https://maps.mail.ru/osm/tools/overpass/api/interpreter'];
const overpassUrls = env => {
  const l = env.OVERPASS_URL ? String(env.OVERPASS_URL).split(',').map(s => s.trim()).filter(Boolean) : OVERPASS.slice();
  const k = NET.ovp % l.length; return k ? l.slice(k).concat(l.slice(0, k)) : l;
};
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
        const r = await fetchRead(tileUrl(env, id, tz, tx, ty, false), { headers: { 'User-Agent': UA_TILE, Accept: 'image/*' } }, 5000, 'none');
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
    for (const u of overpassUrls(env).slice(0, 3)) {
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

/* ---------- /api/roads: vektor yo'llar (Overpass -> ixcham, oldindan serializatsiya qilingan bo'lak) ---------- */
const REGION = { s: 34, w: 52, n: 48, e: 78 };   // O'rta Osiyo (ochiq proksi bo'lmasin)
const MAX_SPAN = 0.12, MIN_SPAN = 0.001, MAX_BYTES = 400000, CELL_VER = 'v3', CELL_TTL = 7 * 86400e3;
const ROAD_RANK = { motorway: 0, trunk: 1, primary: 2, secondary: 3, tertiary: 4, residential: 5, service: 6, path: 7 };
const RANK_NAME = ['motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'residential', 'service', 'path'];
const ROAD_CLASS = {
  motorway: 'motorway', motorway_link: 'motorway', trunk: 'trunk', trunk_link: 'trunk', primary: 'primary', primary_link: 'primary',
  secondary: 'secondary', secondary_link: 'secondary', tertiary: 'tertiary', tertiary_link: 'tertiary',
  residential: 'residential', unclassified: 'residential', living_street: 'residential', road: 'residential', pedestrian: 'residential',
  service: 'service', path: 'path', footway: 'path', cycleway: 'path', steps: 'path', track: 'path', bridleway: 'path',
};
// sath (tier): zoom bo'yicha sinflar to'plami. rep — soddalashtirish uchun vakil zoom; cap — saqlanadigan bo'lak hajmi (bayt)
const TIERS = [null, { maxRank: 2, parks: false, rep: 12, cap: 340000 }, { maxRank: 4, parks: true, rep: 14, cap: 340000 }, { maxRank: 6, parks: true, rep: 16, cap: 340000 }, { maxRank: 7, parks: true, rep: 18, cap: 340000 }];
const tierOfZoom = z => z <= 12 ? 1 : z <= 14 ? 2 : z <= 16 ? 3 : 4;
// to'r qadami (1e-5 daraja birligida): 0.005 ... 0.12. Qadam qanchalik katta bo'lsa, shunchalik KAM sinf (CPU/hajm uchun):
// <=0.01 -> hamma sinf (4 yoki 3, zoomga qarab), 0.02-0.04 -> tertiary gacha (2), undan katta -> faqat magistral/trunk/primary (1)
const STEPS = [500, 1000, 2000, 4000, 8000, 12000];
const maxTierOfStep = st => st <= 1000 ? 4 : st <= 4000 ? 2 : 1;
const U5 = v => Math.round(v * 1e5);
const r5 = v => Math.round(v * 1e5) / 1e5;
const degPerPx = z => 360 / (256 * 2 ** z);
class HttpErr extends Error { constructor(status, msg, extra) { super(msg); this.status = status; this.extra = extra; } }
const errRes = (status, msg, headers = {}) => { const r = json({ error: msg }, status); for (const k in headers) r.headers.set(k, headers[k]); return r; };

const same = (a, b) => a[0] === b[0] && a[1] === b[1];
// Multipolygon outer a'zolarini yopiq halqalarga yig'ish (chetki nuqtalar mos tushadi). Kamdan-kam (bir bo'lakda bir nechta relation)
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

// Arzon O(n) siyraklashtirish: oldingi saqlangan nuqtadan tol dan yaqin nuqtalar tashlanadi; oxirgi nuqta har doim saqlanadi (yopiq halqa yopiq qoladi).
// Natija: "[[lat,lon],...]" satri (oraliq massivsiz). Nuqta soni max dan oshsa, tolerantlik 4x oshirib qayta uriniladi. Kirish: [{lat,lon}|null]
function lineStr(g, tol2, k, max) {
  for (let pass = 0; pass < 4; pass++, tol2 *= 4) {
    let out = '', n = 0, la0 = 0, lo0 = 0, pl = 0, po = 0, pend = false;
    for (let i = 0; i < g.length; i++) {
      const q = g[i]; if (!q) continue;
      const la = q.lat, lo = q.lon;
      if (n === 0) { out = '[' + r5(la) + ',' + r5(lo) + ']'; n = 1; la0 = la; lo0 = lo; continue; }
      const dy = la - la0, dx = (lo - lo0) * k;
      if (dy * dy + dx * dx >= tol2) { out += ',[' + r5(la) + ',' + r5(lo) + ']'; n++; la0 = la; lo0 = lo; pend = false; }
      else { pl = la; po = lo; pend = true; }
    }
    if (pend) { out += ',[' + r5(pl) + ',' + r5(po) + ']'; n++; }
    if (n <= max) return n >= 2 ? '[' + out + ']' : null;
  }
  return null;
}
const nodesOf = pts => pts.map(p => ({ lat: p[0], lon: p[1] }));

// Bitta bo'lak (cell) uchun Overpass so'rovi: faqat shu sathdagi sinflar. Chegara tartibi (s,w,n,e); `out geom` — ways uchun geometry[], relation uchun members[].geometry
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
  return `[out:json][timeout:10][maxsize:33554432];(${q.join('')});out geom;`;
}

// Overpass JSON -> saqlanadigan bo'lak satri. Tuzilma: 10 qator ('\n' bilan): 0..7 yo'l sinflari (elementlar ',' bilan), 8 suv, 9 parklar; 10-qator meta JSON.
// (JSON.stringify '\n' ni hech qachon xom holda chiqarmaydi, shuning uchun ajratuvchi xavfsiz.) Keshdan o'qishda faqat split/join — parse yo'q.
function processCell(elements, c) {
  const T = TIERS[c.t], k = Math.cos((c.s + c.n) / 2 * Math.PI / 180), px = degPerPx(T.rep) * k, tol2 = (px * 0.7) ** 2;
  const rk = [[], [], [], [], [], [], [], []], water = [], parks = [];
  const polyStr = (g, into, tol) => {
    const a = g[0], b = g[g.length - 1]; if (g.length < 4 || !a || !b || a.lat !== b.lat || a.lon !== b.lon) return;
    const s = lineStr(g, tol, k, 1500); if (s) into.push(s);
  };
  const small = (bd, g, f) => { // juda mayda elementlarni tashlash (ekranda ko'rinmaydi)
    if (bd) return Math.max(bd.maxlat - bd.minlat, (bd.maxlon - bd.minlon) * k) < px * f;
    return g.length < 2;
  };
  for (const el of elements) {
    const tg = el.tags || {};
    if (el.type === 'way' && el.geometry && el.geometry.length > 1) {
      const g = el.geometry;
      if (tg.highway) {
        const cl = ROAD_CLASS[tg.highway]; if (!cl) continue; const r = ROAD_RANK[cl]; if (r > T.maxRank) continue;
        if (small(el.bounds, g, 1.5)) continue;
        const s = lineStr(g, tol2, k, 600); if (!s) continue;
        const nm = clean(tg['name:uz'] || tg.name || '', 60);
        rk[r].push(`{"c":"${cl}"${nm ? `,"n":${JSON.stringify(nm)}` : ''},"p":${s}}`);
      } else if (tg.waterway === 'river' || tg.waterway === 'canal') {
        if (small(el.bounds, g, 3)) continue;
        const s = lineStr(g, tol2, k, 800); if (s) water.push(s);
      } else if (tg.waterway === 'riverbank' || tg.natural === 'water') { if (!small(el.bounds, g, 5)) polyStr(g, water, tol2); }
      else if (tg.leisure === 'park' && T.parks) { if (!small(el.bounds, g, 5)) polyStr(g, parks, tol2); }
    } else if (el.type === 'relation' && Array.isArray(el.members) && (tg.natural === 'water' || (tg.leisure === 'park' && T.parks))) {
      const outer = el.members.filter(m => m.type === 'way' && m.role !== 'inner' && m.geometry).slice(0, 300).map(m => m.geometry.filter(Boolean).map(q => [q.lat, q.lon]));
      for (const ring of stitch(outer)) polyStr(nodesOf(ring), tg.natural === 'water' ? water : parks, tol2);
    }
  }
  // hajm limiti (muhimlik tartibida): magistral -> primary -> suv -> parklar -> secondary ... -> yo'lak. Sinf ichida uzunroqlari oldin.
  const groups = [...rk, water.slice(0, 160), parks.slice(0, 160)], order = [0, 1, 2, 8, 9, 3, 4, 5, 6, 7], out = new Array(10).fill('');
  let used = 0, trunc = 0;
  for (const gi of order) {
    let arr = groups[gi]; if (!arr.length) continue;
    let tot = 0; for (const s of arr) tot += s.length + 1;
    if (used + tot > T.cap) { arr = arr.slice().sort((a, b) => b.length - a.length); const keep = []; for (const s of arr) { if (used + s.length + 1 > T.cap) { trunc = 1; continue; } used += s.length + 1; keep.push(s); } out[gi] = keep.join(','); }
    else { used += tot; out[gi] = arr.join(','); }
  }
  return out.join('\n') + '\n' + `{"t":${c.t},"x":${trunc}}`;
}

// Overpass'ga ketma-ket murojaat: har biri ~8s; 429/5xx/timeout/runtime error -> keyingisi. Oxirgi ishlagan endpoint keyingi safar birinchi.
async function overpass(env, ql) {
  const t0 = Date.now(), body = 'data=' + encodeURIComponent(ql), urls = overpassUrls(env), base = NET.ovp;
  let tried = 0;
  for (let i = 0; i < urls.length; i++) {
    const u = urls[i];
    if (Date.now() - t0 > 20000 || tried >= 3) break;
    if (brkOpen(u)) continue;
    tried++;
    try {
      const r = await fetchRead(u, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', 'user-agent': UA_OVP, accept: 'application/json' }, body }, tried === 1 ? 8000 : 6500, 'text');
      if (!r.ok) { if (r.status === 429 || r.status >= 500) brkFail(u); continue; }
      const j = JSON.parse(r.text);
      if (!Array.isArray(j.elements) || (j.remark && /runtime error|timed out|out of memory/i.test(j.remark))) { brkFail(u); continue; }
      brkOk(u); NET.ovp = (base + i) % urls.length; return j;
    } catch { brkFail(u); }
  }
  throw new HttpErr(502, "Yo'llar serveri hozircha javob bermadi, birozdan so'ng urinib ko'ring", { 'retry-after': '10' });
}

// Foydalanuvchiga ko'ra cheklov: 5 daqiqada ko'pi bilan 400 ta YANGI (keshda yo'q, Overpass'ga boriladigan) bo'lak; keshdagilar hisobga kirmaydi
function rlTake(uid, n) {
  const now = Date.now(); let b = NET.rl.get(uid);
  if (!b || now - b.t0 > 300000) b = { t0: now, n: 0 };
  b.n += n; NET.rl.set(uid, b); memCap(NET.rl, 2000);
  return b.n <= 400;
}

/* Bo'laklar keshi: xotira LRU (isolyat) -> D1 jadvali map_cells (barcha isolyat/foydalanuvchilar uchun, 7 kun) -> Overpass. Jadval birinchi ishlatilganda yaratiladi. */
const cellKey = c => `${CELL_VER}/${c.t}/${c.st}/${c.i}/${c.j}`;
async function d1Ensure(env) {
  if (NET.d1t) return;
  await env.DB.prepare('CREATE TABLE IF NOT EXISTS map_cells(k TEXT PRIMARY KEY, v TEXT NOT NULL, at INTEGER NOT NULL)').run();
  NET.d1t = true;
}
async function cellFromStore(env, key) {
  const mem = NET.cells.get(key);
  if (mem && Date.now() - mem.at < 3600e3) { NET.cells.delete(key); NET.cells.set(key, mem); return { s: mem.s, via: 'mem' }; }
  if (!env.DB || Date.now() < NET.d1bad) return null;
  try {
    const r = await env.DB.prepare('SELECT v, at FROM map_cells WHERE k=?').bind(key).first();
    NET.d1t = true;
    if (r && Date.now() - r.at < CELL_TTL) { NET.cells.set(key, { s: r.v, at: Date.now() }); memCap(NET.cells, 40); return { s: r.v, via: 'db' }; }
  } catch (e) {
    if (/no such table/i.test(String(e && e.message))) { try { await d1Ensure(env); } catch { NET.d1bad = Date.now() + 60000; } }
    else NET.d1bad = Date.now() + 60000;
  }
  return null;
}
async function d1Put(env, key, s) {
  if (!env.DB || Date.now() < NET.d1bad) return;
  try {
    await d1Ensure(env);
    await env.DB.prepare('INSERT OR REPLACE INTO map_cells(k,v,at) VALUES(?,?,?)').bind(key, s, Date.now()).run();
    if (++NET.d1w % 40 === 0) { // vaqti-vaqti bilan tozalash: eskirganlar va 3000 tadan ortig'i
      await env.DB.prepare('DELETE FROM map_cells WHERE at<?').bind(Date.now() - CELL_TTL - 86400e3).run();
      await env.DB.prepare('DELETE FROM map_cells WHERE k IN (SELECT k FROM map_cells ORDER BY at DESC LIMIT -1 OFFSET 3000)').run();
    }
  } catch { NET.d1bad = Date.now() + 60000; }
}
async function cellFromUpstream(env, ctx, c, key) {
  const ng = NET.neg.get('r' + key);
  if (ng && ng.until > Date.now()) throw new HttpErr(502, "Yo'llar serveri hozircha javob bermadi, birozdan so'ng urinib ko'ring", { 'retry-after': '10' });
  let j;
  try { j = await overpass(env, cellQuery(c)); }
  catch (e) { NET.neg.set('r' + key, { until: Date.now() + 8000 }); memCap(NET.neg, 2000); throw e; } // juda qisqa manfiy kesh (8s)
  const s = processCell(j.elements, c);
  NET.cells.set(key, { s, at: Date.now() }); memCap(NET.cells, 40);
  const put = d1Put(env, key, s);
  if (ctx && ctx.waitUntil) ctx.waitUntil(put);
  return { s, via: 'up' };
}
async function mapPool(items, n, fn) {
  const out = new Array(items.length); let k = 0;
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => { while (k < items.length) { const i = k++; out[i] = await fn(items[i]); } }));
  return out;
}

// Bo'laklarni birlashtirish (satr yig'ish; JSON.parse yo'q). Hajm limiti: muhimlik tartibida (sinf 0..2, suv, parklar, sinf 3..7), bo'laklar orasida teng.
function composeRoads(cells, bbox, z, t) {
  const parts = cells.map(c => c.s.split('\n')), order = [0, 1, 2, 8, 9, 3, 4, 5, 6, 7], pick = [[], [], [], [], [], [], [], [], [], []];
  let used = 0, trunc = parts.some(p => { try { return JSON.parse(p[10]).x === 1; } catch { return false; } });
  for (const gi of order) for (const p of parts) {
    const s = p[gi]; if (!s) continue;
    if (used + s.length + 1 > MAX_BYTES - 400) { trunc = true; continue; }
    used += s.length + 1; pick[gi].push(s);
  }
  const roads = []; for (let r = 7; r >= 0; r--) if (pick[r].length) roads.push(pick[r].join(',')); // chizish tartibi: mayda yo'llar birinchi, magistral oxirgi (ustida)
  return `{"v":1,"bbox":[${bbox.join(',')}],"roads":[${roads.join(',')}],"water":[${pick[8].join(',')}],"parks":[${pick[9].join(',')}],"z":${z},"t":${t}${trunc ? ',"trunc":true' : ''}}`;
}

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

    // to'r qadami: bbox 2x2 bo'lakdan oshmasin; sath: zoom bo'yicha, lekin qadam kattalashgani sari pastroq (Overpass yuki va CPU cheklanadi)
    const span = Math.max(n - s, e - w);
    const st = STEPS.find(v => v >= Math.ceil(span * 1e5 - 1e-6)) || STEPS[STEPS.length - 1];
    const t = Math.min(tierOfZoom(z), maxTierOfStep(st));
    const i0 = Math.floor(U5(s) / st), i1 = Math.floor((U5(n) - 1) / st), j0 = Math.floor(U5(w) / st), j1 = Math.floor((U5(e) - 1) / st);
    const cells = [];
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) cells.push({ t, st, i, j, s: i * st / 1e5, w: j * st / 1e5, n: (i + 1) * st / 1e5, e: (j + 1) * st / 1e5 });
    if (cells.length > 4) throw new HttpErr(400, 'bbox juda katta');
    for (const c of cells) c.key = cellKey(c);

    // 1) xotira/D1 keshidan, 2) yetishmaganlarini Overpass'dan (parallel 2 ta)
    const got = await mapPool(cells, 2, c => cellFromStore(env, c.key));
    const missing = cells.filter((_, i) => !got[i]);
    if (missing.length && !rlTake(user.id, missing.length)) throw new HttpErr(429, "So'rovlar juda ko'p, birozdan so'ng urinib ko'ring", { 'retry-after': '30' });
    await mapPool(missing, 2, async c => { got[cells.indexOf(c)] = await cellFromUpstream(env, ctx, c, c.key); });

    const bbox = [r5(cells[0].s), r5(cells[0].w), r5(cells[cells.length - 1].n), r5(cells[cells.length - 1].e)];
    const hits = got.filter(g => g.via !== 'up').length;
    const out = composeRoads(got, bbox, z, t);
    return new Response(out, { status: 200, headers: {
      'content-type': 'application/json; charset=utf-8', 'cache-control': 'private, max-age=21600',
      'x-roads-cells': String(cells.length), 'x-roads-hit': String(hits), 'x-roads-cache': hits === cells.length ? 'HIT' : hits ? 'PARTIAL' : 'MISS',
      'x-roads-bytes': String(out.length), 'x-roads-src': got.map(g => g.via).join(','),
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
        let gb; try { gb = Uint8Array.from(atob(r.data), c => c.charCodeAt(0)); } catch { return new Response('yo\'q', { status: 404 }); }
        return new Response(gb, { headers: { 'content-type': 'image/jpeg', 'cache-control': 'public, max-age=31536000, immutable' } });
      }
      if (url.pathname.startsWith('/img/')) {
        const r = await one(env, 'SELECT data FROM photos WHERE barber_id=?', +url.pathname.slice(5));
        if (!r) return new Response('yo\'q', { status: 404 });
        let bin; try { bin = Uint8Array.from(atob(r.data), c => c.charCodeAt(0)); } catch { return new Response('yo\'q', { status: 404 }); }
        return new Response(bin, { headers: { 'content-type': 'image/jpeg', 'cache-control': 'public, max-age=31536000, immutable' } });
      }
      if (url.pathname === `/tg/${env.WEBHOOK_SECRET}` && req.method === 'POST') {
        if (req.headers.get('X-Telegram-Bot-Api-Secret-Token') !== env.WEBHOOK_SECRET) return new Response('no', { status: 403 });
        const u = await req.json().catch(() => null);
        if (!u || typeof u !== 'object') return new Response('bad', { status: 400 });
        await ensureLang(env);
        ctx.waitUntil((u.callback_query ? onCallback(env, u.callback_query, url.origin) : u.message ? onMessage(env, u.message, url.origin) : Promise.resolve()).catch(e => console.log('bot error', e)));
        return new Response('ok');
      }
    } catch (e) { console.log('error', e); return fail('Server xatosi', 500); }
    return env.ASSETS.fetch(req);
  },
  async scheduled(_e, env, ctx) { await ensureLang(env); ctx.waitUntil(reminders(env)); ctx.waitUntil(digest(env, env.PUBLIC_URL || ORIGIN)); ctx.waitUntil(nudges(env, env.PUBLIC_URL || ORIGIN)); },
};
