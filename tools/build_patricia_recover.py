#!/usr/bin/env python3
"""Pack Scarlett's three Vidu recovery clips for Patricia (1280x720, green screen) into atlases.
Usage: build_patricia_recover.py <lightning.mp4> <lunge.mp4> <half_health_kneel.mp4>   (needs ffmpeg)
Takes every 2nd frame (24 pictures), removes the green and the watermark corner, writes the three .webp files
and prints the three table lines for patricia.js. All three use one size (standing height = her walk pose);
each has its own sideways position, fitted to the pose it follows."""
import sys, json, subprocess, numpy as np
from PIL import Image
PACK = 0.66 * 1.18          # PAT_SCALE * PAT_SIZE_K: drawn 1:1 in the game, so never resampled there
SCALE, TY = 0.8, -576.4     # source units = clip pixel * SCALE + (TX, TY), measured from her feet
CLIPS = [('lrecover', -578.4), ('srecover', -576.0), ('srise', -545.0)]   # (atlas name, TX)
def frames(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(-1, 720, 1280, 3)
def key(rgb):
    a = rgb.astype(np.int32)
    spill = a[..., 1] - np.maximum(a[..., 0], a[..., 2])
    alpha = np.clip((55 - spill) * 255 // 40, 0, 255)      # solid green -> clear, soft edges and sparks -> part clear
    alpha[640:, 1080:] = 0                                 # Vidu watermark
    a[..., 1] = np.minimum(a[..., 1], np.maximum(a[..., 0], a[..., 2]))   # take the green tint off the edges
    return Image.fromarray(np.dstack([a, alpha]).astype(np.uint8), 'RGBA')
for (name, tx), path in zip(CLIPS, sys.argv[1:4]):
    ims = [key(f) for f in frames(path)[1::2]]
    boxes = [im.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox() for im in ims]
    x0, y0 = max(0, min(b[0] for b in boxes) - 2), max(0, min(b[1] for b in boxes) - 2)
    x1, y1 = max(b[2] for b in boxes) + 2, max(b[3] for b in boxes)
    k = SCALE * PACK
    w, h = round((x1 - x0) * k), round((y1 - y0) * k)
    COLS, PAD = 6, 2
    atlas = Image.new('RGBA', (COLS * (w + PAD), -(-len(ims) // COLS) * (h + PAD)))
    table = []
    for n, im in enumerate(ims):
        x, y = (n % COLS) * (w + PAD), (n // COLS) * (h + PAD)
        atlas.paste(im.crop((x0, y0, x1, y1)).resize((w, h), Image.LANCZOS), (x, y))
        table.append([x, y, w, h, round(x0 * SCALE + tx), round(y0 * SCALE + TY)])
    atlas.save(f'assets/characters/patricia/atlas/pat-{name}.webp', quality=92, method=6)
    print(f'PATRICIA_ATLAS_DATA.{name} = ' + json.dumps({'size': list(atlas.size), 'scale': round(PACK, 4), 'frames': table}, separators=(',', ':')) + ';')
