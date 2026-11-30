# 🎶 Qo'shiq viktorina boti

Telegram uchun o'zbek tilidagi viktorina: bot qo'shiq yuboradi, foydalanuvchi muallifini topadi
(quiz poll, 4 variant, 30 soniya) va to'g'ri javob uchun pul yutadi.
Python 3.11+, aiogram 3, SQLite (aiosqlite).

## O'rnatish

```bash
cd quiz_bot
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env      # keyin .env ni to'ldiring
```

`.env`:
| O'zgaruvchi | Tavsif |
|---|---|
| `BOT_TOKEN` | @BotFather bergan token |
| `ADMIN_IDS` | Admin Telegram ID lari, vergul bilan (ID: @userinfobot) |
| `DB_PATH` | Ixtiyoriy, standart `quiz.db` |

## Ishga tushirish

```bash
python main.py
```
Xatolar `bot.log` fayliga va konsolga yoziladi. Baza birinchi ishga tushishda avtomatik yaratiladi.

## Qo'shiq qo'shish (admin)

1. Botga `/add_song` yozing va audio faylni yuboring.
2. Audio teglarida artist va nom bo'lsa, avtomatik saqlanadi; bo'lmasa bot so'raydi.
3. `/songs` — ro'yxat, `/delete_song <id>` — o'chirish, `/cancel` — bekor qilish.

**O'yin boshlanishi uchun bazada kamida 4 xil artist bo'lishi kerak.** Aks holda foydalanuvchiga tushunarli xabar chiqadi.

> ⚠️ Telegram audio teglardagi artist/nomni pleyerda ko'rsatadi — bu javobni oshkor qilishi mumkin.
> Fayllarni teglarsiz (yoki teglari tozalangan holda) yuklang va artistni qo'lda kiriting.
> `file_id` bazada saqlanadi, shuning uchun fayl Telegram'ga bir marta yuklanadi (`music/` — fayllarni saqlash uchun ixtiyoriy papka).

## Sozlamalar (`config.py`)

| O'zgaruvchi | Standart |
|---|---|
| `REWARD_CORRECT` | 10 000 so'm |
| `DAILY_BONUS` | 2 000 so'm |
| `BONUS_COOLDOWN_HOURS` | 24 |
| `QUESTION_TIME_SECONDS` | 30 |
| `MIN_ARTISTS` | 4 |

## Tuzilma

```
main.py, config.py
bot/handlers/   start, quiz, account, admin
bot/services/   quiz (savol + javob), bonus
bot/db/         database (sxema), repository (so'rovlar)
music/          audio fayllar (ixtiyoriy)
tests/          pytest
```

## Testlar

```bash
pytest
```
Telegram API mock qilingan, haqiqiy token kerak emas.

## Eslatma

Pul — o'yin ichidagi virtual balans, haqiqiy to'lov emas.
