import math
import sqlite3
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo

import aiosqlite

import config

TZ = ZoneInfo(config.TZ_NAME)

SCHEMA = """
CREATE TABLE IF NOT EXISTS users(
  tg_id INTEGER PRIMARY KEY, name TEXT, username TEXT, phone TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS barbers(
  id INTEGER PRIMARY KEY AUTOINCREMENT, tg_id INTEGER UNIQUE NOT NULL,
  name TEXT NOT NULL, shop TEXT, phone TEXT, bio TEXT, photo TEXT,
  address TEXT, lat REAL, lng REAL,
  work_start TEXT DEFAULT '09:00', work_end TEXT DEFAULT '20:00',
  days TEXT DEFAULT '1111110', active INTEGER DEFAULT 1,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS services(
  id INTEGER PRIMARY KEY AUTOINCREMENT, barber_id INTEGER NOT NULL,
  name TEXT NOT NULL, price INTEGER NOT NULL, minutes INTEGER NOT NULL DEFAULT 30,
  FOREIGN KEY(barber_id) REFERENCES barbers(id) ON DELETE CASCADE);
CREATE TABLE IF NOT EXISTS bookings(
  id INTEGER PRIMARY KEY AUTOINCREMENT, barber_id INTEGER NOT NULL,
  client_id INTEGER NOT NULL, client_name TEXT, client_phone TEXT,
  services TEXT NOT NULL, total INTEGER NOT NULL, minutes INTEGER NOT NULL,
  date TEXT NOT NULL, start INTEGER NOT NULL, note TEXT,
  status TEXT NOT NULL DEFAULT 'pending', reminded INTEGER DEFAULT 0,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX IF NOT EXISTS ix_bk_barber_date ON bookings(barber_id, date);
CREATE INDEX IF NOT EXISTS ix_bk_client ON bookings(client_id);
CREATE TABLE IF NOT EXISTS promos(
  id INTEGER PRIMARY KEY AUTOINCREMENT, barber_id INTEGER NOT NULL, days INTEGER NOT NULL,
  price INTEGER NOT NULL, status TEXT DEFAULT 'pending', created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS reviews(
  id INTEGER PRIMARY KEY AUTOINCREMENT, booking_id INTEGER UNIQUE NOT NULL,
  barber_id INTEGER NOT NULL, client_id INTEGER NOT NULL, client_name TEXT,
  rating INTEGER NOT NULL, text TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
"""

ACTIVE = ("pending", "confirmed")


def now():
    return datetime.now(TZ)


def hm(minutes: int) -> str:
    return f"{minutes // 60:02d}:{minutes % 60:02d}"


def to_min(s: str) -> int:
    h, m = s.split(":")
    return int(h) * 60 + int(m)


def distance_km(lat1, lng1, lat2, lng2):
    if None in (lat1, lng1, lat2, lng2):
        return None
    p = math.pi / 180
    a = (0.5 - math.cos((lat2 - lat1) * p) / 2
         + math.cos(lat1 * p) * math.cos(lat2 * p) * (1 - math.cos((lng2 - lng1) * p)) / 2)
    return 12742 * math.asin(math.sqrt(a))


