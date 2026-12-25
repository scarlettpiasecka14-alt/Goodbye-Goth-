#!/bin/sh
# Evens a cutscene video's sound out to -14 LUFS (peaks held under -1.5 dBTP). The picture is copied untouched; only the audio is redone.
# Usage: tools/normalise-cutscene.sh path/to/cutscene.mp4      (the file is replaced in place; git keeps the old version)
set -e
f="$1"; T=-14
m=$(ffmpeg -nostats -hide_banner -i "$f" -vn -af loudnorm=I=$T:TP=-1.5:LRA=20:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
g() { echo "$m" | grep "\"$1\"" | sed 's/[^0-9.-]*\([-0-9.]*\).*/\1/'; }
tmp="${f%.mp4}.norm.mp4"
ffmpeg -y -loglevel error -i "$f" -c:v copy -af "loudnorm=I=$T:TP=-1.5:LRA=20:measured_I=$(g input_i):measured_TP=$(g input_tp):measured_LRA=$(g input_lra):measured_thresh=$(g input_thresh):offset=$(g target_offset):linear=true,aresample=48000" -c:a aac -b:a 192k "$tmp"
mv "$tmp" "$f"
