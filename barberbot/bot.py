import asyncio
from datetime import datetime
from html import escape as e

from aiogram import Bot, Dispatcher, F, Router
from aiogram.filters import Command, CommandStart
from aiogram.types import (CallbackQuery, InlineKeyboardButton as Btn, InlineKeyboardMarkup as Kb,
                           KeyboardButton as KBtn, Message, ReplyKeyboardMarkup, WebAppInfo)

import config
from db import db, now, hm
import notify

router = Router()


def wa(path=""):
    return WebAppInfo(url=f"{config.WEBAPP_URL}/{path}")


def main_kb():
    return ReplyKeyboardMarkup(resize_keyboard=True, keyboard=[
        [KBtn(text="💈 Barber topish", web_app=wa())],
        [KBtn(text="📍 Yaqin barberlar", request_location=True), KBtn(text="📅 Bronlarim")],
        [KBtn(text="✂️ Barber sifatida qo'shilish", web_app=wa("?tab=profile"))],
    ])


@router.message(CommandStart())
async def start(m: Message):
    await db.upsert_user({"id": m.from_user.id, "first_name": m.from_user.first_name or "",
                          "last_name": m.from_user.last_name or "", "username": m.from_user.username})
    await m.answer(
        "💈 <b>Barber Book</b>ga xush kelibsiz!\n\n"
        "• Eng yaqin barberlarni toping\n• Xizmat va vaqtni tanlab, bir daqiqada bron qiling\n"
        "• Bron haqida eslatma oling\n\n"
        "<i>Barbermisiz? «Barber sifatida qo'shilish» tugmasi orqali ro'yxatdan o'ting va mijozlar oling.</i>",
        reply_markup=main_kb(), parse_mode="HTML")


@router.message(F.location)
async def nearby(m: Message):
    rows = await db.barbers(m.location.latitude, m.location.longitude)
    if not rows:
        return await m.answer("Hozircha barberlar topilmadi.")
    lines, kb = ["📍 <b>Sizga eng yaqin barberlar:</b>\n"], []
    for i, b in enumerate(rows[:5], 1):
        d = f"{b['distance']:.1f} km" if b["distance"] is not None else ""
        st = "🟢" if b["open_now"] else "⚪️"
        lines.append(f"{i}. {st} <b>{e(b['name'])}</b> — {e(b['shop'] or '')}\n   ⭐ {b['rating'] or '—'} · {d} · {(b['price_from'] or 0):,} so'mdan")
        kb.append([Btn(text=f"{i}. {b['name']} — bron qilish", web_app=wa(f"?barber={b['id']}&lat={m.location.latitude}&lng={m.location.longitude}"))])
    await m.answer("\n".join(lines), reply_markup=Kb(inline_keyboard=kb), parse_mode="HTML")


@router.message(F.text == "📅 Bronlarim")
@router.message(Command("bronlarim"))
async def my(m: Message):
    rows = await db.q(
        "SELECT k.*, b.name bn FROM bookings k JOIN barbers b ON b.id=k.barber_id "
        "WHERE client_id=? AND status IN ('pending','confirmed') AND date>=? ORDER BY date,start",
        (m.from_user.id, now().strftime("%Y-%m-%d")))
    if not rows:
        return await m.answer("Faol bronlaringiz yo'q.", reply_markup=Kb(inline_keyboard=[[Btn(text="💈 Barber topish", web_app=wa())]]))
    kb = [[Btn(text=f"❌ #{k['id']} ni bekor qilish", callback_data=f"cl:{k['id']}")] for k in rows]
    await m.answer("📅 <b>Faol bronlaringiz:</b>\n\n" + "\n\n".join(
        f"#{k['id']} · {notify.ST[k['status']]}\n💈 {e(k['bn'])}\n🕐 {notify.fmt_dt(k)}\n✂️ {e(k['services'])} · {k['total']:,} so'm" for k in rows),
        reply_markup=Kb(inline_keyboard=kb), parse_mode="HTML")


@router.callback_query(F.data.startswith("cl:"))
async def client_cancel(c: CallbackQuery):
    k = await db.one("SELECT * FROM bookings WHERE id=? AND client_id=?", (int(c.data[3:]), c.from_user.id))
    if not k or k["status"] not in ("pending", "confirmed"):
        return await c.answer("Bron topilmadi", show_alert=True)
    await db.x("UPDATE bookings SET status='cancelled' WHERE id=?", (k["id"],))
    await notify.cancelled_by_client(c.bot, k)
    await c.message.edit_text(f"❌ Bron #{k['id']} bekor qilindi.")
    await c.answer()


