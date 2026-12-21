"""Devil's Fingers: measure where her mossy base sits in every frame of every clip, so the game can lock it in place.
The clips were filmed with a drifting camera (the crawl clip slides her ~270px sideways, the burrow clip ~130px, and her
base width wobbles by up to 25%). For each frame this finds the base (the widest solid blob along the bottom 40 rows),
and writes its centre (cx) and width (bw) in screen pixels at the clip's atlas scale to anchors.json.
Run from the repo root:  python3 tools/build_df_anchors.py"""
import json
import numpy as np
from PIL import Image
D = 'assets/characters/devilsfingers/'
data = json.load(open(D + 'atlas_data.json'))
GRAB = ('df_grab',)
NO_TK = ('df_acidtrip', 'df_death')   # acid glow brightens the trunk (unreliable); the death clip turns grey

def med(a, r=2):
    n = len(a); out = a.copy()
    for i in range(n): out[i] = float(np.median(a[max(0, i - r):i + r + 1]))
    return out

def interp_missing(v):
    idx = [i for i, x in enumerate(v) if x is not None]
    if not idx: return [0.0] * len(v)
    xs = np.arange(len(v))
    return list(np.interp(xs, idx, [v[i] for i in idx]))

out = {}
for name, d in data.items():
    im = np.array(Image.open(D + f'atlas/{name}.webp').convert('RGBA'))
    s = d['scale']; cx = []; bw = []
    for ax, ay, w, h, ox, oy in d['frames']:
        a = im[ay:ay + h, ax:ax + w, 3] > 128
        ys = np.where(a.any(1))[0]
        if not len(ys): cx.append(None); bw.append(None); continue
        bot = ys.max(); band = a[max(0, bot - 40):bot + 1].any(0)
        xs = np.where(band)[0]
        runs = []; st = xs[0]; pr = xs[0]
        for x in xs[1:]:
            if x - pr > 25: runs.append((st, pr)); st = x
            pr = x
        runs.append((st, pr))
        r = max(runs, key=lambda t: t[1] - t[0])
        width = r[1] - r[0]
        ok = 160 <= width * (0.5 / s) <= 420 and name not in GRAB   # too thin = underground; too wide = dust smeared along the floor
        cx.append(((r[0] + r[1]) / 2) * (0.5 / s) + ox * 0.5 if ok else None)
        bw.append(width * (0.5 / s) if ok else None)
    if name in GRAB: continue   # the grab clips have Olly in them and are cropped: they get re-rendered, not anchored
    cxi = interp_missing(cx); bwi = interp_missing(bw)
    out[name] = {'cx': [round(x, 1) for x in med(cxi, 3)], 'bw': [round(x, 1) for x in med(bwi, 3)]}
    # V11.54: 'tk' = size of her pale TRUNK per frame (square root of its pixel area, in the same screen px at rs=.5 as cx/bw). The trunk is a far better
    # size gauge than the base width (dirt trails and moss spreading fool the width): it doesn't change when the tentacles move. The game uses it to
    # scale every frame so the trunk is the same size in all clips. 0 = this frame can't be measured (underground, acid glow, grey stone): no correction.
    if name in NO_TK: out[name]['tk'] = [0.0] * len(cx); continue
    tk = []
    for ax, ay, w, h, ox, oy in d['frames']:
        t = im[ay:ay + h, ax:ax + w].astype(int)
        pale = (t[..., 3] > 200) & (t[..., 0] > 205) & (t[..., 1] > 120) & (t[..., 2] > 105) & (t[..., 1] - t[..., 2] < 70)
        tk.append(float(np.sqrt(pale.sum())) * (0.5 / s))
    tk = np.array(tk); mdn = np.median(tk[tk > 0]) if (tk > 0).any() else 0
    good = (tk > mdn * .85) & (tk < mdn * 1.15)
    sm = med([float(x) if g else mdn for x, g in zip(tk, good)], 2)
    out[name]['tk'] = [round(float(v), 1) if g else 0.0 for v, g in zip(sm, good)]
json.dump(out, open(D + 'anchors.json', 'w'), separators=(',', ':'))
for n, v in out.items():
    c = v['cx']; b = v['bw']
    print(n, 'cx', min(c), max(c), 'bw', min(b), max(b), 'bw first/last', b[0], b[-1])
