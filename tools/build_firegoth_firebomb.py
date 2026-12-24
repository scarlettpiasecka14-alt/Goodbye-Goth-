# Fire Goth fire bomb builder (23 Dec): Vidu green-screen clip -> transparent frame atlas 'bomb' added to assets/characters/firegoth/.
# Run: python3 tools/build_firegoth_firebomb.py frames_dir out_dir [edited_dir]
#  frames_dir  = the clip as f001.png...f097.png (24 fps, 1280x720: ffmpeg -i clip.mp4 f%03d.png)
#  edited_dir  = optional: any f0NN.png in here replaces the same frame (Scarlett's tongue-free repaints)
# Every 2nd frame (the odd numbers) is kept = 12 fps like her other clips. Same keying as build_firegoth_assets.py, plus: the "Vidu AI" watermark
# (bottom right) is wiped, and the right edge of the picture fades out over 60 px so the beam does not end in a hard cut.
import sys, os, json, numpy as np
from PIL import Image
from scipy import ndimage as ndi
SCALE = .75
ZOOM = 1.045   # her figure in this clip is 4.5% bigger than in her walk / Ring of Fire clips (721 vs ~690 video px tall); recorded in the atlas scale so she draws the same size
def key(path):
    a = np.array(Image.open(path).convert('RGB')).astype(np.float32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    gd = g - np.maximum(r, b)
    al = 1 - np.clip((gd - 14) / (46 - 14), 0, 1)
    hz = np.where((g > 130) & (b < g - 40) & (r < 225), np.clip((-gd - 6) / 40, 0, 1), 1)
    al = np.minimum(al, hz)   # the glow turns the green screen olive-yellow (green still ahead of blue, red level with green): that haze is not part of her, only real fire (red well ahead of green) stays
    g2 = np.minimum(g, np.maximum(r, b) * 0.93)
    # glow edges are fire mixed with green: take the green back out (colour = (pixel - (1-alpha) * screen) / alpha) so no yellow-green halo is left
    bg = np.array([114., 190., 100.], np.float32); a3 = np.clip(al, .08, 1)[..., None]
    mix = (np.dstack([r, g, b]) - (1 - a3) * bg) / a3
    soft = (al < .98)[..., None]
    r, g2, b = [np.where(soft[..., 0], np.clip(mix[..., k], 0, 255), c) for k, c in enumerate((r, g2, b))]
    al = np.where(al < .06, 0, al)
    m = al > .5
    lab, n = ndi.label(m)
    if n:
        sizes = ndi.sum(m, lab, range(1, n + 1))
        keep = np.isin(lab, [i + 1 for i, s in enumerate(sizes) if s > 1500])
        al = al * ndi.binary_dilation(keep, iterations=6)
    al[640:, 1040:] = 0                                   # the Vidu watermark
    xs = np.arange(al.shape[1], dtype=np.float32)
    al = al * np.clip((al.shape[1] - 2 - xs) / 60, 0, 1)[None, :]   # soft right edge
    return np.dstack([r, g2, b]).astype(np.uint8), (al * 255).astype(np.uint8)
def main(fd, out, ed=None):
    crops = []
    for i in range(1, 98, 2):
        p = f'{fd}/f{i:03d}.png'
        if ed and os.path.exists(f'{ed}/f{i:03d}.png'): p = f'{ed}/f{i:03d}.png'
        rgb, al = key(p)
        ys, xs = np.where(al > 30)
        crops.append((rgb, al, xs.min(), xs.max() + 1, ys.min(), ys.max() + 1))
    rgb, al = crops[0][0], crops[0][1]; ys, xs = np.where(al > 160)   # floor + boots from the first (standing) frame (solid pixels only, so a faint ground shadow does not count)
    ay = float(ys.max()); ax = float(np.median(xs[ys > ys.max() - 50]))
    sheet_w = 4096; x = y = rowh = 0; placed = []
    for rgb, al, x0, x1, y0, y1 in crops:
        w, h = int((x1 - x0) * SCALE) + 1, int((y1 - y0) * SCALE) + 1
        if x + w > sheet_w: x = 0; y += rowh + 2; rowh = 0
        placed.append((x, y, w, h)); x += w + 2; rowh = max(rowh, h)
    sheet = Image.new('RGBA', (sheet_w, y + rowh + 2), (0, 0, 0, 0)); rows = []
    for (rgb, al, x0, x1, y0, y1), (px, py, w, h) in zip(crops, placed):
        im = Image.fromarray(np.dstack([rgb[y0:y1, x0:x1], al[y0:y1, x0:x1]]), 'RGBA').resize((w, h), Image.LANCZOS)
        sheet.paste(im, (px, py)); rows.append([px, py, w, h, round((x0 - ax) / ZOOM, 1), round((y0 - ay) / ZOOM, 1)])
    sheet.save(f'{out}/atlas/bomb.webp', 'WEBP', quality=92, method=6)
    data = json.load(open(f'{out}/atlas_data.json')); data['bomb'] = {'scale': SCALE * ZOOM, 'frames': rows}
    json.dump(data, open(f'{out}/atlas_data.json', 'w'))
    print('bomb', len(rows), sheet.size, 'anchor', ax, ay)
if __name__ == '__main__':
    main(*sys.argv[1:4])
