from datetime import date, timedelta

from aiogram.types import KeyboardButton, ReplyKeyboardMarkup, InlineKeyboardMarkup
from aiogram.utils.keyboard import InlineKeyboardBuilder, ReplyKeyboardBuilder

import config

B_TAXI = "🚖 Taxi buyurtma"
B_SEAT = "🪑 Joy bron qilish"
B_PARCEL = "📦 Jo'natma yuborish"
B_MY = "📋 Buyurtmalarim"
B_PRICE = "💰 Narxlar"
B_CONTACT = "☎️ Aloqa"
B_HELP = "ℹ️ Yordam"
B_CANCEL = "❌ Bekor qilish"
B_SKIP = "⏭ O'tkazib yuborish"
B_SAVED = "📱 Saqlangan raqam"


def main_menu() -> ReplyKeyboardMarkup:
    b = ReplyKeyboardBuilder()
    b.button(text=B_SEAT)
    b.button(text=B_TAXI)
    b.button(text=B_PARCEL)
    b.button(text=B_MY)
    b.button(text=B_PRICE)
    b.button(text=B_CONTACT)
    b.button(text=B_HELP)
    b.adjust(2, 1, 2, 2)
    return b.as_markup(resize_keyboard=True, input_field_placeholder="Bo'limni tanlang 👇")


def cancel_only() -> ReplyKeyboardMarkup:
    return ReplyKeyboardMarkup(keyboard=[[KeyboardButton(text=B_CANCEL)]], resize_keyboard=True)


def phone_kb(saved: str | None = None) -> ReplyKeyboardMarkup:
    rows = [[KeyboardButton(text="📞 Raqamimni yuborish", request_contact=True)]]
    if saved:
        rows.append([KeyboardButton(text=f"{B_SAVED}: {saved}")])
    rows.append([KeyboardButton(text=B_CANCEL)])
    return ReplyKeyboardMarkup(keyboard=rows, resize_keyboard=True,
                               input_field_placeholder="+998 90 123 45 67")


def location_kb() -> ReplyKeyboardMarkup:
    return ReplyKeyboardMarkup(keyboard=[
        [KeyboardButton(text="📍 Joylashuvimni yuborish", request_location=True)],
        [KeyboardButton(text=B_CANCEL)],
    ], resize_keyboard=True, input_field_placeholder="Yoki manzilni yozing")


def skip_kb() -> ReplyKeyboardMarkup:
    return ReplyKeyboardMarkup(keyboard=[[KeyboardButton(text=B_SKIP)], [KeyboardButton(text=B_CANCEL)]],
                               resize_keyboard=True)


def directions() -> InlineKeyboardMarkup:
    b = InlineKeyboardBuilder()
    for k, v in config.DIRECTIONS.items():
        b.button(text=v, callback_data=f"dir:{k}")
    b.adjust(1)
    return b.as_markup()


_WD = ["Du", "Se", "Chor", "Pay", "Ju", "Sha", "Yak"]


def dates() -> InlineKeyboardMarkup:
    b = InlineKeyboardBuilder()
    today = date.today()
    for i in range(7):
        d = today + timedelta(days=i)
        label = {0: "Bugun", 1: "Ertaga"}.get(i, f"{_WD[d.weekday()]} {d:%d.%m}")
        b.button(text=label, callback_data=f"date:{d.isoformat()}")
    b.adjust(2, 3, 2)
    return b.as_markup()


def slots() -> InlineKeyboardMarkup:
    b = InlineKeyboardBuilder()
    for s in config.SLOTS:
        b.button(text=f"🕒 {s}", callback_data=f"slot:{s}")
    b.button(text="⏰ Istalgan vaqt", callback_data="slot:Istalgan vaqt")
    b.adjust(2, 2, 2, 1)
    return b.as_markup()


def seats(max_n=4) -> InlineKeyboardMarkup:
    b = InlineKeyboardBuilder()
    for i in range(1, max_n + 1):
        b.button(text=f"{i} kishi", callback_data=f"seats:{i}")
    b.adjust(4)
    return b.as_markup()


def parcel_types() -> InlineKeyboardMarkup:
    b = InlineKeyboardBuilder()
    for k, v in config.PARCEL_NAMES.items():
        b.button(text=f"{v} — {config.money(config.PARCEL_PRICES[k])}", callback_data=f"ptype:{k}")
    b.adjust(1)
    return b.as_markup()


def confirm() -> InlineKeyboardMarkup:
    b = InlineKeyboardBuilder()
    b.button(text="✅ Tasdiqlash", callback_data="ok")
    b.button(text="❌ Bekor qilish", callback_data="no")
    b.adjust(2)
    return b.as_markup()


def user_order(oid: int, cancellable: bool) -> InlineKeyboardMarkup | None:
    if not cancellable:
        return None
    b = InlineKeyboardBuilder()
    b.button(text="❌ Buyurtmani bekor qilish", callback_data=f"ucancel:{oid}")
    return b.as_markup()


def admin_order(oid: int, status: str) -> InlineKeyboardMarkup | None:
    b = InlineKeyboardBuilder()
    if status == "new":
        b.button(text="✅ Qabul qilish", callback_data=f"adm:confirmed:{oid}")
        b.button(text="❌ Rad etish", callback_data=f"adm:cancelled:{oid}")
        b.adjust(2)
    elif status == "confirmed":
        b.button(text="🏁 Bajarildi", callback_data=f"adm:done:{oid}")
        b.button(text="❌ Bekor", callback_data=f"adm:cancelled:{oid}")
        b.adjust(2)
    else:
        return None
    return b.as_markup()
