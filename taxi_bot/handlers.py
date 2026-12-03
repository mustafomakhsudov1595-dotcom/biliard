import re
from html import escape

from aiogram import F, Router, Bot
from aiogram.filters import Command, CommandStart
from aiogram.fsm.context import FSMContext
from aiogram.fsm.state import State, StatesGroup
from aiogram.types import CallbackQuery, Message, ReplyKeyboardRemove

import config
import db
import kb

router = Router()


class Ride(StatesGroup):
    direction = State(); date = State(); slot = State(); seats = State()
    from_addr = State(); to_addr = State(); phone = State(); comment = State(); confirm = State()


class Parcel(StatesGroup):
    direction = State(); ptype = State(); desc = State(); from_addr = State(); to_addr = State()
    sender_phone = State(); rname = State(); rphone = State(); confirm = State()


def h(x) -> str:
    return escape(str(x or "—"))


def norm_phone(s: str) -> str | None:
    d = re.sub(r"\D", "", s or "")
    if len(d) == 9:
        d = "998" + d
    return "+" + d if len(d) == 12 and d.startswith("998") else None


async def to_menu(m: Message, state: FSMContext, text: str = "🏠 Asosiy menyu"):
    await state.clear()
    await m.answer(text, reply_markup=kb.main_menu())


# ───────── umumiy ─────────
@router.message(CommandStart())
async def start(m: Message, state: FSMContext):
    db.upsert_user(m.from_user.id, m.from_user.full_name, m.from_user.username)
    await state.clear()
    await m.answer(
        f"Assalomu alaykum, <b>{h(m.from_user.first_name)}</b>! 👋\n\n"
        "🚖 <b>Toshkent ⇄ Xorazm</b> yo'nalishida:\n"
        "• 🪑 joy bron qilish\n• 🚖 butun taxi buyurtma\n• 📦 jo'natma yuborish\n\n"
        "Qulay, tez va ishonchli. Quyidagi menyudan tanlang 👇",
        reply_markup=kb.main_menu())


@router.message(Command("menu"))
async def menu_cmd(m: Message, state: FSMContext):
    await to_menu(m, state)


@router.message(F.text == kb.B_CANCEL)
async def cancel(m: Message, state: FSMContext):
    await to_menu(m, state, "❌ Bekor qilindi.\n🏠 Asosiy menyu")


@router.callback_query(F.data == "no")
async def cancel_cb(c: CallbackQuery, state: FSMContext):
    await state.clear()
    await c.message.edit_text("❌ Buyurtma bekor qilindi.")
    await c.message.answer("🏠 Asosiy menyu", reply_markup=kb.main_menu())
    await c.answer()


@router.message(F.text == kb.B_PRICE)
async def prices(m: Message):
    p = config.PARCEL_PRICES
    await m.answer(
        "💰 <b>Narxlar</b> (Toshkent ⇄ Xorazm)\n\n"
        f"🪑 Joy (1 kishi): <b>{config.money(config.SEAT_PRICE)}</b>\n"
        f"🚖 Butun taxi (4 kishigacha): <b>{config.money(config.TAXI_PRICE)}</b>\n\n"
        "📦 <b>Jo'natma</b>\n"
        + "\n".join(f"{config.PARCEL_NAMES[k]}: <b>{config.money(p[k])}</b>" for k in p)
        + "\n\n<i>Narxlar yo'l holatiga qarab o'zgarishi mumkin.</i>")


@router.message(F.text == kb.B_CONTACT)
async def contact(m: Message):
    await m.answer(
        "☎️ <b>Aloqa</b>\n\n"
        f"Telefon: {h(config.SUPPORT_PHONE)}\n"
        + (f"Telegram: {h(config.SUPPORT_USERNAME)}\n" if config.SUPPORT_USERNAME else "")
        + "\n🕒 Har kuni 24/7 xizmatdamiz.")


@router.message(F.text == kb.B_HELP)
@router.message(Command("help"))
async def help_(m: Message):
    await m.answer(
        "ℹ️ <b>Qanday ishlaydi?</b>\n\n"
        "1️⃣ Xizmatni tanlang: joy / taxi / jo'natma\n"
        "2️⃣ Yo'nalish, sana va vaqtni belgilang\n"
        "3️⃣ Manzil va telefoningizni yuboring\n"
        "4️⃣ Tasdiqlang — operator tez orada bog'lanadi\n\n"
        "📋 «Buyurtmalarim» bo'limida holatni kuzating yoki bekor qiling.\n"
        "Istalgan payt /menu — asosiy menyu.")


