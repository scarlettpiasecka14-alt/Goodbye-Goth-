"""The iPhone Zombie Goth's Vidu clips -> frame sheets, in the pixels of her own picture (she is 1485 tall in it, feet in the middle at 352).
Run from the repo folder, once per clip:  ffmpeg -i <clip>.mp4 -vf fps=24 <folder>/f%03d.png   then   python3 tools/build_phonezombie_clips.py <clip> <folder>
Every clip opens on iphone-zombie-goth-START-60.png, so her size and place are known: 432 px tall, feet at x = 635.4, soles at y = 576.
To add a clip: put its name and the pictures to keep in CLIPS. The fight uses a sheet as soon as it is in atlas_data.json (names it knows: hurt, heavy, count, walk, kick, swipe, snort, duvet, death)."""
import os, sys, json
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build_tiktok_art import key
OUT, FEET, SOLE, K = 'assets/characters/phonezombie', 635.4, 576, 1485 / 432
def clean(path):   # the shared green-screen key, then the last of the green taken out of her hair and the phone's light (nothing she wears is green, so green never beats her blue or red)
    c = key(path); r, g, b = [c[..., i].astype(np.float32) for i in range(3)]
    c[..., 1] = np.minimum(g, np.maximum(r, r * .3 + b * .7)).astype(np.uint8); return c
CLIPS = {
    # light hits: thrown back, then straight to upright again, without the big swing forward towards Olly. Heavy hits: the whole thing.
    'count': {'count': list(range(1, 62))},   # the 3-2-1: a huge yawn. After 61 she stands still
    'hurt': {'hurt': [9, 10, 12, 13, 14, 15, 16, 40, 42, 44, 47], 'heavy': [9, 10, 12, 13, 14, 15, 16, 17, 18, 20, 21, 22, 24, 26, 27, 28, 29, 30, 32, 34, 36, 38, 40, 42, 44, 47]},
}
def pack(name, frames, wide=2400):
    rows, x, y, tall = [], 0, 0, 0
    for c in frames:
        ys, xs = np.where(c[..., 3] > 8); x0, y0, x1, y1 = xs.min(), ys.min(), xs.max() + 1, ys.max() + 1; w, h = x1 - x0, y1 - y0
        if x + w > wide: x, y, tall = 0, y + tall + 2, 0
        rows.append((c[y0:y1, x0:x1], [int(v) for v in (x, y, w, h)] + [round(float((x0 - FEET) * K), 1), round(float((y0 - SOLE) * K), 1)])); x += w + 2; tall = max(tall, h)
    s = Image.new('RGBA', (max(r[0] + r[2] for _, r in rows), int(y + tall)))
    for f, r in rows: s.paste(Image.fromarray(f), (r[0], r[1]))
    os.makedirs(OUT + '/atlas', exist_ok=True); s.save(f'{OUT}/atlas/{name}.webp', quality=92, method=6)
    j = OUT + '/atlas_data.json'; d = json.load(open(j)) if os.path.exists(j) else {}
    d[name] = {'k': round(K, 5), 'frames': [r for _, r in rows]}; json.dump(d, open(j, 'w')); print(name, len(rows), s.size)
if __name__ == '__main__':
    clip, src = sys.argv[1:3]
    for name, ns in CLIPS[clip].items(): pack(name, [clean(f'{src}/f{n:03d}.png') for n in ns])