class DB:
    def __init__(self, path):
        self.path = str(path)
        self.c: aiosqlite.Connection | None = None

    async def init(self):
        config.DB_PATH.parent.mkdir(parents=True, exist_ok=True)
        config.UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
        self.c = await aiosqlite.connect(self.path)
        self.c.row_factory = sqlite3.Row
        await self.c.execute("PRAGMA foreign_keys=ON")
        await self.c.execute("PRAGMA journal_mode=WAL")
        await self.c.executescript(SCHEMA)
        cols = [r[1] for r in await (await self.c.execute("PRAGMA table_info(barbers)")).fetchall()]
        if "promo_until" not in cols:
            await self.c.execute("ALTER TABLE barbers ADD COLUMN promo_until TEXT")
        await self.c.commit()

    async def q(self, sql, args=()):
        cur = await self.c.execute(sql, args)
        rows = await cur.fetchall()
        return [dict(r) for r in rows]

    async def one(self, sql, args=()):
        r = await self.q(sql, args)
        return r[0] if r else None

    async def x(self, sql, args=()):
        cur = await self.c.execute(sql, args)
        await self.c.commit()
        return cur.lastrowid

    # ---- users
    async def upsert_user(self, u):
        await self.x(
            "INSERT INTO users(tg_id,name,username) VALUES(?,?,?) "
            "ON CONFLICT(tg_id) DO UPDATE SET name=excluded.name, username=excluded.username",
            (u["id"], (u.get("first_name", "") + " " + u.get("last_name", "")).strip(), u.get("username")))

    # ---- barbers
    async def barbers(self, lat=None, lng=None, q=None):
        rows = await self.q("""
          SELECT b.*, COALESCE(r.avg,0) rating, COALESCE(r.cnt,0) reviews,
                 (SELECT MIN(price) FROM services WHERE barber_id=b.id) price_from
          FROM barbers b
          LEFT JOIN (SELECT barber_id, AVG(rating) avg, COUNT(*) cnt FROM reviews GROUP BY barber_id) r
            ON r.barber_id=b.id
          WHERE b.active=1 AND b.lat IS NOT NULL""")
        t = now()
        out = []
        for b in rows:
            if q:
                ql = q.lower()
                if ql not in f"{b['name']} {b['shop'] or ''} {b['address'] or ''}".lower():
                    continue
            b["distance"] = distance_km(lat, lng, b["lat"], b["lng"]) if lat is not None else None
            b["open_now"] = is_open(b, t)
            b["promoted"] = is_promoted(b)
            b["score"] = bayes(b["rating"], b["reviews"])
            b["rating"] = round(b["rating"], 1)
            b.pop("tg_id", None)
            out.append(b)
        out.sort(key=lambda b: (b["distance"] is None, b["distance"] or 0, -b["rating"]))
        return out

    async def barber(self, bid=None, tg_id=None):
        if bid is not None:
            b = await self.one("SELECT * FROM barbers WHERE id=?", (bid,))
        else:
            b = await self.one("SELECT * FROM barbers WHERE tg_id=?", (tg_id,))
        if not b:
            return None
        b["services"] = await self.q("SELECT id,name,price,minutes FROM services WHERE barber_id=? ORDER BY price", (b["id"],))
        st = await self.one("SELECT AVG(rating) a, COUNT(*) c FROM reviews WHERE barber_id=?", (b["id"],))
        b["rating"] = round(st["a"] or 0, 1)
        b["reviews_count"] = st["c"]
        b["open_now"] = is_open(b, now())
        b["promoted"] = is_promoted(b)
        return b

    async def save_barber(self, tg_id, d, services):
        ex = await self.one("SELECT id FROM barbers WHERE tg_id=?", (tg_id,))
        f = ["name", "shop", "phone", "bio", "address", "lat", "lng", "work_start", "work_end", "days", "active"]
        vals = [d.get(k) for k in f]
        if ex:
            await self.c.execute(f"UPDATE barbers SET {','.join(k + '=?' for k in f)} WHERE id=?", (*vals, ex["id"]))
            bid = ex["id"]
        else:
            cur = await self.c.execute(
                f"INSERT INTO barbers(tg_id,{','.join(f)}) VALUES(?,{','.join('?' * len(f))})", (tg_id, *vals))
            bid = cur.lastrowid
        await self.c.execute("DELETE FROM services WHERE barber_id=?", (bid,))
        for s in services:
            await self.c.execute("INSERT INTO services(barber_id,name,price,minutes) VALUES(?,?,?,?)",
                                 (bid, s["name"], s["price"], s["minutes"]))
        await self.c.commit()
        return bid

    # ---- slots / bookings
    async def day_bookings(self, bid, date):
        return await self.q(
            "SELECT start, minutes FROM bookings WHERE barber_id=? AND date=? AND status IN ('pending','confirmed')",
            (bid, date))

    async def free_slots(self, b, date, minutes):
        d = datetime.strptime(date, "%Y-%m-%d").date()
        if b["days"][d.weekday()] != "1":
            return []
        ws, we = to_min(b["work_start"]), to_min(b["work_end"])
        busy = await self.day_bookings(b["id"], date)
        t = now()
        cutoff = -1
        if d == t.date():
            cutoff = t.hour * 60 + t.minute + 10
        elif d < t.date():
            return []
        out = []
        s = ws
        while s + minutes <= we:
            if s > cutoff and all(s + minutes <= x["start"] or s >= x["start"] + x["minutes"] for x in busy):
                out.append(hm(s))
            s += 30
        return out

    async def create_booking(self, **k):
        # tranzaksiya ichida qayta tekshirish (ikki kishi bir vaqtga yozilmasligi uchun)
        await self.c.execute("BEGIN IMMEDIATE")
        try:
            busy = await self.day_bookings(k["barber_id"], k["date"])
            s, m = k["start"], k["minutes"]
            if any(not (s + m <= x["start"] or s >= x["start"] + x["minutes"]) for x in busy):
                await self.c.rollback()
                return None
            cur = await self.c.execute(
                "INSERT INTO bookings(barber_id,client_id,client_name,client_phone,services,total,minutes,date,start,note)"
                " VALUES(?,?,?,?,?,?,?,?,?,?)",
                (k["barber_id"], k["client_id"], k["client_name"], k["client_phone"], k["services"],
                 k["total"], m, k["date"], s, k["note"]))
            await self.c.commit()
            return cur.lastrowid
        except Exception:
            await self.c.rollback()
            raise


def is_open(b, t):
    if not b.get("work_start") or b["days"][t.weekday()] != "1":
        return False
    m = t.hour * 60 + t.minute
    return to_min(b["work_start"]) <= m < to_min(b["work_end"])


def is_promoted(b):
    return bool(b.get("promo_until")) and b["promo_until"] > now().strftime("%Y-%m-%d %H:%M")


def bayes(avg, n, m=5, c=4.0):
    """Ishonchli reyting: kam sharhli 5.0 ko'p sharhli 4.8 dan yuqori chiqib ketmasin."""
    return round((n / (n + m)) * avg + (m / (n + m)) * c, 3)


def upcoming_window(minutes_ahead=60):
    t = now()
    return t, t + timedelta(minutes=minutes_ahead)


db = DB(config.DB_PATH)
