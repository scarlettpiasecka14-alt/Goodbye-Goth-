#!/usr/bin/env python3
"""Pack Scarlett's Vidu "shock back to combat stance" clip (1280x720, green screen) into webp frames.
Usage: build_olly_recover.py <frames_dir> <out_dir>    (frames_dir: ffmpeg -i clip.mp4 f%03d.png)
Skips the glowing first frames (no flashes) and the watermark corner. One shared canvas for every frame, so he stays on the spot."""
import sys, os, numpy as np
from PIL import Image
src, out = sys.argv[1], sys.argv[2]
PICK = [6, 9, 11, 13, 18, 28, 29, 30, 31, 33]   # clip frame numbers, counting from 0
def key(i):
    a = np.array(Image.open(os.path.join(src, f'f{i + 1:03d}.png')).convert('RGB')).astype(np.int32)[:, :950]   # x>950 is the watermark
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    spill = g - np.maximum(r, b)
    alpha = np.clip((45 - spill) * 255 // 30, 0, 255)          # green (and the darker green floor shadow) -> transparent
    g = np.where(alpha < 255, np.minimum(g, np.maximum(r, b)), np.minimum(g, np.maximum(r, b) + 8))
    return Image.fromarray(np.dstack([r, g, b, alpha]).astype(np.uint8), 'RGBA')
ims = [key(i) for i in PICK]
boxes = [im.getchannel('A').point(lambda v: 255 if v > 128 else 0).getbbox() for im in ims]
x0, y0 = min(b[0] for b in boxes) - 4, min(b[1] for b in boxes) - 4
x1, y1 = max(b[2] for b in boxes) + 4, max(b[3] for b in boxes)
os.makedirs(out, exist_ok=True)
for k, im in enumerate(ims):
    im.crop((x0, y0, x1, y1)).save(os.path.join(out, f'olly-recover-{k + 1:02d}.webp'), quality=92, method=6)
def stance(a):   # (height, horizontal centre of the legs) of a picture's figure
    m = np.array(a)[..., 3] > 128
    ys = np.where(m.sum(1) > 8)[0]; top, feet = ys.min(), ys.max()
    return feet - top, np.nonzero(m[int(top + (feet - top) * .6):feet + 1])[1].mean()
h, cx = stance(ims[-1].crop((x0, y0, x1, y1)))
idle = Image.open('assets/characters/olly.webp').convert('RGBA')
ih, icx = stance(idle)
ik = 300 / idle.height
k = ih * ik / h
print('canvas', x1 - x0, y1 - y0, 'kScale', round(k, 4), 'shiftX', round((icx - idle.width / 2) * ik - (cx - (x1 - x0) / 2) * k, 1),
      'feetNudge', round(-(idle.height - idle.getbbox()[3]) * ik, 1))
