# Barber Book — Mini App dizayn shartnomasi ("Obsidian & Gold")

Maqsad: foydalanuvchi talabi — **"10 dan 10"**: ko'zni qamashtiradigan, premium, animatsiyali fon, professional ikonkalar
(emoji EMAS), har tomonlama ideal interfeys. Hozirgi eski dizayn 10 dan 2 deb baholangan. Ustiga-ustak **xarita aniq,
realistik, yo'llari bilan ko'rinishi shart** (foydalanuvchi telefonida plitkalar ko'rinmay qolgan).

Til: UI matnlari o'zbekcha (lotin). Kod izohlari o'zbekcha bo'lishi mumkin. Ilova faqat **qorong'i** mavzuda.

## 1. Estetik yo'nalish
- Qora-grafit sirt (`--bg:#07070b`), oltin urg'u (`--gold:#f6c453`→`--gold2:#ff9a1f` gradient `--grad`), shisha (glass) kartalar,
  yumshoq ichki yorug'lik, nozik 1px chegara (`--stroke`). Fonda harakatlanuvchi rangli "blob"lar + diagonal barber-pole chiziqlar +
  grain + vignette (`index.html` da `.bg`).
- Tipografiya: tizim shrifti (SF/Inter), og'ir sarlavhalar (800, tight letter-spacing), kichik UPPERCASE eyebrow'lar, raqamlar `tnum`.
- Ikonkalar: faqat `icon(name,size,cls)` (SVG, `js/icons.js`). To'ldirilgan variant: `icon('star-fill',16)`. **UI'da emoji
  ishlatilmasin** (foydalanuvchi kiritgan matn bundan mustasno). Yangi ikonka kerak bo'lsa — o'z modul faylingiz boshida
  `Object.assign(ICONS,{nom:'<path .../>'})` (24x24, stroke; boshqa modullarnikini bosib yozmang, nomga prefiks bering: `hm-`, `dt-`...).
- Reyting yulduzlari: `stars(r)` (gradient-clip) yoki `icon('star-fill')` oltin rangda.
- Harakat: sahifa kirishi (`.page`/`.page.push` avtomatik), ro'yxat elementlari `.rise` + `style="--i:N"` stagger (N≤8), tugma bosilganda
  scale/ripple (avtomatik), raqamlar `countUp(el,to)`, `.skeleton` yuklanishda, muvaffaqiyatda `confetti()` + `.check-anim`.
  Faqat `transform`/`opacity` animatsiya qiling; `prefers-reduced-motion` hurmat qilinadi (app.css da global).
- Fotosuratsiz holat ham chiroyli bo'lsin (gradient + bosh harf). Demo rasmlar testda sintetik portret bo'lib keladi.

## 2. Fayllar va egalik (har agent FAQAT o'z fayllarini tahrirlaydi)
| Egasi | Fayllar |
|---|---|
| A  Mijoz oqimi | `public/js/home.js`, `detail.js`, `booking.js` + `public/css/home.css`, `detail.css`, `booking.css` |
| B  Xarita (frontend) | `public/js/map.js` + `public/css/map.css` |
| C  Bronlar / Reyting / Profil | `public/js/bookings.js`, `top.js`, `profile.js` + `public/css/bookings.css`, `top.css`, `profile.css` |
| D  Barber paneli | `public/js/barber.js` + `public/css/barber.css` |
| E  Xarita (backend) | `src/index.js` (faqat `/api/roads`, `/api/tilecheck` va plitka marshruti), `test/overpass-stub.js` |
| Soya (tegmang) | `public/index.html`, `public/js/core.js`, `public/js/icons.js`, `public/js/main.js`, `public/css/app.css`, `schema.sql` |

`core.js`/`app.css`/`icons.js` da nuqson yoki yetishmayotgan narsa topsangiz — **tahrirlamang**, yakuniy hisobotda aniq yozing
(nima, nega, taklif qilingan kod). Modul CSS fayli app.css qoidalarini o'z ekraningiz doirasida bosib yozishi mumkin
(ekran ildiziga o'z klass bering, masalan `<div class="hm">`, selektorlar `.hm .chip{...}`).
Yangi CSS klasslarni prefiks bilan nomlang (`hm-`, `dt-`, `bk-`, `mp-`, `tp-`, `pf-`, `bb-`, `bs-`).

## 3. Umumiy API (core.js) — o'zgartirmang, ishlating
`$`, `esc`, `money`, `api(path,body?)`, `toast(msg,type?)` (`'err'` xato), `stars(r)`, `confetti()`, `haptic(t)`, `ph(b)`/`initial(b)`
(foto style / bosh harf), `dist(km)`, `app`, `S` (holat: `tab, loc, me, q, filter, stack, favs:Set, mapObj, pickStyle, seg, bseg`...),
`TABS`, `go(tab)`, `push(fn)`, `back()`, `setPage(html,nav?,mode?)` (nav berilsa — ichki sahifa, tabbar yo'q; ildiz `div.page`),
`navbar(title,rightHTML?)`, `foot()`, `render()`, `getLoc()`, `fav(id,el)`, `shareLink(id)`, `openLink(e,url)`, `shrink(file)`,
`countUp`, `skeleton(n,h)`, `segHTML(items,cur,fnName)`, `icon()`, `RU` (rus tarjimasi lug'ati), `LANG`, `DAYS/DAYL/MON/ST`.
Telegram: `tg` (WebApp yoki undefined), `tg.openLink`, `tg.openTelegramLink`, `BOT`.
**RU tarjima:** UI matni o'zgarsa (emoji olib tashlansa kalit o'zgaradi!) yangi/o'zgargan matnlarni o'z modulingiz boshida
`Object.assign(RU,{"Yaqin":"Рядом",...})` bilan qo'shing. Tarjima matn tugunining aniq (trim) mosligi bo'yicha ishlaydi,
shuning uchun ikonka bilan matnni alohida tugunga bo'ling: `${icon('pin',16)}<span>Yaqin</span>`.

## 4. Majburiy global funksiyalar (nomi va imzosi o'zgarmasin — boshqa modullar chaqiradi)
`Home()`, `loadList()`, `askLoc()`, `Detail(id)`, `Booking(b,ids)`, `ReschedP(k)`, `MapView()`, `initMini(id,b)`, `addTiles(map,style)`,
`pinIcon(b,sel)`, `Top()`, `Bookings(seg)`, `cancelB(id)`, `rate(id)`, `Profile()`, `FavP()`, `saveProf()`, `profSeg(cur)`, `openBotAI()`,
`BarberDash(seg)`, `promoSheet()`, `ShareP()`, `GalleryP()`, `OffP()`, `ManualP()`, `StatsP()`, `ReviewsP()`, `AnnounceP()`, `setSt(id,s)`,
`BarberForm(edit)`. Hozirgi kodni o'qing — barcha funksionallik (API chaqiruvlari, validatsiya, holatlar) **saqlansin**, faqat
ko'rinish/animatsiya/UX yaxshilansin. `index.html` da skriptlar tartibi: icons, core, home, detail, map, booking, bookings, top,
profile, barber, main. Modul yuklanishida faqat funksiya e'lon qiling (DOMga tegmang) — `main.js` oxirida `render()` chaqiradi.

## 5. Sifat darajasi (qabul mezonlari)
- Hamma bo'sh holat (empty), yuklanish (skeleton), xato holatlari — ikonka + sarlavha + izoh + (kerak bo'lsa) CTA tugma bilan.
- Teginish nishoni ≥44px; 320–430px kenglikda gorizontal skroll yo'q; uzun matn (uzun ism, rus tili) kesiladi/o'raladi, layout buzilmaydi.
- 4/8px grid, izchil radiuslar (`--r`, `--r-lg`, `--r-sm`), izchil bo'shliqlar. Kontrast: matn ≥4.5:1.
- Safe-area (`--sb`, `--st`) hurmat; pastki sticky tugma tabbar bilan to'qnashmasin (ichki sahifalarda tabbar yo'q).
- Har bir interaktiv elementda bosilgan holat (active), fokus (input) holati.
- Funksional regressiya yo'q: hamma tugma/oqim ishlaydi, konsolda `pageerror` yo'q.

## 6. Test (har agent o'zi yuritadi)
- Dev server **allaqachon ishlayapti**: `http://127.0.0.1:8787` (`wrangler dev --local`, `public/` jonli; D1 lokal, 5 ta demo barber).
  O'chirib/qayta ishga tushirmang. DB'ni buzuvchi buyruqlar (schema qayta qo'llash, DROP) ishlatmang; test ma'lumotini API orqali yarating.
- Vosita: `test/lib.js` — `const {open,api,initData}=require('./lib')`;
  `const {page,errors,close}=await open({tab:'home',user:{id:1001,first_name:'Ali'},viewport:{width:390,height:844}})`.
  Telegram WebApp stub, imzolangan initData, sintetik xarita plitkalari (`/tiles/**`) va sintetik portret rasmlar avtomatik.
  `api('/book',{...},user)` bilan test ma'lumoti yarating. Ilova ichida: `page.evaluate(()=>push(()=>Detail(1)))`, `go('map')` va h.k.
- Skript yozing: `test/<soha>-*.js` (masalan `test/home-shots.js`), skrinshotni `/tmp/shots/<soha>-*.png` ga saqlang va **Read** bilan
  ko'zingiz bilan ko'ring (390x844 @2x, 320x640 va 430x932 da ham). Skrinshotga qarab tuzating — kamida 2 marta iteratsiya qiling.
- Sandbox tashqi tarmoqqa chiqmaydi (CDN, workers.dev, plitka serverlari, Unsplash — hammasi bloklangan). Telegram haqiqiy emas.
- Brauzer: `require('playwright')` ishlaydi, `chromium.launch()` parametrsiz.
- Eski stil qoldiqlari (emoji, `--blue` ko'k, tekis oq/qora kartalar) qolmasin: `grep -nP "[\x{1F300}-\x{1FAFF}\x{2600}-\x{27BF}]"` o'z fayllaringizda
  faqat foydalanuvchi matni/tarjima lug'atida qolishi mumkin.

## 7. XARITA spetsifikatsiyasi (B va E uchun) — eng muhim talab
Muammo: foydalanuvchi telefonida (Telegram ichida) xarita foni umuman ko'rinmadi, faqat pinlar. Yechim — **ikki mustaqil qatlam**:

**1-qatlam (raster, realistik):** Leaflet 1.9.4 (vendored: `/vendor/leaflet.js|css`) + plitkalar **faqat o'z domenimiz orqali**:
`/tiles/{voyager|dark|osm|sat}/{z}/{x}/{y}` (Worker CARTO/OSM/Esri'dan oladi, keshlaydi). Foydalanuvchi tarmog'ida tashqi domenlarga
to'g'ridan-to'g'ri so'rov YUBORILMAYDI. Uslublar: `voyager` (asosiy, rang-barang, aniq yo'llar), `dark`, `sat` (Esri sun'iy yo'ldosh —
"realistik"), `osm`. Foydalanuvchi uslubni almashtira oladi (segment/chip, tanlov `localStorage` da, try/catch bilan).

**2-qatlam (vektor yo'llar, kafolatli zaxira):** raster plitkalar N soniya ichida yuklanmasa yoki ko'p xato bersa — avtomatik
**vektor xaritaga** o'tiladi: o'z serverimizdan `GET /api/roads?s=<jan>&w=<g'arb>&n=<shim>&e=<sharq>&z=<zoom>` (X-Init-Data bilan, `api()` orqali)
JSON olinadi va Leaflet **canvas** renderer bilan chiziladi (qorong'i asos, yo'l sinflari bo'yicha qalinlik/rang: magistral oltin-to'q sariq,
asosiy ko'chalar och, turar-joy ingichka; suv ko'k, park yashil). Xarita harakatlanganda/zoomda ko'rinayotgan bbox uchun qayta so'raladi
(debounce, keshlash, `AbortController`). Vektor rejimda ham pinlar, "men"-nuqta, kartochka bir xil ishlaydi.

**Roads API shartnomasi (E yozadi, B ishlatadi):**
```
GET /api/roads?s=41.28&w=69.24&n=41.33&e=69.32&z=14      (X-Init-Data kerak)
200 {"v":1,"bbox":[s,w,n,e],"roads":[{"c":"primary","n":"Amir Temur ko'chasi","p":[[lat,lng],...]}, ...],
     "water":[[[lat,lng],...], ...],           // yopiq poligonlar yoki daryo chiziqlari (ixtiyoriy)
     "parks":[[[lat,lng],...], ...]}           // poligonlar (ixtiyoriy)
c ∈ motorway|trunk|primary|secondary|tertiary|residential|service|path     (Overpass `highway=*` dan xaritalanadi)
```
Server: bbox maksimal ~0.12° tomon; hudud O'rta Osiyo (lat 34–48, lng 52–78) bilan cheklangan (ochiq proksi bo'lmasin); zoom bo'yicha sinflar
filtri (z≤12 faqat magistral/trunk/primary; 13–14 +secondary/tertiary; ≥15 +residential/service; ≥17 +path); koordinatalar 5 xona aniqlikda;
javob hajmi ~400KB dan oshmasin (nuqtalarni soddalashtiring/kesing); bbox'ni to'rga (grid) tekislab Cache API (`caches.default`) da 7 kun keshlang;
Overpass manzillari ketma-ket sinaladi (overpass-api.de → overpass.kumi.systems → lz4.overpass-api.de), `env.OVERPASS_URL` berilsa faqat shu
(lokal test stubi uchun), so'rov vaqt limiti ~8s, xatoda `502 {error}` qaytaradi (mijoz bunga chidamli). `User-Agent: BarberBook/1.0`.
`GET /api/tilecheck` (X-Init-Data kerak): har bir plitka provayderiga bitta kichik so'rov yuborib `{voyager:{ok,status,ms},dark:{...},osm:{...},sat:{...},overpass:{...}}`
qaytaradi — masofadan diagnostika uchun (xaritada plitka yo'q bo'lsa mijoz buni chaqirib sababni ko'rsatadi).

**Xarita UX (B):** to'liq ekran xarita; yuqorida shisha qidiruv/filtr paneli (chip'lar: Hammasi/Ochiq/TOP) va uslub almashtirgich (ikonka tugma → ochiluvchi
shisha panel: Ko'cha / Qorong'i / Sun'iy yo'ldosh); o'ng tomonda FAB'lar (joylashuv, ro'yxat); oltin gradient pinlar (foto + halqa, TOP — yorqin
oltin, yopiq — kulrang), tanlanganda kattalashish; "men" nuqtasi pulsatsiya va aniqlik doirasi; pastda shisha kartochka (foto, ism, reyting, masofa,
ochiq/yopiq, narx, "Yo'nalish" + "Bron qilish"); yaqin pinlar klasterlanishi (soddalashtirilgan, tashqi kutubxonasiz); yuklanish skeleti/shimmer;
plitka muvaffaqiyatsizligi haqida chiroyli, ikonkali yumshoq xabar (+ "Qayta urinish"). Mini xarita (`initMini`) detal sahifada: kichik, burchakdagi
"Yo'nalish" tugmasi, plitkasiz bo'lsa ham chiroyli (vektor zaxira yoki gradient-grid).

## 8. Hisobot formati (agentning yakuniy javobi — qisqa)
1) o'zgargan fayllar; 2) qo'shilgan global funksiya/ikonka/CSS klasslar; 3) `core.js/app.css/icons.js/index.html` uchun takliflar (aniq kod);
4) qolgan ma'lum kamchiliklar; 5) qaysi skrinshotlar tekshirildi.
