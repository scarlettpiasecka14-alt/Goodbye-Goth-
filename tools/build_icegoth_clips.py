# Ice Goth clips builder (30 Dec): Scarlett's green-screen clips -> transparent frame atlases in assets/characters/icegoth/ (same row format as Fire Goth's).
# Run: python3 tools/build_icegoth_clips.py clips_dir out_dir        (ONLY=walk,hurt rebuilds just those)
#  clips_dir/<source>/f001.png ...   (ffmpeg -i clip.mp4 <source>/f%03d.png; 24 fps, 1280x720)
# To swap a clip: change its source folder / first / last / step below and rebuild just that one.
import sys, os, json, numpy as np
from PIL import Image
from scipy import ndimage as ndi
SCALE = .7
# name: source folder, first, last, step, flip (the spin clip faces left), anchor x (her middle, in source px after any flip), zoom (her size vs the walk clip), blend = frames cross-faded so the loop has no jump
CLIPS = {
    'walk':   dict(src='walk', a=18, b=42, step=1, ax=610, zoom=1.0, blend=3),        # one stride, joined where her legs match best (frames 17 and 42). Her arm sinks through the clip, so the whole clip cannot loop; the preview Scarlett was sent used a=11, b=37
    'hurt':   dict(src='hurt-clean', a=1, b=61, step=2, ax=610, zoom=1.03),
    'death':  dict(src='death', a=1, b=97, step=2, ax=640, zoom=1.0),
    'count':  dict(src='ice-dagger-321', a=1, b=73, step=2, ax=652, zoom=1.02),
    'spin':   dict(src='ice-wall-spin', a=1, b=97, step=2, ax=665, zoom=1.03, flip=True),
    'breath': dict(src='blizzard-breath', a=1, b=73, step=2, ax=638, zoom=1.0),
    'stomp':  dict(src='stomp', a=1, b=49, step=1, ax=642, zoom=1.0),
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
def cross(p, q, t):   # t = how much of q; mixed with see-through edges handled properly
    pa, qa = p[..., 3:] * (1 - t), q[..., 3:] * t; oa = pa + qa
    return np.dstack([(p[..., :3] * pa + q[..., :3] * qa) / np.maximum(oa, 1e-3), oa])
def build(base, out, name, o):
    get = lambda i: key(f"{base}/{o['src']}/f{i:03d}.png", o.get('flip', False))
    ids = list(range(o['a'], o['b'] + 1, o['step'])); frames = [get(i) for i in ids]; n = o.get('blend', 0)
    for k in range(n):   # the last n frames melt into the n frames that come just before the first one
        j = len(frames) - n + k; frames[j] = cross(frames[j], get(o['a'] - n + k), (k + 1) / (n + 1))
    solid = np.where((frames[0][..., 3] > 160).sum(1) > 8)[0]; ay = float(solid.max()); ax = o['ax']
    crops = []
    for f in frames:
        yy, xx = np.where(f[..., 3] > 20); crops.append((f, xx.min(), xx.max() + 1, yy.min(), yy.max() + 1))
    sw = 4096; x = y = rowh = 0; placed = []
    for f, x0, x1, y0, y1 in crops:
        w, h = int((x1 - x0) * SCALE) + 1, int((y1 - y0) * SCALE) + 1
        if x + w > sw: x = 0; y += rowh + 2; rowh = 0
        placed.append((x, y, w, h)); x += w + 2; rowh = max(rowh, h)
    sheet = Image.new('RGBA', (sw, y + rowh + 2), (0, 0, 0, 0)); rows = []; z = o['zoom']
    for (f, x0, x1, y0, y1), (px, py, w, h) in zip(crops, placed):
        im = Image.fromarray(f[y0:y1, x0:x1].astype(np.uint8), 'RGBA').resize((w, h), Image.LANCZOS)
        sheet.paste(im, (px, py)); rows.append([px, py, w, h, round((x0 - ax) / z, 1), round((y0 - ay) / z, 1)])
    sheet.save(f'{out}/atlas/{name}.webp', 'WEBP', quality=88, method=5)
    print(name, len(rows), sheet.size, 'floor', ay, os.path.getsize(f'{out}/atlas/{name}.webp') // 1024, 'KB', flush=True)
    return name, {'scale': SCALE * z, 'frames': rows}
if __name__ == '__main__':
    from multiprocessing import Pool
    base, out = sys.argv[1:3]; os.makedirs(f'{out}/atlas', exist_ok=True); p = f'{out}/atlas_data.json'
    only = [s for s in os.environ.get('ONLY', '').split(',') if s] or list(CLIPS)
    data = json.load(open(p)) if os.path.exists(p) else {}
    with Pool(3) as pool: data.update(pool.starmap(build, [(base, out, n, CLIPS[n]) for n in only]))
    json.dump(data, open(p, 'w'))
