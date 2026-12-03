// Generates DEMO seed SQL. All rows are flagged is_demo=1 and can be purged from Admin > Sozlamalar.
// Usage: node scripts/seed.mjs dev  -> demo users get known password (LOCAL ONLY)
//        node scripts/seed.mjs prod -> demo users get unusable passwords (cannot log in)
import { webcrypto as crypto } from "node:crypto";
import { existsSync } from "node:fs";
const mode = process.argv[2] ?? "dev"; const q = (s) => "'" + String(s).replace(/'/g, "''") + "'";
async function hash(pw) { const salt = crypto.getRandomValues(new Uint8Array(16)); const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(pw), "PBKDF2", false, ["deriveBits"]); const b = new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", salt, iterations: 100000, hash: "SHA-256" }, k, 256)); return `pbkdf2$100000$${Buffer.from(salt).toString("base64")}$${Buffer.from(b).toString("base64")}`; }
const norm = (s) => s.toLowerCase().replace(/[ʻʼ'`’‘]/g, "");
const slug = (s) => norm(s).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const CATS = [
 ["elektronika","Elektronika","Электроника","Electronics","📺",8,["Televizorlar","Audio","Aqlli soatlar"]],
 ["telefon","Telefon va aksessuarlar","Телефоны и аксессуары","Phones & accessories","📱",7,["Smartfonlar","Quloqchinlar","Zaryadlovchilar"]],
 ["kompyuter","Kompyuter va texnika","Компьютеры и техника","Computers","💻",8,["Noutbuklar","Planshetlar","Kompyuter aksessuarlari"]],
 ["uy-oshxona","Uy va oshxona","Дом и кухня","Home & kitchen","🏠",12,["Oshxona texnikasi","Uy-ro'zg'or","Mebel"]],
 ["kiyim","Kiyim-kechak","Одежда","Clothing","👕",15,["Erkaklar kiyimi","Ayollar kiyimi","Bolalar kiyimi"]],
 ["poyabzal","Poyabzal","Обувь","Footwear","👟",14,["Krossovkalar","Klassik poyabzal","Sandal"]],
 ["gozallik","Go'zallik va parvarish","Красота и уход","Beauty","💄",13,["Parfyumeriya","Teri parvarishi","Soch parvarishi"]],
 ["sport","Sport","Спорт","Sports","⚽",12,["Fitnes","Velosipedlar","Turizm"]],
 ["bolalar","Bolalar mahsulotlari","Детские товары","Kids","🧸",12,["O'yinchoqlar","Bolalar aravachalari","Maktab buyumlari"]],
 ["avto","Avtomobil mahsulotlari","Автотовары","Auto","🚗",10,["Avtoaksessuarlar","Moylar va suyuqliklar","Shinalar"]],
];
// [cat, sub, title, brand, price, oldPrice|0, stock, emoji, hue, specs]
const P = [
 ["telefon","Smartfonlar","Samsung Galaxy A55 5G 8/256 GB","Samsung",5290000,5890000,14,"📱",235,{ "Xotira":"256 GB","RAM":"8 GB","Ekran":"6.6\" AMOLED 120 Hz","Kamera":"50 MP","Batareya":"5000 mAh" }],
 ["telefon","Smartfonlar","Xiaomi Redmi Note 13 8/256 GB","Xiaomi",3190000,3590000,22,"📱",20,{ "Xotira":"256 GB","RAM":"8 GB","Ekran":"6.67\" AMOLED","Kamera":"108 MP","Batareya":"5000 mAh" }],
 ["telefon","Quloqchinlar","Simsiz quloqchin TWS Pro","Soundcore",390000,490000,40,"🎧",270,{ "Ulanish":"Bluetooth 5.3","Ishlash vaqti":"30 soat","Shovqinni bostirish":"Bor" }],
 ["telefon","Zaryadlovchilar","Tez zaryadlovchi 65W GaN","Baseus",189000,0,60,"🔌",200,{ "Quvvat":"65 W","Portlar":"2×USB-C, 1×USB-A" }],
 ["kompyuter","Noutbuklar","Lenovo IdeaPad Slim 3 15\" i5/16/512","Lenovo",6990000,7690000,9,"💻",215,{ "Protsessor":"Intel Core i5","RAM":"16 GB","SSD":"512 GB","Ekran":"15.6\" FHD" }],
 ["kompyuter","Noutbuklar","ASUS Vivobook 14 Ryzen 5","ASUS",6190000,0,6,"💻",300,{ "Protsessor":"AMD Ryzen 5","RAM":"16 GB","SSD":"512 GB","Ekran":"14\" FHD" }],
 ["kompyuter","Planshetlar","Planshet Tab 11\" 128 GB","Samsung",3490000,3990000,12,"📟",180,{ "Ekran":"11\"","Xotira":"128 GB","Batareya":"8000 mAh" }],
 ["kompyuter","Kompyuter aksessuarlari","Simsiz sichqoncha M-Silent","Logitech",149000,0,50,"🖱️",260,{ "Ulanish":"2.4 GHz","Batareya":"18 oy" }],
 ["elektronika","Televizorlar","Televizor 55\" 4K Smart","Artel",5490000,6290000,7,"📺",230,{ "Diagonal":"55\"","Ruxsat":"3840×2160","Smart TV":"Android TV" }],
 ["elektronika","Aqlli soatlar","Aqlli soat Watch Fit 3","Huawei",1290000,1490000,18,"⌚",340,{ "Ekran":"1.82\" AMOLED","Batareya":"10 kun","Suv o'tkazmaslik":"5 ATM" }],
 ["elektronika","Audio","Portativ Bluetooth kolonka","JBL",690000,790000,25,"🔊",15,{ "Quvvat":"20 W","Ishlash vaqti":"12 soat","Himoya":"IP67" }],
 ["uy-oshxona","Oshxona texnikasi","Blender-miks 1000 W","Tefal",459000,0,20,"🥤",35,{ "Quvvat":"1000 W","Hajmi":"1.5 l" }],
 ["uy-oshxona","Oshxona texnikasi","Havoda frityur 5 l","Philips",1390000,1690000,11,"🍟",25,{ "Hajmi":"5 l","Quvvat":"1700 W" }],
 ["uy-oshxona","Uy-ro'zg'or","Idishlar to'plami 12 dona","Luminarc",329000,0,30,"🍽️",190,{ "Material":"Chidamli shisha","Soni":"12 dona" }],
 ["uy-oshxona","Mebel","Ofis stuli ergonomik","Comfort",1190000,1490000,8,"🪑",210,{ "Material":"To'r va mato","Yuklama":"120 kg" }],
 ["kiyim","Erkaklar kiyimi","Erkaklar futbolkasi paxta (oq)","Basic",89000,119000,100,"👕",240,{ "Material":"100% paxta","O'lcham":"S–XXL" }],
 ["kiyim","Ayollar kiyimi","Ayollar ko'ylagi yozgi","Zara",349000,0,25,"👗",330,{ "Material":"Viskoza","O'lcham":"S–L" }],
 ["kiyim","Bolalar kiyimi","Bolalar kombinezoni","Lc Waikiki",259000,319000,30,"🧥",45,{ "Material":"Paxta","Yosh":"2–6" }],
 ["kiyim","Erkaklar kiyimi","Erkaklar jinsi klassik","Levi's",599000,749000,35,"👖",220,{ "Material":"Denim","O'lcham":"30–38" }],
 ["poyabzal","Krossovkalar","Krossovka Air Run","Nike",1190000,1390000,26,"👟",10,{ "Material":"To'r","Taglik":"Rezina" }],
 ["poyabzal","Krossovkalar","Krossovka Ultra Comfort","Adidas",1090000,0,19,"👟",200,{ "Material":"Tekstil","Taglik":"Boost" }],
 ["poyabzal","Klassik poyabzal","Erkaklar tufli charm","Ecco",1490000,0,10,"👞",25,{ "Material":"Tabiiy charm" }],
 ["gozallik","Parfyumeriya","Ayollar atiri 50 ml","Dior",1290000,0,12,"🧴",320,{ "Hajmi":"50 ml","Turi":"Eau de Parfum" }],
 ["gozallik","Teri parvarishi","Yuz kremi namlovchi 50 ml","Nivea",79000,0,80,"🧴",170,{ "Hajmi":"50 ml","Teri turi":"Hamma turlar" }],
 ["gozallik","Soch parvarishi","Soch fen 2200 W","Philips",449000,529000,24,"💇",300,{ "Quvvat":"2200 W","Rejimlar":"3" }],
 ["sport","Fitnes","Yoga gilami 6 mm","Reebok",169000,0,45,"🧘",150,{ "Qalinligi":"6 mm","Material":"TPE" }],
 ["sport","Fitnes","Gantellar to'plami 2×5 kg","Torneo",349000,399000,16,"🏋️",5,{ "Og'irligi":"2×5 kg" }],
 ["sport","Velosipedlar","Tog' velosipedi 26\"","Stels",2490000,2790000,5,"🚲",100,{ "G'ildirak":"26\"","Tezliklar":"21" }],
 ["bolalar","O'yinchoqlar","Konstruktor 500 detal","Lego",449000,0,22,"🧱",50,{ "Detallar":"500","Yosh":"6+" }],
 ["bolalar","Maktab buyumlari","Maktab ryukzagi ortopedik","Tiger",299000,359000,28,"🎒",280,{ "Hajmi":"18 l","Yosh":"7–12" }],
 ["bolalar","Bolalar aravachalari","Bolalar aravachasi 3 in 1","Chicco",3290000,0,4,"👶",350,{ "Turi":"3 in 1","Og'irligi":"11 kg" }],
 ["avto","Avtoaksessuarlar","Videoregistrator Full HD","70mai",590000,690000,17,"📹",205,{ "Ruxsat":"1080p","Ko'rish burchagi":"130°" }],
 ["avto","Moylar va suyuqliklar","Motor moyi 5W-30 4 l","Mobil",389000,0,40,"🛢️",30,{ "Hajmi":"4 l","Viskozlik":"5W-30" }],
 ["avto","Avtoaksessuarlar","Avto kompressor 12V","Berkut",259000,0,21,"🧰",0,{ "Quvvat":"12 V","Bosim":"10 bar" }],
];
const STORES = [
 ["Texno Dunyo","Elektronika va gadjetlar bo'yicha demo do'kon","998900000001","111111111",1],
 ["Moda Markazi","Kiyim va poyabzal bo'yicha demo do'kon","998900000002","222222222",1],
 ["Uy Bozori","Uy, bolalar va sport mahsulotlari (demo do'kon)","998900000003","333333333",0],
];
const owner = { elektronika:0, telefon:0, kompyuter:0, avto:0, kiyim:1, poyabzal:1, gozallik:1, "uy-oshxona":2, sport:2, bolalar:2 };
const out = [];
const pw = mode === "dev" ? await hash("Demo12345") : "disabled";
const now = new Date().toISOString().slice(0, 19).replace("T", " ");
let cid = 0; const catId = {}; const subId = {};
CATS.forEach(([s, uz, ru, en, ic, cm, subs], i) => { cid++; catId[s] = cid; out.push(`INSERT INTO categories(id,parent_id,slug,name_uz,name_ru,name_en,icon,commission_pct,sort) VALUES(${cid},NULL,${q(s)},${q(uz)},${q(ru)},${q(en)},${q(ic)},${cm},${i});`); subs.forEach((n, j) => { cid++; subId[s + "|" + n] = cid; out.push(`INSERT INTO categories(id,parent_id,slug,name_uz,commission_pct,sort) VALUES(${cid},${catId[s]},${q(slug(n))},${q(n)},${cm},${j});`); }); });
out.push(`INSERT INTO users(id,phone,name,password_hash,role,is_demo) VALUES(900,'998900000100','Demo Xaridor',${q(pw)},'customer',1);`);
STORES.forEach(([n, d, ph, tin, ver], i) => { const id = 901 + i; out.push(`INSERT INTO users(id,phone,name,password_hash,role,is_demo) VALUES(${id},${q(ph)},${q("Demo " + n)},${q(pw)},'seller',1);`, `INSERT INTO sellers(id,user_id,legal_name,tin,status,verified_at,is_demo) VALUES(${id},${id},${q("DEMO " + n + " MChJ")},${q(tin)},'approved',${ver ? q(now) : "NULL"},1);`, `INSERT INTO stores(id,seller_id,slug,name,description) VALUES(${id},${id},${q(slug(n))},${q(n)},${q(d)});`); });
const used = new Set(); let pid = 0;
for (const [cat, sub, title, brand, price, old, stock, em, hue, specs] of P) {
  pid++; let sl = slug(title); if (used.has(sl)) sl += "-" + pid; used.add(sl); const sid = 901 + owner[cat]; const rating = 0; const cnt = 0; const sold = 5 + (pid * 13) % 120; // ratings only from real verified reviews const sold = 5 + (pid * 13) % 120;
  out.push(`INSERT INTO products(id,store_id,category_id,slug,title,description,brand,specs,sku,price,old_price,cost_price,stock,warranty_months,status,rating_avg,rating_count,sold_count,search_text,is_demo) VALUES(${pid},${sid},${subId[cat + "|" + sub]},${q(sl)},${q(title)},${q("DEMO mahsulot: " + title + ". Sinov uchun yaratilgan, haqiqiy sotuvda emas.")},${q(brand)},${q(JSON.stringify(specs))},${q("DEMO-" + String(pid).padStart(4, "0"))},${price},${old || "NULL"},${Math.round(price * 0.78)},${stock},${["telefon", "kompyuter", "elektronika", "uy-oshxona"].includes(cat) ? 12 : "NULL"},'active',${rating},${cnt},${sold},${q(norm(title + " " + brand))},1);`);
  const photo = existsSync(new URL(`../public/img/p/${sl}.jpg`, import.meta.url)) ? `/img/p/${sl}.jpg` : `/img/ph/p${pid}.svg?h=${hue}&c=${cat}&t=${encodeURIComponent(brand)}`;
  out.push(`INSERT INTO product_images(product_id,url,sort) VALUES(${pid},${q(photo)},0);`);
}
out.push(`INSERT INTO banners(title,subtitle,link,color,image,sort) VALUES('Yangi mavsum chegirmalari','Elektronika va gadjetlarda 20% gacha tejang','/catalog/elektronika','#6D5CE7','/img/p/lenovo-ideapad-slim-3-15-i5-16-512.jpg',0),('Smartfonlar','Eng yaxshi narxlar va kafolat','/catalog/telefon','#3d1fd1','/img/p/samsung-galaxy-a55-5g-8-256-gb.jpg',1),('Kiyim va poyabzal','Yangi kolleksiya','/catalog/kiyim','#171923','/img/p/krossovka-air-run.jpg',2);`);
out.push(`INSERT INTO coupons(code,type,value,min_subtotal) VALUES('DEMO10','percent',10,100000);`);
console.log(out.join("\n"));
