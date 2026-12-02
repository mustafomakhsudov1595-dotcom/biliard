"""Telegram xabarlari: barber va mijozlarga bildirishnomalar."""
from html import escape as e

from aiogram import Bot
from aiogram.types import InlineKeyboardButton as Btn, InlineKeyboardMarkup as Kb

from db import hm

ST = {"pending": "⏳ Kutilmoqda", "confirmed": "✅ Tasdiqlangan", "cancelled": "❌ Bekor qilingan",
      "done": "✔️ Bajarilgan", "noshow": "🚫 Kelmadi"}


def fmt_dt(k):
    y, m, d = k["date"].split("-")
    return f"{d}.{m}.{y} · {hm(k['start'])}"


async def safe(bot: Bot, chat, text, kb=None):
    try:
        await bot.send_message(chat, text, reply_markup=kb, parse_mode="HTML")
    except Exception:
        pass  # foydalanuvchi botni bloklagan bo'lishi mumkin


async def new_booking(bot, b, k):
    kb = Kb(inline_keyboard=[[Btn(text="✅ Tasdiqlash", callback_data=f"bk:confirmed:{k['id']}"),
                              Btn(text="❌ Rad etish", callback_data=f"bk:cancelled:{k['id']}")]])
    await safe(bot, b["tg_id"],
               f"🔔 <b>Yangi bron #{k['id']}</b>\n\n👤 {e(k['client_name'])}\n📞 {e(k['client_phone'])}\n"
               f"✂️ {e(k['services'])}\n🕐 {fmt_dt(k)} ({k['minutes']} daq)\n💰 {k['total']:,} so'm"
               + (f"\n💬 {e(k['note'])}" if k["note"] else ""), kb)
    await safe(bot, k["client_id"],
               f"📨 Bronlash so'rovi yuborildi.\n\n💈 <b>{e(b['name'])}</b>\n🕐 {fmt_dt(k)}\n"
               f"✂️ {e(k['services'])}\n💰 {k['total']:,} so'm\n\nBarber tasdiqlashi bilan xabar beramiz.")


async def status_changed(bot, b, k):
    s = k["status"]
    if s == "confirmed":
        t = f"✅ <b>Bron tasdiqlandi!</b>\n\n💈 {e(b['name'])}\n🕐 {fmt_dt(k)}\n📍 {e(b['address'] or '')}\n📞 {e(b['phone'])}\n\nBir soat oldin eslatamiz."
    elif s == "cancelled":
        t = f"❌ Afsuski, barber bronni bekor qildi.\n\n💈 {e(b['name'])} · {fmt_dt(k)}\nBoshqa vaqt yoki barber tanlang."
    elif s == "done":
        t = f"✔️ Xizmat uchun rahmat! <b>{e(b['name'])}</b> haqida sharh qoldiring — Mini App → Bronlarim."
    else:
        return
    await safe(bot, k["client_id"], t)


async def cancelled_by_client(bot, k):
    from db import db
    b = await db.barber(bid=k["barber_id"])
    if b:
        await safe(bot, b["tg_id"], f"❌ Mijoz bronni bekor qildi (#{k['id']})\n👤 {e(k['client_name'])} · {fmt_dt(k)}")


async def promo_requested(bot, b, pid, days, price):
    import config
    kb = Kb(inline_keyboard=[[Btn(text="✅ To'lov keldi — yoqish", callback_data=f"pr:ok:{pid}"),
                              Btn(text="❌ Rad", callback_data=f"pr:no:{pid}")]])
    for a in config.ADMIN_IDS:
        await safe(bot, a, f"📣 <b>Reklama so'rovi #{pid}</b>\n💈 {e(b['name'])} ({e(b['shop'] or '')})\n📞 {e(b['phone'])}\n"
                           f"⏱ {days} kun · 💰 {price:,} so'm\n\nTo'lov kelganini tekshirib, tasdiqlang.", kb)
    await safe(bot, b["tg_id"], f"📣 Reklama so'rovi yuborildi: <b>{days} kun — {price:,} so'm</b>\n\n💳 {e(config.PROMO_PAY_INFO)}\n\n"
                                f"To'lovdan so'ng admin TOP'ni yoqadi, sizga xabar keladi.")
