import base64
import hashlib
import hmac
import json
import re
import secrets
from datetime import datetime, timedelta
from urllib.parse import parse_qsl

from aiohttp import web

import config
from db import db, now, hm, to_min, ACTIVE
import notify

PHONE_RE = re.compile(r"^\+?\d[\d\s\-()]{7,16}$")


def verify_init_data(init_data: str):
    try:
        pairs = dict(parse_qsl(init_data, keep_blank_values=True))
        h = pairs.pop("hash", None)
        if not h:
            return None
        check = "\n".join(f"{k}={v}" for k, v in sorted(pairs.items()))
        secret = hmac.new(b"WebAppData", config.BOT_TOKEN.encode(), hashlib.sha256).digest()
        calc = hmac.new(secret, check.encode(), hashlib.sha256).hexdigest()
        if not hmac.compare_digest(calc, h):
            return None
        if now().timestamp() - int(pairs.get("auth_date", 0)) > 7 * 86400:
            return None
        return json.loads(pairs["user"])
    except Exception:
        return None


@web.middleware
async def auth_mw(request: web.Request, handler):
    if request.path.startswith("/api/"):
        user = verify_init_data(request.headers.get("X-Init-Data", ""))
        if not user and config.DEV_MODE:
            user = {"id": int(request.headers.get("X-Dev-User", "1")), "first_name": "Dev"}
        if not user:
            return web.json_response({"error": "Telegram orqali oching"}, status=401)
        request["user"] = user
        await db.upsert_user(user)
    try:
        return await handler(request)
    except web.HTTPException:
        raise
    except ValueError as e:
        return web.json_response({"error": str(e)}, status=400)


def err(msg, status=400):
    return web.json_response({"error": msg}, status=status)


def clean(s, n):
    return (s or "").strip()[:n]


# ---------- public
async def barbers(request):
    q = request.query
    lat = float(q["lat"]) if q.get("lat") else None
    lng = float(q["lng"]) if q.get("lng") else None
    rows = await db.barbers(lat, lng, q.get("q"))
    return web.json_response(rows)


async def top(request):
    rows = await db.barbers()
    ads = [b for b in rows if b["promoted"]]
    ranked = sorted([b for b in rows if b["reviews"] > 0], key=lambda b: (-b["score"], -b["reviews"]))
    return web.json_response({"ads": ads, "ranked": ranked[:50]})


async def barber_detail(request):
    b = await db.barber(bid=int(request.match_info["id"]))
    if not b or not b["active"]:
        return err("Topilmadi", 404)
    b.pop("tg_id")
    b["reviews"] = await db.q(
        "SELECT client_name,rating,text,created_at FROM reviews WHERE barber_id=? ORDER BY id DESC LIMIT 20", (b["id"],))
    return web.json_response(b)


async def slots(request):
    q = request.query
    b = await db.barber(bid=int(q["barber"]))
    if not b:
        return err("Topilmadi", 404)
    ids = [int(x) for x in q.get("services", "").split(",") if x.isdigit()]
    minutes = sum(s["minutes"] for s in b["services"] if s["id"] in ids) or 30
    return web.json_response({"slots": await db.free_slots(b, q["date"], minutes), "minutes": minutes})


# ---------- client
async def book(request):
    u = request["user"]
    d = await request.json()
    b = await db.barber(bid=int(d["barber"]))
    if not b or not b["active"]:
        return err("Barber topilmadi", 404)
    if b["tg_id"] == u["id"]:
        return err("O'zingizga bron qila olmaysiz")
    chosen = [s for s in b["services"] if s["id"] in d.get("services", [])]
    if not chosen:
        return err("Xizmatni tanlang")
    phone = clean(d.get("phone"), 20)
    if not PHONE_RE.match(phone):
        return err("Telefon raqamini to'g'ri kiriting")
    minutes = sum(s["minutes"] for s in chosen)
    date, start = d["date"], to_min(d["time"])
    if d["time"] not in await db.free_slots(b, date, minutes):
        return err("Bu vaqt band bo'lib qoldi, boshqasini tanlang", 409)
    # mijozning o'zida ortiqcha faol bronlar (spam himoyasi)
    n = await db.one("SELECT COUNT(*) c FROM bookings WHERE client_id=? AND status IN ('pending','confirmed') AND date>=?",
                     (u["id"], now().strftime("%Y-%m-%d")))
    if n["c"] >= 5:
        return err("Faol bronlar soni 5 tadan oshmasin")
    bid = await db.create_booking(
        barber_id=b["id"], client_id=u["id"],
        client_name=(u.get("first_name", "") + " " + u.get("last_name", "")).strip(),
        client_phone=phone, services=", ".join(s["name"] for s in chosen),
        total=sum(s["price"] for s in chosen), minutes=minutes, date=date, start=start,
        note=clean(d.get("note"), 200))
    if not bid:
        return err("Bu vaqt band bo'lib qoldi, boshqasini tanlang", 409)
    bk = await db.one("SELECT * FROM bookings WHERE id=?", (bid,))
    await notify.new_booking(request.app["bot"], b, bk)
    return web.json_response({"id": bid})


