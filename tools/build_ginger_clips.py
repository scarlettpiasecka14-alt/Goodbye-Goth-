# Ginger's Vidu clips -> frame sheets, with Vidu's broken hammers swapped for ONE clean hammer head, the same size in every move (Scarlett, 31 Dec).
# The clean head is Vidu's own best drawing of it (slam clip, frame 43). Her hands and the handle stay as they are wherever they were good.
# Run: python3 tools/build_ginger_clips.py hurt,heavy,swing,slam,tea,throw,rally,kiss,half,hammer clips_dir assets/characters/ginger      (clips_dir/<name>/f001.png ...: ffmpeg -i clip.mp4 <name>/f%03d.png)
import sys, os, json, cv2, numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
from multiprocessing import Pool
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build_ginger_art as B
P, CW, CH = 240, 1700, 1100                  # room round the 1280 x 720 picture, so a hammer Vidu cropped can be whole again
HEAD = .78                                   # clean head compared with the slam clip's (there it was a third too big)
BODY = dict(swing=652, slam=640, tea=655, throw=653, kiss=639, half=626, hurt=650, heavy=652)      # hair to sole in each clip, px
base = ''
def keyed(n, i):
    a = B.key(f'{base}/{n}/f{i:03d}.png'); c = np.zeros((CH, CW, 4), np.uint8); c[P:P + 720, P:P + 1280] = a; return c
def poly(pts):
    m = Image.new('L', (CW, CH), 0); ImageDraw.Draw(m).polygon([(x + P, y + P) for x, y in pts], fill=255); return np.asarray(m) > 0
def erase(c, m): c[..., 3] = np.where(ndi.gaussian_filter(m.astype(np.float32), .7) > .5, 0, c[..., 3])
def biggest(c):
    lab, n = ndi.label(c[..., 3] > 40)
    if n > 1: s = ndi.sum(c[..., 3] > 40, lab, range(1, n + 1)); c[~ndi.binary_dilation(lab == 1 + int(np.argmax(s)), iterations=3), 3] = 0
def over(under, top):
    a, b = B.premul(under), B.premul(top); o = b + a * (1 - b[..., 3:] / 255); return B.rgba(o)
_head = None
SIDE, TOPJ, FOOT, LEAN = (747, 548), (753, 478), (743, 648), 4.8     # on the clean head: middle of its handle side, where the slam handle goes in, its bottom left corner, how far it leans
def head():
    global _head
    if _head is None:
        c = keyed('slam', 43); m = poly([(764, 432), (770, 424), (828, 420), (842, 405), (852, 405), (866, 428), (905, 436), (922, 446), (928, 490), (950, 508), (950, 518), (934, 534), (942, 556), (926, 572), (942, 598), (924, 612), (909, 640), (899, 666), (880, 671), (840, 668), (780, 657), (742, 648), (737, 620), (742, 585), (747, 530), (751, 478), (752, 458)])
        c[~m, 3] = 0; _head = c
    return _head
def put_head(at, ang, anchor=SIDE, k=HEAD, flip=False):      # ang = the way the handle points, 0 = right
    h = head(); a = np.radians(ang - LEAN if not flip else ang + LEAN + 180); f = -1 if flip else 1; co, si = np.cos(a) * k, np.sin(a) * k
    M = np.array([[co * f, -si], [si * f, co]]); q = np.array([anchor[0] + P, anchor[1] + P]); t = np.array([at[0] + P, at[1] + P]) - M @ q
    return B.rgba(cv2.warpAffine(B.premul(h), np.float32(np.column_stack([M, t])), (CW, CH), flags=cv2.INTER_AREA).clip(0, 255)), M, t
