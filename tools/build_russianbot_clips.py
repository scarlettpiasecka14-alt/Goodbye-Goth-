# The Russian Bot Goth's Vidu clips -> frame sheets. Vidu grew an extra claw on the shoulder end of the loose arm: it is rubbed out here (CLAW). The arm in the air is drawn by the game (arm.webp), so Vidu's goes.
# Run: python3 tools/build_russianbot_clips.py clips_dir assets/characters/russianbot      (clips_dir/<throw|walk|death|typing|hurt>/001.png ...: ffmpeg -i clip.mp4 -vf fps=24 <name>/%03d.png)
import sys, os, json, numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as ndi
from multiprocessing import Pool
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build_ginger_art as B
B.SCALE = 1                                      # kept at the clips' own size
B.W, B.H, B.OX, B.OY = 1100, 760, 550, 600
CLAW = {41: [(556, 236), (562, 212), (580, 194), (604, 192), (604, 212), (588, 222), (576, 238)], 43: [(545, 172), (560, 145), (590, 134), (624, 142), (625, 154), (600, 157), (588, 166), (572, 172), (556, 180)],
        44: [(566, 152), (578, 128), (600, 118), (636, 131), (638, 145), (618, 142), (604, 147), (590, 153), (575, 160)], 45: [(588, 143), (594, 120), (615, 108), (652, 122), (655, 136), (634, 132), (618, 135), (604, 146)],
        46: [(600, 132), (612, 112), (640, 104), (674, 124), (672, 136), (650, 131), (632, 131), (612, 142)], 53: [(0, 0), (585, 0), (585, 200), (520, 226), (0, 226)]}
USE = dict(throw=[14, 16, 17, 18, 19, 20, 21, 22, 23, 24, 26, 30, 34, 38, 40, 41, 43, 44, 45, 46, 53, 54, 56], one=[56, 60, 64, 68, 72, 76, 80, 84], walk=None, death=list(range(2, 84)), type=None, crash=[49, 52, 55, 58, 61, 64, 67, 70, 71, 72, 73, 74, 75, 76, 77, 78, 80, 83, 86, 90, 94],
           heavy=[29, 31, 32, 33, 34, 35, 36, 37, 38, 40, 42, 44, 46, 47, 49, 51, 53], hurt=[49, 47, 49, 51, 53])   # both from hurt.mp4. Its first second (8 to 28) is left out: there she falls TOWARDS Olly. 30, 48 and 50 are smeared
SRC = dict(one='throw', type='typing', crash='typing', heavy='hurt')    # typing.mp4 holds two moves: she types, then her eyes go blank and she slumps
TYPE_IN = 3, 13                                  # her hands coming up; after that the typing goes round and round
def frame(job):
    base, n, i = job; a = B.key(f'{base}/{n}/{i:03d}.png')
    if n == 'throw' and i in CLAW:
        m = Image.new('L', (1280, 720), 0); ImageDraw.Draw(m).polygon(CLAW[i], fill=255); a[..., 3] = (a[..., 3] * (1 - np.asarray(m.filter(ImageFilter.GaussianBlur(.7))) / 255.)).astype(np.uint8)
    if n == 'throw' and i >= 54: a[:, :540, 3] = 0   # the arm has left
    lab, k = ndi.label(a[..., 3] > 40)               # crumbs
    if k > 1: s = ndi.sum(a[..., 3] > 40, lab, range(1, k + 1)); a[~ndi.binary_dilation(lab == 1 + int(np.argmax(s)), iterations=3), 3] = 0
    return a
