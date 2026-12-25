# Fire Goth clips builder (23 Dec): her Vidu green-screen clips (hurt, claw, death, 3-2-1 countdown) -> transparent frame atlases in assets/characters/firegoth/.
# Run: python3 tools/build_firegoth_clips.py clips_dir out_dir [edited_dir]
#  clips_dir/<name>/f001.png ...   <name> = hurt | claw | death | count | bomb   (ffmpeg -i clip.mp4 <name>/f%03d.png; 24 fps, 1280x720)
#  edited_dir/<name>/f0NN.png      optional: any frame in here replaces the same frame (e.g. Scarlett's tongue-free repaints)
# Same keying as build_firegoth_firebomb.py (every 2nd frame kept = 12 fps). Two repairs on top:
#  death : the clip cuts off her hair and skull at the top of the picture. Her hurt clip shows the same head complete, so the missing top of the head is cut
#          from the best-matching hurt frame, slid into place, and blended in (a 90 px strip is added above the picture for it).
#  count : the 3-2-1 clip cuts her off at the boot tops. Her boots hardly move, so the boots come from the first frame of the fire bomb clip,
#          enlarged 1.12x to match this clip's zoom, and blended in at the boot tops (her own legs stay).
import sys, os, json, numpy as np
from PIL import Image
from scipy.signal import fftconvolve
sys.path.insert(0, os.path.dirname(__file__))
from build_firegoth_firebomb import key
SCALE = .75
CLIPS = {'hurt': 73, 'claw': 73, 'death': 121, 'count': 97}
ZOOMS = {'hurt': 1.027, 'claw': 1.03, 'death': 1.10, 'count': 1.17}   # each clip's figure vs her walk / Ring of Fire clips (head-to-boots height, ~690 video px), recorded in the atlas scale so she draws the same size
LEG_ZOOM, COUNT_OY, COUNT_DX, COUNT_JOIN, COUNT_FEATHER = 1.12, -40, -7, 640, 30   # join at the boot tops (her own legs stay, only the boots come from the bomb clip)
def load(base, ed, name, i):
    p = f'{base}/{name}/f{i:03d}.png'
    if ed and os.path.exists(f'{ed}/{name}/f{i:03d}.png'): p = f'{ed}/{name}/f{i:03d}.png'
    rgb, al = key(p); return np.dstack([rgb, al])
def over(top, bot):
    ta = top[..., 3:] / 255.; ba = bot[..., 3:] / 255.; oa = ta + ba * (1 - ta)
    c = (top[..., :3] * ta + bot[..., :3] * ba * (1 - ta)) / np.maximum(oa, 1e-6)
    return np.dstack([c, oa * 255])
def best_shift(D, H, band=(0, 70)):
    a = (D[band[0]:band[1], :, 3] > 100).astype(np.float32); best = None
    for dy in range(-120, 40, 4):
        ys = np.arange(band[0], band[1]) - dy; ok = (ys >= 0) & (ys < 720)
        if ok.sum() < 40: continue
        h = (H[ys[ok], :, 3] > 100).astype(np.float32); d = a[ok]
        corr = fftconvolve(d, h[::-1, ::-1], mode='full'); k = np.unravel_index(corr.argmax(), corr.shape)
        score = corr.max() / (d.sum() + h.sum() - corr.max() + 1)
        if best is None or score > best[0]: best = (score, dy, k[1] - (H.shape[1] - 1))
    return best
PAD = 90
def death_params(D, hurts):
    """Best hurt frame + shift for one cut-off death frame (None when the head is not cut)."""
    top = D[0:3, :, :]; r, g, b, al = top[..., 0], top[..., 1], top[..., 2], top[..., 3]
    lum = (r + g + b) / 3.; hair = (al > 30) & ((lum < 110) | (r > g * 1.4))   # smoke is pale grey: contact with the top edge by smoke alone needs no hair patch
    if hair.any(axis=0).sum() < 40: return None
    best = None
    for k, H in enumerate(hurts):
        r = best_shift(D, H)
        if best is None or r[0] > best[0]: best = (r[0], k, r[1], r[2])
    return best
def smooth_params(params, win=2):
    """Median-smooth hurt index, dy and dx over neighbouring frames so the patch never jumps from one frame to the next."""
    out = list(params)
    for i, p in enumerate(params):
        if p is None: continue
        nb = [q for q in params[max(0, i - win):i + win + 1] if q is not None]
        med = lambda j: int(np.median([q[j] for q in nb]))
        out[i] = (p[0], med(1), med(2), med(3))
    return out
def fix_death(D, hurts, par):
    D = D.astype(np.float32)
    out = np.zeros((720 + PAD, 1280, 4), np.float32); out[PAD:] = D
    if par is None:
        if (D[0, :, 3] > 30).any(): out[..., 3] *= np.clip((np.arange(720 + PAD)[:, None] - PAD) / 40., 0, 1)   # cut hair fades out instead of a hard line
        return out   # head not cut: the strip stays empty so every frame has the same size
    _, k, dy, dx = par; H = hurts[k]
    out[..., 3] *= np.clip((np.arange(720 + PAD)[:, None] - PAD) / 30., 0, 1) ** 0.8 * (np.arange(720 + PAD)[:, None] < PAD + 40) + (np.arange(720 + PAD)[:, None] >= PAD + 40)   # blend her cut edge into the patch instead of a hard line
    layer = np.zeros_like(out); ys = np.arange(720) + PAD + dy; ok = (ys >= 0) & (ys < 720 + PAD)
    layer[ys[ok]] = np.roll(H, dx, axis=1)[ok]
    layer[..., 3] *= np.clip((PAD + 40 - np.arange(720 + PAD)[:, None]) / 14., 0, 1)   # hurt hair only above and just under the cut line
    return over(out, layer) if False else over(layer, out)   # her real frame stays on top; the hurt hair only fills what is missing above her
