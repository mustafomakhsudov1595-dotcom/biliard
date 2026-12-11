# Reklama videosini qayta yaratish

Video HTML + Playwright orqali kadrma-kadr chiziladi, keyin ffmpeg bilan mp4 qilinadi. Mp4 va skrinshotlar repoga qo'shilmagan (binar fayllar), ularni quyidagicha qayta yaratish mumkin.

```bash
cd impro-market/marketing/video
npm install                      # Manrope shriftini o'rnatadi
# 1) sayt ishlayotgan bo'lsin (lokal: wrangler dev, port 8787), keyin real ekranlarni oling:
NODE_PATH=$(npm root -g) node capture.js     # shots/ papkasiga
NODE_PATH=$(npm root -g) node capture2.js    # savat, checkout, sotuvchi formasi
# 2) kadrlarni chizing (1080x1920, 30 fps, 56 s = 1680 kadr, ~90 s):
NODE_PATH=$(npm root -g) node render.js
# 3) mp4:
ffmpeg -framerate 30 -i frames/f%05d.jpg -c:v libx264 -preset slow -crf 16 -pix_fmt yuv420p -movflags +faststart impro_market_reklama_silent.mp4
```

Ovoz qo'shish: `../mux.sh` va `../REKLAMA_REJA.md` ga qarang.

Eslatma: `capture.js` mahalliy test bazadagi (Test Do'kon va h.k.) akkauntlardan foydalanadi. Haqiqiy mahsulotlar kiritilgach, ekranlarni qayta oling va videodagi "namunaviy ma'lumotlar" yozuvini olib tashlashni o'ylab ko'ring.