# ───────── Buyurtmalarim ─────────
def order_text(o, admin: bool = False) -> str:
    head = f"<b>#{o['id']}</b> · {config.KIND_NAMES[o['kind']]} · {config.STATUS_NAMES[o['status']]}\n"
    body = f"🧭 {config.DIRECTIONS[o['direction']]}\n"
    if o["kind"] == "parcel":
        body += (f"📦 {config.PARCEL_NAMES[o['parcel_type']]}\n📝 {h(o['parcel_desc'])}\n"
                 f"📍 Olish: {h(o['from_addr'])}\n🏁 Yetkazish: {h(o['to_addr'])}\n"
                 f"👤 Qabul qiluvchi: {h(o['receiver_name'])} · {h(o['receiver_phone'])}\n")
    else:
        body += (f"📅 {o['date']} · 🕒 {h(o['slot'])}\n👥 {o['seats']} kishi\n"
                 f"📍 Qayerdan: {h(o['from_addr'])}\n🏁 Qayerga: {h(o['to_addr'])}\n")
        if o["comment"]:
            body += f"💬 {h(o['comment'])}\n"
    body += f"📞 {h(o['phone'])}\n💰 <b>{config.money(o['price'])}</b>"
    return head + body


@router.message(F.text == kb.B_MY)
@router.message(Command("my"))
async def my_orders(m: Message):
    rows = db.user_orders(m.from_user.id)
    if not rows:
        return await m.answer("Sizda hali buyurtma yo'q.\nBuyurtma berish uchun menyudan foydalaning 👇")
    for o in rows:
        await m.answer(order_text(o), reply_markup=kb.user_order(o["id"], o["status"] in ("new", "confirmed")))


@router.callback_query(F.data.startswith("ucancel:"))
async def user_cancel(c: CallbackQuery, bot: Bot):
    oid = int(c.data.split(":")[1])
    o = db.get_order(oid)
    if not o or o["tg_id"] != c.from_user.id or o["status"] not in ("new", "confirmed"):
        return await c.answer("Bekor qilib bo'lmaydi", show_alert=True)
    db.set_status(oid, "cancelled")
    o = db.get_order(oid)
    await c.message.edit_text(order_text(o))
    await c.answer("Bekor qilindi")
    for t in notify_targets():
        try:
            await bot.send_message(t, f"⚠️ Mijoz <b>#{oid}</b> buyurtmani bekor qildi.")
        except Exception:
            pass


def notify_targets() -> list[int]:
    return list(dict.fromkeys(config.ADMIN_IDS + ([config.ORDERS_CHAT_ID] if config.ORDERS_CHAT_ID else [])))


async def send_to_admins(bot: Bot, oid: int):
    o = db.get_order(oid)
    for t in notify_targets():
        try:
            await bot.send_message(t, "🔔 <b>Yangi buyurtma!</b>\n\n" + order_text(o, True),
                                   reply_markup=kb.admin_order(oid, "new"))
            if o["from_lat"] is not None:
                await bot.send_location(t, o["from_lat"], o["from_lon"])
        except Exception:
            pass


# ───────── Taxi / Joy bron ─────────
@router.message(F.text.in_({kb.B_SEAT, kb.B_TAXI}))
async def ride_start(m: Message, state: FSMContext):
    db.upsert_user(m.from_user.id, m.from_user.full_name, m.from_user.username)
    kind = "seat" if m.text == kb.B_SEAT else "taxi"
    await state.clear()
    await state.update_data(kind=kind)
    await state.set_state(Ride.direction)
    price = config.SEAT_PRICE if kind == "seat" else config.TAXI_PRICE
    what = "1 kishi uchun" if kind == "seat" else "butun mashina uchun"
    await m.answer(f"{config.KIND_NAMES[kind]} — <b>{config.money(price)}</b> ({what})",
                   reply_markup=kb.cancel_only())
    await m.answer("🧭 <b>Yo'nalishni tanlang:</b>", reply_markup=kb.directions())


@router.callback_query(Ride.direction, F.data.startswith("dir:"))
async def r_dir(c: CallbackQuery, state: FSMContext):
    await state.update_data(direction=c.data[4:])
    await state.set_state(Ride.date)
    await c.message.edit_text(f"🧭 {config.DIRECTIONS[c.data[4:]]}\n\n📅 <b>Sanani tanlang:</b>",
                              reply_markup=kb.dates())
    await c.answer()


@router.callback_query(Ride.date, F.data.startswith("date:"))
async def r_date(c: CallbackQuery, state: FSMContext):
    await state.update_data(date=c.data[5:])
    await state.set_state(Ride.slot)
    await c.message.edit_text(f"📅 {c.data[5:]}\n\n🕒 <b>Jo'nash vaqtini tanlang:</b>", reply_markup=kb.slots())
    await c.answer()


