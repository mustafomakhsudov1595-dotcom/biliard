import logging
import re

from aiogram import Bot, F, Router
from aiogram.exceptions import TelegramBadRequest
from aiogram.filters import Command, CommandStart
from aiogram.fsm.context import FSMContext
from aiogram.fsm.state import State, StatesGroup
from aiogram.types import (CallbackQuery, InlineKeyboardButton, InlineKeyboardMarkup, Message)
from aiogram.utils.keyboard import InlineKeyboardBuilder

import config
import db
import kb
import ui
from ui import h, num

router = Router()


class Flow(StatesGroup):
    active = State()


class Reg(StatesGroup):
    phone = State()


class AdminDriver(StatesGroup):
    wait = State()


# ───────── yordamchilar ─────────
def norm_phone(s: str) -> str | None:
    d = re.sub(r"\D", "", s or "")
    if len(d) == 9:
        d = "998" + d
    return "+" + d if len(d) == 12 and d.startswith("998") else None


async def safe_delete(bot: Bot, chat_id: int, mid: int | None):
    if mid:
        try:
            await bot.delete_message(chat_id, mid)
        except Exception:
            pass


def group_id() -> int | None:
    v = db.get_setting("orders_chat")
    return int(v) if v else config.ORDERS_CHAT_ID


async def is_admin(bot: Bot, uid: int, chat_id: int | None = None) -> bool:
    """ADMIN_IDS dagilar yoki buyurtmalar guruhining adminlari."""
    if uid in config.ADMIN_IDS:
        return True
    if chat_id and chat_id == group_id():
        try:
            return (await bot.get_chat_member(chat_id, uid)).status in ("creator", "administrator")
        except Exception:
            return False
    return False


def targets() -> list[int]:
    g = group_id()
    return list(dict.fromkeys(config.ADMIN_IDS + ([g] if g else [])))


async def set_kb(bot: Bot, chat_id: int, d: dict):
    """Kerak bo'lsa pastki klaviaturani almashtiradi (lokatsiya / kontakt / menyu)."""
    want = {"from_t": "loc", "phone": "contact"}.get(d.get("step"), "menu")
    if d.get("kbmode", "menu") == want:
        return
    markup = {"loc": kb.location_kb, "contact": kb.contact_kb, "menu": kb.main_menu}[want]()
    try:
        m = await bot.send_message(chat_id, "⌨️", reply_markup=markup)
        await safe_delete(bot, chat_id, m.message_id)
        d["kbmode"] = want
    except Exception:
        pass


async def show(bot: Bot, chat_id: int, state: FSMContext, d: dict, fresh: bool = False):
    """Kartani yangilaydi. fresh=True — yozilgan javobdan keyin karta chatning eng pastida qayta chiqadi."""
    text = ui.card_text(d)
    markup = ui.card_kb(d, db.get_phone(chat_id))
    d.pop("err", None)
    if fresh:
        await set_kb(bot, chat_id, d)
        await safe_delete(bot, chat_id, d.get("card"))
        m = await bot.send_message(chat_id, text, reply_markup=markup)
        d["card"] = m.message_id
    else:
        try:
            await bot.edit_message_text(text, chat_id=chat_id, message_id=d["card"], reply_markup=markup)
        except TelegramBadRequest as e:
            if "not modified" not in str(e):
                m = await bot.send_message(chat_id, text, reply_markup=markup)
                d["card"] = m.message_id
        await set_kb(bot, chat_id, d)
    await state.set_data(d)


async def begin(bot: Bot, chat_id: int, state: FSMContext, kind: str):
    old = await state.get_data()
    await safe_delete(bot, chat_id, old.get("card"))
    saved = db.get_phone(chat_id)
    d = {"kind": kind, "step": "route", "kbmode": old.get("kbmode", "menu")}
    if saved:
        d.update(phone=saved, phone_auto=True)
    price = {"seat": f"{config.money(config.SEAT_PRICE)} / kishi", "taxi": f"{config.money(config.TAXI_PRICE)} (butun mashina)",
             "parcel": f"{config.money(min(config.PARCEL_PRICES.values()))} dan"}[kind]
    m = await bot.send_message(chat_id, f"{ui.card_text(d)}\n\n💰 <i>{price}</i>",
                               reply_markup=ui.card_kb(d))
    d["card"] = m.message_id
    await state.set_state(Flow.active)
    await state.set_data(d)


