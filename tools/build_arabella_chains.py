"""Arabella: Olly caught in the chains + the goat charge with Tom on its back (Scarlett's Vidu clips, 29 Dec 2026).
Usage: python3 build_arabella_chains.py <olly-chains.mp4> <goat-tom.mp4> <out-dir>   (the mp4s are NOT in the repo)
Both clips are flat green screen, 1280x720, 24 fps. Keys the green (soft edge + de-spill), removes the Vidu watermark, the floor shadow
(it is dark translucent green, so it keys out) and Olly's flat red floor star, packs transparent half-size frame sheets
(chains-0.webp, goatride-0.webp) and merges the 'trap' and 'goatride' entries into atlas_data.json.
Row format as the other clips: [sheet, x, y, w, h, offX, offY]: sheet px are HALF-size, offsets are video pixels from the anchor (feet centre / hooves)."""
import sys, json, subprocess, numpy as np
from PIL import Image
from scipy import ndimage as ndi
W, H = 1280, 720

def frames(path):
    p = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True, check=True)
    return np.frombuffer(p.stdout, np.uint8).reshape(-1, H, W, 3)

def key(f, drop_red_star=False, dbg=118, anchor=None):
    x = f.astype(np.float32); r, g, b = x[..., 0], x[..., 1], x[..., 2]
    d = g - np.maximum(r, b)                       # how green the pixel is
    a = 1 - np.clip((d - .22 * dbg) / (.45 * dbg), 0, 1)   # bare green (d about dbg) -> 0, anything not green -> 1
    a = ndi.grey_erosion(a, size=(3, 3)); a = ndi.gaussian_filter(a, .8)
    spill = np.maximum(0, g - np.maximum(r, b) - 2)
    x[..., 1] = g - spill * .9                      # clamp leftover green on the fringe
    if drop_red_star:                               # the clip's flat red star: pure bright red, thin
        yy, xx = np.mgrid[0:H, 0:W]
        zone = yy > anchor[1] - 120
        core = (r > 190) & (g < 150) & (b < 170) & (r - g > 70) & zone              # the star's bright lines (his crimson shoes are darker)
        a[ndi.binary_dilation(core, iterations=5)] = 0               # ...and their glow
        a[zone & ((xx < anchor[0] - 190) | (xx > anchor[0] + 150))] = 0   # the star's outer corners (he and his chains never reach that far)
        a[zone & (a < .75)] = 0                                      # leftover soft fringe round the floor
    a[640:, 1080:] = 0                              # Vidu watermark, bottom right
    return np.dstack([np.clip(x, 0, 255), a * 255]).astype(np.uint8)

def pack(rgba_list, anchor, name, out, step=1):
    """crop every frame to the union box (so frames line up), halve, lay out in rows on one sheet."""
    al = np.max([f[..., 3] for f in rgba_list], axis=0) > 20
    ys, xs = np.where(al); x0, x1, y0, y1 = xs.min() - 6, xs.max() + 6, ys.min() - 6, ys.max() + 6
    x0, y0 = max(0, x0 // 2 * 2), max(0, y0 // 2 * 2); x1, y1 = min(W, x1 // 2 * 2 + 2), min(H, y1 // 2 * 2 + 2)
    w, h = (x1 - x0) // 2, (y1 - y0) // 2
    cols = max(1, 3800 // w); rows = -(-len(rgba_list) // cols)
    sheet = Image.new('RGBA', (cols * w, rows * h)); fr = []
    for i, f in enumerate(rgba_list):
        im = Image.fromarray(f[y0:y1, x0:x1]).resize((w, h), Image.LANCZOS)
        cx, cy = (i % cols) * w, (i // cols) * h; sheet.paste(im, (cx, cy))
        fr.append([0, int(cx), int(cy), int(w), int(h), int(x0 - anchor[0]), int(y0 - anchor[1])])
    sheet.save(f'{out}/{name}-0.webp', 'WEBP', quality=88, alpha_quality=100, method=4)
    return {'fps': 12, 'scale': .5, 'anchor': [int(anchor[0]), int(anchor[1])], 'sheets': [{'file': f'{name}-0.webp', 'w': sheet.width, 'h': sheet.height}], 'frames': fr}

if __name__ == '__main__':
    olly, goat, out = sys.argv[1:4]
    mutter = sys.argv[4] if len(sys.argv) > 4 else None
    atlas = json.load(open(f'{out}/atlas_data.json'))
    # --- Olly in the chains: 0.5 s .. 4.0 s at 12 fps (every 2nd frame). Faces LEFT in the clip.
    fo = frames(olly)
    ref = key(fo[24], False, 67)   # 1.0 s: standing, chains round him: the shoes' bottom centre is the anchor
    m = ref[..., 3] > 128; m[:, :200] = False; m[:, 900:] = False
    ys, xs = np.where(m); ay = int(np.percentile(ys, 99.5)); ax = int(np.median(xs[ys > ay - 40]))
    print('anchor', ax, ay)
    idx = list(range(12, 96, 2)); ks = [key(fo[i], True, 67, (ax, ay)) for i in idx]
    atlas['trap'] = pack(ks, (ax, ay), 'chains', out); atlas['trap']['t0'] = 0.5
    # --- the goat with Tom: one gallop cycle (the clip repeats), faces RIGHT
    fg = frames(goat); kg = [key(f, False, 118) for f in fg]
    best = min(((np.abs(fg[i].astype(np.int16) - fg[j].astype(np.int16)).mean(), i, j) for i in range(0, 12) for j in range(i + 16, min(len(fg), i + 26))))
    print('goat loop', best); _, i0, j0 = best; seq = kg[i0:j0]
    al = np.max([f[..., 3] for f in seq], axis=0) > 128; ys, xs = np.where(al)
    atlas['goatride'] = pack(seq, (int((xs.min() + xs.max()) / 2), int(ys.max())), 'goatride', out); atlas['goatride']['fps'] = 24
    if mutter:   # 29 Dec: Arabella muttering (protection runes up): 2 s, faces RIGHT, whole body; one sway loops
        fm = frames(mutter); d0 = fm[5].astype(float); dbg = float(np.median(d0[:100, :100, 1] - np.maximum(d0[:100, :100, 0], d0[:100, :100, 2])))
        km = [key(f, False, dbg) for f in fm]
        best = min(((np.abs(fm[i].astype(np.int16) - fm[j].astype(np.int16)).mean(), i, j) for i in range(0, 8) for j in range(len(fm) - 10, len(fm))))
        print('mutter loop', best, 'bg d', dbg); _, i0, j0 = best; seq = km[i0:j0:2]
        al = np.max([f[..., 3] for f in seq], axis=0) > 128; ys, xs = np.where(al)
        low = ys > ys.max() - 30; atlas['mutter'] = pack(seq, (int(np.median(xs[low])), int(ys.max())), 'mutter', out)
        atlas['mutter']['figureH'] = int(ys.max() - ys.min())
    s = json.dumps(atlas); open(f'{out}/atlas_data.json', 'w').write(s)
    print({k: len(atlas[k]['frames']) for k in ('trap', 'goatride')})
