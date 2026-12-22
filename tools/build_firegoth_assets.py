# Fire Goth art builder: green-screen videos -> transparent frame atlases (run: python3 tools/build_firegoth_assets.py walk_dir ring_dir out_dir).
# walk_dir / ring_dir hold the video frames as f001.png...; frames are keyed (green removed + green spill removed), every 2nd frame kept (12 fps),
# cropped to their own bounding box and packed into one webp sheet per clip. atlas_data.json rows are [x, y, w, h, offX, offY]
# in ORIGINAL video pixels relative to her feet (anchor), same convention as the other characters' atlases.
import sys, json, numpy as np
from PIL import Image
from scipy import ndimage as ndi
SCALE = .75
def key(path):
    a = np.array(Image.open(path).convert('RGB')).astype(np.float32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    gd = g - np.maximum(r, b)
    al = 1 - np.clip((gd - 14) / (46 - 14), 0, 1)
    g2 = np.minimum(g, np.maximum(r, b) * 0.93)
    m = al > .5
    lab, n = ndi.label(m)
    if n:
        sizes = ndi.sum(m, lab, range(1, n + 1))
        keep = np.isin(lab, [i + 1 for i, s in enumerate(sizes) if s > 1500])
        al = al * ndi.binary_dilation(keep, iterations=6)
    return np.dstack([r, g2, b]).astype(np.uint8), (al * 255).astype(np.uint8)
def build(frames_dir, n, name, out, anchor_from=None):
    crops = []
    for i in range(1, n + 1, 2):
        rgb, al = key(f'{frames_dir}/f{i:03d}.png')
        ys, xs = np.where(al > 30)
        crops.append((rgb, al, xs.min(), xs.max() + 1, ys.min(), ys.max() + 1))
    # anchor = middle of her boots, floor line (measured on the first / every frame: boots = bottom 50 rows of the body)
    fx, fy = [], []
    for rgb, al, x0, x1, y0, y1 in crops[:1] if anchor_from == 'first' else crops:
        body = al.copy(); body[:, :] = body
        ys, xs = np.where(al[: , :] > 30)
        low = ys.max() if anchor_from != 'first' else ys.max()
        sel = (ys > low - 50)
        fx.append(np.median(xs[sel])); fy.append(low)
    ax, ay = float(np.median(fx)), float(np.median(fy))
    if anchor_from == 'first':   # fire ring dips below her boots: take the floor from the boots, not the ring
        rgb, al = crops[0][0], crops[0][1]; ys, xs = np.where(al > 30); ay = float(ys.max()); ax = float(np.median(xs[ys > ys.max() - 50]))
    sheet_w = 4096; x = y = rowh = 0; rows = []; placed = []
    for rgb, al, x0, x1, y0, y1 in crops:
        w, h = int((x1 - x0) * SCALE) + 1, int((y1 - y0) * SCALE) + 1
        if x + w > sheet_w: x = 0; y += rowh + 2; rowh = 0
        placed.append((x, y, w, h)); x += w + 2; rowh = max(rowh, h)
    sheet = Image.new('RGBA', (sheet_w, y + rowh + 2), (0, 0, 0, 0))
    for (rgb, al, x0, x1, y0, y1), (px, py, w, h) in zip(crops, placed):
        im = Image.fromarray(np.dstack([rgb[y0:y1, x0:x1], al[y0:y1, x0:x1]]), 'RGBA').resize((w, h), Image.LANCZOS)
        sheet.paste(im, (px, py))
        rows.append([px, py, w, h, round(x0 - ax, 1), round(y0 - ay, 1)])
    sheet.save(f'{out}/atlas/{name}.webp', 'WEBP', quality=92, method=6)
    print(name, len(rows), sheet.size, 'anchor', ax, ay)
    return {'scale': SCALE, 'frames': rows}
if __name__ == '__main__':
    wd, rd, out = sys.argv[1:4]
    data = {'walk': build(wd, 97, 'walk', out), 'ring': build(rd, 121, 'ring', out, 'first')}
    json.dump(data, open(f'{out}/atlas_data.json', 'w'))
