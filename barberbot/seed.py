"""Demo barberlar (SEED_DEMO=1 bo'lsa va baza bo'sh bo'lsa). Toshkent markazi atrofida."""
from db import db

PH = "https://images.unsplash.com/"
DEMO = [
    ("Jasur Karimov", "Gentlemen Barbershop", "Amir Temur ko'chasi 15", 41.3111, 69.2797, "photo-1585747860715-2ba37e788b70",
     "8 yillik tajriba. Klassik va zamonaviy soch turmaklari, soqol dizayni."),
    ("Akmal Yo'ldoshev", "Barber Kings", "Mustaqillik maydoni, 3", 41.3265, 69.2284, "photo-1503951914875-452162b0f3f1",
     "Fade va skin fade ustasi. Yoshlar uchun trendli uslublar."),
    ("Sardor Rahimov", "Old School Cut", "Chilonzor, 9-kvartal", 41.2856, 69.2043, "photo-1599351431202-1e0f0137899a",
     "Klassik ustara bilan soqol olish va issiq sochiq xizmati."),
    ("Bekzod Aliyev", "Sharp & Clean", "Yunusobod, 4-kvartal", 41.3640, 69.2890, "photo-1621605815971-fbc98d665033",
     "Bolalar va kattalar uchun. Qulay muhit, tezkor xizmat."),
]
SVC = [("Soch olish", 70000, 30), ("Soqol dizayni", 40000, 20), ("Soch + soqol", 100000, 50), ("Bolalar sochi", 50000, 30)]


async def seed():
    if (await db.one("SELECT COUNT(*) c FROM barbers"))["c"]:
        return
    for i, (n, shop, addr, lat, lng, ph, bio) in enumerate(DEMO):
        bid = await db.save_barber(-(i + 1), dict(name=n, shop=shop, phone="+998901234567", bio=bio, address=addr,
                                                   lat=lat, lng=lng, work_start="09:00", work_end="21:00",
                                                   days="1111110", active=1),
                                   [dict(name=a, price=p + i * 5000, minutes=m) for a, p, m in SVC])
        await db.x("UPDATE barbers SET photo=? WHERE id=?", (f"{PH}{ph}?auto=format&fit=crop&w=800&q=75", bid))
