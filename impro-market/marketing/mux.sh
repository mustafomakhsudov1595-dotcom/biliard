#!/usr/bin/env bash
# Usage: bash mux.sh <silent.mp4> <out.mp4>
# Needs in the current folder: vo1.mp3 ... vo7.mp3 (ElevenLabs segments). Optional: music.mp3.
# Each voice segment is placed at its start time (ms) from the table in REKLAMA_REJA.md.
set -euo pipefail
IN="${1:-impro_market_reklama_silent.mp4}"
OUT="${2:-impro_market_reklama.mp4}"
START=(600 5000 12800 23200 31200 38300 50600)

args=(-i "$IN")
for i in 1 2 3 4 5 6 7; do args+=(-i "vo$i.mp3"); done
HAVE_MUSIC=0
if [ -f music.mp3 ]; then args+=(-i music.mp3); HAVE_MUSIC=1; fi

fc=""
for i in 1 2 3 4 5 6 7; do
  d=${START[$((i-1))]}
  fc+="[$i:a]aresample=48000,adelay=${d}|${d}[a$i];"
done
fc+="[a1][a2][a3][a4][a5][a6][a7]amix=inputs=7:normalize=0:dropout_transition=0[vo];"
if [ "$HAVE_MUSIC" = 1 ]; then
  # music: -14 dB, fades out over the last 3 s, ducked under the voice
  fc+="[8:a]aresample=48000,atrim=0:57,volume=0.22,afade=t=in:d=1.5,afade=t=out:st=54:d=3[m];"
  fc+="[vo]asplit=2[vk][vm];"
  fc+="[m][vk]sidechaincompress=threshold=0.03:ratio=6:attack=20:release=400[md];"
  fc+="[vm][md]amix=inputs=2:duration=longest:normalize=0[a]"
else
  fc+="[vo]anull[a]"
fi

ffmpeg -y -loglevel error "${args[@]}" -filter_complex "$fc" \
  -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 192k -ar 48000 -t 57 -movflags +faststart "$OUT"
echo "OK -> $OUT"
