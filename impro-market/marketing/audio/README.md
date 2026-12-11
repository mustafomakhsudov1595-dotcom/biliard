# Ovoz montaji (bitta uzluksiz ElevenLabs yozuvi uchun)

`build_audio.py` ElevenLabsdan olingan BITTA uzluksiz mp3 ni (`full.mp3`, shu papkaga qo'ying) 7 ta sahna bo'lagiga bo'ladi
(pauzalar o'rtasidan, `pauses.py` aniqlaydi), har birini videodagi mos kadrga joylaydi, ovozni qayta ishlaydi
(HPF 75 Hz, 220 Hz va 3.2 kHz EQ, yengil kompressor), numpy bilan fon (pad, arpedjio, baraban) va ovozli effektlar
sintez qiladi, ovoz ostida avtomatik pasaytiradi (ducking). Natija: `mix_track.raw`, `voice_track.raw` (f32le, 48 kHz stereo).

```bash
python3 pauses.py full.mp3 -36dB 0.15      # pauzalarni ko'rish
python3 build_audio.py                      # stemlarni yasash
ffmpeg -f f32le -ar 48000 -ac 2 -i mix_track.raw mix_track.wav
ffmpeg -i silent.mp4 -i mix_track.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -t 56 out.mp4
```

Fon musiqa va effektlar SINTEZ QILINGAN (vaqtinchalik sifat). Haqiqiy musiqa uchun `../REKLAMA_REJA.md` dagi musiqa promptidan foydalaning
va `bed_only` o'rniga o'z trekingizni qo'ying.

`build_audio.py` dagi `chunks` ro'yxati (audio boshi, audio oxiri, siljish) yuborilgan yozuvning pauzalariga moslangan; boshqa yozuv bo'lsa, `pauses.py` natijasi bo'yicha qayta moslang.
