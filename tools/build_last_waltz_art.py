# The Last Waltz (Level 4 curiosity): cuts Scarlett's two pictures into the separate layers js/engine/last-waltz.js animates.
# Nothing is redrawn. The only made-up pixels are two small patches that normally sit hidden: the pink stand under the ballet shoes, and the
# strip of lid behind the heart clasp.
# Run: python3 tools/build_last_waltz_art.py music-box-closed-open.png princess-figurine-4-views.png
import os, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
BOX, FIG = sys.argv[1:3]
OUT = 'assets/items/last-waltz/'; os.makedirs(OUT, exist_ok=True)
W, H, X0 = 900, 880, 817            # every box layer is this size; X0 = where it starts on the source picture, so the box is centred

def save(a, name, q=90): Image.fromarray(a.astype(np.uint8), 'RGBA').save(OUT + name + '.webp', quality=q, alpha_quality=100, method=4)
def pieces(path):                   # the separate objects in a picture, left to right, each on its own full-size layer
    a = np.array(Image.open(path).convert('RGBA')); lab, n = nd.label(a[..., 3] > 0)
    big = [i for i in range(1, n + 1) if (lab == i).sum() > 50000]
    big.sort(key=lambda i: np.where(lab == i)[1].min())
    res = []
    for i in big: b = a.copy(); b[lab != i] = 0; res.append(b)
    return res

# ---- the box ------------------------------------------------------------------------------------------
closed, opened = pieces(BOX)
op = opened[:H, X0:X0 + W].copy()
# The closed drawing is a hair different in size from the open one: this stretch and shift lines the two bodies up exactly (measured by matching the pictures).
sx, sy, dx, dy = .987, 1.008, -.4, -.3
Y, X = np.mgrid[0:H, 0:W]
pm = closed.astype(float); pm[..., :3] *= pm[..., 3:] / 255
cl = np.stack([nd.map_coordinates(pm[..., c], [(Y - 700) * sy + 700 + dy, (X - 453) * sx + 418 + dx], order=1) for c in range(4)], -1)
cl[..., :3] /= np.maximum(cl[..., 3:], 1) / 255; cl = cl.clip(0, 255)

KEY_X = 779                         # everything right of this is the winding key
key = op.copy(); key[:, :KEY_X] = 0
nokey = lambda a: np.where((X >= KEY_X)[..., None], 0, a)
HINGE = 443                         # the bottom of the open lid
lid_in = nokey(op); lid_in[HINGE:] = 0
body = nokey(op); body[:HINGE - 2] = 0
# the closed lid: everything above the dark seam under its rim
seam_guess = lambda x: np.interp(abs(x - 453), [0, 60, 150, 220, 280, 310, 330], [591, 591, 588, 580, 567, 553, 545])
lum = nd.gaussian_filter1d(cl[..., :3].mean(-1), 1.5, axis=1); seam = np.zeros(W)
for x in range(W):
    g = int(seam_guess(x)); r = lum[g - 7:g + 8, x] + .25 * np.abs(np.arange(-7, 8)); seam[x] = g - 7 + r.argmin()
seam[453:453 + 400] = seam[453:53:-1]            # the left half traces cleanly, and the box is symmetrical
seam = nd.gaussian_filter1d(nd.median_filter(seam, 31), 4)
seam[340:567] = np.interp(np.arange(340, 567), [340, 567], [seam[339], seam[567]])   # straight across behind the clasp
lid_out = nokey(cl); lid_out[..., 3] *= (seam[None] + 1.5 - Y).clip(0, 1)
# the clasp (heart) belongs to the body: patch the lid's rim behind it with the rim just to its left and right
for y in range(534, 600):
    hw = int(np.interp(y, [534, 540, 548, 556, 566, 578], [7, 13, 24, 40, 52, 62])); l, r = 453 - hw, 453 + hw
    for x in range(l, r):
        u = (x - l) / (r - l); u = u * u * (3 - 2 * u); a, b = lid_out[y, l - 1 - (x - l) // 2], lid_out[y, r + (r - x) // 2]
        lid_out[y, x, :3] = a[:3] * (1 - u) + b[:3] * u; lid_out[y, x, 3] = max(a[3], b[3])
save(np.where((X >= KEY_X)[..., None], 0, cl), 'box-closed'); save(body, 'box-body'); save(lid_in, 'lid-inside'); save(lid_out, 'lid-outside'); save(key, 'key')
Image.fromarray(cl.astype(np.uint8), 'RGBA').crop((75, 300, 885, 880)).save(OUT + 'music-box.webp', quality=90, method=4)   # map icon + journal picture
xs = np.where(body[600, :, 3] > 128)[0]; print('body', xs.min(), xs.max(), 'key', np.where(key[..., 3] > 128)[1].min(), 'key y', np.where(key[..., 3] > 128)[0].min(), np.where(key[..., 3] > 128)[0].max())
print('lid edge left/centre/right', seam[130], seam[453], seam[770])

# ---- the princess: four views without the stand, and the stand on its own ---------------------------------
views = pieces(FIG)
CUT = 793                           # above this it is all her; below it only the shoe tips are
PIVOT = [232, 580, 974, 1360]
TIPS = [[(203, 780), (205, 800), (210, 806), (221, 807), (225, 812), (244, 812), (248, 805), (252, 780)], [(565, 780), (567, 800), (572, 810), (577, 812), (588, 811), (592, 802), (597, 780)],
        [(956, 780), (959, 797), (964, 808), (970, 812), (981, 811), (986, 803), (993, 780)], [(1340, 780), (1345, 798), (1350, 810), (1356, 812), (1366, 811), (1371, 803), (1374, 780)]]
CW, CH, CY = 500, 760, 54
sheet = Image.new('RGBA', (CW * 4, CH))
def tipmask(t, shape, grow=0):
    m = Image.new('L', (shape[1] * 4, shape[0] * 4)); ImageDraw.Draw(m).polygon([(x * 4 + 2, y * 4 + 2) for x, y in t], fill=255)
    a = np.array(m.resize((shape[1], shape[0]), Image.BOX))
    return nd.grey_dilation(a, size=(grow, grow)) if grow else a
for i, v in enumerate(views):
    m = tipmask(TIPS[i], v.shape[:2]); d = v.copy(); d[CUT:, :, 3] = np.minimum(d[CUT:, :, 3], m[CUT:])
    sheet.paste(Image.fromarray(d).crop((PIVOT[i] - CW // 2, CY, PIVOT[i] + CW // 2, CY + CH)), (CW * i, 0))
sheet.save(OUT + 'princess-views.webp', quality=92, alpha_quality=100, method=4)
st = views[1].astype(float); hole = tipmask(TIPS[1], st.shape[:2], 7) > 0      # the right-facing view hides least of the stand
st[:CUT - 1] = 0
for y in range(CUT - 1, 818):
    c = np.where(hole[y])[0]
    if len(c):
        l, r = c.min() - 1, c.max() + 1
        for x in range(l + 1, r): u = (x - l) / (r - l); st[y, x] = st[y, l] * (1 - u) + st[y, r] * u
stand = st[785:960, 580 - 150:580 + 150]; save(stand, 'stand')
print('stand rows', np.where(stand[..., 3].max(1) > 128)[0][[0, -1]])
