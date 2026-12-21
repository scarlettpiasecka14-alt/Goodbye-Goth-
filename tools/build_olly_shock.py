#!/usr/bin/env python3
"""Pack Scarlett's Olly electric-shock clip (already transparent 1440x1440 frames) into sharp webp strips.
Usage: build_olly_shock.py <frames_dir> <out_dir>
 frames_dir holds frame_0000.png ... ('frame_0016 2.png' style duplicates are preferred when present).
 shock (wired, Patricia's lightning stun): frames 6, 8-15  (frame 7 is a solid white burst blob, skipped - no white flashes)
 shockfall (packed, not wired yet): frames 16-23, 36-39 (clench -> crouch -> crawl -> flat on the floor)
Every frame in a clip shares one canvas: feet on the bottom edge, body centred (centroid of the lower 55% of the figure) so he doesn't slide."""
import sys, os, numpy as np
from PIL import Image
src, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
def load(i):
    for n in (f'frame_{i:04d} 2.png', f'frame_{i:04d}.png'):
        p = os.path.join(src, n)
        if os.path.exists(p): return Image.open(p).convert('RGBA')
    raise SystemExit(f'missing frame {i}')
def measure(im):
    a = np.array(im)[:, :, 3] > 40
    rows = np.where(a.sum(1) > 25)[0]            # rows with real body, not a stray spark
    feet = rows.max()
    top = rows.min()
    lo = a[int(top + (feet - top) * .45):feet + 1]
    cx = np.where(lo.any(0))[0]
    xs = np.nonzero(lo)[1]
    return feet, xs.mean()
def pack(name, ids):
    ims = [load(i) for i in ids]
    m = [measure(im) for im in ims]
    bb = [im.getbbox() for im in ims]
    left = max(cx - b[0] for (f, cx), b in zip(m, bb)); right = max(b[2] - cx for (f, cx), b in zip(m, bb))
    top = max(f - b[1] for (f, cx), b in zip(m, bb)); bot = max(b[3] - f for (f, cx), b in zip(m, bb))
    W, H = int(left + right) + 4, int(top + bot) + 4
    for k, (im, (f, cx)) in enumerate(zip(ims, m)):
        cv = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        cv.paste(im, (int(round(left + 2 - cx)), int(round(top + 2 - f))), im)
        cv.save(os.path.join(out, f'{name}-{k + 1:02d}.webp'), quality=92, method=6)
    print(name, len(ids), 'frames', W, 'x', H, 'feet at y', top + 2, 'body centre x', left + 2)
    return W, H, top + 2
pack('olly-shock', [6, 8, 9, 10, 11, 12, 13, 14, 15])
pack('olly-shockfall', list(range(16, 24)) + [36, 37, 38, 39])
