# Fire + Ice Goth joint clips builder (31 Dec): Scarlett's Tornado and Slingshot green-screen clips -> transparent frame atlases in assets/characters/fireice/ (same row format as Ice Goth's).
# Run: python3 tools/build_fireice_clips.py clips_dir out_dir      clips_dir/sling/001.png ... and clips_dir/torn/001.png ...  (ffmpeg -i clip.mp4 sling/%03d.png; 24 fps, 1280x720)
import sys, os, json, cv2, numpy as np
from PIL import Image
from scipy import ndimage as ndi
SCALE = .7
r = lambda a, b, s=1: list(range(a, b + 1, s))
# src, frames, ax / ay = the spot that stands at the enemy's x on the floor (source px), part = keep only Fire (left of the hands) or Ice (right of them), cut = where the hands are
SETS = {
    'sling':      dict(src='sling', f=r(1, 7, 2) + [10, 16] + r(22, 36, 2) + r(37, 49) + r(50, 76, 2), ax=285, ay=703),
    'sling-fire': dict(src='sling', f=[76], ax=285, ay=703, part='fire'),
    'sling-ice':  dict(src='sling', f=[76, 82, 88, 94], ax=820, ay=703, part='ice'),
    'torn':       dict(src='torn', f=r(15, 73, 2), ax=624, ay=697),
    'torn-fire':  dict(src='torn', f=r(75, 96), ax=528, ay=697, part='fire'),
    'torn-ice':   dict(src='torn', f=r(75, 96), ax=720, ay=697, part='ice'),
}
CUT = {'sling': (622, 6), 'torn': (630, 3)}      # x of the join at the hands, how soft the cut is
GRADE = {'fire': (1.25, .1), 'ice': (1.6, .12)}  # colour, contrast: brought up to the colours they have in the rest of the fight
def green(a): return np.median(a[:150, 1150:].reshape(-1, 3), axis=0)
def watermark(base, src, clean):                 # how see-through the Vidu logo is, measured on frames where it sits on plain green, so it can be taken off again where it crosses a boot
    s = [];
    for i in clean:
        a = np.array(Image.open(f'{base}/{src}/{i:03d}.png').convert('RGB')).astype(np.float32); box = a[640:712, 1085:1275]
        bg = np.median(box.reshape(-1, 3), axis=0); s.append(((box - bg) / (255 - bg))[..., [0, 2]].mean(-1))
    m = np.median(s, axis=0); return np.where(m < .02, 0, np.clip(m, 0, .9))
def key(path, wm):
    a = np.array(Image.open(path).convert('RGB')).astype(np.float32); m = wm[..., None]
    a[640:712, 1085:1275] = np.clip((a[640:712, 1085:1275] - 255 * m) / (1 - m), 0, 255)
    bg = green(a); g = a[..., 1]; gd = g - np.maximum(a[..., 0], a[..., 2]); full = bg[1] - max(bg[0], bg[2])
    al = 1 - np.clip((gd - 10) / (.5 * full - 10), 0, 1)
    a3 = np.clip(al, .08, 1)[..., None]; rgb = np.where(al[..., None] < .98, np.clip((a - (1 - a3) * bg) / a3, 0, 255), a)
    rgb[..., 1] = np.minimum(rgb[..., 1], np.maximum(rgb[..., 0], rgb[..., 2])); al = np.where(al < .06, 0, al)
    lab, n = ndi.label(al > .35); sizes = ndi.sum(al > .35, lab, range(1, n + 1))
    return rgb, al * ndi.binary_dilation(np.isin(lab, [i + 1 for i, s in enumerate(sizes) if s > 250]), iterations=5)
def grade(c, sat, con):
    l = (c @ np.array([.3, .59, .11], np.float32))[..., None]; c = np.clip(l + (c - l) * sat, 0, 255) / 255
    return np.clip(c + con * (c - .5) * 4 * c * (1 - c), 0, 1) * 255
def side(src, i, x, y):                          # 0 = Fire's side, 1 = Ice's side
    cut, soft = CUT[src]
    if src == 'sling': cut = np.interp(i, [1, 5, 22, 31, 36, 40, 43, 49, 58, 76], [580, 622, 600, 440, 440, 420, 420, 610, 622, 622]); cut = np.where((y > 400) & (i >= 46), 440, cut)   # the train of her dress trails back past the hands
    else: cut = np.interp(i, [1, 40, 57, 70, 96], [625, 625, 628, 630, 630])
    return np.clip((x - cut) / (2 * soft) + .5, 0, 1)
def frame(base, o, i, wm):
    rgb, al = key(f"{base}/{o['src']}/{i:03d}.png", wm); yy, xx = np.mgrid[:720, :1280]; s = side(o['src'], i, xx.astype(np.float32), yy)
    edge = ndi.binary_dilation(al < .98, iterations=4)[..., None] * .85; R, G, B = rgb[..., 0], rgb[..., 1], rgb[..., 2]     # last of the green: teal tips on Ice's hair, yellow-green tips on Fire's
    calm = np.dstack([R, np.minimum(G, np.where(s > .5, (R + B) / 2 + 3, np.maximum(.58 * R, B))), B]); rgb = rgb * (1 - edge) + calm * edge
    rgb = grade(rgb, *GRADE['fire']) * (1 - s[..., None]) + grade(rgb, *GRADE['ice']) * s[..., None]
    if o.get('part') == 'fire': al = al * (1 - s)
    if o.get('part') == 'ice': al = al * s
    pm = cv2.resize(np.dstack([rgb * al[..., None], al * 255]).astype(np.float32), None, fx=SCALE, fy=SCALE, interpolation=cv2.INTER_AREA)
    k = pm[..., 3:]; return np.dstack([np.where(k > 1, pm[..., :3] * 255 / np.maximum(k, 1), 0), k]).clip(0, 255).astype(np.uint8)
def pack(out, name, o, frames):
    sw, x, y, rowh, rows, at, crops = 4096, 0, 0, 0, [], [], []
    for f in frames:
        yy, xx = np.where(f[..., 3] > 12); x0, y0 = xx.min(), yy.min(); f = f[y0:yy.max() + 1, x0:xx.max() + 1]; h, w = f.shape[:2]
        if x + w > sw: x = 0; y += rowh + 2; rowh = 0
        at.append((x, y)); crops.append(f); rows.append([int(x), int(y), w, h, round(float(x0 / SCALE - o['ax']), 1), round(float(y0 / SCALE - o['ay']), 1)]); x += w + 2; rowh = max(rowh, h)
    sheet = Image.new('RGBA', (max(p[0] + c.shape[1] for p, c in zip(at, crops)), y + rowh), (0, 0, 0, 0))
    for f, p in zip(crops, at): sheet.paste(Image.fromarray(f, 'RGBA'), p)
    sheet.save(f'{out}/atlas/{name}.webp', 'WEBP', quality=88, method=5); print(name, len(rows), sheet.size, os.path.getsize(f'{out}/atlas/{name}.webp') // 1024, 'KB', flush=True)
    return {'scale': SCALE, 'frames': rows, 'src': o['f']}
if __name__ == '__main__':
    base, out = sys.argv[1:3]; os.makedirs(f'{out}/atlas', exist_ok=True)
    wm = {'sling': watermark(base, 'sling', r(34, 50, 2)), 'torn': watermark(base, 'torn', r(1, 90, 9))}
    json.dump({n: pack(out, n, o, [frame(base, o, i, wm[o['src']]) for i in o['f']]) for n, o in SETS.items()}, open(f'{out}/atlas_data.json', 'w'))
