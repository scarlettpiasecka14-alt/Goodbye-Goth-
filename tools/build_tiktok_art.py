# TikTok Goth (E-Girl, Level 5 boss): Scarlett's first Vidu clip (her raising her phone) -> clean cut-out frames with a whole front shoe, and the start picture for the next clips.
# The clip cut the sole off her front shoe. The missing strip is Scarlett's own sole from her character sheet (side view), moved into place. Nothing else is redrawn.
# Run: python3 tools/build_tiktok_art.py frames_dir sheet.png out_dir [assets/characters/tiktok]      (the last one also builds the game's own sheet)   (frames_dir/f001.png ...: ffmpeg -i clip.mp4 f%03d.png)
import sys, os, json, cv2, numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
W, H = 1280, 760                             # the clip's 1280 x 720 with 40 px more floor
def premul(a): a = a.astype(np.float32); return np.dstack([a[..., :3] * a[..., 3:] / 255, a[..., 3]])
def rgba(f): al = f[..., 3:]; return np.dstack([np.where(al > .5, f[..., :3] * 255 / np.maximum(al, .5), 0), al]).clip(0, 255).astype(np.uint8)
def over(under, top): a, b = premul(under), premul(top); return rgba(b + a * (1 - b[..., 3:] / 255))
def sole(sheet):                             # her front sole from the sheet, in the clip's own coordinates
    a = np.array(Image.open(sheet).convert('RGB')); S = 4
    p = lambda x, y: (750 + x / 6.6667, 580 + (y - 650) / 6.6667)      # traced on a 6.67x enlargement
    m = Image.new('L', (a.shape[1] * S, a.shape[0] * S), 0)
    ImageDraw.Draw(m).polygon([tuple(v * S for v in p(*q)) for q in [(112, 1150), (106, 1200), (106, 1262), (150, 1306), (240, 1344), (330, 1364), (440, 1364), (540, 1342), (566, 1312), (640, 1304), (664, 1330), (740, 1340), (872, 1306), (886, 1280), (872, 1160), (838, 1050), (600, 1120), (300, 1200)]], fill=255)
    al = np.asarray(m.resize((a.shape[1], a.shape[0]), Image.LANCZOS)); src = np.float32([p(118, 1150), p(872, 1165), p(330, 1360)]); q = lambda x, y: (590 + x / 5, 600 + y / 5)
    dst = np.float32([q(388, 508), q(955, 503), q(556, 676)])
    return cv2.warpAffine(premul(np.dstack([a, al])), cv2.getAffineTransform(src, dst), (W, H), flags=cv2.INTER_CUBIC).clip(0, 255)
def key(path):
    a = np.array(Image.open(path).convert('RGB')).astype(np.float32); r, g, b = a[..., 0], a[..., 1], a[..., 2]; mx = np.maximum(r, b)
    bg = np.median(a[:60].reshape(-1, 3), axis=0); full = 1 - max(bg[0], bg[2]) / bg[1]
    green = np.clip((g - mx) / np.maximum(g, 1) / full, 0, 1); green *= np.clip((g - 28) / 40, 0, 1); green = ndi.gaussian_filter(green, .5)
    al = 1 - np.clip((green - .1) / .72, 0, 1); a3 = np.clip(al, .08, 1)[..., None]
    rgb = np.where(al[..., None] < .98, np.clip((a - (1 - a3) * bg) / a3, 0, 255), a); rgb[..., 1] = np.minimum(rgb[..., 1], np.maximum(rgb[..., 0], rgb[..., 2])); al[al < .06] = 0
    lab, n = ndi.label(al > .3); s = ndi.sum(al > .3, lab, range(1, n + 1)); al *= ndi.binary_dilation(lab == 1 + int(np.argmax(s)), iterations=4)
    out = np.zeros((H, W, 4), np.uint8); out[:720] = np.dstack([rgb, al * 255]).clip(0, 255); return out
SEAM = 709
def frame(path, so):                         # the clip as far down as SEAM, the sheet's sole below it, melting over 6 px
    c = key(path); s = rgba(so); y = np.arange(H)[:, None]; keep = np.clip((SEAM + 3 - y) / 6, 0, 1); front = np.zeros((H, W), bool); front[:, 664:] = True
    c[..., 3] = np.where(front, c[..., 3] * keep, c[..., 3]); s[..., 3] = s[..., 3] * np.clip((y - SEAM + 9) / 6, 0, 1)
    return over(s, c)
def start_picture(c, out, tall=648, green=(0, 177, 64)):
    ys, xs = np.where(c[..., 3] > 128); k = tall / (ys.max() - ys.min() + 1); f = premul(c)
    M = np.float32([[k, 0, 960 - k * (xs.min() + xs.max()) / 2], [0, k, 540 - k * (ys.min() + ys.max()) / 2]]); f = cv2.warpAffine(f, M, (1920, 1080), flags=cv2.INTER_CUBIC).clip(0, 255)
    a = f[..., 3:] / 255; Image.fromarray((f[..., :3] + np.array(green) * (1 - a)).clip(0, 255).astype(np.uint8)).save(f'{out}/tiktok-goth-START-60.png'); Image.fromarray(c[ys.min():ys.max() + 1, xs.min():xs.max() + 1]).save(f'{out}/tiktok-goth-cutout.png')
FEET, SOLE, GAME = 692, 735, .9              # the middle of her shoes and the floor line in the clip; size of the game's sheet against the clip
def pack(name, frames, folder, wide=2400):   # one sheet + its rows [x, y, w, h, offX, offY] in atlas_data.json (off = from the middle of her shoes, in clip pixels), the same layout as Ginger's
    os.makedirs(f'{folder}/atlas', exist_ok=True); cut, x, y, tall = [], 0, 0, 0
    for c in frames:
        ys, xs = np.where(c[..., 3] > 8); x0, y0 = xs.min() - 1, ys.min() - 1; f = premul(c[y0:ys.max() + 2, x0:xs.max() + 2])
        f = rgba(cv2.resize(f, (round(f.shape[1] * GAME), round(f.shape[0] * GAME)), interpolation=cv2.INTER_AREA)); h, w = f.shape[:2]
        if x + w > wide: x, y, tall = 0, y + tall + 2, 0
        cut.append((f, [x, y, w, h, round(float(x0 - FEET), 1), round(float(y0 - SOLE), 1)])); x += w + 2; tall = max(tall, h)
    s = Image.new('RGBA', (max(r[0] + r[2] for _, r in cut), y + tall))
    for f, r in cut: s.paste(Image.fromarray(f), (r[0], r[1]))
    s.save(f'{folder}/atlas/{name}.webp', quality=92, method=6, exact=False); j = f'{folder}/atlas_data.json'; d = json.load(open(j)) if os.path.exists(j) else {}
    d[name] = {'scale': GAME, 'frames': [r for _, r in cut]}; json.dump(d, open(j, 'w'))
if __name__ == '__main__':
    d, sheet, out = sys.argv[1:4]; so = sole(sheet)
    if len(sys.argv) > 4: pack('idle', [frame(f'{d}/f{n:03d}.png', so) for n in range(1, 29, 3)], sys.argv[4])   # only the pictures before her light goes off: the light itself is drawn by the game
    start_picture(frame(f'{d}/f001.png', so), out)
