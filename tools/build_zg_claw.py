#!/usr/bin/env python3
"""Zombie Goth claw swipe (V11.65): rebuild zombie-claw-1..5.webp from Scarlett's clean 5-pose sheet (no black outline).
The sheet is already transparent; this script cleans the alpha (noise -> 0, solid -> 255), removes a bright fringe on the edge, splits the 5 poses,
scales them to match the old claw frames (same size on screen), pads a 12 px margin like the old files, then applies the same tone (x.82) and eye glow as
the rest of her art (tools/match_zg_tone.py, tools/glow_zg_eyes.py).  Prints the body-centre numbers for CLAW_BODY_ART_X in js/bosses/zombie-goth.js.
Usage: build_zg_claw.py <sheet.png> <out_dir>   (run once from the repo root)"""
import sys, subprocess, numpy as np
from PIL import Image
sheet, out = sys.argv[1], sys.argv[2]
a = np.array(Image.open(sheet).convert('RGBA')); al = a[..., 3].astype(int)
al = np.where(al < 12, 0, np.where(al > 235, 255, al))
lum = .3 * a[..., 0] + .59 * a[..., 1] + .11 * a[..., 2]
al = np.where((al < 230) & (lum > 190), 0, al)       # bright halo pixels on the edge
a[..., 3] = al
from scipy import ndimage as ndi
m = al > 60
lab, n = ndi.label(m); objs = ndi.find_objects(lab); sizes = ndi.sum(m, lab, range(1, n + 1))
big = sorted([i for i in range(n) if sizes[i] > 20000], key=lambda i: objs[i][1].start)   # the 5 poses are 5 separate shapes
assert len(big) == 5, len(big)
OLD_H = [437, 493, 458, 451, 428]                      # visible heights of the old claw frames (so the new ones come out the same size)
boxes = []; keeps = []
for i in big:
    sl = objs[i]; boxes.append((sl[1].start, sl[0].start, sl[1].stop, sl[0].stop))
    keeps.append(ndi.binary_dilation(lab == i + 1, iterations=4))   # her own pixels plus a soft 4px edge; the neighbouring pose is cut away
k = float(np.median([o / (b[3] - b[1]) for o, b in zip(OLD_H, boxes)]))
print('scale', round(k, 3))
files = []
for i, (x0, y0, x1, y1) in enumerate(boxes, 1):
    pose = a.copy(); pose[..., 3] = np.where(keeps[i - 1], pose[..., 3], 0)
    im = Image.fromarray(pose[y0:y1, x0:x1], 'RGBA').resize((round((x1 - x0) * k), round((y1 - y0) * k)), Image.LANCZOS)
    cv = Image.new('RGBA', (im.width + 25, im.height + 25), (0, 0, 0, 0)); cv.alpha_composite(im, (12, 12))
    p = f'{out}/zombie-claw-{i}.webp'; cv.save(p, 'WEBP', quality=95, method=4); files.append(p)
subprocess.check_call([sys.executable, 'tools/match_zg_tone.py', '.82'] + files)
subprocess.check_call([sys.executable, 'tools/glow_zg_eyes.py', 'claw'] + files)
for i, p in enumerate(files, 1):
    b = np.array(Image.open(p).convert('RGBA'))[..., 3].astype(float); H, W = b.shape
    ys, xs = np.where(b > 40); r0 = int(ys.min() + (ys.max() - ys.min()) * .45); sub = b[r0:ys.max() + 1]
    print(i, Image.open(p).size, 'body centre', round(float((sub.sum(0) * np.arange(W)).sum() / sub.sum()) - W / 2, 1))
