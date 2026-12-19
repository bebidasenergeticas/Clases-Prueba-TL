#!/usr/bin/env bash
# Pipeline completo: voz → animación/render (Blender) → audio → MP4 final.
# Uso: ./render.sh            (final 1080p)
#      ./render.sh --preview  (vista previa 960x540, menos muestras)
set -euo pipefail
cd "$(dirname "$0")"
PREVIEW="${1:-}"
python3 audio/voice.py                                   # 1) voz provisional + lip-sync
python3 scenes/scene01_misterio.py $PREVIEW              # 2) construye, hornea y renderiza (Cycles)
python3 audio/mix.py                                     # 3) música + ambiente + foley + voz
if [ "$PREVIEW" = "--preview" ]; then
  IN=renders/frames_preview/f_%04d.png; OUT=renders/Kiara_Adventure_01_preview.mp4; CRF=23
else
  IN=renders/frames/f_%04d.png; OUT=renders/Kiara_Adventure_01.mp4; CRF=17
fi
ffmpeg -y -loglevel error -framerate 30 -start_number 0 -i "$IN" -i assets/soundtrack.wav \
  -c:v libx264 -profile:v high -pix_fmt yuv420p -crf $CRF -preset slow \
  -c:a aac -b:a 192k -ar 48000 -shortest -movflags +faststart "$OUT"
ffprobe -v error -show_entries format=duration:stream=codec_name,width,height,r_frame_rate,sample_rate -of compact "$OUT"
echo "OK → $OUT"
