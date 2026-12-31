# Ginger (Pink Princess Goth, Level 4 boss) art builder: Scarlett's pictures and clips -> transparent frame sheets in assets/characters/ginger/ (same row format as Ice Goth's).
# Run: python3 tools/build_ginger_art.py walk,setoff,idle,bare,hammer frames_dir out_dir      (frames_dir holds PGwalk/frames, PGdancing/frames from branch claude/project-thread-bgytb4)
#      python3 tools/build_ginger_art.py hurt,slam clips_dir out_dir                            (clips_dir/<name>/f001.png ...: ffmpeg -i clip.mp4 <name>/f%03d.png)
# Nothing else has to change when a clip arrives: js/bosses/ginger.js uses a sheet as soon as it is listed in atlas_data.json, and its stand-in until then.
import sys, os, json, cv2, numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
from multiprocessing import Pool
SCALE = .9                                  # size of the packed pictures compared with the walk frames
W, H, OX, OY = 1180, 900, 590, 800          # working canvas, the middle of her boots at OX, OY
FX, FY = 720, 1029                          # the same spot in the 1440 x 1440 walk and dance frames
BODY = 577                                  # her height, hair to sole, in those frames
# Green-screen clips. body = her height hair to sole in the clip's own pixels, ax / ay = middle of her boots, a / b / step = first, last, every nth frame.
# These numbers fit the start pictures (ginger-START-60.png, ginger-slam-START.png) at 1920x1080; they scale themselves to the clip's real size.
START = dict(a=1, b=49, step=2, body=586, ax=1015, ay=858)
CLIPS = {n: dict(START) for n in ('hurt', 'swing', 'tea', 'kiss', 'throw')}
CLIPS['half'] = dict(START, b=97)
CLIPS['slam'] = dict(START, body=469, ax=1000, ay=946)
SRC = {'walk': 'PGwalk', 'idle': 'PGdancing'}
def premul(a): a = a.astype(np.float32); return np.dstack([a[..., :3] * a[..., 3:] / 255, a[..., 3]])
def place(a, k, ax, ay): return cv2.warpAffine(premul(a), np.float32([[k, 0, OX - ax * k], [0, k, OY - ay * k]]), (W, H), flags=cv2.INTER_AREA if k < .5 else cv2.INTER_CUBIC).clip(0, 255)
def raw(base, clip, i): return np.asarray(Image.open(f'{base}/{SRC[clip]}/frames/frame_{i:04d}.png').convert('RGBA'))
def load(base, clip, i): return place(raw(base, clip, i), SCALE, FX, FY)
def key(path):                              # green screen out, green edges cleaned, floor shadow and corner logo gone
    a = np.array(Image.open(path).convert('RGB')).astype(np.float32); h, w = a.shape[:2]
    bg = np.median(np.concatenate([a[:h // 12].reshape(-1, 3), a[:, :w // 14].reshape(-1, 3)]), axis=0)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]; full = bg[1] - max(bg[0], bg[2])
    al = 1 - np.clip((g - np.maximum(r, b) - 10) / (.55 * full - 10), 0, 1); a3 = np.clip(al, .08, 1)[..., None]
    rgb = np.where(al[..., None] < .98, np.clip((a - (1 - a3) * bg) / a3, 0, 255), a); rgb[..., 1] = np.minimum(rgb[..., 1], np.maximum(rgb[..., 0], rgb[..., 2]))
    al = np.where(al < .06, 0, al); al[int(h * .87):, int(w * .82):] = 0
    lab, n = ndi.label(al > .35)
    if n: s = ndi.sum(al > .35, lab, range(1, n + 1)); al = al * ndi.binary_dilation(np.isin(lab, [i + 1 for i, v in enumerate(s) if v > 60]), iterations=5)
    return np.dstack([rgb, al * 255]).clip(0, 255).astype(np.uint8)
def clipframe(base, name, i):
    o = CLIPS[name]; a = key(f'{base}/{name}/f{i:03d}.png'); z = a.shape[1] / 1920
    return place(a, SCALE * BODY / (o['body'] * z), o['ax'] * z, o['ay'] * z)
def flow(p, q):
    lum = lambda x: cv2.resize((x[..., :3] @ np.array([.3, .59, .11], np.float32) + (255 - x[..., 3]) * .55).clip(0, 255), (W * 5 // 7, H * 5 // 7), interpolation=cv2.INTER_AREA).astype(np.uint8)
    d = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); d.setFinestScale(0); d.setPatchSize(12); d.setPatchStride(4); d.setVariationalRefinementIterations(8); d.setVariationalRefinementAlpha(40)
    a, b = lum(p), lum(q); return cv2.resize(cv2.GaussianBlur(d.calc(a, b, None), (0, 0), 3), (W, H)) * (W / a.shape[1])
def morph(p, q, n):                         # n in-between pictures: the computer follows every part of her from one picture to the next
    a, b = flow(p, q), flow(q, p); X, Y = np.meshgrid(np.arange(W, dtype=np.float32), np.arange(H, dtype=np.float32)); out = []
    for i in range(1, n + 1):
        t = i / (n + 1); u = float(np.clip((t - .5) * 2.2 + .5, 0, 1))
        P = cv2.remap(p, X - t * a[..., 0], Y - t * a[..., 1], 1); Q = cv2.remap(q, X - (1 - t) * b[..., 0], Y - (1 - t) * b[..., 1], 1); out.append(P * (1 - u) + Q * u)
    return out
def rgba(f): al = f[..., 3:]; return np.dstack([np.where(al > 1, f[..., :3] * 255 / np.maximum(al, 1), 0), al]).clip(0, 255).astype(np.uint8)
def pack(out, name, frames):
    x = y = rowh = 0; rows = []; at = []; crops = []
    for f in map(rgba, frames):
        yy, xx = np.where(f[..., 3] > 12); x0, y0 = xx.min(), yy.min(); f = f[y0:yy.max() + 1, x0:xx.max() + 1]; h, w = f.shape[:2]
        if x + w > 4096: x = 0; y += rowh + 2; rowh = 0
        crops.append(f); at.append((x, y)); rows.append([x, y, w, h, round(float(x0 - OX) / SCALE, 1), round(float(y0 - OY) / SCALE, 1)]); x += w + 2; rowh = max(rowh, h)
    sheet = Image.new('RGBA', (4096 if y else x, y + rowh + 2), (0, 0, 0, 0))
    for f, xy in zip(crops, at): sheet.paste(Image.fromarray(f, 'RGBA'), xy)
    sheet.save(f'{out}/atlas/{name}.webp', 'WEBP', quality=88, method=4); print(name, len(rows), sheet.size, os.path.getsize(f'{out}/atlas/{name}.webp') // 1024, 'KB', flush=True)
    return {'scale': SCALE, 'frames': rows}
def smooth(fr, nxt): return [x for p, q in zip(fr, fr[1:] + [nxt]) for x in [p] + morph(p, q, 1)]      # one extra picture between every two, so 12 a second becomes 24
# ---- stand-in pieces, only needed until the attack clips exist: her standing picture with empty hands, and her hammer on its own
def cut(a, poly):
    m = Image.new('L', (a.shape[1], a.shape[0]), 0); ImageDraw.Draw(m).polygon(poly, fill=255); return np.asarray(m.resize(m.size)) > 0
def bare(base):
    a = raw(base, 'idle', 0).copy(); r, g, b = [a[..., i].astype(int) for i in range(3)]
    head = cut(a, [(505, 400), (650, 400), (655, 462), (641, 472), (641, 490), (650, 505), (640, 530), (630, 575), (505, 575)])
    near = cut(a, [(600, 430), (668, 445), (662, 470), (660, 545), (620, 580), (600, 575)]) & (np.maximum(np.maximum(r, g), b) - np.minimum(np.minimum(r, g), b) < 60)     # bits of black band between the bow and her curls
    pole = cut(a, [(762, 546), (822, 562), (812, 586), (762, 570)]) & (r < 110) | cut(a, [(836, 566), (852, 572), (930, 575), (930, 705), (866, 705), (858, 640), (853, 592)]) & ~cut(a, [(820, 560), (851, 572), (852, 595), (820, 600)])
    a[head | near | pole, 3] = 0
    lab, n = ndi.label(a[..., 3] > 60); s = ndi.sum(a[..., 3] > 60, lab, range(1, n + 1)); a[(lab != 1 + int(np.argmax(s))) , 3] = 0
    return place(a, SCALE, FX, FY)
HAND, ANGLE = (806, 586), np.degrees(np.arctan2(106, 295))
def hammer(base, out):                      # its handle runs along the x axis, the head at the right, turning about the place her hand holds it
    a = raw(base, 'walk', 25); keep = cut(a, [(455, 395), (600, 395), (612, 480), (640, 510), (636, 536), (612, 532), (590, 560), (560, 570), (455, 570)])
    img = Image.new('RGBA', (1440, 1440), (0, 0, 0, 0)); d = ImageDraw.Draw(img)
    p, q = (612, 516), (886, 614); d.line([p, q], fill=(20, 12, 20, 255), width=25); d.line([p, q], fill=(44, 34, 46, 255), width=17); d.line([(p[0] + 2, p[1] - 5), (q[0] + 2, q[1] - 5)], fill=(86, 72, 88, 255), width=3)
    rib = cut(a, [(845, 590), (872, 596), (880, 660), (870, 720), (835, 720), (815, 640)]); pom = cut(a, [(880, 600), (920, 600), (920, 645), (880, 645)])
    base_ = np.array(img); part = a.copy(); part[~(keep | rib | pom), 3] = 0; img = Image.alpha_composite(Image.fromarray(base_), Image.fromarray(part))
    img = img.rotate(ANGLE + 180, resample=Image.BICUBIC, center=HAND); img = np.array(img.resize((int(1440 * SCALE),) * 2, Image.LANCZOS))[::-1]      # flipped so the ribbon hangs down
    lab, n = ndi.label(img[..., 3] > 40); s = ndi.sum(img[..., 3] > 40, lab, range(1, n + 1)); img[(lab > 0) & ~np.isin(lab, [i + 1 for i, v in enumerate(s) if v > 400]), 3] = 0
    img = Image.fromarray(img.copy()); bb = img.getbbox(); hy = 1440 * SCALE - HAND[1] * SCALE; img.crop(bb).save(f'{out}/hammer.webp', 'WEBP', quality=92)
    hand = [round(HAND[0] * SCALE - bb[0], 1), round(hy - bb[1], 1)]; print('hammer', bb, 'hand at', hand); return {'scale': SCALE, 'hand': hand}
def build(base, out, name):
    if name == 'walk': f = [load(base, 'walk', i) for i in range(22, 37)]; return name, pack(out, name, f)       # one full stride, 12 a second; the end meets the beginning
    if name == 'setoff': return name, pack(out, name, [load(base, 'walk', i) for i in range(0, 16)])      # from standing to side-on: played forwards to set off, backwards to stop, half of it to turn round
    if name == 'idle': f = [load(base, 'idle', i) for i in range(0, 25)]; return name, pack(out, name, smooth(f, f[2]))      # frame 0 is the standing pose; it loops from frame 2
    if name == 'bare': return name, pack(out, name, [bare(base)])
    if name == 'hammer': return name, hammer(base, out)
    o = CLIPS[name]; n = len([f for f in os.listdir(f'{base}/{name}') if f.startswith('f')]); return name, pack(out, name, [clipframe(base, name, i) for i in range(o['a'], min(o['b'], n) + 1, o['step'])])
if __name__ == '__main__':
    cv2.setNumThreads(1); names, base, out = sys.argv[1].split(','), *sys.argv[2:4]; os.makedirs(f'{out}/atlas', exist_ok=True); p = f'{out}/atlas_data.json'
    with Pool(4) as pool: got = dict(pool.starmap(build, [(base, out, n) for n in names], 1))
    data = json.load(open(p)) if os.path.exists(p) else {}; data.update(got); json.dump(data, open(p, 'w'))
