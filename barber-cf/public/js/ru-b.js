/* RU tarjimalar (b): Bronlar · Reyting · Profil. Server xabarlari lug'ati + trErr(). core.js dan keyin yuklanadi. */
Object.assign(RU,{
 /* --- server xabarlari (src/index.js fail(...)) --- */
 "Avval ro'yxatdan o'ting":'Сначала зарегистрируйтесь',
 "Bu vaqt band bo'lib qoldi":'Это время только что заняли',
 "Bu vaqt band bo'lib qoldi, boshqasini tanlang":'Это время только что заняли, выберите другое',
 "Bu vaqt band, boshqasini tanlang":'Это время занято, выберите другое',
 "Bu vaqt band yoki ish vaqtidan tashqarida":'Это время занято или вне рабочих часов',
 "Bugun e'lon allaqachon yuborilgan (kuniga 1 marta)":'Сегодня объявление уже отправлено (не чаще 1 раза в день)',
 "Faol bronlar soni 5 tadan oshmasin":'Активных записей не может быть больше 5',
 "Ish vaqti noto'g'ri":'Некорректное рабочее время',
 "Joylashuv noto'g'ri":'Некорректное местоположение',
 "Joylashuvni belgilang ('Joylashuvim' tugmasi)":'Укажите местоположение (кнопка «Моё место»)',
 "Kamida bitta xizmat qo'shing (nom, narx, vaqt)":'Добавьте хотя бы одну услугу (название, цена, время)',
 "Ko'pi bilan 8 ta rasm":'Не более 8 фото',
 "Matn yozing":'Напишите текст',
 "O'zingizga bron qila olmaysiz":'Нельзя записаться к самому себе',
 "Oldingi so'rovingiz ko'rib chiqilmoqda":'Ваш предыдущий запрос ещё на рассмотрении',
 "Rasm noto'g'ri yoki juda katta":'Неверное фото или слишком большой размер',
 "Rasm noto'g'ri yoki katta":'Неверное фото или слишком большой размер',
 "Sana noto'g'ri":'Некорректная дата',
 "Sana yoki vaqt noto'g'ri":'Некорректная дата или время',
 "Tarif noto'g'ri":'Некорректный тариф',
 "Usul noto'g'ri":'Некорректный способ',
 'Barber emas':'Вы не барбер','Barber topilmadi':'Барбер не найден',
 "Bu amal mumkin emas":'Это действие недоступно',
 'Ismingizni kiriting':'Введите ваше имя','Javob yozing':'Напишите ответ',
 'Kamida bitta ish kunini tanlang':'Выберите хотя бы один рабочий день',
 'Reklama hozircha mavjud emas':'Реклама пока недоступна','Sababini yozing':'Укажите причину',
 'Telegram orqali oching':'Откройте через Telegram','Topilmadi':'Не найдено','Xizmatni tanlang':'Выберите услугу',
 'Xatolik yuz berdi':'Произошла ошибка',
 /* --- Bronlar / Reyting / Profil: qo'shimcha --- */
 'Ulanishda xatolik':'Ошибка соединения',"Aloqani tekshirib, qayta urinib ko'ring":'Проверьте соединение и повторите попытку',
 'Barber':'Барбер','Til / Язык':'Til / Язык'
});
/* server xabarini rus tiliga: lug'at + o'zgaruvchan matnlar. Faqat LANG==='ru' da ishlaydi. */
window.trErr=function(m){
  if(typeof LANG==='undefined'||LANG!=='ru')return m;
  m=String(m==null?'':m);
  if(RU[m])return RU[m];
  let x=/^Bu kunda (\d+) ta faol bron bor\. Avval ularni bekor qiling$/.exec(m);
  if(x){const n=+x[1],w=n%10===1&&n%100!==11?'активная запись':(n%10>1&&n%10<5&&(n%100<10||n%100>20))?'активные записи':'активных записей';return 'На этот день '+(n%10===1&&n%100!==11?'есть ':'есть ')+n+' '+w+'. Сначала отмените их'}
  return m;
};
/* core.js trNode: kalit===qiymat bo'lsa (masalan 'Telegram':'Telegram') nodeValue qayta yoziladi -> MutationObserver cheksiz aylanadi (sahifa qotadi). Bunday yozuvlarni olib tashlaymiz. */
window.trSelf=function(){try{Object.keys(RU).forEach(k=>{if(RU[k]===k)delete RU[k]})}catch(e){}};
trSelf();