async def finish_to_menu(bot: Bot, chat_id: int, state: FSMContext, text: str):
    await state.clear()
    await bot.send_message(chat_id, text, reply_markup=kb.main_menu())


def _move(d: dict, delta: int):
    st = ui.steps_of(d)
    i = max(0, min(st.index(d["step"]) + delta, len(st) - 1))
    if st[i] == "phone" and d.get("phone_auto"):  # raqam ro'yxatdan o'tishda olingan
        i = max(0, min(i + delta, len(st) - 1))
    d["step"] = st[i]


def advance(d: dict):
    _move(d, 1)


def retreat(d: dict):
    _move(d, -1)


async def ask_phone(bot: Bot, chat_id: int, state: FSMContext, name: str | None = None):
    await state.set_state(Reg.phone)
    await bot.send_message(
        chat_id,
        (f"Assalomu alaykum, <b>{h(name)}</b>! 👋\n\n" if name else "")
        + "🚖 <b>Toshkent ⇄ Xorazm</b> xizmatiga xush kelibsiz!\n\n"
        "Davom etish uchun <b>telefon raqamingizni</b> yuboring.\n"
        "Operator va haydovchi siz bilan shu raqam orqali bog'lanadi 👇",
        reply_markup=kb.contact_kb(first=True))


@router.message(Reg.phone, F.contact | F.text)
async def reg_phone(m: Message, state: FSMContext, bot: Bot):
    if m.contact and m.contact.user_id not in (None, m.from_user.id):
        return await m.answer("⚠️ Iltimos, <b>o'zingizning</b> raqamingizni yuboring.")
    if m.text and m.text.startswith("/"):
        return await m.answer("📞 Avval telefon raqamingizni yuboring 👇")
    p = norm_phone(m.contact.phone_number if m.contact else m.text)
    if not p:
        return await m.answer("⚠️ Raqam noto'g'ri. Pastdagi tugmani bosing yoki yozing: <code>+998901234567</code>")
    db.upsert_user(m.from_user.id, m.from_user.full_name, m.from_user.username)
    db.set_phone(m.from_user.id, p)
    await state.clear()
    await m.answer(f"✅ Rahmat! Raqamingiz saqlandi: <b>{h(p)}</b>", reply_markup=kb.main_menu())
    await send_welcome(m)


# ───────── start / menyu ─────────
async def send_welcome(m: Message):
    await m.answer(
        "🚖 <b>Toshkent ⇄ Xorazm</b>\nqulay, xavfsiz va tez yo'l xizmati\n\n"
        "✔️ Joy bron qilish\n✔️ Salon taxi buyurtma\n✔️ Jo'natma yetkazish\n"
        "✔️ Operator 24/7 aloqada", reply_markup=kb.main_menu())
    b = InlineKeyboardBuilder()
    b.button(text="💺 Joy bron qilish", callback_data="go:seat")
    b.button(text="🚖 Salon taxi", callback_data="go:taxi")
    b.button(text="📦 Jo'natma yuborish", callback_data="go:parcel")
    b.adjust(2, 1)
    await m.answer("👇 <b>Boshlash uchun tanlang:</b>", reply_markup=b.as_markup())


@router.message(CommandStart())
async def start(m: Message, state: FSMContext, bot: Bot):
    db.upsert_user(m.from_user.id, m.from_user.full_name, m.from_user.username)
    old = await state.get_data()
    await safe_delete(bot, m.chat.id, old.get("card"))
    await state.clear()
    if not db.get_phone(m.from_user.id):
        return await ask_phone(bot, m.chat.id, state, m.from_user.first_name)
    await m.answer(f"Assalomu alaykum, <b>{h(m.from_user.first_name)}</b>! 👋")
    await send_welcome(m)


