from aiogram.types import KeyboardButton, ReplyKeyboardMarkup

B_SEAT = "💺 Joy bron qilish"
B_TAXI = "🚖 Salon taxi"
B_PARCEL = "📦 Jo'natma yuborish"
B_MY = "📋 Buyurtmalarim"
B_PRICE = "💰 Narxlar"
B_CONTACT = "☎️ Aloqa"
B_HELP = "ℹ️ Yordam"
B_CANCEL = "✖️ Bekor qilish"
MENU_BUTTONS = {B_SEAT, B_TAXI, B_PARCEL, B_MY, B_PRICE, B_CONTACT, B_HELP}


def main_menu() -> ReplyKeyboardMarkup:
    rows = [[B_SEAT, B_TAXI], [B_PARCEL], [B_MY, B_PRICE], [B_CONTACT, B_HELP]]
    return ReplyKeyboardMarkup(
        keyboard=[[KeyboardButton(text=t) for t in r] for r in rows],
        resize_keyboard=True, input_field_placeholder="Xizmatni tanlang 👇")


def location_kb() -> ReplyKeyboardMarkup:
    return ReplyKeyboardMarkup(keyboard=[
        [KeyboardButton(text="📍 Joylashuvimni yuborish", request_location=True)],
        [KeyboardButton(text=B_CANCEL)]], resize_keyboard=True,
        input_field_placeholder="Yoki manzilni yozing…")


def contact_kb(first: bool = False) -> ReplyKeyboardMarkup:
    rows = [[KeyboardButton(text="📞 Raqamimni yuborish", request_contact=True)]]
    if not first:
        rows.append([KeyboardButton(text=B_CANCEL)])
    return ReplyKeyboardMarkup(keyboard=rows, resize_keyboard=True,
        input_field_placeholder="+998 90 123 45 67")
