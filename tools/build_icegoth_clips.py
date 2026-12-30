# Ice Goth clips builder (30 Dec): Scarlett's green-screen clips -> transparent frame atlases in assets/characters/icegoth/ (same row format as Fire Goth's).
# Run: python3 tools/build_icegoth_clips.py clips_dir out_dir        (ONLY=walk,hurt rebuilds just those)
#  clips_dir/<source>/f001.png ...   (ffmpeg -i clip.mp4 <source>/f%03d.png; 24 fps, 1280x720)
# To swap a clip: change its source folder / first / last / step below and rebuild just that one.
import sys, os, json, cv2, numpy as np
from PIL import Image
from scipy import ndimage as ndi
SCALE = .7
SAT, CONTRAST = 1.6, .12
# name: source folder, first, last, step, flip (the spin clip faces left), ax / ay = her middle and the floor in source px (after any flip), zoom (her size vs the walk clip)
# walk only: drift = how far she really travels per frame (taken out, so she walks on the spot and the game moves her), close = in-between frames that join the end to the start
CLIPS = {
    'walk':   dict(src='walk', a=37, b=73, step=1, ax=609, ay=697, zoom=1.0, drift=1.1, close=6),
    'hurt':   dict(src='hurt-clean', a=1, b=61, step=2, ax=610, ay=703, zoom=1.03),
    'death':  dict(src='death', a=1, b=97, step=2, ax=660, ay=697, zoom=1.0),
    'count':  dict(src='ice-dagger-321', a=1, b=73, step=2, ax=652, ay=719, zoom=1.02),
    'spin':   dict(src='ice-wall-spin', a=1, b=97, step=2, ax=649, ay=699, zoom=1.03, flip=True),
    'breath': dict(src='blizzard-breath', a=1, b=73, step=2, ax=634, ay=711, zoom=1.0),
    'stomp':  dict(src='stomp', a=1, b=49, step=1, ax=638, ay=691, zoom=1.0),
}
def key(path, flip=False):
    a = np.array(Image.open(path).convert('RGB')).astype(np.float32)
    bg = np.median(a[:200, 1000:].reshape(-1, 3), axis=0)          # each clip has its own shade of green
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    gd = g - np.maximum(r, b); full = bg[1] - max(bg[0], bg[2])
    al = 1 - np.clip((gd - 10) / (.55 * full - 10), 0, 1)          # floor shadows are only darker green, so they vanish with the screen
    a3 = np.clip(al, .08, 1)[..., None]
    mix = np.clip((a - (1 - a3) * bg) / a3, 0, 255)                # take the green back out of half-see-through edges (hair, dagger glow)
    rgb = np.where(al[..., None] < .98, mix, a)
    rgb[..., 1] = np.minimum(rgb[..., 1], np.maximum(rgb[..., 0], rgb[..., 2]))
    al = np.where(al < .06, 0, al)
    al[620:, 1040:] = 0                                            # the Vidu watermark
    lab, n = ndi.label(al > .35)
    if n:
        sizes = ndi.sum(al > .35, lab, range(1, n + 1))
        al = al * ndi.binary_dilation(np.isin(lab, [i + 1 for i, s in enumerate(sizes) if s > 60]), iterations=5)   # specks of screen noise go, chips of ice stay
    out = np.dstack([rgb, al * 255])
    return out[:, ::-1] if flip else out
HUB = ('hurt', 55)      # the pose every move starts from and comes back to: the calm end of the hurt clip
# In-between frames: the computer works out where every bit of her moves between two pictures and draws the steps (optical-flow morph). name: from (clip, source frame), to, how many
BRIDGES = {
    'breath-in': (HUB, ('breath', 4), 5), 'breath-out': (('breath', 61), HUB, 6),
    'stomp-in': (HUB, ('stomp', 6), 5), 'stomp-out': (('stomp', 49), HUB, 5),
    'spin-in': (HUB, ('spin', 21), 6), 'spin-out': (('spin', 21), HUB, 6),
    'walk-in': (HUB, ('walk', 52), 5),
    'walk-out-37': (('walk', 37), HUB, 5), 'walk-out-52': (('walk', 52), HUB, 5), 'walk-out-60': (('walk', 60), HUB, 5), 'walk-out-68': (('walk', 68), HUB, 5),
    'count-out': (('count', 73), ('spin', 97), 5),   # STAND-IN: these two poses are too far apart for this to look right, a real clip would replace it
    'turn-in': (HUB, ('spin', 27), 3), 'turn-out': (('spin', 41), HUB + ('mirror',), 4),   # turning round: the half-turn inside her spin clip, which ends facing the other way
    'death-in': (HUB, ('death', 15), 4),
}
W, H, OX, OY = 1080, 600, 480, 560                                 # working canvas, her boots at OX, OY
def grade(f):   # stronger colours (Scarlett, 30 Dec): greys, skin and blues all pushed, whites kept white
    c = f[..., :3]; l = (c @ np.array([.3, .59, .11], np.float32))[..., None]; c = l + (c - l) * SAT
    c = np.clip(c, 0, 255) / 255; c = c + CONTRAST * (c - .5) * 4 * c * (1 - c)
    return np.dstack([np.clip(c * 255, 0, 255), f[..., 3:]])
