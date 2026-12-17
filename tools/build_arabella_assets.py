"""Build Arabella's sprite sheets from Scarlett's green-screen clips.

usage: python3 tools/build_arabella_assets.py OMEN.mp4 WHIP.mp4 HURT.mp4 LEGS.png [out_dir]

 * keying: tools/arabella_key.py (soft alpha, glow un-mixing)
 * hurt clip is cut off at the boots, so clean boots from Scarlett's legs PNG are placed under the legs
 * every 2nd video frame (12 fps), half size, each frame cropped to its own bounding box and
   shelf-packed into sheets no bigger than 4096 x 4096
 * atlas rows are [x, y, w, h, offX, offY] in sheet pixels / original video pixels relative to the anchor
"""
import sys, os, json
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import arabella_key as K

SCALE, STEP, MAXW, MAXH = 0.5, 2, 4096, 4096

def patch_boots(frames, legs_png, top=712, lx=921, rx=984, s=0.27):
    png = Image.open(legs_png).convert('RGBA')
    def part(box, cx, tp):
        c = np.array(png.crop(box)).astype(np.float32); c[..., :3] *= c[..., 3:] / 255
        im = Image.fromarray(c.round().astype(np.uint8), 'RGBA').resize(
            (int((box[2]-box[0])*s), int((box[3]-box[1])*s)), Image.LANCZOS)
        b = np.array(im).astype(np.float32); a = b[..., 3:] / 255
        b[..., :3] = np.where(a > .01, b[..., :3] / np.maximum(a, .01), 0)
        return np.clip(b, 0, 255), (int((cx-box[0])*s), int((tp-box[1])*s))
    L, (lcx, ltop) = part((130, 780, 500, 1536), 310, 790)
    R, (rcx, rtop) = part((660, 870, 910, 1536), 770, 885)
    H2 = top - ltop + L.shape[0] + 10
    out = np.zeros((len(frames), H2, K.W, 4), np.uint8); out[:, :K.H] = frames
    def under(cv, p, x0, y0):            # new boots go UNDER whatever is already there
        ph, pw = p.shape[:2]
        base = cv[y0:y0+ph, x0:x0+pw].astype(np.float32); ba = base[..., 3:] / 255
        pa = p[..., 3:] / 255
        oa = ba + pa * (1 - ba)
        oc = (base[..., :3] * ba + p[..., :3] * pa * (1 - ba)) / np.maximum(oa, 1e-4)
        cv[y0:y0+ph, x0:x0+pw] = np.dstack([oc, oa * 255]).round().astype(np.uint8)
    for i in range(len(out)):
        under(out[i], L, lx - lcx, top - ltop)
        under(out[i], R, rx - rcx, top - rtop)
    return out

def tight(fr):
    a = fr[..., 3] > 20
    ys = np.where(a.sum(1) >= 2)[0]; xs = np.where(a.sum(0) >= 2)[0]
    return xs[0], xs[-1] + 1, ys[0], ys[-1] + 1

def pack(name, frames, anchor, out_dir):
    idx = list(range(0, len(frames), STEP))
    cells = []
    for i in idx:
        fr = frames[i]; x0, x1, y0, y1 = tight(fr); x0 = max(x0-3, 0); y0 = max(y0-3, 0)
        x1 = min(x1+3, fr.shape[1]); y1 = min(y1+3, fr.shape[0])
        c = fr[y0:y1, x0:x1].astype(np.float32); a = c[..., 3:] / 255
        pm = np.dstack([c[..., :3] * a, c[..., 3:]]).round().astype(np.uint8)
        w, h = max(int((x1-x0)*SCALE), 1), max(int((y1-y0)*SCALE), 1)
        im = Image.fromarray(pm, 'RGBA').resize((w, h), Image.LANCZOS)
        b = np.array(im).astype(np.float32); al = b[..., 3:] / 255
        b[..., :3] = np.where(al > .01, b[..., :3] / np.maximum(al, .01), 0)
        cells.append((Image.fromarray(np.clip(b, 0, 255).round().astype(np.uint8), 'RGBA'),
                      x0 - anchor[0], y0 - anchor[1]))
    sheets, rows = [], []          # rows[i] = [sheet, x, y, w, h, offX, offY]
    x = y = rowh = 0; cur = []
    for im, ox, oy in cells:
        w, h = im.size
        if x + w + 2 > MAXW: x = 0; y += rowh + 2; rowh = 0
        if y + h > MAXH: sheets.append(cur); cur = []; x = y = rowh = 0
        cur.append((im, x, y)); rows.append([len(sheets), int(x), int(y), int(w), int(h), int(ox), int(oy)]); x += w + 2; rowh = max(rowh, h)
    sheets.append(cur)
    files = []
    for si, items in enumerate(sheets):
        W = max(x + im.size[0] for im, x, y in items); H = max(y + im.size[1] for im, x, y in items)
        sh = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        for im, x, y in items: sh.paste(im, (x, y))
        fn = f'{name}-{si}.webp'; sh.save(os.path.join(out_dir, fn), quality=92, alpha_quality=100, method=4)
        files.append({'file': fn, 'w': W, 'h': H})
        print(' ', fn, W, H, os.path.getsize(os.path.join(out_dir, fn)) // 1024, 'KB')
    return {'scale': SCALE, 'fps': 24 // STEP, 'anchor': list(map(int, anchor)), 'sheets': files, 'frames': rows}

def anchor_of(fr, y_extra=0):
    a = fr[..., 3] > 128
    ys = np.where(a.sum(1) >= 2)[0]; yb = ys[-1]
    xs = np.where(a[yb-12:yb+1].any(0))[0]
    return ((xs[0] + xs[-1]) // 2, yb + 1)

if __name__ == '__main__':
    omen, whip, hurt, legs = sys.argv[1:5]
    out_dir = sys.argv[5] if len(sys.argv) > 5 else 'assets/level3/arabella'
    os.makedirs(out_dir, exist_ok=True)
    data = {}
    for name, path in (('omen', omen), ('whip', whip), ('hurt', hurt)):
        print(name)
        frames = np.stack([K.key_frame(f) for f in K.read_frames(path)])
        if name == 'hurt':
            frames = patch_boots(frames, legs)
        anc = anchor_of(frames[0])
        data[name] = pack(name, frames, anc, out_dir)
        data[name]['feetCutOffInVideo'] = name == 'omen'
    json.dump(data, open(os.path.join(out_dir, 'atlas_data.json'), 'w'))
