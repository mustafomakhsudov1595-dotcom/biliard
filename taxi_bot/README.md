# Toshkent ⇄ Xorazm yo'lovchi boti

Joy bron, salon taxi buyurtma va jo'natma yuborish. aiogram 3 + SQLite.

## Ishga tushirish
```bash
cd taxi_bot
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env     # BOT_TOKEN, ADMIN_IDS, narxlarni to'ldiring
python main.py
```
Tokenni **faqat** `.env` ga yozing (u .gitignore'da). ADMIN_IDS — buyurtma keladigan Telegram ID (@userinfobot).
Admin botga avval `/start` bosishi kerak.

## Imkoniyatlar
- Mijoz: Joy bron, Taxi, Jo'natma, Buyurtmalarim (bekor qilish), Narxlar, Aloqa, Yordam
- Admin: `/admin` statistika, `/orders` faol buyurtmalar, qabul/rad/bajarildi tugmalari (mijozga avtomatik xabar), `/broadcast`
- Server uchun: `nohup python main.py &` yoki systemd / Docker.