def load(base, clip, i):   # one frame, coloured, sized and stood on the spot, colours multiplied by see-through-ness so they mix cleanly
    o = CLIPS[clip]; f = grade(key(f"{base}/{o['src']}/f{i:03d}.png", o.get('flip', False))); al = f[..., 3:] / 255
    k = SCALE / o['zoom']; ax = o['ax'] + (i - o['a']) * o.get('drift', 0)
    return cv2.warpAffine(np.dstack([f[..., :3] * al, f[..., 3]]).astype(np.float32), np.float32([[k, 0, OX - ax * k], [0, k, OY - o['ay'] * k]]), (W, H), flags=cv2.INTER_AREA if k < .5 else cv2.INTER_CUBIC).clip(0, 255)
def flow(p, q):
    lum = lambda x: cv2.resize((x[..., :3] @ np.array([.3, .59, .11], np.float32) + (255 - x[..., 3]) * .55).clip(0, 255), (W * 5 // 7, H * 5 // 7), interpolation=cv2.INTER_AREA).astype(np.uint8)
    d = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); d.setFinestScale(0); d.setPatchSize(12); d.setPatchStride(4); d.setVariationalRefinementIterations(8); d.setVariationalRefinementAlpha(40)
    a, b = lum(p), lum(q); return cv2.resize(cv2.GaussianBlur(d.calc(a, b, None), (0, 0), 3), (W, H)) * (W / a.shape[1])
def morph(p, q, n):   # n pictures strictly between p and q
    small = lambda x: cv2.resize(x, (W // 4, H // 4), interpolation=cv2.INTER_AREA); sp, sq = small(p), small(q)
    dx = min((float(abs(sp - np.roll(sq, s, 1)).mean()), s) for s in range(-14, 15))[1] * 4; q = np.roll(q, dx, 1)      # line her up first, then slide that difference in
    a, b = flow(p, q), flow(q, p); X, Y = np.meshgrid(np.arange(W, dtype=np.float32), np.arange(H, dtype=np.float32)); out = []
    for i in range(1, n + 1):
        t = i / (n + 1); u = float(np.clip((t - .5) * 2.2 + .5, 0, 1)); s = dx * t
        P = cv2.remap(p, X + s - t * a[..., 0], Y - t * a[..., 1], 1); Q = cv2.remap(q, X + s - (1 - t) * b[..., 0], Y - (1 - t) * b[..., 1], 1)
        out.append(P * (1 - u) + Q * u)
    return out
def pack(out, name, frames):
    crops = []
    for f in frames:
        al = f[..., 3:]; f = np.dstack([np.where(al > 1, f[..., :3] * 255 / np.maximum(al, 1), 0), al]).clip(0, 255).astype(np.uint8)
        yy, xx = np.where(f[..., 3] > 12); crops.append((f[yy.min():yy.max() + 1, xx.min():xx.max() + 1], xx.min(), yy.min()))
    sw = 4096; x = y = rowh = 0; rows = []; at = []
    for f, x0, y0 in crops:
        h, w = f.shape[:2]
        if x + w > sw: x = 0; y += rowh + 2; rowh = 0
        at.append((x, y)); rows.append([x, y, w, h, round((x0 - OX) / SCALE, 1), round((y0 - OY) / SCALE, 1)]); x += w + 2; rowh = max(rowh, h)
    sheet = Image.new('RGBA', (sw, y + rowh + 2), (0, 0, 0, 0))
    for (f, _, _), xy in zip(crops, at): sheet.paste(Image.fromarray(f, 'RGBA'), xy)
    sheet.save(f'{out}/atlas/{name}.webp', 'WEBP', quality=88, method=5)
    print(name, len(rows), sheet.size, os.path.getsize(f'{out}/atlas/{name}.webp') // 1024, 'KB', flush=True)
    return {'scale': SCALE, 'frames': rows}
def build(base, out, name):
    o = CLIPS[name]; frames = [load(base, name, i) for i in range(o['a'], o['b'] + 1, o['step'])]
    if o.get('close'): frames += morph(frames[-1], frames[0], o['close'])      # a loop: the end is morphed back into the beginning
    return name, pack(out, name, frames)
def end(base, p): f = load(base, *p[:2]); return np.roll(cv2.flip(f, 1), 2 * OX - W + 1, 1) if len(p) > 2 else f      # 'mirror' = facing the other way, turned about her middle
def bridge(base, name): a, b, n = BRIDGES[name]; return morph(end(base, a), end(base, b), n)
if __name__ == '__main__':
    from multiprocessing import Pool
    cv2.setNumThreads(1)
    base, out = sys.argv[1:3]; os.makedirs(f'{out}/atlas', exist_ok=True); p = f'{out}/atlas_data.json'
    only = [s for s in os.environ.get('ONLY', '').split(',') if s] or list(CLIPS) + ['bridge']
    data = json.load(open(p)) if os.path.exists(p) else {}
    with Pool(4) as pool:
        data.update(pool.starmap(build, [(base, out, n) for n in only if n != 'bridge'], 1))
        if 'bridge' in only:
            sets = pool.starmap(bridge, [(base, n) for n in BRIDGES], 1); where = {}; k = 0
            for n, fr in zip(BRIDGES, sets): where[n] = [k, len(fr)]; k += len(fr)
            data['bridge'] = {**pack(out, 'bridge', [f for fr in sets for f in fr]), 'where': where}
    json.dump(data, open(p, 'w'))