@router.callback_query(F.data.startswith("go:"))
async def go(c: CallbackQuery, state: FSMContext, bot: Bot):
    db.upsert_user(c.from_user.id, c.from_user.full_name, c.from_user.username)
    if not db.get_phone(c.from_user.id):
        await c.answer()
        return await ask_phone(bot, c.message.chat.id, state, c.from_user.first_name)
    await begin(bot, c.message.chat.id, state, c.data[3:])
    await c.answer()


@router.message(Command("menu"))
async def menu_cmd(m: Message, state: FSMContext, bot: Bot):
    old = await state.get_data()
    await safe_delete(bot, m.chat.id, old.get("card"))
    await finish_to_menu(bot, m.chat.id, state, "🏠 Asosiy menyu")


@router.message(F.text == kb.B_CANCEL)
async def cancel_text(m: Message, state: FSMContext, bot: Bot):
    old = await state.get_data()
    await safe_delete(bot, m.chat.id, old.get("card"))
    await safe_delete(bot, m.chat.id, m.message_id)
    await finish_to_menu(bot, m.chat.id, state, "✖️ Bekor qilindi.\n🏠 Asosiy menyu")


@router.message(F.text.in_({kb.B_SEAT, kb.B_TAXI, kb.B_PARCEL}))
async def menu_start(m: Message, state: FSMContext, bot: Bot):
    db.upsert_user(m.from_user.id, m.from_user.full_name, m.from_user.username)
    if not db.get_phone(m.from_user.id):
        return await ask_phone(bot, m.chat.id, state, m.from_user.first_name)
    kind = {kb.B_SEAT: "seat", kb.B_TAXI: "taxi", kb.B_PARCEL: "parcel"}[m.text]
    await begin(bot, m.chat.id, state, kind)


@router.message(F.text == kb.B_PRICE)
async def prices(m: Message):
    p = config.PARCEL_PRICES
    await m.answer(
        "💰 <b>Narxlar</b>  ·  Toshkent ⇄ Xorazm\n" + ui.LINE + "\n"
        f"💺 Joy (1 kishi): <b>{config.money(config.SEAT_PRICE)}</b>\n"
        f"🚖 Salon taxi — butun mashina (4 kishigacha): <b>{config.money(config.TAXI_PRICE)}</b>\n\n"
        "📦 <b>Jo'natma</b>\n"
        + "\n".join(f"{config.PARCEL_NAMES[k]} — <b>{config.money(p[k])}</b>" for k in p)
        + "\n" + ui.LINE + "\n<i>Yo'l holatiga qarab narx o'zgarishi mumkin.</i>")


@router.message(F.text == kb.B_CONTACT)
async def contact(m: Message):
    b = InlineKeyboardBuilder()
    if config.SUPPORT_USERNAME:
        b.button(text="💬 Telegramda yozish", url=f"https://t.me/{config.SUPPORT_USERNAME.lstrip('@')}")
    await m.answer("☎️ <b>Aloqa</b>\n" + ui.LINE + f"\n📞 {h(config.SUPPORT_PHONE)}\n"
                   + (f"✈️ {h(config.SUPPORT_USERNAME)}\n" if config.SUPPORT_USERNAME else "")
                   + "🕒 Har kuni, 24/7", reply_markup=b.as_markup() if config.SUPPORT_USERNAME else None)


@router.message(F.text == kb.B_HELP)
@router.message(Command("help"))
async def help_(m: Message):
    await m.answer(
        "ℹ️ <b>Qanday ishlaydi?</b>\n" + ui.LINE + "\n"
        "1️⃣ Xizmatni tanlang\n2️⃣ Yo'nalish, sana, vaqtni belgilang\n"
        "3️⃣ Hudud va manzilni kiriting\n4️⃣ Telefonni yuboring va tasdiqlang\n"
        "5️⃣ Operator haydovchini biriktirib, sizga xabar beradi\n\n"
        "↩️ Istalgan qadamda «⬅️ Orqaga» bosing.\n"
        "📋 «Buyurtmalarim» — holat va bekor qilish.")


