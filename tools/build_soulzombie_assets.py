#!/usr/bin/env python3
"""Soul Vault Zombie Goth art builder (V11.69): Scarlett's green-screen "scratch projectile" clip -> one transparent frame sheet.
Usage (from the repo root):  build_soulzombie_assets.py <frames_dir> <out_dir>
  frames_dir holds the video frames as 001.png ... (ffmpeg -i clip.mp4 -vf fps=24 frames/%03d.png)
Steps: key out the green and the green spill on her hair, wipe the "Vidu AI" watermark corner, crop every frame to its own box, pack ALL 24 fps frames
into one webp sheet (every frame during the scratch, every 2nd elsewhere) at 0.6 scale (she is drawn about 380 px tall in game from a 700 px tall video, so 0.6 stays sharp), and write the sheet's index.
atlas_data.json rows are [x, y, w, h, offX, offY] in ORIGINAL video pixels measured from her boots at the start of the clip (same convention as Fire Goth)."""
import sys, json, glob, numpy as np
from PIL import Image
from scipy import ndimage as ndi
SCALE = .6
def key(path):
    a = np.array(Image.open(path).convert('RGB')).astype(np.float32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    gd = g - np.maximum(r, b)
    al = 1 - np.clip((gd - 14) / (46 - 14), 0, 1)
    bg = np.median(a[:40, :40].reshape(-1, 3), axis=0)     # the screen's own green (top-left corner)
    A = np.clip(al, .08, 1)[..., None]
    fg = np.clip((a - (1 - A) * bg) / A, 0, 255)           # un-mix the green from half-see-through edge pixels (fixes the yellow-green fringe on the red scratch)
    a = np.where(al[..., None] < .98, fg, a); r, g, b = a[..., 0], a[..., 1], a[..., 2]
    g2 = np.minimum(g, np.maximum(r, b) * 0.93)          # take the green cast off her hair edges
    al[650:, 1120:] = 0                                   # Vidu watermark (bottom right)
    m = al > .5
    lab, n = ndi.label(m)
    if n:
        sizes = ndi.sum(m, lab, range(1, n + 1))
        keep = np.isin(lab, [i + 1 for i, s in enumerate(sizes) if s > 400])    # keeps the red scratch streak (small) and drops specks
        al = al * ndi.binary_dilation(keep, iterations=6)
    return np.dstack([r, g2, b]).astype(np.uint8), (al * 255).astype(np.uint8)
if __name__ == '__main__':
    fd, out = sys.argv[1:3]
    files = sorted(glob.glob(f'{fd}/*.png'))
    KEEP = [i for i in range(len(files)) if 28 <= i <= 50 or i % 2 == 0]   # every frame through the scratch itself (frames 29-51), every 2nd elsewhere: sharp where it matters, half the memory
    files = [files[i] for i in KEEP]
    crops = []
    for f in files:
        rgb, al = key(f); ys, xs = np.where(al > 30)
        crops.append((rgb, al, xs.min(), xs.max() + 1, ys.min(), ys.max() + 1))
    rgb, al = crops[0][0], crops[0][1]; ys, xs = np.where(al > 30)
    ay = float(ys.max()); ax = float(np.median(xs[ys > ys.max() - 50]))   # boots at the start of the clip = her anchor
    sheet_w = 4096; x = y = rowh = 0; placed = []
    for c in crops:
        w, h = int((c[3] - c[2]) * SCALE) + 1, int((c[5] - c[4]) * SCALE) + 1
        if x + w > sheet_w: x = 0; y += rowh + 2; rowh = 0
        placed.append((x, y, w, h)); x += w + 2; rowh = max(rowh, h)
    sheet = Image.new('RGBA', (sheet_w, y + rowh + 2), (0, 0, 0, 0)); rows = []
    for (rgb, al, x0, x1, y0, y1), (px, py, w, h) in zip(crops, placed):
        im = Image.fromarray(np.dstack([rgb[y0:y1, x0:x1], al[y0:y1, x0:x1]]), 'RGBA').resize((w, h), Image.LANCZOS)
        sheet.paste(im, (px, py)); rows.append([px, py, w, h, round(x0 - ax, 1), round(y0 - ay, 1)])
    sheet.save(f'{out}/atlas/scratch.webp', 'WEBP', quality=90, method=6)
    json.dump({'scratch': {'scale': SCALE, 'fps': 24, 'frames': rows, 't': KEEP}}, open(f'{out}/atlas_data.json', 'w'))
    print(len(rows), 'frames', sheet.size, 'anchor', ax, ay)