@router.callback_query(Ride.slot, F.data.startswith("slot:"))
async def r_slot(c: CallbackQuery, state: FSMContext):
    await state.update_data(slot=c.data[5:])
    await state.set_state(Ride.seats)
    await c.message.edit_text(f"🕒 {c.data[5:]}\n\n👥 <b>Necha kishi?</b>", reply_markup=kb.seats())
    await c.answer()


@router.callback_query(Ride.seats, F.data.startswith("seats:"))
async def r_seats(c: CallbackQuery, state: FSMContext):
    await state.update_data(seats=int(c.data[6:]))
    await state.set_state(Ride.from_addr)
    await c.message.edit_text(f"👥 {c.data[6:]} kishi ✅")
    await c.message.answer("📍 <b>Qayerdan olib ketamiz?</b>\nLokatsiya yuboring yoki manzilni yozing "
                           "(tuman, ko'cha, mo'ljal).", reply_markup=kb.location_kb())
    await c.answer()


@router.message(Ride.from_addr, F.location)
async def r_from_loc(m: Message, state: FSMContext):
    await state.update_data(from_lat=m.location.latitude, from_lon=m.location.longitude,
                            from_addr="📍 Lokatsiya yuborildi")
    await state.set_state(Ride.to_addr)
    await m.answer("🏁 <b>Qayerga borasiz?</b>\nManzilni yozing (shahar/tuman, mo'ljal).",
                   reply_markup=kb.cancel_only())


@router.message(Ride.from_addr, F.text)
async def r_from(m: Message, state: FSMContext):
    await state.update_data(from_addr=m.text.strip()[:200])
    await state.set_state(Ride.to_addr)
    await m.answer("🏁 <b>Qayerga borasiz?</b>\nManzilni yozing (shahar/tuman, mo'ljal).",
                   reply_markup=kb.cancel_only())


async def ask_phone(m: Message, state: FSMContext, next_state):
    await state.set_state(next_state)
    await m.answer("📞 <b>Telefon raqamingiz:</b>\nTugma orqali yuboring yoki yozing.",
                   reply_markup=kb.phone_kb(db.get_phone(m.from_user.id)))


@router.message(Ride.to_addr, F.text)
async def r_to(m: Message, state: FSMContext):
    await state.update_data(to_addr=m.text.strip()[:200])
    await ask_phone(m, state, Ride.phone)


def get_phone_from_msg(m: Message) -> str | None:
    if m.contact:
        return norm_phone(m.contact.phone_number)
    t = m.text or ""
    if t.startswith(kb.B_SAVED):
        return db.get_phone(m.from_user.id)
    return norm_phone(t)


@router.message(Ride.phone)
async def r_phone(m: Message, state: FSMContext):
    p = get_phone_from_msg(m)
    if not p:
        return await m.answer("⚠️ Raqam noto'g'ri. Misol: <code>+998901234567</code>")
    db.set_phone(m.from_user.id, p)
    await state.update_data(phone=p)
    await state.set_state(Ride.comment)
    await m.answer("💬 <b>Qo'shimcha izoh</b> (bagaj, bola, hayvon va h.k.) yoki o'tkazib yuboring.",
                   reply_markup=kb.skip_kb())


@router.message(Ride.comment, F.text)
async def r_comment(m: Message, state: FSMContext):
    await state.update_data(comment=None if m.text == kb.B_SKIP else m.text.strip()[:300])
    d = await state.get_data()
    d["price"] = (config.SEAT_PRICE * d["seats"]) if d["kind"] == "seat" else config.TAXI_PRICE
    await state.update_data(price=d["price"])
    await state.set_state(Ride.confirm)
    o = {**d, "id": "—", "status": "new", "parcel_type": None, "parcel_desc": None,
         "receiver_name": None, "receiver_phone": None}
    await m.answer("👀 <b>Tekshiring:</b>", reply_markup=kb.cancel_only())
    await m.answer(order_text(o), reply_markup=kb.confirm())


@router.callback_query(Ride.confirm, F.data == "ok")
async def r_ok(c: CallbackQuery, state: FSMContext, bot: Bot):
    d = await state.get_data()
    oid = db.add_order(tg_id=c.from_user.id, kind=d["kind"], direction=d["direction"], date=d["date"],
                       slot=d["slot"], seats=d["seats"], from_addr=d["from_addr"],
                       from_lat=d.get("from_lat"), from_lon=d.get("from_lon"), to_addr=d["to_addr"],
                       phone=d["phone"], comment=d.get("comment"), price=d["price"])
    await state.clear()
    await c.message.edit_text(f"✅ <b>Buyurtma #{oid} qabul qilindi!</b>\n\nOperator tez orada "
                              f"{h(d['phone'])} raqamiga bog'lanadi.")
    await c.message.answer("Rahmat! Yaxshi yo'l 🚖", reply_markup=kb.main_menu())
    await c.answer()
    await send_to_admins(bot, oid)


