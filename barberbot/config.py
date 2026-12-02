import os
from pathlib import Path

BASE = Path(__file__).parent


def _load_env():
    f = BASE / ".env"
    if f.exists():
        for line in f.read_text().splitlines():
            line = line.split("#", 1)[0].strip()
            if "=" in line:
                k, v = line.split("=", 1)
                os.environ.setdefault(k.strip(), v.strip())


_load_env()

BOT_TOKEN = os.getenv("BOT_TOKEN", "")
WEBAPP_URL = os.getenv("WEBAPP_URL", "").rstrip("/")
PORT = int(os.getenv("PORT", "8080"))
TZ_NAME = os.getenv("TZ_NAME", "Asia/Tashkent")
DB_PATH = Path(os.getenv("DB_PATH", str(BASE / "data" / "barber.db")))
UPLOAD_DIR = DB_PATH.parent / "uploads"
ADMIN_IDS = {int(x) for x in os.getenv("ADMIN_IDS", "").split(",") if x.strip().isdigit()}
SEED_DEMO = os.getenv("SEED_DEMO", "0") == "1"
DEV_MODE = os.getenv("DEV_MODE", "0") == "1"

# Reklama (TOP) tariflari: kun -> narx (so'm). To'lov rekvizitlari barberga ko'rsatiladi.
PROMO_PLANS = {7: int(os.getenv("PROMO_7_PRICE", "49000")), 30: int(os.getenv("PROMO_30_PRICE", "149000"))}
PROMO_PAY_INFO = os.getenv("PROMO_PAY_INFO", "To'lov rekvizitlari admin tomonidan yuboriladi")