async def my_bookings(request):
    rows = await db.q(
        """SELECT k.*, b.name barber_name, b.shop, b.photo, b.address, b.lat, b.lng, b.phone barber_phone,
                  (SELECT rating FROM reviews WHERE booking_id=k.id) rating
           FROM bookings k JOIN barbers b ON b.id=k.barber_id
           WHERE k.client_id=? ORDER BY k.date DESC, k.start DESC LIMIT 100""", (request["user"]["id"],))
    for r in rows:
        r["time"] = hm(r["start"])
    return web.json_response(rows)


async def cancel(request):
    bid = int(request.match_info["id"])
    k = await db.one("SELECT * FROM bookings WHERE id=? AND client_id=?", (bid, request["user"]["id"]))
    if not k or k["status"] not in ACTIVE:
        return err("Bron topilmadi", 404)
    await db.x("UPDATE bookings SET status='cancelled' WHERE id=?", (bid,))
    await notify.cancelled_by_client(request.app["bot"], k)
    return web.json_response({"ok": True})


async def review(request):
    u, d = request["user"], await request.json()
    k = await db.one("SELECT * FROM bookings WHERE id=? AND client_id=?", (int(d["booking"]), u["id"]))
    if not k or k["status"] != "done":
        return err("Faqat yakunlangan bronga sharh yoziladi")
    r = int(d["rating"])
    if not 1 <= r <= 5:
        return err("Baho 1-5")
    await db.x("INSERT OR REPLACE INTO reviews(booking_id,barber_id,client_id,client_name,rating,text) VALUES(?,?,?,?,?,?)",
               (k["id"], k["barber_id"], u["id"], k["client_name"], r, clean(d.get("text"), 400)))
    return web.json_response({"ok": True})


# ---------- barber
async def me(request):
    b = await db.barber(tg_id=request["user"]["id"])
    return web.json_response({"id": request["user"]["id"], "barber": b})


async def barber_save(request):
    u, d = request["user"], await request.json()
    name = clean(d.get("name"), 60)
    if len(name) < 2:
        return err("Ismingizni kiriting")
    phone = clean(d.get("phone"), 20)
    if not PHONE_RE.match(phone):
        return err("Telefon raqamini to'g'ri kiriting")
    try:
        lat, lng = float(d["lat"]), float(d["lng"])
    except (KeyError, TypeError, ValueError):
        return err("Joylashuvni belgilang (xaritadagi 'Joylashuvim' tugmasi)")
    if not (-90 <= lat <= 90 and -180 <= lng <= 180):
        return err("Joylashuv noto'g'ri")
    ws, we = d.get("work_start", "09:00"), d.get("work_end", "20:00")
    if to_min(ws) >= to_min(we):
        return err("Ish vaqti noto'g'ri")
    days = d.get("days", "1111110")
    if not re.fullmatch(r"[01]{7}", days) or "1" not in days:
        return err("Kamida bitta ish kunini tanlang")
    services = []
    for s in d.get("services", [])[:20]:
        n, p, m = clean(s.get("name"), 50), int(s.get("price", 0)), int(s.get("minutes", 30))
        if n and p > 0 and 10 <= m <= 480:
            services.append({"name": n, "price": p, "minutes": m})
    if not services:
        return err("Kamida bitta xizmat qo'shing (nom, narx, vaqt)")
    data = dict(name=name, shop=clean(d.get("shop"), 80), phone=phone, bio=clean(d.get("bio"), 500),
                address=clean(d.get("address"), 160), lat=lat, lng=lng, work_start=ws, work_end=we,
                days=days, active=1 if d.get("active", True) else 0)
    bid = await db.save_barber(u["id"], data, services)
    return web.json_response({"id": bid})