# ───────── Jo'natma ─────────
@router.message(F.text == kb.B_PARCEL)
async def p_start(m: Message, state: FSMContext):
    db.upsert_user(m.from_user.id, m.from_user.full_name, m.from_user.username)
    await state.clear()
    await state.set_state(Parcel.direction)
    await m.answer("📦 <b>Jo'natma yuborish</b>\nHaydovchi orqali tez va xavfsiz yetkazamiz.",
                   reply_markup=kb.cancel_only())
    await m.answer("🧭 <b>Yo'nalishni tanlang:</b>", reply_markup=kb.directions())


@router.callback_query(Parcel.direction, F.data.startswith("dir:"))
async def p_dir(c: CallbackQuery, state: FSMContext):
    await state.update_data(direction=c.data[4:])
    await state.set_state(Parcel.ptype)
    await c.message.edit_text(f"🧭 {config.DIRECTIONS[c.data[4:]]}\n\n📦 <b>Jo'natma turi:</b>",
                              reply_markup=kb.parcel_types())
    await c.answer()


@router.callback_query(Parcel.ptype, F.data.startswith("ptype:"))
async def p_type(c: CallbackQuery, state: FSMContext):
    k = c.data[6:]
    await state.update_data(ptype=k, price=config.PARCEL_PRICES[k])
    await state.set_state(Parcel.desc)
    await c.message.edit_text(f"{config.PARCEL_NAMES[k]} ✅")
    await c.message.answer("📝 <b>Nima jo'natasiz?</b> Qisqacha yozing (masalan: «hujjatlar», «kiyim»).",
                           reply_markup=kb.cancel_only())
    await c.answer()


@router.message(Parcel.desc, F.text)
async def p_desc(m: Message, state: FSMContext):
    await state.update_data(desc=m.text.strip()[:200])
    await state.set_state(Parcel.from_addr)
    await m.answer("📍 <b>Jo'natmani qayerdan olamiz?</b>\nLokatsiya yuboring yoki manzilni yozing.",
                   reply_markup=kb.location_kb())


@router.message(Parcel.from_addr, F.location)
async def p_from_loc(m: Message, state: FSMContext):
    await state.update_data(from_lat=m.location.latitude, from_lon=m.location.longitude,
                            from_addr="📍 Lokatsiya yuborildi")
    await state.set_state(Parcel.to_addr)
    await m.answer("🏁 <b>Qayerga yetkazamiz?</b> To'liq manzilni yozing.", reply_markup=kb.cancel_only())


@router.message(Parcel.from_addr, F.text)
async def p_from(m: Message, state: FSMContext):
    await state.update_data(from_addr=m.text.strip()[:200])
    await state.set_state(Parcel.to_addr)
    await m.answer("🏁 <b>Qayerga yetkazamiz?</b> To'liq manzilni yozing.", reply_markup=kb.cancel_only())


@router.message(Parcel.to_addr, F.text)
async def p_to(m: Message, state: FSMContext):
    await state.update_data(to_addr=m.text.strip()[:200])
    await ask_phone(m, state, Parcel.sender_phone)


@router.message(Parcel.sender_phone)
async def p_sphone(m: Message, state: FSMContext):
    p = get_phone_from_msg(m)
    if not p:
        return await m.answer("⚠️ Raqam noto'g'ri. Misol: <code>+998901234567</code>")
    db.set_phone(m.from_user.id, p)
    await state.update_data(phone=p)
    await state.set_state(Parcel.rname)
    await m.answer("👤 <b>Qabul qiluvchining ismi:</b>", reply_markup=kb.cancel_only())


@router.message(Parcel.rname, F.text)
async def p_rname(m: Message, state: FSMContext):
    await state.update_data(rname=m.text.strip()[:80])
    await state.set_state(Parcel.rphone)
    await m.answer("📞 <b>Qabul qiluvchining telefoni:</b>\nMisol: <code>+998901234567</code>")


