// audit2 seed: uzun nomli barber + mijoz bronlari + sharh
const { call, U } = require('./audit-lib');
const day = n => new Date(Date.now() + 5 * 3600e3 + n * 86400e3).toISOString().slice(0, 10);
const CUST = U(3601, { first_name: 'Muhammadamin', last_name: 'Abdurahmonov' }), BARB = U(3602, { first_name: 'Sardorbek', last_name: 'Qodirov' }), BARB2 = U(3603, { first_name: 'Ali' });
(async () => {
  let r = await call('/barber/save', { name: 'Abdulazizxon Ro\'ziboyev-Karimov', shop: 'Premium Gentlemen Barbershop & Grooming Lounge', phone: '+998901112233', bio: 'Soch olish, soqol, kombo. 10 yillik tajriba. Premium xizmat va qulay muhit.', address: 'Toshkent sh., Mirzo Ulug\'bek tumani, Amir Temur ko\'chasi 108-uy, 2-qavat', lat: 41.3111, lng: 69.2797, work_start: '09:00', work_end: '21:00', days: '1111111', discount: 20,
    services: [{ name: 'Klassik soch olish va uslub berish', price: 120000, minutes: 45 }, { name: 'Soqol dizayni', price: 60000, minutes: 30 }, { name: 'Soch + soqol kombo premium paket', price: 160000, minutes: 75 }] }, BARB); console.log('save', r.status, r.body);
  r = await call('/barber/save', { name: 'Ali', shop: 'Ali', phone: '+998901112244', bio: '', address: 'Chilonzor', lat: 41.30, lng: 69.25, work_start: '10:00', work_end: '18:00', days: '1111100', discount: 0, services: [{ name: 'Soch', price: 50000, minutes: 30 }] }, BARB2); console.log('save2', r.status);
  const me = (await call('/me', undefined, BARB)).body.barber; const d = (await call('/barbers/' + me.id, undefined, CUST)).body;
  console.log('barber id', me.id);
  await call('/profile', { phone: '+998901234567', notify: true }, CUST);
  for (const [dd, t, s] of [[1, '10:00', 0], [1, '12:00', 1], [2, '15:00', 2], [3, '11:00', 0]]) { r = await call('/book', { barber: me.id, services: [d.services[s].id], date: day(dd), time: t, phone: '+998901234567', note: 'Izoh: iltimos kechikmang' }, CUST); console.log('book', r.status, r.body); }
  await call('/favorites', { barber: me.id }, CUST);
  require('fs').writeFileSync('/tmp/audit2-ids.json', JSON.stringify({ bid: me.id }));
})();
