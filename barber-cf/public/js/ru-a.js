/* RU tarjimalar (a): mijoz oqimi — Home, Detail, Booking, chipta, ko'chirish.
   Yagona manba: home.js / detail.js / booking.js ichida lug'at yo'q. Core'dan keyin yuklanadi. */

/* Rus tilida ko'plik: ruPl(5,['услуга','услуги','услуг']) */
window.ruPl=(n,f)=>{n=Math.abs(+n)||0;const a=n%10,b=n%100;return a===1&&b!==11?f[0]:(a>=2&&a<=4&&(b<10||b>=20))?f[1]:f[2]};
/* LANG-aware ko'plik: uz => asl matn, ru => to'g'ri shakl */
window.ruU=(n,uz,f)=>LANG==='ru'?ruPl(n,f):uz;
/* LANG-aware satr: lg('uz','ru') */
window.lg=(uz,ru)=>LANG==='ru'?ru:uz;

Object.assign(RU,{
  /* ---------- Home ---------- */
  'Xayrli tun':'Доброй ночи','Xayrli tong':'Доброе утро','Xayrli kun':'Добрый день','Xayrli kech':'Добрый вечер',
  'Salom,':'Привет,','Salom!':'Привет!','Sizga yaqin eng yaxshi barberlar':'Лучшие барберы рядом с вами',
  'Yaqin':'Рядом','Sevimli':'Избранное','Reyting':'Рейтинг','Arzon':'Дёшево','Ochiq':'Открыто','Yopiq':'Закрыто',
  'Tavsiya etilgan':'Рекомендуем','Barchasi':'Все','Barberlar':'Барберы','Yangi':'Новый',
  'Yaqin atrofda':'Рядом с вами',"Joylashuv o'chiq":'Геолокация выключена','Joylashuv yoqilmagan':'Геолокация выключена',
  "Masofani ko'rish va eng yaqin barberlarni topish uchun ruxsat bering":'Разрешите доступ, чтобы видеть расстояние и находить ближайших барберов',
  'Yoqish':'Включить',"Boshlang'ich narx":'Цена от','AI uslubi':'Стиль от AI','Tozalash':'Очистить',
  "Sevimlilar bo'sh":'В избранном пока пусто',"Yurakcha tugmasini bosib barberni saqlang":'Нажмите на сердечко, чтобы сохранить барбера',
  "Barchasini ko'rsatish":'Показать всех','Barcha barberlar orasida':'Искать среди всех барберов',
  "Hozir ochiq barber yo'q":'Сейчас нет открытых барберов',
  "Barcha barberlar hozir yopiq. Boshqa kunga bron qilishingiz mumkin":'Все барберы сейчас закрыты. Можно записаться на другой день',
  'Qidiruvni tozalash':'Сбросить поиск','Natija topilmadi':'Ничего не найдено',
  "Birozdan so'ng qayta urinib ko'ring":'Попробуйте ещё раз чуть позже','Hozircha barber topilmadi':'Барберов пока нет',
  'Yangilash':'Обновить','Ulanishda xatolik':'Не удалось подключиться','Qayta urinish':'Повторить',
  "Sevimlilarga qo'shish":'Добавить в избранное','Server xatosi':'Ошибка сервера','Xatolik':'Ошибка',
  "so'm":'сум','daq':'мин','m':'м','km':'км','Yonida':'Рядом',
  "Internet aloqasi yo'q":'Нет подключения к интернету',"Aloqani tekshirib, qayta urinib ko'ring":'Проверьте соединение и повторите попытку',
  'Sevimlilar orasida topilmadi':'В избранном ничего не найдено','Ochiq barber topilmadi':'Открытых барберов не найдено',
  'Telegram sozlamalarida joylashuvga ruxsat bering':'Разрешите доступ к геолокации в настройках Telegram',
  'Ism, salon yoki manzil':'Имя, салон или адрес','Tasdiqlangan':'Проверенный барбер',

  /* ---------- Detail ---------- */
  'Orqaga':'Назад','Davom etish':'Продолжить','Jami':'Итого','Xizmat tanlanmagan':'Услуга не выбрана',
  'Sharhlar':'Отзывы','Ish soati':'Часы работы','Masofa':'Расстояние','Holat':'Статус',
  "Yo'nalish":'Маршрут',"Qo'ng'iroq":'Позвонить','Ulashish':'Поделиться',
  'Birinchi tashrifga':'Первый визит',"Birinchi bronda avtomatik hisoblanadi":'Скидка применится автоматически при первой записи',
  'Tejaysiz':'Вы экономите','Barber haqida':'О барбере',"Ko'proq":'Ещё','Kamroq':'Свернуть','Manzil':'Адрес','Ish kunlari':'Рабочие дни',
  'Bir nechta xizmatni tanlash mumkin':'Можно выбрать несколько услуг',
  "Hali sharhlar yo'q":'Отзывов пока нет',"Bronni yakunlagach, birinchi bo'lib sharh qoldiring":'После визита вы сможете оставить первый отзыв',
  'Barber javobi':'Ответ барбера','Mijoz':'Клиент','Shikoyat qilish':'Пожаловаться','Shikoyat sababi':'Причина жалобы',
  'Shikoyat sababini yozing…':'Опишите, что случилось','Yuborish':'Отправить','Bekor qilish':'Отмена',
  'Shikoyat yuborildi, rahmat':'Жалоба отправлена, спасибо','Sababini yozing':'Укажите причину',
  'Xizmatni tanlang':'Выберите услугу','Xizmatlar':'Услуги','Ish namunalari':'Примеры работ',
  'Du':'Пн','Se':'Вт','Ch':'Ср','Pa':'Чт','Ju':'Пт','Sh':'Сб','Ya':'Вс',
  'Barber topilmadi':'Барбер не найден',"Bu barber ro'yxatdan olib tashlangan bo'lishi mumkin":'Возможно, барбер удалён из списка',
  "Xizmatlar hali qo'shilmagan":'Услуги пока не добавлены',"Barber narxlarni qo'shgach, bron qilish mumkin bo'ladi":'Записаться можно будет, когда барбер добавит услуги и цены',
  'Bu sizning profilingiz':'Это ваш профиль','Yopish':'Закрыть','Oldingi':'Назад','Keyingi':'Далее',
  'Topilmadi':'Не найдено','Telegram orqali oching':'Откройте через Telegram',

  /* ---------- Booking / chipta / ko'chirish ---------- */
  'Bron qilish':'Записаться','Vaqtni tanlang':'Выберите время','Xizmat':'Услуга','Tasdiq':'Итог',"Ma'lumot":'Данные','Sana':'Дата','Vaqt':'Время',
  'Davomiyligi':'Длительность','Ertaga':'Завтра','Bugun':'Сегодня','Telefon raqam':'Номер телефона','Telefon':'Телефон',
  'Izoh (ixtiyoriy)':'Комментарий (необязательно)',"Bo'sh vaqtlar":'Свободное время',"Ma'lumotlaringiz":'Ваши данные',
  'Ertalab':'Утро','Kunduzi':'День','Kechqurun':'Вечер',
  "Bu kunga bo'sh vaqt yo'q":'На этот день нет свободного времени',
  "Vaqt bo'shasa, Telegram orqali xabar beramiz":'Если время освободится, мы сообщим в Telegram',
  "Bo'shaganda xabar bering":'Сообщить, когда освободится',"Kutish ro'yxatidasiz":'Вы в списке ожидания',
  "Kutish ro'yxatiga qo'shildik. Vaqt bo'shasa xabar beramiz":'Вы в списке ожидания. Сообщим, если время освободится',
  'Yuklanmoqda…':'Загрузка…','Yuborilmoqda…':'Отправляем…','Tanlangan vaqt':'Выбранное время',
  'Telefon raqamini kiriting':'Введите номер телефона',"Telefon raqamini to'g'ri kiriting":'Введите номер телефона полностью',
  'Yakuniy tasdiq':'Проверьте запись','Sana va vaqt':'Дата и время',
  'Bron yuborildi!':'Запись отправлена!','Bosh sahifa':'Главная',"Bronlarimga o'tish":'К моим записям',
  'tasdiqlashi bilan Telegram orqali xabar beramiz.':'подтвердит запись — сообщим в Telegram.',
  'Kutilmoqda':'Ожидает',
  "Bronni ko'chirish":'Перенос записи','Hozirgi vaqt':'Текущее время',"Yangi vaqtni barber qayta tasdiqlaydi":'Барбер заново подтвердит новое время',
  "Ko'chirish":'Перенести',"Ko'chirildi":'Запись перенесена','Bron №':'Запись №','Masalan: sochni qisqa qilib':'Например: покороче',
  "Eng yaqin bo'sh kun qidirilmoqda…":'Ищем ближайший свободный день…',
  "Bu vaqt hozirgina band bo'ldi. Boshqa vaqtni tanlang":'Это время только что заняли. Выберите другое',
  'Yangi vaqt':'Новое время',
  'Yakshanba':'Воскресенье','Dushanba':'Понедельник','Seshanba':'Вторник','Chorshanba':'Среда','Payshanba':'Четверг','Juma':'Пятница','Shanba':'Суббота',
  'Yak':'Вс','Dush':'Пн','Sesh':'Вт','Chor':'Ср','Pay':'Чт','Jum':'Пт','Shan':'Сб',
  'Yan':'янв','Fev':'фев','Mar':'мар','Apr':'апр','May':'май','Iyn':'июн','Iyl':'июл','Avg':'авг','Sen':'сен','Okt':'окт','Noy':'ноя','Dek':'дек',
  'yanvar':'января','fevral':'февраля','mart':'марта','aprel':'апреля','may':'мая','iyun':'июня','iyul':'июля','avgust':'августа','sentabr':'сентября','oktabr':'октября','noyabr':'ноября','dekabr':'декабря'
});

