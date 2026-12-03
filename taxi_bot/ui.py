"""Chiroyli kartalar va inline klaviaturalar."""
from datetime import date, datetime, timedelta, timezone
from html import escape

from aiogram.types import InlineKeyboardButton, InlineKeyboardMarkup
from aiogram.utils.keyboard import InlineKeyboardBuilder

import config

LINE = "─────────────"
UZ_TZ = timezone(timedelta(hours=5))
RIDE_STEPS = ["route", "date", "slot", "pax", "from_d", "from_t", "to_d", "to_t", "phone", "note", "confirm"]
PARCEL_STEPS = ["route", "date", "ptype", "from_d", "from_t", "to_d", "to_t", "what", "phone",
                "rname", "rphone", "confirm"]
TITLES = {"seat": "🪑 Joy bron", "taxi": "🚖 Butun taxi", "parcel": "📦 Jo'natma"}


def h(x) -> str:
    return escape(str(x)) if x not in (None, "") else "—"


def now() -> datetime:
    return datetime.now(UZ_TZ)


def num(oid: int) -> str:
    return f"#{1000 + int(oid)}"


def fmt_date(iso: str) -> str:
    d = date.fromisoformat(iso)
    diff = (d - now().date()).days
    lab = "Bugun" if diff == 0 else "Ertaga" if diff == 1 else config.WEEKDAYS[d.weekday()]
    return f"{lab}, {d.day}-{config.MONTHS[d.month - 1]}"


def steps_of(d) -> list[str]:
    return PARCEL_STEPS if d["kind"] == "parcel" else RIDE_STEPS


def place(dist, text, lat=None) -> str:
    parts = [dist, text or ("📍 lokatsiya yuborildi" if lat else None)]
    return " · ".join(p for p in parts if p) or ""


def price_of(d) -> int:
    if d["kind"] == "seat":
        return config.SEAT_PRICE * int(d.get("pax") or 1)
    if d["kind"] == "taxi":
        return config.TAXI_PRICE
    return config.PARCEL_PRICES[d["ptype"]]


def to_order(d) -> dict:
    """Jarayon ma'lumotini buyurtma ko'rinishiga o'tkazadi."""
    return dict(
        id=None, status="new", kind=d["kind"], direction=d["route"], date=d.get("date"),
        slot=d.get("slot"), seats=d.get("pax"),
        from_addr=place(d.get("from_d"), d.get("from_t"), d.get("from_lat")),
        to_addr=place(d.get("to_d"), d.get("to_t")), phone=d.get("phone"), comment=d.get("note"),
        price=price_of(d) if d.get("route") and (d["kind"] != "parcel" or d.get("ptype")) else 0,
        parcel_type=d.get("ptype"), parcel_desc=d.get("what"), receiver_name=d.get("rname"),
        receiver_phone=d.get("rphone"), driver=None)


def order_card(o, admin_user=None) -> str:
    o = dict(o)
    head = f"<b>{TITLES[o['kind']]}</b>"
    if o.get("id"):
        head += f"  ·  <b>{num(o['id'])}</b>\n{config.STATUS_NAMES[o['status']]}"
    rows = []
    if admin_user:
        u = admin_user
        rows.append(f"👤 <b><a href=\"tg://user?id={u['tg_id']}\">{h(u['name'])}</a></b>" + (f"  ·  @{h(u['username'])}" if u["username"] else ""))
        if u["phone"] and u["phone"] != o.get("phone"):
            rows.append(f"📱 Profil raqami: <b>{h(u['phone'])}</b>")
    if o.get("direction"):
        rows.append(f"🧭 <b>{config.DIRECTIONS[o['direction']]}</b>")
    if o.get("date"):
        rows.append("📅 " + fmt_date(o["date"]) + (f"  ·  🕒 {o['slot']}" if o.get("slot") else ""))
    if o.get("seats"):
        rows.append(f"👥 {o['seats']} kishi")
    if o.get("parcel_type"):
        rows.append(config.PARCEL_NAMES[o["parcel_type"]])
    if o.get("parcel_desc"):
        rows.append(f"📝 {h(o['parcel_desc'])}")
    if o.get("from_addr"):
        rows.append(f"📍 {h(o['from_addr'])}")
    if o.get("to_addr"):
        rows.append(f"🏁 {h(o['to_addr'])}")
    if o.get("receiver_name"):
        rows.append(f"🙋 Qabul qiluvchi: {h(o['receiver_name'])}"
                    + (f" · {h(o['receiver_phone'])}" if o.get("receiver_phone") else ""))
    if o.get("phone"):
        rows.append(f"📞 {h(o['phone'])}")
    if o.get("comment"):
        rows.append(f"💬 {h(o['comment'])}")
    if o.get("driver"):
        rows.append(f"🚗 <b>Haydovchi:</b> {h(o['driver'])}")
    out = head + "\n" + LINE + "\n" + "\n".join(rows)
    if o.get("price"):
        out += f"\n{LINE}\n💰 <b>Jami: {config.money(o['price'])}</b>"
    return out