def bar(p, q, w=20, bands=True):
    S = 3; im = Image.new('RGBA', (CW * S, CH * S), (0, 0, 0, 0)); d = ImageDraw.Draw(im); p, q = np.array(p, float) + P, np.array(q, float) + P; u = q - p; L = np.hypot(*u); u = u / max(L, 1); n = np.array([-u[1], u[0]])
    def strip(a, b, w0, col, off=0): d.polygon([tuple((p + u * s + n * (off + e * w0 / 2)) * S) for s, e in ((a, -1), (b, -1), (b, 1), (a, 1))], fill=col)
    strip(0, L, w, (22, 10, 20, 255)); strip(0, L, w - 4, (46, 36, 48, 255)); strip(0, L, 3, (92, 78, 96, 255), -w * .2)
    if bands:
        s = 14
        while s < L - 6: strip(s, min(L, s + 13), w - 4, (226, 52, 132, 255)); strip(s, min(L, s + 13), 3, (255, 128, 184, 255), -w * .2); s += 34
    return np.asarray(im.resize((CW, CH), Image.LANCZOS))
def along(t): return lambda i: np.array([np.interp(i, [r[0] for r in t], [r[1][k] for r in t]) for k in range(len(t[0][1]))])
box = lambda x0, y0, x1, y1: [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
# ---- swing: only while the hammer is out in front (frames 20 to 31) did Vidu lose it. frame: (where the head sits on the handle, which way the handle points, what to rub out)
SWING = {20: ((640, 66), -109, [box(490, -9, 760, 46), box(566, -9, 760, 74)]), 21: ((738, 104), -64, [box(640, -9, 960, 100), box(690, 60, 722, 105), box(765, -9, 960, 140), box(692, 300, 750, 380)]),
         22: ((794, 150), -39, [box(764, 100, 1000, 270), box(764, -9, 1000, 140), box(650, 296, 740, 385)]), 23: ((806, 186), -22, [box(797, 40, 1000, 270), box(657, 320, 720, 375)]),
         24: ((812, 190), -17, [box(806, 40, 1000, 280)]), 25: ((812, 190), -17, [box(806, 40, 1000, 280)]), 26: ((812, 190), -17, [box(806, 40, 1000, 280)]), 27: ((802, 180), -26, [box(792, 20, 1000, 280)]),
         28: ((794, 148), -38, [box(764, -9, 1000, 128), box(790, -9, 1000, 260)]), 29: ((760, 112), -54, [box(712, -9, 960, 104), box(764, -9, 960, 220)]), 30: ((707, 100), -76, [box(630, -9, 900, 96), box(716, 60, 900, 170)]), 31: ((652, 72), -97, [box(560, -9, 800, 74), box(664, -9, 800, 125)])}
def swing(i):
    c = keyed('swing', i)
    if i in SWING:
        at, ang, rub = SWING[i]
        for r in rub: erase(c, poly(r))
        biggest(c); a = np.radians(ang); back = (at[0] - (62 if i in (22, 29) else 30) * np.cos(a), at[1] - (62 if i in (22, 29) else 30) * np.sin(a))
        c = over(over(bar(back, at, 19, False), c), put_head(at, ang)[0])
    return c
# ---- slam. The second, extra hammer behind her hair on the way up:
G12 = [(378, -9), (540, -9), (538, 57), (510, 60), (498, 50), (486, 60), (474, 68), (470, 85), (456, 90), (448, 108), (452, 131), (432, 139), (412, 112), (400, 82), (394, 60), (385, 48), (372, 46)]
G13 = [(345, -9), (530, -9), (525, 55), (505, 60), (498, 50), (486, 60), (474, 68), (470, 85), (456, 88), (446, 105), (447, 129), (427, 137), (406, 120), (394, 88), (384, 66), (380, 61), (350, 62)]
G16 = [(340, -9), (520, -9), (505, 45), (503, 56), (497, 50), (485, 62), (474, 68), (470, 82), (455, 88), (446, 100), (445, 124), (424, 134), (401, 126), (388, 100), (377, 84), (366, 77), (352, 76)]
GHOST = along([(j, np.ravel(g)) for j, g in ((12, G12), (13, G13), (16, G16), (19, G16))])
_track = {}
def track(i):                                # where the big hammer is in this frame, found by its heart: the clean head turned and moved to match
    if i in _track: return _track[i]
    h = B.premul(head())[..., :3].astype(np.float32); f = B.premul(keyed('slam', i))[..., :3].astype(np.float32); best = (-9,); c0 = np.array([805 + P, 553 + P])
    for ang in np.arange(-26, 9, 1.):
        M = cv2.getRotationMatrix2D((float(c0[0]), float(c0[1])), -ang, 1); t = cv2.warpAffine(h, M, (CW, CH))[c0[1] - 62:c0[1] + 62, c0[0] - 62:c0[0] + 62]
        r = cv2.matchTemplate(f[P + 180:P + 700, P + 640:P + 1040], t, cv2.TM_CCOEFF_NORMED); _, v, _, at = cv2.minMaxLoc(r)
        if v > best[0]: best = (v, ang, at[0] + 62 + 640, at[1] + 62 + 180)
    _track[i] = best; return best
def hand_end(c, jx, jy):                     # the last bit of her fingers before the handle
    r, g, b, a = [c[..., k].astype(int) for k in range(4)]; skin = (a > 200) & (r > 150) & (r - b > 35) & (g > b - 12) & (g > 75) & (r - g < 105)
    skin[:, :P + 560] = False; skin[:P + int(jy) - 120] = False; skin[P + int(jy) + 14:] = False; skin[:, P + int(jx) - 14:] = False
    skin = ndi.binary_opening(skin, iterations=2); yy, xx = np.where(skin); return (xx.max() - P + 1, float(np.median(yy[xx > xx.max() - 8])) - P) if len(xx) else None
def slam(i):
    c = keyed('slam', i)
    if i < 20:
        q = [tuple(p) for p in GHOST(i).reshape(-1, 2)]; erase(c, poly(q)); hand = along([(12, (598, 78)), (13, (592, 74)), (16, (570, 68)), (19, (570, 68))])(i)
        c = over(bar(along([(12, (420, 108)), (13, (412, 112)), (16, (402, 124)), (19, (402, 124))])(i), hand, 20, False), c)
        if i > 12:                           # the end of the handle went off the top of Vidu's picture: borrowed from frame 12
            e = keyed('slam', 12); e[~poly(box(676, -9, 760, 60))] = 0; dx, dy = along([(13, (-13, -10)), (14, (-19, -14)), (16, (-26, -19)), (19, (-24, -18))])(i); c = over(np.roll(e, (int(round(dy)), int(round(dx))), (0, 1)), c)
        return c
    if i in (22, 23, 24):
        at, ang, rub = {22: ((694, 100), -128, [box(480, -9, 860, 58), box(618, -9, 860, 98)]), 23: ((779, 184), -78, [box(715, -9, 1000, 176), box(790, -9, 1000, 230)]), 24: ((838, 362), -24, [box(826, 220, 1100, 520)])}[i]
        for r in rub: erase(c, poly(r))
        biggest(c); a = np.radians(ang); return over(over(bar((at[0] - 26 * np.cos(a), at[1] - 26 * np.sin(a)), at, 19, False), c), put_head(at, ang)[0])
    if i >= 69: at, ang, rub = (806, 238), -46, [[(768, 100), (1040, 80), (1040, 340), (860, 340), (806, 256), (790, 236), (766, 216)]]; [erase(c, poly(r)) for r in rub]; biggest(c); return over(over(bar((778, 268), at, 19, False), c), put_head(at, ang)[0])
    v, ang, hx, hy = track(i); big, M, t = put_head((hx, hy), ang + LEAN, (805, 553), 1)          # Vidu's hammer
    old = lambda p: M @ np.array([p[0] + P, p[1] + P]) + t - P; J, F = old(TOPJ), old(FOOT); H = (704, 442) if i == 39 else hand_end(c, *J)
    u = np.array([J[0] - H[0], J[1] - H[1]]); n = np.array([-u[1], u[0]]) / np.hypot(*u) * (30 if i > 64 else 20)
    m = ndi.binary_dilation(big[..., 3] > 30, iterations=9) | poly([(H[0] + 3 + n[0], H[1] + n[1]), (H[0] + 3 - n[0], H[1] - n[1]), (J[0] + 5 - n[0], J[1] - n[1]), (J[0] + 5 + n[0], J[1] + n[1])]) | poly(box(int(F[0]) + 4, 585, 1100, 715))
    boot = np.zeros_like(m); boot[P + 500:, :P + 737] = True; q = c[..., :3].astype(int); boot &= ~((q.max(2) > 62) & (q.max(2) - q.min(2) < 45) & (np.arange(CW) > P + 700)); keep = c[..., 3] * (boot & ~(big[..., 3] > 200)); erase(c, m); c[..., 3] = np.maximum(c[..., 3], keep); biggest(c)
    w = float(np.clip((i - 63) / 4, 0, 1)); M2 = lambda anchor, at: put_head(at, ang + LEAN, anchor)      # on the floor it stands on its old corner; once she lifts it, it hangs from the handle
    _, m1, t1 = M2(FOOT, F); _, m2, t2 = M2(TOPJ, J); at = (m1 @ (np.array(TOPJ) + P) + t1 - P) * (1 - w) + J * w; new, _, _ = M2(TOPJ, at); d = at - np.array(H); d /= np.hypot(*d)
    return over(over(bar(np.array(H) - d * 16, at + d * 4, 20), c), new)
TEA = [(0, -9), (464, -9), (464, 150), (453, 188), (462, 205), (469, 216), (450, 229), (394, 213), (392, 245), (436, 254), (431, 263), (450, 289), (426, 297), (421, 320), (409, 337), (394, 345), (392, 440), (0, 440)]
def tea(i): c = keyed('tea', i); erase(c, poly(TEA)); biggest(c); return over(c, put_head((394, 229), 193, flip=True)[0])
def throw(i):
    c = keyed('throw', i)
    if i == 20: erase(c, poly(box(938, -9, 1300, 400)))
    if i == 21: erase(c, poly(box(918, -9, 1300, 400)))
    if i > 15: biggest(c)
    return c
def kiss(i):                                 # Vidu's little white puff goes: the game's own heart leaves her lips
    c = keyed('kiss', i)
    if 24 <= i <= 42:
        r, g, b = [c[..., k].astype(int) for k in range(3)]; z = np.zeros((CH, CW), bool); z[P + 105:P + 155, P + 655:P + 760] = True; m = z & (g > 150) & (r > 185); m = ndi.binary_dilation(ndi.binary_opening(m), iterations=3); c[m & z, 3] = 0; biggest(c)
    return c
# ---- hurt (her small reaction, for light hits): Vidu put the hammer on her other shoulder, so it moves back to the usual one
HP = np.array([(404, 62), (412, 78), (424, 92), (428, 110), (436, 130), (446, 152), (446, 168), (456, 179), (520, 186), (580, 180), (640, -9), (404, -9)], float)
HD = along([(12, (28, 6)), (13, (20, 4)), (14, (13, 2)), (16, (4, 0)), (34, (0, 0)), (38, (6, 0)), (42, (26, 6)), (46, (50, 9))])
def hurt(i):
    c = keyed('hurt', i); d = HD(i); erase(c, poly([tuple(p) for p in HP + d])); biggest(c); at = np.array((297, 112)) + d
    return over(over(bar(np.array((462, 184)) + d, at, 20, False), put_head(at + (4, 6), 207, flip=True)[0]), c)
def half(i): return keyed('half', i)
#          the frames each sheet uses, in order. slam borrows the swing's clean start and end; 'rally' is her with empty hands, reaching for the hammer
USE = dict(swing=[('swing', i) for i in [*range(4, 19), *range(20, 32), 36, 37, 38, 39, 41, 43]],
           slam=[('swing', i) for i in range(4, 14, 2)] + [('slam', i) for i in [12, 13, 14, 15, 16, 17, 22, 23, 24, *range(25, 68), 69]] + [('swing', i) for i in (29, 30, 31, 36, 37, 39, 41)],
           tea=[('tea', i) for i in range(5, 93, 2)], throw=[('throw', i) for i in range(1, 16)], rally=[('throw', i) for i in [*range(20, 28), 29, 31, 34, 37, 40, 43]], kiss=[('kiss', i) for i in range(5, 50, 2)], hurt=[('hurt', i) for i in (12, 13, 14, 15, 16, 18, 20, 24, 30, 36, 38, 40, 42, 44)], half=[('half', i) for i in [*range(1, 38, 2), *range(38, 88), *range(88, 121, 2)]],
           heavy=[('heavy', i) for i in (3, 5, 6, 7, 8, 9, 10, 12, 14, 17, 20, 23, 26, 28, 30, 31, 32, 33, 34, 35, 36, 37, 39, 42, 46, 50, 54, 56, 58, 60)])
FN = dict(swing=swing, slam=slam, tea=tea, throw=throw, kiss=kiss, half=half, hurt=hurt, heavy=lambda i: keyed('heavy', i))
def anchor(n):                               # the middle of her boots and the floor, from the clip's first frame
    a = keyed(n, 1)[..., 3] > 128; ys = np.where(a.any(1))[0]; y = ys.max(); xs = np.where(a[y - 40:y + 1].any(0))[0]; return (xs.min() + xs.max()) / 2, y - 3
def one(job): (n, i), (ax, ay) = job; return B.place(FN[n](i), B.SCALE * B.BODY / BODY[n], ax, ay)
def hammer(out):                             # the hammer on its own, for when it is in the air: same head, same handle. Handle along the x axis, head at the right
    k = B.SCALE * B.BODY / BODY['slam']; S = 4; cap = Image.new('RGBA', (CW, CH), (0, 0, 0, 0)); d = ImageDraw.Draw(big := Image.new('RGBA', (60 * S, 60 * S), (0, 0, 0, 0)))
    for r, col in ((19, (22, 10, 20, 255)), (17, (236, 92, 160, 255)), (12, (46, 30, 44, 255))): d.ellipse([(30 - r) * S, (30 - r) * S, (30 + r) * S, (30 + r) * S], fill=col)
    d.polygon([(30 * S, 38 * S), (22 * S, 29 * S), (24 * S, 23 * S), (30 * S, 26 * S), (36 * S, 23 * S), (38 * S, 29 * S)], fill=(236, 92, 160, 255)); cap.paste(big.resize((60, 60), Image.LANCZOS), (P + 170, P + 270))
    c = over(over(bar((200, 300), (404, 300), 21), np.asarray(cap)), put_head((400, 300), 0)[0]); M = np.float32([[k, 0, 0], [0, k, 0]]); c = B.rgba(cv2.warpAffine(B.premul(c), M, (CW, CH), flags=cv2.INTER_AREA).clip(0, 255))
    im = Image.fromarray(c, 'RGBA'); bb = im.getchannel('A').point(lambda v: 255 if v > 12 else 0).getbbox(); im.crop(bb).save(f'{out}/hammer.webp', 'WEBP', quality=92); return {'scale': B.SCALE, 'hand': [round((270 + P) * k - bb[0], 1), round((300 + P) * k - bb[1], 1)]}
def init(b): global base; base = b; cv2.setNumThreads(1)
def save(a): return a[0], B.pack(a[1], a[0], a[2])
if __name__ == '__main__':
    names, b, out = sys.argv[1].split(','), *sys.argv[2:4]; init(b); p = f'{out}/atlas_data.json'
    with Pool(4, init, (b,)) as pool:
        clips = {n for s in names if s in USE for n, _ in USE[s]}; at = dict(zip(clips, pool.map(anchor, clips))); print(at); data = json.load(open(p))
        if 'hammer' in names: names.remove('hammer'); data['hammer'] = hammer(out)
        for s in names: data[s] = B.pack(out, s, pool.map(one, [(f, at[f[0]]) for f in USE[s]], 2))
    json.dump(data, open(p, 'w'))