# ───────── buyurtmalarim ─────────
@router.message(F.text == kb.B_MY)
@router.message(Command("my"))
async def my_orders(m: Message):
    rows = db.user_orders(m.from_user.id, 6)
    if not rows:
        return await m.answer("📭 Hozircha buyurtmangiz yo'q.\nQuyidagi menyudan buyurtma bering 👇")
    await m.answer(f"📋 <b>Oxirgi buyurtmalaringiz</b> ({len(rows)})")
    for o in rows:
        b = InlineKeyboardBuilder()
        if o["status"] in ("new", "confirmed"):
            b.button(text="❌ Bekor qilish", callback_data=f"ucancel:{o['id']}")
        await m.answer(ui.order_card(o), reply_markup=b.as_markup() if o["status"] in ("new", "confirmed") else None)


@router.callback_query(F.data.startswith("ucancel:"))
async def user_cancel(c: CallbackQuery, bot: Bot):
    oid = int(c.data.split(":")[1])
    o = db.get_order(oid)
    if not o or o["tg_id"] != c.from_user.id or o["status"] not in ("new", "confirmed"):
        return await c.answer("Bekor qilib bo'lmaydi", show_alert=True)
    db.set_status(oid, "cancelled")
    await c.message.edit_text(ui.order_card(db.get_order(oid)))
    await c.answer("Buyurtma bekor qilindi")
    for t in targets():
        try:
            await bot.send_message(t, f"⚠️ Mijoz <b>{num(oid)}</b> buyurtmani bekor qildi.")
        except Exception:
            pass


# ───────── jarayon (wizard) ─────────
@router.callback_query(Flow.active, F.data == "nav:cancel")
async def w_cancel(c: CallbackQuery, state: FSMContext, bot: Bot):
    await safe_delete(bot, c.message.chat.id, c.message.message_id)
    await finish_to_menu(bot, c.message.chat.id, state, "✖️ Bekor qilindi.\n🏠 Asosiy menyu")
    await c.answer()


@router.callback_query(Flow.active, F.data == "nav:back")
async def w_back(c: CallbackQuery, state: FSMContext, bot: Bot):
    d = await state.get_data()
    retreat(d)
    await show(bot, c.message.chat.id, state, d)
    await c.answer()


@router.callback_query(Flow.active, F.data.startswith("s:"))
async def w_choice(c: CallbackQuery, state: FSMContext, bot: Bot):
    d = await state.get_data()
    _, key, val = c.data.split(":", 2)
    if key != d["step"]:
        return await c.answer("Bu tugma eskirgan")
    if key == "route":
        d["route"] = val
    elif key == "date":
        d["date"] = val
    elif key == "slot":
        d["slot"] = val
    elif key == "pax":
        d["pax"] = int(val)
    elif key in ("from_d", "to_d"):
        d[key] = ui.districts_for(d, "from" if key == "from_d" else "to")[int(val)]
    elif key == "ptype":
        d["ptype"] = val
    elif key in ("from_t", "to_t", "note"):
        d[key] = None
        if key == "from_t":
            d["from_lat"] = d["from_lon"] = None
    elif key == "phone":
        d["phone"] = db.get_phone(c.from_user.id)
        if not d["phone"]:
            return await c.answer("Raqam topilmadi", show_alert=True)
    advance(d)
    await show(bot, c.message.chat.id, state, d)
    await c.answer()