# ───── qadamlar ─────
PROMPTS = {
    "route": "🧭 <b>Qayerdan qayerga?</b>",
    "date": "📅 <b>Qaysi kuni?</b>",
    "slot": "🕒 <b>Jo'nash vaqti?</b>",
    "pax": "👥 <b>Necha kishi?</b>",
    "from_d": "📍 <b>Qayerdan olib ketamiz?</b>\nHududni tanlang:",
    "from_t": "🏠 <b>Aniq manzil</b> — ko'cha, uy, mo'ljalni yozing\nyoki 📍 lokatsiya yuboring.",
    "to_d": "🏁 <b>Qayerga borasiz?</b>\nHududni tanlang:",
    "to_t": "🏠 <b>Borish manzili</b> — ko'cha, mo'ljal.",
    "phone": "📞 <b>Telefon raqamingiz?</b>\nPastdagi tugma orqali yuboring yoki yozing.",
    "note": "💬 <b>Izoh bormi?</b> (bagaj, bola, hayvon…)\nYozing yoki o'tkazib yuboring.",
    "ptype": "📦 <b>Jo'natma turi?</b>",
    "what": "📝 <b>Nima jo'natasiz?</b>\nQisqacha yozing (hujjat, kiyim, dori…).",
    "rname": "🙋 <b>Qabul qiluvchi ismi?</b>",
    "rphone": "📞 <b>Qabul qiluvchi telefoni?</b>\n<i>Masalan: +998 90 123 45 67</i>",
    "confirm": "✅ <b>Hammasi to'g'rimi?</b>\nTasdiqlasangiz, operatorga yuboriladi.",
}
OPTIONAL = {"from_t", "to_t", "note"}


def card_text(d) -> str:
    st = steps_of(d)
    i = st.index(d["step"])
    total = len(st) - 1
    bar = "▰" * min(i, total) + "▱" * (total - min(i, total))
    head = f"<b>{TITLES[d['kind']]}</b>   <code>{bar}</code> {min(i + 1, total)}/{total}"
    if d["step"] == "confirm":
        return card_confirm(d)
    o = to_order(d) if d.get("route") else {}
    body = ""
    if o:
        o["price"] = 0
        body = order_card({**o, "kind": d["kind"]}).split(LINE + "\n", 1)[1] + "\n" + LINE + "\n"
    err = f"⚠️ {d['err']}\n\n" if d.get("err") else ""
    return f"{head}\n{LINE}\n{body}{err}{PROMPTS[d['step']]}"


def card_confirm(d) -> str:
    o = to_order(d)
    return f"{order_card(o)}\n\n{PROMPTS['confirm']}"


def nav_row(d) -> list:
    row = []
    if d["step"] != "route":
        row.append(InlineKeyboardButton(text="⬅️ Orqaga", callback_data="nav:back"))
    row.append(InlineKeyboardButton(text="✖️ Bekor qilish", callback_data="nav:cancel"))
    return row


def card_kb(d, saved_phone=None) -> InlineKeyboardMarkup:
    b = InlineKeyboardBuilder()
    s = d["step"]
    sizes = [1]
    if s == "route":
        for k, v in config.DIRECTIONS.items():
            b.button(text=v, callback_data=f"s:route:{k}")
    elif s == "date":
        t = now().date()
        for i in range(7):
            x = t + timedelta(days=i)
            lab = "Bugun" if i == 0 else "Ertaga" if i == 1 else ["Du", "Se", "Chor", "Pay", "Ju", "Sha", "Yak"][x.weekday()]
            b.button(text=f"{lab} · {x.day:02d}.{x.month:02d}", callback_data=f"s:date:{x.isoformat()}")
        sizes = [2, 2, 2, 1]
    elif s == "slot":
        today = d["date"] == now().date().isoformat()
        for sl in config.SLOTS:
            if today and int(sl[6:8]) <= now().hour:
                continue
            b.button(text=f"🕒 {sl}", callback_data=f"s:slot:{sl}")
        b.button(text="⏰ Istalgan vaqt", callback_data="s:slot:Istalgan vaqt")
        sizes = [2]
    elif s == "pax":
        for n in range(1, 5):
            lab = f"{n} kishi" + (f" · {config.money(config.SEAT_PRICE * n)}" if d["kind"] == "seat" else "")
            b.button(text=lab, callback_data=f"s:pax:{n}")
        sizes = [2]
    elif s in ("from_d", "to_d"):
        which = "from" if s == "from_d" else "to"
        for i, name in enumerate(_dl(d, which)):
            b.button(text=name, callback_data=f"s:{s}:{i}")
        sizes = [2]
    elif s == "ptype":
        for k, v in config.PARCEL_NAMES.items():
            b.button(text=f"{v} · {config.money(config.PARCEL_PRICES[k])}", callback_data=f"s:ptype:{k}")
    elif s == "phone" and saved_phone:
        b.button(text=f"📱 {saved_phone}", callback_data="s:phone:saved")
    elif s == "note":
        b.button(text="⏭ Izohsiz davom etish", callback_data="s:note:skip")
    elif s in ("from_t", "to_t") and d["kind"] != "parcel":
        b.button(text="⏭ Keyinroq aytaman", callback_data=f"s:{s}:skip")
    elif s == "confirm":
        b.button(text="✅ Tasdiqlash va yuborish", callback_data="ok")
    b.adjust(*sizes)
    mk = b.as_markup()
    mk.inline_keyboard.append(nav_row(d))
    return mk


def _dl(d, which):
    letter = d["route"].split("2")[0 if which == "from" else 1]
    return config.DISTRICTS[letter[0]]


def districts_for(d, which):
    return _dl(d, which)
