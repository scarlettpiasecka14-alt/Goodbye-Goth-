# Arabella's feet (2 Jan): no new art, only her own pictures.
#   boots.webp  = the boots from her flinch clip, drawn under the Star Blast clip (js/bosses/arabella.js), whose legs fade out above the soles
#   hurt sheets = the straight cut along the bottom of her dress becomes torn points
# Run once on the original sheets: python3 tools/fix_arabella_feet.py <folder with the original hurt sheets> assets/level3/arabella
import json, sys
import numpy as np
from scipy import ndimage
from PIL import Image
src, out = sys.argv[1], sys.argv[2]
d = json.load(open(f'{src}/atlas_data.json'))['hurt']
sheets = [np.asarray(Image.open(f"{src}/{s['file']}").convert('RGBA')).copy() for s in d['sheets']]

# ---- boots: two pictures side by side, 60 x 52 each, soles on the bottom edge, ankle in the middle
f = d['frames'][0]; a = sheets[f[0]][f[2]:f[2] + f[4], f[1]:f[1] + f[3]]
B = np.zeros((52, 120, 4), np.uint8)
for i, (x0, x1, mid, bottom) in enumerate([(127, 174, 150, 170), (171, 204, 189, 157)]):   # crop, ankle centre, sole (rows counted from 170 above the floor)
    top = a.shape[0] - 170 + bottom - 52
    cut = a[top:top + 52, x0:x1].astype(float)
    if i == 0: cut[:28, 169 - x0:] = 0                                                       # no slivers of the other boot
    else: cut[41:, :174 - x0] = 0
    for r in range(8): cut[r, :, 3] *= r / 8                                                # soft top edge, so it melts into the leg
    px = i * 60 + 30 - (mid - x0); B[:, px:px + x1 - x0] = cut.round().astype(np.uint8)
Image.fromarray(B).save(f'{out}/boots.webp', lossless=True)

# ---- the hem
rng = np.random.default_rng(5); K = np.cumsum(rng.integers(5, 12, 80)) - 300; D = np.where(np.arange(80) % 2, rng.integers(0, 4, 80), rng.integers(13, 27, 80))
def teeth(x): return np.interp(x, K, D)                                                     # how far up the cloth is torn away, x counted from her legs
for f in d['frames']:
    s, x, y, w, h = f[:5]; p = sheets[s][y:y + h, x:x + w]; al = p[..., 3].astype(float)
    n = (al > 60).sum(1); hem = max(range(h - 130, h - 60), key=lambda r: n[r] - n[r + 1])   # the row where the cloth stops dead
    legs = np.where(al[hem + 4] > 60)[0]; lo, hi = legs.min() - 1, legs.max() + 1
    for c in range(w):
        if lo <= c <= hi: continue
        t = hem + 1 - teeth(c - lo)
        rows = np.arange(h); al[:, c] *= np.where(rows > hem + 2, 1, np.clip(t - rows + .5, 0, 1))
    # the whip's tail hangs beside her and must not be torn: put back everything that is not joined to the dress at the hem
    p0 = p[..., 3].copy(); near = np.zeros(w, bool); near[max(0, lo - 48):hi + 78] = True
    al[:, ~near] = p0[:, ~near]; p[..., 3] = al.round().astype(np.uint8)
    lab, k = ndimage.label(p[..., 3] > 20); size = np.bincount(lab.ravel()); low = np.zeros_like(lab, bool); low[hem - 30:hem + 4] = True
    p[..., 3][low & (lab > 0) & (size[lab] < 120)] = 0                                       # crumbs of cloth left floating
for s, a in zip(d['sheets'], sheets): Image.fromarray(a).save(f"{out}/{s['file']}", quality=92, method=6, exact=False)
