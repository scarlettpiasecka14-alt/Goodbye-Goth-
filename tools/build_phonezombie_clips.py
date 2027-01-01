"""The iPhone Zombie Goth's Vidu clips -> frame sheets, in the pixels of her own picture (she is 1485 tall in it, feet in the middle at 352).
Run from the repo folder, once per clip:  ffmpeg -i <clip>.mp4 -vf fps=24 <folder>/f%03d.png   then   python3 tools/build_phonezombie_clips.py <clip> <folder>
Every clip opens on iphone-zombie-goth-START-60.png, so her size and place are known: 432 px tall, feet at x = 635.4, soles at y = 576.
To add a clip: put its name and the pictures to keep in CLIPS. The fight uses a sheet as soon as it is in atlas_data.json (hurt, heavy, count, walk, kick, swipe, snort, duvet, death)."""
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
    'walk': {'walk': list(range(1, 37))},                          # one full pair of steps: 37 is the same picture as 1
    'kick': {'kick': list(range(3, 24)) + list(range(25, 39))},    # up to 23 the slipper is on her foot. From 25 on it is gone: the game flies its own, so Vidu's is left out
    'swipe': {'swipe': list(range(2, 43)), 'snort': list(range(47, 73))},   # one clip, two moves. 21 to 32 is one whole swipe and goes round and round
    'duvet': {'duvet': list(range(1, 48, 2)) + [51, 66, 69, 71, 73, 83, 85, 90, 93]},   # wrapping up, then the still ones for as long as she stays in there
    'death': {'death': list(range(16, 47, 2)) + list(range(47, 62)) + [66, 76, 79, 82]},   # the first 15 hardly move. Her phone goes dark between 76 and 79
    'count': {'count': list(range(1, 62))},   # the 3-2-1: a huge yawn. After 61 she stands still
    'hurt': {'hurt': [9, 10, 12, 13, 14, 15, 16, 40, 42, 44, 47], 'heavy': [9, 10, 12, 13, 14, 15, 16, 17, 18, 20, 21, 22, 24, 26, 27, 28, 29, 30, 32, 34, 36, 38, 40, 42, 44, 47]},
}
# Vidu forgets her slipper as she falls and gives her a second sock: her own slipper is put back on that foot. Picture: (middle of the slipper, degrees turned)
SLIP = {50: (508, 528, 55), 51: (478, 522, 80), 52: (447, 515, 92), 53: (418, 498, 98), 54: (409, 480, 102), 55: (408, 468, 103), 56: (405, 465, 103), 57: (397, 473, 100), 58: (396, 492, 96), 59: (390, 512, 92)}
def slipper_on(c, n):
    x, y, turn = SLIP.get(n, (389, 524, 90)); im = Image.open(OUT + '/slipper.webp').convert('RGBA'); im = im.resize((round(320 / K), round(320 / K * im.height / im.width)), Image.LANCZOS).rotate(-turn, Image.BICUBIC, expand=True)
    f = Image.fromarray(c); f.alpha_composite(im, (round(x - im.width / 2), round(y - im.height / 2))); return np.array(f)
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
    for name, ns in CLIPS[clip].items(): pack(name, [slipper_on(clean(f'{src}/f{n:03d}.png'), n) if name == 'death' and n >= 50 else clean(f'{src}/f{n:03d}.png') for n in ns])
