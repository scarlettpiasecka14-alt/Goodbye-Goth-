# TikTok Goth (Level 5 boss): Scarlett's green-screen Vidu clips -> the game's sheets (assets/characters/tiktok). Every clip is scaled to the same height as her standing picture, and the watermark is dropped with the green.
# Run: python3 tools/build_tiktok_clips.py hurt|smack|scroll|walk|plug|count frames_dir assets/characters/tiktok      (frames_dir/f001.png ...: ffmpeg -i clip.mp4 f%03d.png)
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, cv2
from PIL import Image
from build_tiktok_art import key
TALL = 674                                   # her height in the units the game uses (the first clip's own pixels)
# name: (a picture where she stands normally, {sheet: the pictures to keep, in order}). Left out: the ones where Vidu smears a hand or the phone
CLIPS = {
    'hurt': (30, {'hurt': [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 22, 24], 'heavy': list(range(39, 54)) + list(range(57, 62)) + [78, 80, 82, 84]}),
    'smack': (1, {'smack': [34, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 48, 50, 51, 52, 53, 54, 55, 56, 58, 60, 62, 64, 66, 68, 70, 72, 74]}),
    'walk': (36, {'walk': list(range(24, 54))}),   # one full pair of steps: 54 is the same picture as 24
    'scroll': (1, {'scroll': [1, 2, 3, 4, 5, 9, 10, 11, 12, 14] + list(range(16, 50, 2)) + [52, 53, 54, 55, 56, 58, 60]}),
}
def pack(name, frames, feet, sole, k, folder, wide=2400, phones=None):
    cut, x, y, tall = [], 0, 0, 0
    for c in frames:
        ys, xs = np.where(c[..., 3] > 8); x0, y0, x1, y1 = xs.min() - 1, ys.min() - 1, xs.max() + 2, ys.max() + 2; h, w = y1 - y0, x1 - x0
        if x + w > wide: x, y, tall = 0, y + tall + 2, 0
        cut.append((c[y0:y1, x0:x1], [int(v) for v in (x, y, w, h)] + [round(float((x0 - feet) * k), 1), round(float((y0 - sole) * k), 1)])); x += w + 2; tall = max(tall, h)
    s = Image.new('RGBA', (int(max(r[0] + r[2] for _, r in cut)), int(y + tall)))
    if phones: [r.extend([round(float((x - feet) * k), 1), round(float((y - sole) * k), 1)]) for (_, r), (x, y) in zip(cut, phones)]   # where the ring light on her phone is, for the cable
    for f, r in cut: s.paste(Image.fromarray(f), (r[0], r[1]))
    s.save(f'{folder}/atlas/{name}.webp', quality=92, method=6, exact=False); j = f'{folder}/atlas_data.json'; d = json.load(open(j))
    d[name] = {'scale': round(float(1 / k), 5), 'frames': [r for _, r in cut]}; json.dump(d, open(j, 'w')); print(name, len(cut), s.size, 'scale', d[name]['scale'])
# ---- her phone dying: the same picture with its ring light and glow switched off. box = where to look for the light (x0, y0, x1, y1)
def light(c, box):
    x0, y0, x1, y1 = [int(v) for v in box]; m = np.zeros(c.shape[:2], np.uint8); m[y0:y1, x0:x1] = ((c[..., :3].min(2) > 205) & (c[..., 3] > 200))[y0:y1, x0:x1]
    n, lab, st, mid = cv2.connectedComponentsWithStats(cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8)))
    i = 1 + int(np.argmax(st[1:, 4])); return st[i][0] + st[i][2] / 2, st[i][1] + st[i][3] / 2, max(st[i][2], st[i][3]) / 2
def switch_off(c, box):
    x, y, r = light(c, box); c = c.copy(); f = c[..., :3].astype(np.float32); yy, xx = np.mgrid[:c.shape[0], :c.shape[1]]; d = np.hypot(xx - x, yy - y) / r
    lum = f.min(2); halo = (d > 1.02) & (d < 2.1) & (c[..., 3] < 215) & (lum > 70) & (yy < y + r * 1.2); c[..., 3][halo] = 0
    q = np.clip((lum - 70) / 110, 0, 1) * np.clip((1.45 - d) / .2, 0, 1); dark = np.float32([62, 46, 74]); c[..., :3] = (f * (1 - q[..., None]) + dark * q[..., None]).astype(np.uint8); return c
# ---- the plugging-in clip zooms in and cuts her legs off. She stands still while it does, so the zoom is undone (every picture shrunk back about the same point) and her legs come from the last picture that still has them
MID, FULL, LEGS, KNEE = (646.5, 199.), 2.05, 13, 447          # centre of the zoom, how far it goes, the picture the legs come from, the height (in picture 1) where they are joined
def zoom(n): return FULL if n >= 27 else float(np.interp(n, [1, 5, 9, 13, 17, 21, 25, 27], [1, 1.032, 1.13, 1.344, 1.714, 1.938, 2.02, FULL]))
def unzoom(src, n, o):
    f = key(f'{src}/f{n:03d}.png').astype(np.float32); f[..., :3] *= f[..., 3:] / 255; z = o / zoom(n)
    return cv2.warpAffine(f, np.float32([[z, 0, MID[0] * (o - z)], [0, z, MID[1] * (o - z)]]), (int(1280 * o), int(620 * o)), flags=cv2.INTER_AREA)