@router.message(Parcel.rphone, F.text)
async def p_rphone(m: Message, state: FSMContext):
    p = norm_phone(m.text)
    if not p:
        return await m.answer("⚠️ Raqam noto'g'ri. Misol: <code>+998901234567</code>")
    await state.update_data(rphone=p)
    d = await state.get_data()
    await state.set_state(Parcel.confirm)
    o = {"id": "—", "kind": "parcel", "status": "new", "direction": d["direction"],
         "parcel_type": d["ptype"], "parcel_desc": d["desc"], "from_addr": d["from_addr"],
         "to_addr": d["to_addr"], "receiver_name": d["rname"], "receiver_phone": p,
         "phone": d["phone"], "price": d["price"]}
    await m.answer("👀 <b>Tekshiring:</b>", reply_markup=kb.cancel_only())
    await m.answer(order_text(o), reply_markup=kb.confirm())


@router.callback_query(Parcel.confirm, F.data == "ok")
async def p_ok(c: CallbackQuery, state: FSMContext, bot: Bot):
    d = await state.get_data()
    oid = db.add_order(tg_id=c.from_user.id, kind="parcel", direction=d["direction"],
                       parcel_type=d["ptype"], parcel_desc=d["desc"], from_addr=d["from_addr"],
                       from_lat=d.get("from_lat"), from_lon=d.get("from_lon"), to_addr=d["to_addr"],
                       phone=d["phone"], receiver_name=d["rname"], receiver_phone=d["rphone"],
                       price=d["price"])
    await state.clear()
    await c.message.edit_text(f"✅ <b>Jo'natma #{oid} qabul qilindi!</b>\n\nOperator tez orada bog'lanadi.")
    await c.message.answer("Rahmat! 📦", reply_markup=kb.main_menu())
    await c.answer()
    await send_to_admins(bot, oid)


# ───────── Admin ─────────
def is_admin(uid: int) -> bool:
    return uid in config.ADMIN_IDS


@router.message(Command("admin"))
async def admin_panel(m: Message):
    if not is_admin(m.from_user.id):
        return
    s = db.stats()
    await m.answer(f"🛠 <b>Admin panel</b>\n\n👥 Foydalanuvchilar: {s['users']}\n🟡 Kutilayotgan: {s['new']}\n"
                   f"📅 24 soatda: {s['today']}\n📊 Jami: {s['all']}\n\n"
                   "/orders — faol buyurtmalar\n/broadcast matn — hammaga xabar")


@router.message(Command("orders"))
async def admin_orders(m: Message):
    if not is_admin(m.from_user.id):
        return
    rows = db.pending()
    if not rows:
        return await m.answer("Faol buyurtma yo'q ✅")
    for o in rows:
        await m.answer(order_text(o, True), reply_markup=kb.admin_order(o["id"], o["status"]))


@router.message(Command("broadcast"))
async def broadcast(m: Message, bot: Bot):
    if not is_admin(m.from_user.id):
        return
    text = (m.text or "").partition(" ")[2].strip()
    if not text:
        return await m.answer("Foydalanish: /broadcast Xabar matni")
    ok = 0
    for uid in db.user_ids():
        try:
            await bot.send_message(uid, text)
            ok += 1
        except Exception:
            pass
    await m.answer(f"Yuborildi: {ok}")


@router.callback_query(F.data.startswith("adm:"))
async def admin_action(c: CallbackQuery, bot: Bot):
    # Guruhda bosilganda ham ADMIN_IDS ichidagi odam bo'lishi shart
    if not is_admin(c.from_user.id):
        return await c.answer("Ruxsat yo'q", show_alert=True)
    _, status, oid = c.data.split(":")
    oid = int(oid)
    o = db.get_order(oid)
    if not o:
        return await c.answer("Topilmadi")
    db.set_status(oid, status)
    o = db.get_order(oid)
    await c.message.edit_text("🔔 " + order_text(o, True), reply_markup=kb.admin_order(oid, status))
    msgs = {
        "confirmed": f"✅ Buyurtmangiz <b>#{oid}</b> qabul qilindi! Operator siz bilan bog'lanadi.",
        "done": f"🏁 Buyurtma <b>#{oid}</b> bajarildi. Rahmat, yana kutamiz! 🙏",
        "cancelled": f"❌ Afsuski, buyurtma <b>#{oid}</b> bekor qilindi. Savollar bo'lsa: {h(config.SUPPORT_PHONE)}",
    }
    try:
        await bot.send_message(o["tg_id"], msgs[status])
    except Exception:
        pass
    await c.answer("Yangilandi")


@router.message()
async def fallback(m: Message, state: FSMContext):
    if await state.get_state():
        return await m.answer("Iltimos, yuqoridagi tugmalardan foydalaning yoki «❌ Bekor qilish» ni bosing.")
    await m.answer("Menyudan bo'lim tanlang 👇", reply_markup=kb.main_menu())
