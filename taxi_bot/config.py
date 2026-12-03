import os
from dotenv import load_dotenv

load_dotenv()


def _ids(v: str) -> list[int]:
    return [int(x) for x in v.replace(" ", "").split(",") if x.lstrip("-").isdigit()]


BOT_TOKEN = os.getenv("BOT_TOKEN", "").strip()
ADMIN_IDS = _ids(os.getenv("ADMIN_IDS", ""))
ORDERS_CHAT_ID = int(os.getenv("ORDERS_CHAT_ID") or 0) or None
DB_PATH = os.getenv("DB_PATH", "taxi_bot.db")

SEAT_PRICE = int(os.getenv("SEAT_PRICE", 350000))
TAXI_PRICE = int(os.getenv("TAXI_PRICE", 1400000))
PARCEL_PRICES = {
    "doc": int(os.getenv("PARCEL_DOC", 50000)),
    "small": int(os.getenv("PARCEL_SMALL", 80000)),
    "medium": int(os.getenv("PARCEL_MEDIUM", 120000)),
    "large": int(os.getenv("PARCEL_LARGE", 200000)),
}
PARCEL_NAMES = {
    "doc": "📄 Hujjat / konvert",
    "small": "📦 Kichik (5 kg gacha)",
    "medium": "📦 O'rta (5–15 kg)",
    "large": "🧳 Katta (15–30 kg)",
}
SUPPORT_PHONE = os.getenv("SUPPORT_PHONE", "+998900000000")
SUPPORT_USERNAME = os.getenv("SUPPORT_USERNAME", "")

DIRECTIONS = {
    "T2X": "Toshkent ➜ Xorazm",
    "X2T": "Xorazm ➜ Toshkent",
}
SLOTS = [
    "05:00–08:00", "08:00–11:00", "11:00–14:00",
    "14:00–17:00", "17:00–20:00", "20:00–23:00",
]
KIND_NAMES = {"seat": "🪑 Joy bron", "taxi": "🚖 Butun taxi", "parcel": "📦 Jo'natma"}
STATUS_NAMES = {
    "new": "🟡 Kutilmoqda",
    "confirmed": "🟢 Qabul qilindi",
    "done": "🏁 Bajarildi",
    "cancelled": "🔴 Bekor qilindi",
}


def money(n: int) -> str:
    return f"{n:,}".replace(",", " ") + " so'm"

# ───── v2: hududlar, sana ─────
DISTRICTS = {
    "T": ["Chilonzor", "Yunusobod", "Sergeli", "Mirzo Ulug'bek", "Yakkasaroy", "Olmazor",
          "Shayxontohur", "Uchtepa", "Yashnobod", "Mirobod", "Bektemir", "Yangihayot",
          "Toshkent viloyati", "Boshqa joy"],
    "X": ["Urganch shahri", "Xiva", "Xonqa", "Shovot", "Bog'ot", "Gurlan", "Qo'shko'pir",
          "Yangiariq", "Yangibozor", "Hazorasp", "Tuproqqal'a", "Urganch tumani", "Boshqa joy"],
}
WEEKDAYS = ["Dushanba", "Seshanba", "Chorshanba", "Payshanba", "Juma", "Shanba", "Yakshanba"]
MONTHS = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust",
          "sentabr", "oktyabr", "noyabr", "dekabr"]