@router.message(Flow.active, F.location | F.contact | (F.text & ~F.text.startswith("/")))
async def w_input(m: Message, state: FSMContext, bot: Bot):
    d = await state.get_data()
    s = d["step"]
    await safe_delete(bot, m.chat.id, m.message_id)
    text = (m.text or "").strip()
    if s == "from_t" and m.location:
        d.update(from_lat=m.location.latitude, from_lon=m.location.longitude, from_t=None)
    elif s in ("from_t", "to_t", "what") and text:
        d[s] = text[:200]
        if s == "from_t":
            d["from_lat"] = d["from_lon"] = None
    elif s == "receiver" and (m.contact or text):
        if m.contact:
            name, p = m.contact.first_name, norm_phone(m.contact.phone_number)
        else:
            mt = re.search(r"\+?\d[\d\s\-()]{7,}", text)
            p = norm_phone(mt.group()) if mt else None
            name = (text[:mt.start()] + text[mt.end():]).strip(" ,.-") if mt else ""
        if not p or not name:
            d["err"] = "Ism va telefonni birga yozing. Namuna: Ali +998 90 123 45 67"
            return await show(bot, m.chat.id, state, d, fresh=True)
        d.update(rname=name[:60], rphone=p)
    else:
        return  # tugma kutilmoqda — yozilgan narsa e'tiborsiz
    advance(d)
    await show(bot, m.chat.id, state, d, fresh=True)


@router.callback_query(Flow.active, F.data == "ok")
async def w_ok(c: CallbackQuery, state: FSMContext, bot: Bot):
    d = await state.get_data()
    if d.get("step") != "confirm":
        return await c.answer()
    o = ui.to_order(d)
    oid = db.add_order(
        tg_id=c.from_user.id, kind=o["kind"], direction=o["direction"], date=o["date"], slot=o["slot"],
        seats=o["seats"], from_addr=o["from_addr"], from_lat=d.get("from_lat"), from_lon=d.get("from_lon"),
        to_addr=o["to_addr"], phone=o["phone"], comment=o["comment"], price=o["price"],
        parcel_type=o["parcel_type"], parcel_desc=o["parcel_desc"], receiver_name=o["receiver_name"],
        receiver_phone=o["receiver_phone"])
    chat = c.message.chat.id
    await state.clear()
    b = InlineKeyboardBuilder()
    b.button(text="❌ Bekor qilish", callback_data=f"ucancel:{oid}")
    await c.message.edit_text(
        f"🎉 <b>Buyurtma {num(oid)} qabul qilindi!</b>\n\n{ui.order_card(db.get_order(oid))}\n\n"
        "⏳ Operator tez orada siz bilan bog'lanadi va haydovchini tasdiqlaydi.",
        reply_markup=b.as_markup())
    await bot.send_message(chat, "Rahmat! Yaxshi yo'l tilaymiz 🚖", reply_markup=kb.main_menu())
    await c.answer("Yuborildi ✅")
    await notify_admins(bot, oid)


# ───────── admin ─────────
def admin_kb(o) -> InlineKeyboardMarkup | None:
    oid, st = o["id"], o["status"]
    b = InlineKeyboardBuilder()
    if st == "new":
        b.button(text="✅ Qabul qilish", callback_data=f"adm:confirmed:{oid}")
        b.button(text="❌ Rad etish", callback_data=f"adm:cancelled:{oid}")
        b.adjust(2)
    elif st == "confirmed":
        b.button(text="🚗 Haydovchi biriktirish", callback_data=f"adm:driver:{oid}")
        b.button(text="🏁 Bajarildi", callback_data=f"adm:done:{oid}")
        b.button(text="❌ Bekor", callback_data=f"adm:cancelled:{oid}")
        b.adjust(1, 2)
    else:
        return None
    u = db.get_user(o["tg_id"])
    mk = b.as_markup()
    # tg://user havolasi maxfiylik tufayli xato berishi mumkin — faqat @username bo'lsa tugma qo'shamiz
    if u and u["username"]:
        mk.inline_keyboard.append([InlineKeyboardButton(text="💬 Mijozga yozish", url=f"https://t.me/{u['username']}")])
    return mk