def plug(src, folder, o=1.25):
    k = TALL / (431 * o); feet, sole = 651 * o, 575 * o; legs = unzoom(src, LEGS, o); box = [v * o for v in (530, 130, 612, 260)]; y = int(KNEE * o); soft = int(7 * o)
    def whole(n):
        c = unzoom(src, n, o)
        if n > LEGS + 1:
            up, lo = c[y - 30:y - 4, int(600 * o):int(740 * o)], legs[y - 30:y - 4, int(600 * o):int(740 * o)]; t = up[up[..., 3] > 250][:, :3].mean(0) / lo[lo[..., 3] > 250][:, :3].mean(0)
            fade = 1 - .8 * np.clip((np.arange(len(c)) - y) / (70 * o), 0, 1); low = legs.copy(); low[..., :3] *= 1 + (t - 1) * fade[:, None, None]; low[..., :3] = np.minimum(low[..., :3], low[..., 3:])
            q = np.clip((np.arange(len(c)) - (y - soft)) / soft, 0, 1)[:, None, None]; c = c * (1 - q) + low * q
        a = c[..., 3:]; c = np.dstack([c[..., :3] * 255 / np.maximum(a, 1), a]); return c.clip(0, 255).astype(np.uint8)
    first = [13, 15, 17, 19, 21, 23, 25, 26, 27, 28, 29]; rest = [30, 33, 37, 41, 45, 49, 53, 54, 55, 56, 57, 58] + list(range(60, 116, 3))
    f = [whole(n) for n in first + rest]; at = [light(c, box)[:2] for c in f]; pack('plug', [switch_off(c, box) if i < len(first) else c for i, c in enumerate(f)], feet, sole, k, folder, phones=at)
    # floating: full length again by the end, a little nearer than her standing picture. Forwards and then backwards, so it never jumps
    ns = list(range(149, 169, 2)); f = [key(f'{src}/f{n:03d}.png') for n in ns]; at = [light(c, (430, 120, 620, 300))[:2] for c in f]; pack('charge', f, FLOAT[0], FLOAT[1], TALL / FLOAT[2], folder, phones=at)
FLOAT = (648, 682, 605)      # her feet, her soles and how tall she would be standing up straight, in the floating pictures
# ---- the 3-2-1: three selfies. Vidu grows her from 431 to 612 px over the first 17 pictures: every one is put back to the same size, feet on the same spot
def count(src, folder, full=612):
    f = []
    for n in COUNT:
        c = key(f'{src}/f{n:03d}.png').astype(np.float32); a = c[..., 3] > 128; ys = np.where(a.any(1))[0]; top, sole = ys.min(), ys.max(); h = full if n >= 17 else sole - top + 1
        xs = np.where(a[int(sole - .06 * h):sole + 1].any(0))[0]; fx, z = (xs.min() + xs.max()) / 2, full / h; c[..., :3] *= c[..., 3:] / 255
        c = cv2.warpAffine(c, np.float32([[z, 0, 649 - z * fx], [0, z, 717 - z * sole]]), (1280, 760), flags=cv2.INTER_CUBIC).clip(0, 255) if z != 1 or abs(fx - 649) > .6 else c
        t = c[..., 3:]; f.append(np.dstack([c[..., :3] * 255 / np.maximum(t, 1), t]).clip(0, 255).astype(np.uint8))
    pack('count', f, 649, 717, TALL / full, folder)
COUNT = [1, 3, 4, 5, 7, 8, 9, 11, 12, 13, 14, 15, 16] + list(range(17, 92))      # 2, 6 and 10 are the picture before or after them again
if __name__ == '__main__' and sys.argv[1] == 'count': sys.exit(count(*sys.argv[2:4]))
if __name__ == '__main__' and sys.argv[1] == 'plug': sys.exit(plug(*sys.argv[2:4]))
if __name__ == '__main__':
    clip, src, folder = sys.argv[1:4]; stand, sheets = CLIPS[clip]
    a = key(f'{src}/f{stand:03d}.png')[..., 3] > 128; ys, xs = np.where(a); top, sole = ys.min(), ys.max(); h = sole - top + 1
    fx = np.where(a[int(sole - .09 * h):sole + 1].any(0))[0]; feet = (fx.min() + fx.max()) / 2
    if clip == 'walk': h, feet, sole = 525, 653, 635      # she is never standing still in this one, so these were measured by hand (feet placed from where her hair is)
    print(clip, 'height', h, 'feet', feet, 'sole', sole)
    if clip == 'walk': pack('walkdead', [switch_off(key(f'{src}/f{n:03d}.png'), (430, 90, 600, 330)) for n in range(24, 54, 2)], feet, sole, TALL / h, folder)   # the same walk with her phone dead, for the half-health scene
    for name, ns in sheets.items(): pack(name, [key(f'{src}/f{n:03d}.png') for n in ns], feet, sole, TALL / h, folder)
