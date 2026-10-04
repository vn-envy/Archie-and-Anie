#!/bin/bash
# reel-encode.sh <episodeDir>: frames + mix → reel.mp4 (H.264 1080×1920 30 fps, AAC), loudness-normalised for X.
set -e;d=$1
python3 "$(dirname "$0")/reel-mix.py" "$d" /tmp/claude-0/-home-user-Archie-and-Anie/637e614a-5bfe-5856-b671-758feab3ad7c/scratchpad/sfx
I=$(ffmpeg -hide_banner -nostats -i "$d/mix.wav" -af ebur128 -f null - 2>&1 | awk '/^ +I:/{v=$2} END{print v}')
G=$(python3 -c "print(round(-15-($I),2))")
ffmpeg -y -hide_banner -loglevel error -framerate 30 -i "$d/frames/%05d.jpg" -i "$d/mix.wav" -af "volume=${G}dB,alimiter=limit=0.85:level=false" \
 -c:v libx264 -preset slow -crf 17 -pix_fmt yuv420p -profile:v high -movflags +faststart -c:a aac -b:a 192k -ar 48000 -shortest "$d/reel.mp4"
ffmpeg -hide_banner -i "$d/reel.mp4" 2>&1 | grep -E "Duration"; ffmpeg -hide_banner -nostats -i "$d/reel.mp4" -af ebur128=peak=true -f null - 2>&1 | grep -E "^\s+I:|Peak:"