async def notify_admins(bot: Bot, oid: int):
    o = db.get_order(oid)
    u = db.get_user(o["tg_id"])
    for t in targets():
        try:
            await bot.send_message(t, "🔔 <b>YANGI BUYURTMA</b>\n\n" + ui.order_card(o, u), reply_markup=admin_kb(o))
        except Exception:
            logging.exception("Buyurtma %s ni %s ga yuborib bo'lmadi", oid, t)
            continue
        if o["from_lat"] is not None:
            try:
                await bot.send_location(t, o["from_lat"], o["from_lon"])
            except Exception:
                logging.exception("Lokatsiya yuborilmadi")


@router.message(Command("setgroup"))
async def set_group(m: Message, bot: Bot):
    if m.chat.type not in ("group", "supergroup"):
        return await m.answer("Bu buyruqni <b>guruh ichida</b> yuboring (botni avval guruhga qo'shing).")
    member = await bot.get_chat_member(m.chat.id, m.from_user.id)
    if m.from_user.id not in config.ADMIN_IDS and member.status not in ("creator", "administrator"):
        return await m.answer("⛔ Faqat guruh admini sozlay oladi.")
    db.set_setting("orders_chat", m.chat.id)
    await m.answer("✅ <b>Tayyor!</b> Endi barcha yangi buyurtmalar shu guruhga keladi.\n"
                   "Tugmalarni faqat guruh adminlari bosa oladi.")


@router.message(Command("id"))
async def chat_id(m: Message):
    await m.answer(f"Chat ID: <code>{m.chat.id}</code>\nSizning ID: <code>{m.from_user.id}</code>")


@router.message(Command("admin"))
async def admin_panel(m: Message, bot: Bot):
    if not await is_admin(bot, m.from_user.id, m.chat.id):
        return
    s = db.stats()
    await m.answer(f"🛠 <b>Admin panel</b>\n{ui.LINE}\n👥 Foydalanuvchilar: <b>{s['users']}</b>\n"
                   f"🟡 Kutilayotgan: <b>{s['new']}</b>\n📅 24 soatda: <b>{s['today']}</b>\n"
                   f"📊 Jami: <b>{s['all']}</b>\n\n/orders — faol buyurtmalar\n/broadcast matn — hammaga xabar")


@router.message(Command("orders"))
async def admin_orders(m: Message, bot: Bot):
    if not await is_admin(bot, m.from_user.id, m.chat.id):
        return
    rows = db.pending()
    if not rows:
        return await m.answer("✅ Faol buyurtma yo'q")
    for o in rows:
        await m.answer(ui.order_card(o, db.get_user(o["tg_id"])), reply_markup=admin_kb(o))


@router.message(Command("broadcast"))
async def broadcast(m: Message, bot: Bot):
    if not await is_admin(bot, m.from_user.id, m.chat.id):
        return
    text = (m.text or "").partition(" ")[2].strip()
    if not text:
        return await m.answer("Foydalanish: <code>/broadcast Xabar matni</code>")
    ok = 0
    for uid in db.user_ids():
        try:
            await bot.send_message(uid, text)
            ok += 1
        except Exception:
            pass
    await m.answer(f"📣 Yuborildi: {ok}")


MSGS = {
    "confirmed": "✅ Buyurtmangiz <b>{n}</b> qabul qilindi! Haydovchi tez orada biriktiriladi.",
    "done": "🏁 Buyurtma <b>{n}</b> bajarildi. Xizmatimizdan foydalanganingiz uchun rahmat! 🙏",
    "cancelled": "❌ Afsuski, buyurtma <b>{n}</b> bekor qilindi.\nSavollar uchun: {tel}",
}


async def refresh_admin_card(msg: Message, o):
    try:
        await msg.edit_text("🔔 " + ui.order_card(o, db.get_user(o["tg_id"])), reply_markup=admin_kb(o))
    except TelegramBadRequest:
        pass


