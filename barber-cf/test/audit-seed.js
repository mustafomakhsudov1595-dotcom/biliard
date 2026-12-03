// AUDIT seed: faqat 3500-3549 oralig'idagi foydalanuvchilar, nomlar "AUD" prefiksi. node test/audit-seed.js
// 3500 barber A (to'liq: foto, galereya, sharhlar, bronlar), 3501 barber B (uzun nomlar, fotosiz), 3504 barber C (bo'sh panel),
// 3505 barber D (yashirin), 3502 mijoz (hamma holatdagi bronlar + sevimlilar), 3503 bo'sh mijoz, 3510-3514 sharh yozuvchilar,
// 3520-3529 audit-run mijozlari (bron oqimi), 3530-3535 barber A uchun kutilayotgan bronlar.
const { api, open } = require('./lib');
const fs = require('fs');
const U = (id, n) => ({ id, first_name: n || ('AUD' + id), last_name: 'Test', username: 'aud' + id, language_code: 'uz' });
const iso = n => new Date(Date.now() + 5 * 3600e3 + n * 86400e3).toISOString().slice(0, 10);
async function jpeg(page, seed, w = 720, h = 900) {
  return page.evaluate(([s, w, h]) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); const a = (s * 47) % 360, b = (a + 50) % 360;
    const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, `hsl(${a} 38% 30%)`); gr.addColorStop(1, `hsl(${b} 42% 12%)`); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = `hsl(${a} 25% 66%)`; g.beginPath(); g.arc(w / 2, h * .36, w * .16, 0, 7); g.fill(); g.fillStyle = `hsl(${b} 30% 42%)`; g.beginPath(); g.moveTo(w * .15, h); g.bezierCurveTo(w * .18, h * .62, w * .35, h * .52, w / 2, h * .52); g.bezierCurveTo(w * .65, h * .52, w * .82, h * .62, w * .85, h); g.fill();
    return c.toDataURL('image/jpeg', .8);
  }, [seed, w, h]);
}
const base = { phone: '+998901234567', lat: 41.3111, lng: 69.2797, days: '1111110' };
async function book(client, bid, svcIdx, dayOff, slotIdx, note) {
  const bc = (await api('/barbers/' + bid, undefined, client)).body; if (!bc || !bc.services) return null;
  const svc = bc.services[svcIdx % bc.services.length].id;
  for (let d = dayOff; d < dayOff + 6; d++) {
    const date = iso(d);
    const sl = (await api(`/slots?barber=${bid}&date=${date}&services=${svc}`, undefined, client)).body.slots || [];
    if (!sl.length) continue;
    const x = await api('/book', { barber: bid, services: [svc], date, time: sl[slotIdx % sl.length], phone: '+998901112299', note: note || 'AUD test' }, client);
    if (x.body && x.body.id) return { id: x.body.id, date };
  }
  return null;
}
(async () => {
  const { page, close } = await open({ tab: 'home', user: { id: 3549 } });
  const ids = {};
  // --- barber A
  const A = U(3500, 'AUD Jasur Usta');
  let r = await api('/barber/save', {
    ...base, name: 'AUD Jasur Usta', shop: 'AUD Gold Barbershop', bio: "AUD Klassik va zamonaviy soch turmaklari, soqol dizayni, ustara bilan soqol olish va issiq sochiq xizmati. 8 yillik tajriba, 3000 dan ortiq mamnun mijoz. Har bir mijozga alohida yondashuv va sifat kafolati. Bepul choy va qahva.",
    address: "AUD Amir Temur ko'chasi 12, Toshkent", work_start: '09:00', work_end: '21:00', discount: 10, active: 1,
    services: [{ name: 'AUD Klassik soch olish', price: 70000, minutes: 30 }, { name: 'AUD Fade (skin fade)', price: 90000, minutes: 45 }, { name: 'AUD Soqol dizayni', price: 50000, minutes: 20 },
      { name: 'AUD Soch + soqol', price: 120000, minutes: 60 }, { name: 'AUD Premium soch + soqol + yuz parvarishi kompleksi (VIP paket)', price: 250000, minutes: 90 }]
  }, A);
  console.log('A save', r.status, r.body);
  const meA = (await api('/me', undefined, A)).body.barber; ids.A = meA.id;
  if (!meA.photo) console.log('A photo', (await api('/barber/photo', { image: await jpeg(page, 3500) }, A)).status);
  const have = (await api('/barbers/' + meA.id, undefined, U(3549))).body.gallery.length;
  for (let i = have; i < 4; i++) console.log('A gal', (await api('/barber/gallery', { image: await jpeg(page, 35000 + i, 600, 800) }, A)).status);
  // --- barber B (uzun nomlar, fotosiz, bio yo'q)
  const B = U(3501, 'AUD Muhammadjon');
  r = await api('/barber/save', {
    ...base, lat: 41.3265, lng: 69.2284, name: 'AUD Muhammadjon Abdurahmonovich-Qodirov-Zokirjonov', shop: 'AUD Royal Premium Barbershop & Spa Lounge Tashkent City Mall', bio: '',
    address: "AUD Mirzo Ulug'bek tumani, Buyuk Ipak Yo'li ko'chasi, 123-uy, 4-kvartira, mo'ljal: Samarqand Darvoza metro bekati yonida", work_start: '07:00', work_end: '23:00', days: '1111111', discount: 0, active: 1,
    services: [{ name: 'AUD Klassik erkaklar soch turmagi va soqol dizayni bilan to\'liq xizmat paketi', price: 1250000, minutes: 120 }, { name: 'AUD Bolalar sochi', price: 50000, minutes: 30 }]
  }, B);
  console.log('B save', r.status, r.body); ids.B = (await api('/me', undefined, B)).body.barber.id;
  // --- barber C (bo'sh panel), D (yashirin)
  r = await api('/barber/save', { ...base, lat: 41.2856, lng: 69.2043, name: "AUD Bo'sh Usta", shop: '', address: '', work_start: '10:00', work_end: '18:00', discount: 0, active: 1, services: [{ name: 'AUD Soch olish', price: 60000, minutes: 30 }] }, U(3504, "AUD Bo'sh Usta"));
  console.log('C save', r.status); ids.C = (await api('/me', undefined, U(3504))).body.barber.id;
  r = await api('/barber/save', { ...base, lat: 41.364, lng: 69.289, name: 'AUD Yashirin Usta', shop: 'AUD Hidden', address: 'AUD Yunusobod', work_start: '10:00', work_end: '18:00', discount: 0, active: 0, services: [{ name: 'AUD Soch olish', price: 60000, minutes: 30 }] }, U(3505, 'AUD Yashirin Usta'));
  console.log('D save', r.status); ids.D = (await api('/me', undefined, U(3505))).body.barber.id;
  // --- sharhlar (3510-3514): har xil uzunlik
  const texts = ["AUD Zo'r usta! Juda mamnunman, albatta yana kelaman. Soch olish sifati a'lo darajada, soqol dizayni esa mukammal. Hammaga tavsiya qilaman, ayniqsa yangi boshlovchilarga.", 'AUD Yaxshi', '', "AUD O'rtacha, kutish biroz uzoq bo'ldi", 'AUD Узбекча-русча аралаш sharh: очень понравилось!'];
  const rates = [5, 4, 5, 3, 2];
  for (let i = 0; i < 5; i++) {
    const c = U(3510 + i, 'AUD Mijoz' + (i === 0 ? ' Abdurahmonovich-Qodirov Uzunism' : ' ' + (3510 + i)));
    const bk = await book(c, ids.A, i, 1 + i, i * 3, 'AUD review');
    if (bk) { await api(`/barber/bookings/${bk.id}/status`, { status: 'confirmed' }, A); await api(`/barber/bookings/${bk.id}/status`, { status: 'done' }, A); console.log('review', i, (await api('/review', { booking: bk.id, rating: rates[i], text: texts[i] }, c)).status); }
  }
  const bk = await book(U(3510), ids.B, 1, 1, 2, 'AUD'); if (bk) { await api(`/barber/bookings/${bk.id}/status`, { status: 'confirmed' }, B); await api(`/barber/bookings/${bk.id}/status`, { status: 'done' }, B); await api('/review', { booking: bk.id, rating: 4, text: 'AUD ok' }, U(3510)); }
  // --- mijoz 3502: hamma holatlar
  const C2 = U(3502, 'AUD Sardor Mijoz');
  const plan = [['pending', ids.A, 0, 1, 2], ['confirmed', ids.A, 1, 2, 4], ['confirmed', ids.B, 0, 3, 3], ['done', ids.A, 2, 1, 6], ['done', ids.B, 1, 1, 8], ['cancel', ids.A, 3, 3, 5], ['noshow', ids.A, 0, 2, 9]];
  const out = [];
  for (const [st, bid, si, d, sl] of plan) {
    const k = await book(C2, bid, si, d, sl, 'AUD ' + st); if (!k) { console.log('nobook', st); continue; }
    const owner = bid === ids.A ? A : B;
    if (['confirmed', 'done', 'noshow'].includes(st)) await api(`/barber/bookings/${k.id}/status`, { status: 'confirmed' }, owner);
    if (st === 'done') await api(`/barber/bookings/${k.id}/status`, { status: 'done' }, owner);
    if (st === 'noshow') await api(`/barber/bookings/${k.id}/status`, { status: 'noshow' }, owner);
    if (st === 'cancel') await api(`/bookings/${k.id}/cancel`, {}, C2);
    out.push([st, k.id, bid]);
  }
  // rated 'done' on barber B
  const doneB = out.find(o => o[0] === 'done' && o[2] === ids.B); if (doneB) console.log('rate B', (await api('/review', { booking: doneB[1], rating: 5, text: 'AUD Ajoyib' }, C2)).status);
  await api('/favorites', { barber: ids.A }, C2); await api('/favorites', { barber: ids.B }, C2); await api('/favorites', { barber: 1 }, C2);
  // --- barber A uchun kutilayotgan bronlar (3530-3535)
  for (let i = 0; i < 6; i++) { const k = await book(U(3530 + i, 'AUD Kutuvchi ' + i), ids.A, i, i % 3, 1 + i * 2, 'AUD kutilmoqda'); if (k && i % 2) await api(`/barber/bookings/${k.id}/status`, { status: 'confirmed' }, A); }
  // bo'sh mijoz profili (users jadvaliga yozilsin)
  await api('/profile', undefined, U(3503, 'AUD Bo\'sh Mijoz'));
  fs.writeFileSync('/tmp/audit-ids.json', JSON.stringify({ ...ids, bookings: out }));
  console.log('IDS', ids, out);
  await close();
})().catch(e => { console.error(e); process.exit(1); });