/* ---------- Server xabarlari (src/index.js fail(...)) -> RU ---------- */
const RU_ERR={
  'Telegram orqali oching':'Откройте приложение через Telegram',
  "Usul noto'g'ri":'Неверный запрос','Topilmadi':'Не найдено','Barber topilmadi':'Барбер не найден',
  "O'zingizga bron qila olmaysiz":'Нельзя записаться к самому себе','Xizmatni tanlang':'Выберите услугу',
  "Telefon raqamini to'g'ri kiriting":'Введите номер телефона полностью',
  "Sana yoki vaqt noto'g'ri":'Неверная дата или время',
  "Bu vaqt band bo'lib qoldi, boshqasini tanlang":'Это время уже занято, выберите другое',
  'Faol bronlar soni 5 tadan oshmasin':'Нельзя иметь больше 5 активных записей',
  'Bron topilmadi':'Запись не найдена','Faqat yakunlangan bronga sharh yoziladi':'Отзыв можно оставить только после завершённой записи',
  'Baho 1-5':'Оценка от 1 до 5','Ismingizni kiriting':'Введите своё имя',
  "Joylashuvni belgilang ('Joylashuvim' tugmasi)":'Укажите место на карте (кнопка «Моё местоположение»)',
  "Joylashuv noto'g'ri":'Неверное местоположение',"Ish vaqti noto'g'ri":'Неверное время работы',
  'Kamida bitta ish kunini tanlang':'Выберите хотя бы один рабочий день',
  "Kamida bitta xizmat qo'shing (nom, narx, vaqt)":'Добавьте хотя бы одну услугу (название, цена, время)',
  "Avval ro'yxatdan o'ting":'Сначала зарегистрируйтесь',"Rasm noto'g'ri yoki juda katta":'Неподходящее фото или слишком большой размер',
  'Barber emas':'Вы не барбер',"Bu amal mumkin emas":'Это действие недоступно','Tasdiqlang':'Подтвердите действие',
  "Bu vaqt band, boshqasini tanlang":'Это время занято, выберите другое',"Sana noto'g'ri":'Неверная дата',
  'Sababini yozing':'Укажите причину','Javob yozing':'Напишите ответ','Matn yozing':'Напишите текст',
  "Bugun e'lon allaqachon yuborilgan (kuniga 1 marta)":'Сегодня объявление уже отправлено (не чаще 1 раза в день)',
  "Rasm noto'g'ri yoki katta":'Неподходящее фото или слишком большой размер',"Ko'pi bilan 8 ta rasm":'Не более 8 фото',
  "Bu vaqt band yoki ish vaqtidan tashqarida":'Это время занято или вне рабочих часов',"Bu vaqt band bo'lib qoldi":'Это время уже занято',
  "Tarif noto'g'ri":'Неверный тариф','Reklama hozircha mavjud emas':'Реклама пока недоступна',
  "Oldingi so'rovingiz ko'rib chiqilmoqda":'Ваша предыдущая заявка на рассмотрении',
  'Server xatosi':'Ошибка сервера','Xatolik':'Ошибка',"Internet aloqasi yo'q":'Нет подключения к интернету'
};
Object.assign(RU,RU_ERR);
/* trErr(msg): toast/xato matnini tilga moslaydi (noma'lum xabar o'zgarishsiz qaytadi) */
window.trErr=m=>{
  m=String(m==null?'':m);
  if(LANG!=='ru')return m;
  if(RU_ERR[m])return RU_ERR[m];
  const c=m.match(/^Bu kunda (\d+) ta faol bron bor\. Avval ularni bekor qiling$/);
  if(c)return `В этот день ${c[1]} ${ruPl(c[1],['активная запись','активные записи','активных записей'])}. Сначала отмените их`;
  return RU[m]||m;
};