def legs_on(C, Bm):
    h, w = 720, 1280; Cf = C.astype(np.float32); PB = 200
    sb = np.array(Image.fromarray(Bm).resize((int(w * LEG_ZOOM), int(h * LEG_ZOOM)), Image.LANCZOS)).astype(np.float32)
    out = np.zeros((h + PB, w, 4), np.float32); out[:h] = Cf; layer = np.zeros_like(out)
    xs = np.arange(w) - COUNT_DX; okx = (xs >= 0) & (xs < sb.shape[1])
    for y in range(COUNT_JOIN - COUNT_FEATHER, h + PB):
        sy = y + COUNT_OY
        if sy >= sb.shape[0]: break
        layer[y][okx] = sb[sy][xs[okx]]
    f = np.clip((np.arange(h + PB)[:, None] - (COUNT_JOIN - COUNT_FEATHER)) / COUNT_FEATHER, 0, 1)
    la = layer[..., 3:] / 255. * f[..., None]; oa = out[..., 3:] / 255.
    ca = la + oa * (1 - la); cc = (layer[..., :3] * la + out[..., :3] * oa * (1 - la)) / np.maximum(ca, 1e-6)
    return np.dstack([cc, ca * 255])
def pack(frames, name, out, zoom=1.0, lying_from=None):
    crops = []
    a0 = frames[0][..., 3]; ys, xs = np.where(a0 > 160)   # floor + boots from the first (standing) frame (solid pixels only)
    ay = float(ys.max()); ax = float(np.median(xs[ys > ys.max() - 50]))
    for i, f in enumerate(frames):
        al = f[..., 3]; yy, xx = np.where(al > 30)
        shift = 0
        if lying_from is not None and i >= lying_from:   # she is on the floor: sit her bottom edge on the floor line, not floating
            solid = np.where(al > 160)[0]; shift = max(0, ay - solid.max()) if len(solid) else 0
        crops.append((f, xx.min(), xx.max() + 1, yy.min(), yy.max() + 1, shift))
    sw = 4096; x = y = rowh = 0; placed = []
    for f, x0, x1, y0, y1, sh in crops:
        w, h = int((x1 - x0) * SCALE) + 1, int((y1 - y0) * SCALE) + 1
        if x + w > sw: x = 0; y += rowh + 2; rowh = 0
        placed.append((x, y, w, h)); x += w + 2; rowh = max(rowh, h)
    sheet = Image.new('RGBA', (sw, y + rowh + 2), (0, 0, 0, 0)); rows = []
    for (f, x0, x1, y0, y1, sh), (px, py, w, h) in zip(crops, placed):
        im = Image.fromarray(f[y0:y1, x0:x1].astype(np.uint8), 'RGBA').resize((w, h), Image.LANCZOS)
        sheet.paste(im, (px, py)); rows.append([px, py, w, h, round((x0 - ax) / zoom, 1), round((y0 - ay + sh) / zoom, 1)])
    sheet.save(f'{out}/atlas/{name}.webp', 'WEBP', quality=90, method=6)
    print(name, len(rows), sheet.size, 'anchor', ax, ay)
    return {'scale': SCALE * zoom, 'frames': rows}
def main(base, out, ed=None):
    only = os.environ.get('ONLY')   # e.g. ONLY=count rebuilds just that clip
    data = json.load(open(f'{out}/atlas_data.json'))
    odd = lambda n: range(1, n + 1, 2)
    if only == 'count':
        bomb1 = load(base, ed, 'bomb', 1)
        data['count'] = pack([legs_on(load(base, ed, 'count', i), bomb1) for i in odd(CLIPS['count'])], 'count', out, zoom=ZOOMS['count'])
        json.dump(data, open(f'{out}/atlas_data.json', 'w')); return
    hurt = [load(base, ed, 'hurt', i) for i in odd(CLIPS['hurt'])]
    data['hurt'] = pack(hurt, 'hurt', out, zoom=ZOOMS['hurt'])
    data['claw'] = pack([load(base, ed, 'claw', i) for i in odd(CLIPS['claw'])], 'claw', out, zoom=ZOOMS['claw'])
    hs = [h.astype(np.float32) for h in hurt[::2]]
    raw = [load(base, ed, 'death', i) for i in odd(CLIPS['death'])]
    own = [d.astype(np.float32) for d in raw[:8] if not (d[0, :, 3] > 30).any()]   # her own uncut opening frames are the best head donors for the first cut frames
    par = smooth_params([death_params(d.astype(np.float32), hs + own) for d in raw])
    par = [None if (i <= 3 and p is not None) else p for i, p in enumerate(par)]   # first frames: she rears back too fast for any donor head to line up, so her own hair just fades softly at the edge
    hs = hs + own
    dfr = [fix_death(d, hs, p) for d, p in zip(raw, par)]
    if only == 'death':
        data['death'] = pack(dfr, 'death', out, zoom=ZOOMS['death'], lying_from=40)
        json.dump(data, open(f'{out}/atlas_data.json', 'w')); return
    # anchor: the strip shifts everything down by PAD, so the standing feet are found on the first frame as usual
    data['death'] = pack(dfr, 'death', out, zoom=ZOOMS['death'], lying_from=40)
    bomb1 = load(base, ed, 'bomb', 1)
    cfr = [legs_on(load(base, ed, 'count', i), bomb1) for i in odd(CLIPS['count'])]
    data['count'] = pack(cfr, 'count', out, zoom=ZOOMS['count'])
    json.dump(data, open(f'{out}/atlas_data.json', 'w'))
if __name__ == '__main__':
    main(*sys.argv[1:4])
