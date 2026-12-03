/* RU tarjimalar (d): Barber paneli + umumiy toast/xato matnlari. core.js, ru-a/b/c dan keyin yuklanadi. */
Object.assign(RU,{
 /* --- panel: qo'shimcha matnlar --- */
 "So'rov ko'rib chiqilmoqda":'Запрос на рассмотрении',
 "Telefon orqali yozilgan mijozni qo'lda qo'shing":'Добавьте вручную клиента, записавшегося по телефону',
 "Qo'lda bron qo'shish":'Добавить запись вручную',
 "Barber bo'lish":'Стать барбером',
 'Havola':'Ссылка','Tahrirlash':'Редактировать',
 'Oldingi oy':'Предыдущий месяц','Keyingi oy':'Следующий месяц',
 'Yaqinlashtirish':'Приблизить','Uzoqlashtirish':'Отдалить',"Sun'iy yo'ldosh":'Спутник',
 'Olib tashlandi':'Убрано','Dam kuni belgilandi':'Выходной отмечен','Saqlandi':'Сохранено','Saqlandi.':'Сохранено',
 'Javob yozing':'Напишите ответ','Sanani tanlang':'Выберите дату','Rasm yuklandi':'Фото загружено',
 'Rasm tanlanmadi':'Фото не выбрано','Rasm ochilmadi':'Не удалось открыть фото',
 'Mijoz':'Клиент','Nusxa olindi':'Скопировано',
 'Yuborish':'Отправить','Bron qilish':'Записаться',
 'Orqaga':'Назад','Yopish':'Закрыть',
 /* --- server xabarlari (src/index.js fail(...)) --- */
 'Ismingizni kiriting':'Введите ваше имя',
 "Telefon raqamini to'g'ri kiriting":'Введите корректный номер телефона',
 'Kamida bitta ish kunini tanlang':'Выберите хотя бы один рабочий день',
 'Barber emas':'Вы не зарегистрированы как барбер','Barber topilmadi':'Барбер не найден','Bron topilmadi':'Запись не найдена',
 'Topilmadi':'Не найдено','Bu amal mumkin emas':'Это действие недоступно',
 'Faqat yakunlangan bronga sharh yoziladi':'Отзыв можно оставить только после выполненной записи',
 'Baho 1-5':'Оценка от 1 до 5','Sababini yozing':'Укажите причину','Tasdiqlang':'Подтвердите',
 "Sana noto'g'ri":'Некорректная дата',"Sana yoki vaqt noto'g'ri":'Некорректная дата или время',
 'Xizmatni tanlang':'Выберите услугу',"Usul noto'g'ri":'Неверный способ',"Tarif noto'g'ri":'Неверный тариф',
 'Telegram orqali oching':'Откройте через Telegram','Reklama hozircha mavjud emas':'Реклама пока недоступна',
 "Matn yozing":'Напишите текст',"Ko'pi bilan 8 ta rasm":'Не более 8 фото',"Rasm noto'g'ri yoki katta":'Неверное фото или слишком большой размер',
 "Avval ro'yxatdan o'ting":'Сначала зарегистрируйтесь',"Joylashuv noto'g'ri":'Некорректное местоположение',"Ish vaqti noto'g'ri":'Некорректное рабочее время',
 "Bu vaqt band bo'lib qoldi":'Это время только что заняли','Bu vaqt band yoki ish vaqtidan tashqarida':'Это время занято или вне рабочих часов',
 "Bugun e'lon allaqachon yuborilgan (kuniga 1 marta)":'Сегодня объявление уже отправлено (не чаще 1 раза в день)',
 "Oldingi so'rovingiz ko'rib chiqilmoqda":'Ваш предыдущий запрос ещё на рассмотрении',
 'Server xatosi':'Ошибка сервера','Xatolik':'Ошибка',"Internet aloqasi yo'q":'Нет подключения к интернету',
 'Ulanishda xatolik':'Ошибка соединения','Xatolik yuz berdi':'Произошла ошибка',
 /* --- yuklash / boshqa --- */
 'Tayyor':'Готово','Qayta urinish':'Повторить','Yuklanmadi':'Не удалось загрузить'
});
if(typeof trSelf==='function')trSelf();
/* trErr(msg): server/xato matnini rus tiliga (lug'at + o'zgaruvchan matnlar). Noma'lum xabar o'zgarishsiz qaytadi. */
(function(){
  const prev=window.trErr;
  window.trErr=function(m){
    if(typeof LANG==='undefined'||LANG!=='ru')return m;
    m=String(m==null?'':m);
    const c=/^Bu kunda (\d+) ta faol bron bor\. Avval ularni bekor qiling$/.exec(m);
    if(c)return 'В этот день '+c[1]+' '+ruPl(c[1],['активная запись','активные записи','активных записей'])+'. Сначала отмените их';
    if(RU[m])return RU[m];
    return typeof prev==='function'?prev(m):m;
  };
  /* barcha toast'lar (core.js) — RU rejimida server xabarlari avtomatik tarjima qilinadi */
  const t0=window.toast;
  if(typeof t0==='function')window.toast=function(m,type){return t0(LANG==='ru'?window.trErr(m):m,type)};
})();