bottom = lambda a: int(np.where((a[..., 3] > 128).sum(1) > 3)[0].max())
def count(src, out):   # the 3-2-1: her claw spins at the wrist. Run: python3 tools/build_russianbot_clips.py count frames_dir assets/characters/russianbot   (only adds this sheet, the others are left alone)
    fs = []
    for i in range(1, 62):
        a = frame((src, '.', i)); r, g, b = [a[..., k].astype(np.float32) for k in range(3)]; a[..., 1] = np.minimum(g, np.maximum(r, r * .3 + b * .7)); fs.append(a)   # green seen through the blur of the spinning claw comes out too
    xs = np.where((fs[0][545:576, :, 3] > 128).any(0))[0]; ax = (xs.min() + xs.max()) / 2; j = out + '/atlas_data.json'; d = json.load(open(j))
    d['count'] = {**B.pack(out, 'count', [B.place(a, 1, ax, 575) for a in fs]), 'body': 432}; json.dump(d, open(j, 'w'))
if __name__ == '__main__' and sys.argv[1] == 'count': sys.exit(count(*sys.argv[2:4]))
if __name__ == '__main__':
    base, out = sys.argv[1:3]; os.makedirs(out + '/atlas', exist_ok=True); j = out + '/atlas_data.json'; data = {k: v for k, v in (json.load(open(j)) if os.path.exists(j) else {}).items() if k == 'count'}
    with Pool(4) as pool:
        w = pool.map(frame, [(base, 'walk', i) for i in range(1, 97)]); small = [np.asarray(Image.fromarray(B.premul(a).clip(0, 255).astype(np.uint8)).resize((320, 180), Image.BOX)).astype(float) for a in w]
        # the walk: the stretch of whole steps whose end runs most smoothly into its start
        L = min((np.abs(small[s] - small[s + n]).mean() + .5 * np.abs(small[s + 1] - small[s + n + 1]).mean(), s, n) for n in range(24, 72) for s in range(4, 94 - n)); print('walk loop', L)
        USE['walk'] = list(range(L[1] + 1, L[1] + L[2] + 1))
        t = pool.map(frame, [(base, 'typing', i) for i in range(1, 48)]); small = [np.asarray(Image.fromarray(B.premul(a).clip(0, 255).astype(np.uint8)).resize((320, 180), Image.BOX)).astype(float) for a in t]
        T = min((np.abs(small[TYPE_IN[1] - 1] - small[e]).mean(), e) for e in range(30, 47)); print('typing loop', T); USE['type'] = list(range(TYPE_IN[0], T[1] + 1))
        one = w[0]; ys = np.where((one[..., 3] > 128).any(1))[0]; y0 = ys.max(); xs = np.where((one[y0 - 30:y0 + 1, :, 3] > 128).any(0))[0]; ax = (xs.min() + xs.max()) / 2; body = int(y0 - ys.min() + 1); print('feet', ax, y0, 'height', body)
        for name, fr in USE.items():
            fs = w[L[1]:L[1] + L[2]] if name == 'walk' else pool.map(frame, [(base, SRC.get(name, name), i) for i in fr])
            floor = [y0] * len(fs)
            if name == 'death': floor = ndi.gaussian_filter1d(np.array([bottom(a) for a in fs], float), 1.2)   # Vidu let the floor drift: whatever is lowest rests on it
            if name == 'walk': floor = [bottom(a) for a in fs]
            data[name] = {**B.pack(out, name, [B.place(a, 1, ax, y) for a, y in zip(fs, floor)]), 'body': body}
        data['type']['loop'] = TYPE_IN[1] - TYPE_IN[0]   # the picture it goes back to
    json.dump(data, open(out + '/atlas_data.json', 'w'))
    # PLACEHOLDER defeated card: the end of her death clip on the garden path
    x, y, w, h, *_ = data['death']['frames'][-1]; down = Image.open(out + '/atlas/death.webp').convert('RGBA').crop((x, y, x + w, y + h)); down = down.resize((round(w * 1.5), round(h * 1.5)), Image.LANCZOS)
    card = Image.open('assets/environment/level5/garden.webp').convert('RGBA').resize((1672, 941), Image.LANCZOS); card.alpha_composite(down, (836 - down.width // 2, 900 - down.height)); card.convert('RGB').save(out + '/russian-bot-defeated.webp', quality=90, method=6)