@router.callback_query(F.data.startswith("adm:"))
async def admin_action(c: CallbackQuery, bot: Bot, state: FSMContext):
    if not await is_admin(bot, c.from_user.id, c.message.chat.id):
        return await c.answer("Ruxsat yo'q", show_alert=True)
    _, act, oid = c.data.split(":")
    oid = int(oid)
    o = db.get_order(oid)
    if not o:
        return await c.answer("Topilmadi")
    if act == "driver":
        await state.set_state(AdminDriver.wait)
        await state.set_data({"oid": oid, "card": c.message.message_id, "chat": c.message.chat.id})
        await c.message.answer(f"🚗 <b>{num(oid)}</b> uchun haydovchi ma'lumotini yuboring:\n"
                               "<i>Ism, telefon, mashina rusumi va raqami</i>\n\nBekor qilish: /cancel")
        return await c.answer()
    db.set_status(oid, act)
    o = db.get_order(oid)
    await refresh_admin_card(c.message, o)
    try:
        await bot.send_message(o["tg_id"], MSGS[act].format(n=num(oid), tel=h(config.SUPPORT_PHONE)))
        if act == "done":
            b = InlineKeyboardBuilder()
            for i in range(1, 6):
                b.button(text="⭐" * i, callback_data=f"rate:{oid}:{i}")
            b.adjust(3, 2)
            await bot.send_message(o["tg_id"], "Xizmatni baholang 👇", reply_markup=b.as_markup())
    except Exception:
        pass
    await c.answer("Yangilandi ✅")


@router.message(AdminDriver.wait, Command("cancel"))
async def driver_cancel(m: Message, state: FSMContext):
    await state.clear()
    await m.answer("Bekor qilindi.")


@router.message(AdminDriver.wait, F.text)
async def driver_set(m: Message, state: FSMContext, bot: Bot):
    d = await state.get_data()
    await state.clear()
    oid = d["oid"]
    db.update_order(oid, driver=m.text.strip()[:300], status="confirmed")
    o = db.get_order(oid)
    try:
        await bot.send_message(
            o["tg_id"], f"🚗 <b>Haydovchi biriktirildi!</b>  ·  {num(oid)}\n{ui.LINE}\n{h(o['driver'])}\n\n"
            "Haydovchi siz bilan bog'lanadi. Yaxshi yo'l! 🙌")
    except Exception:
        await m.answer("⚠️ Mijozga xabar yetmadi.")
    try:
        await bot.edit_message_text("🔔 " + ui.order_card(o, db.get_user(o["tg_id"])), chat_id=d["chat"],
                                    message_id=d["card"], reply_markup=admin_kb(o))
    except Exception:
        pass
    await m.answer(f"✅ {num(oid)} — haydovchi mijozga yuborildi.")


@router.callback_query(F.data.startswith("rate:"))
async def rate(c: CallbackQuery, bot: Bot):
    _, oid, n = c.data.split(":")
    o = db.get_order(int(oid))
    if not o or o["tg_id"] != c.from_user.id:
        return await c.answer()
    db.update_order(int(oid), rating=int(n))
    await c.message.edit_text(f"Rahmat! Bahoyingiz: {'⭐' * int(n)} 🙏")
    if int(n) <= 3:
        for t in targets():
            try:
                await bot.send_message(t, f"⚠️ {num(oid)} buyurtmaga past baho: {'⭐' * int(n)}")
            except Exception:
                pass
    await c.answer("Rahmat!")


# ───────── eskirgan tugmalar / boshqa xabarlar ─────────
@router.callback_query(F.data.startswith(("s:", "nav:")) | (F.data == "ok"))
async def stale(c: CallbackQuery):
    await c.answer("Sessiya tugagan. Qaytadan boshlang 🙂", show_alert=True)
    try:
        await c.message.delete()
    except Exception:
        pass


@router.message()
async def fallback(m: Message):
    await m.answer("Menyudan bo'lim tanlang 👇", reply_markup=kb.main_menu())