@router.callback_query(F.data.startswith("bk:"))
async def barber_action(c: CallbackQuery):
    _, status, bid = c.data.split(":")
    b = await db.barber(tg_id=c.from_user.id)
    k = await db.one("SELECT * FROM bookings WHERE id=?", (int(bid),))
    if not b or not k or k["barber_id"] != b["id"]:
        return await c.answer("Ruxsat yo'q", show_alert=True)
    if k["status"] != "pending":
        return await c.answer(f"Allaqachon: {notify.ST.get(k['status'])}", show_alert=True)
    await db.x("UPDATE bookings SET status=? WHERE id=?", (status, k["id"]))
    k["status"] = status
    await notify.status_changed(c.bot, b, k)
    await c.message.edit_text(c.message.html_text + f"\n\n<b>{notify.ST[status]}</b>", parse_mode="HTML")
    await c.answer("Bajarildi")


@router.callback_query(F.data.startswith("pr:"))
async def promo_action(c: CallbackQuery):
    if c.from_user.id not in config.ADMIN_IDS:
        return await c.answer("Ruxsat yo'q", show_alert=True)
    _, act, pid = c.data.split(":")
    p = await db.one("SELECT * FROM promos WHERE id=?", (int(pid),))
    if not p or p["status"] != "pending":
        return await c.answer("Allaqachon ko'rib chiqilgan", show_alert=True)
    b = await db.barber(bid=p["barber_id"])
    if act == "ok":
        from datetime import timedelta
        base = max(now().strftime("%Y-%m-%d %H:%M"), b.get("promo_until") or "")
        start = now() if base == now().strftime("%Y-%m-%d %H:%M") else datetime.strptime(base, "%Y-%m-%d %H:%M").replace(tzinfo=now().tzinfo)
        until = (start + timedelta(days=p["days"])).strftime("%Y-%m-%d %H:%M")
        await db.x("UPDATE barbers SET promo_until=? WHERE id=?", (until, b["id"]))
        await db.x("UPDATE promos SET status='paid' WHERE id=?", (p["id"],))
        await notify.safe(c.bot, b["tg_id"], f"🚀 <b>TOP yoqildi!</b> Profilingiz {until} gacha eng yuqorida ko'rsatiladi.")
        label = "✅ Yoqildi"
    else:
        await db.x("UPDATE promos SET status='rejected' WHERE id=?", (p["id"],))
        await notify.safe(c.bot, b["tg_id"], "❌ Reklama so'rovi rad etildi. Savol bo'lsa admin bilan bog'laning.")
        label = "❌ Rad etildi"
    await c.message.edit_text(c.message.html_text + f"\n\n<b>{label}</b>", parse_mode="HTML")
    await c.answer()


@router.message(Command("admin"))
async def admin(m: Message):
    if m.from_user.id not in config.ADMIN_IDS:
        return
    s = await db.one("SELECT (SELECT COUNT(*) FROM users) u,(SELECT COUNT(*) FROM barbers) b,"
                     "(SELECT COUNT(*) FROM bookings) k,(SELECT COUNT(*) FROM bookings WHERE status='done') d")
    await m.answer(f"📊 Foydalanuvchilar: {s['u']}\n💈 Barberlar: {s['b']}\n📅 Bronlar: {s['k']}\n✔️ Bajarilgan: {s['d']}")


async def reminder_loop(bot: Bot):
    """Har daqiqada: 60 daqiqa ichida boshlanadigan tasdiqlangan bronlarga eslatma."""
    while True:
        try:
            t = now()
            today, cur = t.strftime("%Y-%m-%d"), t.hour * 60 + t.minute
            rows = await db.q(
                "SELECT k.*, b.name bn, b.address ba, b.phone bp, b.lat, b.lng FROM bookings k JOIN barbers b ON b.id=k.barber_id "
                "WHERE k.status='confirmed' AND k.reminded=0 AND k.date=? AND k.start>? AND k.start<=?",
                (today, cur, cur + 60))
            for k in rows:
                await notify.safe(bot, k["client_id"],
                                  f"⏰ <b>Eslatma:</b> {hm(k['start'])} da {e(k['bn'])} huzurida bron!\n📍 {e(k['ba'] or '')}\n📞 {e(k['bp'])}\n"
                                  f"🗺 https://maps.google.com/?q={k['lat']},{k['lng']}")
                await db.x("UPDATE bookings SET reminded=1 WHERE id=?", (k["id"],))
        except Exception as ex:
            print("reminder error:", ex)
        await asyncio.sleep(60)


def make_dispatcher():
    dp = Dispatcher()
    dp.include_router(router)
    return dp