async def promo_request(request):
    u, d = request["user"], await request.json()
    b = await db.barber(tg_id=u["id"])
    days = int(d.get("days", 0))
    if not b or days not in config.PROMO_PLANS:
        return err("Tarif noto'g'ri")
    if not config.ADMIN_IDS:
        return err("Reklama hozircha mavjud emas")
    if await db.one("SELECT id FROM promos WHERE barber_id=? AND status='pending'", (b["id"],)):
        return err("Oldingi so'rovingiz ko'rib chiqilmoqda")
    pid = await db.x("INSERT INTO promos(barber_id,days,price) VALUES(?,?,?)", (b["id"], days, config.PROMO_PLANS[days]))
    await notify.promo_requested(request.app["bot"], b, pid, days, config.PROMO_PLANS[days])
    return web.json_response({"id": pid, "price": config.PROMO_PLANS[days], "pay": config.PROMO_PAY_INFO})


async def promo_info(request):
    b = await db.barber(tg_id=request["user"]["id"])
    return web.json_response({"plans": config.PROMO_PLANS, "pay": config.PROMO_PAY_INFO,
                              "until": b and b.get("promo_until"), "active": bool(b and b["promoted"]),
                              "pending": bool(b and await db.one("SELECT id FROM promos WHERE barber_id=? AND status='pending'", (b["id"],)))})


async def barber_photo(request):
    u, d = request["user"], await request.json()
    b = await db.barber(tg_id=u["id"])
    if not b:
        return err("Avval ro'yxatdan o'ting")
    m = re.match(r"data:image/jpeg;base64,(.+)", d.get("image", ""))
    if not m:
        return err("JPEG rasm yuboring")
    raw = base64.b64decode(m.group(1))
    if len(raw) > 1_500_000 or raw[:3] != b"\xff\xd8\xff":
        return err("Rasm noto'g'ri yoki juda katta")
    name = f"{b['id']}_{secrets.token_hex(4)}.jpg"
    (config.UPLOAD_DIR / name).write_bytes(raw)
    await db.x("UPDATE barbers SET photo=? WHERE id=?", (f"/uploads/{name}", b["id"]))
    return web.json_response({"photo": f"/uploads/{name}"})


async def barber_bookings(request):
    b = await db.barber(tg_id=request["user"]["id"])
    if not b:
        return err("Barber emas", 403)
    rows = await db.q("SELECT * FROM bookings WHERE barber_id=? AND date>=? ORDER BY date,start LIMIT 200",
                      (b["id"], (now() - timedelta(days=1)).strftime("%Y-%m-%d")))
    for r in rows:
        r["time"] = hm(r["start"])
    stats = await db.one(
        "SELECT COUNT(*) n, COALESCE(SUM(total),0) s FROM bookings WHERE barber_id=? AND status='done' AND date>=?",
        (b["id"], (now() - timedelta(days=30)).strftime("%Y-%m-%d")))
    return web.json_response({"bookings": rows, "month_done": stats["n"], "month_sum": stats["s"]})


async def barber_status(request):
    u, d = request["user"], await request.json()
    b = await db.barber(tg_id=u["id"])
    k = await db.one("SELECT * FROM bookings WHERE id=?", (int(request.match_info["id"]),))
    if not b or not k or k["barber_id"] != b["id"]:
        return err("Topilmadi", 404)
    new = d.get("status")
    allowed = {"pending": {"confirmed", "cancelled"}, "confirmed": {"done", "cancelled", "noshow"}}
    if new not in allowed.get(k["status"], set()):
        return err("Bu amal mumkin emas")
    await db.x("UPDATE bookings SET status=? WHERE id=?", (new, k["id"]))
    k["status"] = new
    await notify.status_changed(request.app["bot"], b, k)
    return web.json_response({"ok": True})


def make_app(bot):
    app = web.Application(middlewares=[auth_mw], client_max_size=3 * 1024 * 1024)
    app["bot"] = bot
    r = app.router
    r.add_get("/api/barbers", barbers)
    r.add_get("/api/top", top)
    r.add_get("/api/barbers/{id}", barber_detail)
    r.add_post("/api/barber/promo", promo_request)
    r.add_get("/api/barber/promo", promo_info)
    r.add_get("/api/slots", slots)
    r.add_post("/api/book", book)
    r.add_get("/api/my/bookings", my_bookings)
    r.add_post("/api/bookings/{id}/cancel", cancel)
    r.add_post("/api/review", review)
    r.add_get("/api/me", me)
    r.add_post("/api/barber/save", barber_save)
    r.add_post("/api/barber/photo", barber_photo)
    r.add_get("/api/barber/bookings", barber_bookings)
    r.add_post("/api/barber/bookings/{id}/status", barber_status)
    r.add_get("/health", lambda _: web.Response(text="ok"))
    r.add_static("/uploads", config.UPLOAD_DIR)

    async def index(_):
        return web.FileResponse(config.BASE / "webapp" / "index.html",
                                headers={"Cache-Control": "no-cache"})
    r.add_get("/", index)
    return app
