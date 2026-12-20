"""Measures where Olly's eyes are in every combat picture (for the acid-delirium spiral eyes).
Finds the near-white eye blobs in the top half of each picture, then writes js/engine/olly-acid-eyes-data.js.
Run from the repo root:  python3 tools/measure_olly_eyes.py
Positions are fractions of the picture (x of width, y of height); r is the spiral radius as a fraction of height."""
import glob, json, os
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

C = 'assets/characters'
SETS = {   # folder -> files measured by detection
    'olly-combat-walk': sorted(glob.glob(f'{C}/olly-combat-walk/walk-*.webp')),
    'olly-walk-crouch': sorted(glob.glob(f'{C}/olly-walk-crouch/crouch-*.webp')),
    'combat': [f'{C}/combat/olly-{n}-{i}.webp' for n, k in (('jump', 3), ('dodge', 5), ('punch', 5), ('heavy', 5)) for i in range(1, k + 1)],
}
R = 0.032            # near eye radius, as a fraction of picture height
FAR = 0.55           # the far eye is drawn this much smaller

def blobs(p):
    im = np.array(Image.open(p).convert('RGBA')).astype(int); h, w = im.shape[:2]
    r, g, b, a = im[..., 0], im[..., 1], im[..., 2], im[..., 3]
    white = (a > 200) & (r > 215) & (g > 210) & (b > 205) & (abs(r - b) < 30)
    white[int(h * .5):] = False
    lab, n = ndi.label(white); out = []
    for i in range(1, n + 1):
        ys, xs = np.where(lab == i)
        if len(ys) >= 12: out.append((len(ys), xs.mean() / w, ys.mean() / h))
    return sorted(out, reverse=True)

data = {}
for folder, files in SETS.items():
    for p in files:
        key = f'{folder}/{os.path.basename(p)[:-5]}'
        b = blobs(p)
        if not b: continue
        eyes = [[round(b[0][1], 3), round(b[0][2], 3), R]]
        for a2, x2, y2 in b[1:3]:   # a small blob just right of the big one, level with it = the far eye
            if a2 >= .08 * b[0][0] and .04 < x2 - b[0][1] < .2 and abs(y2 - b[0][2]) < .02:
                eyes.append([round(x2, 3), round(y2, 3), round(R * FAR, 3)]); break
        data[key] = eyes

# Hand-measured (squinting / turned faces, and the front-on idle, where the white-blob finder is unreliable)
data['characters/olly'] = data['combat/olly-idle'] = [[.524, .214, .03], [.603, .214, .03]]
data['combat/olly-hurt-1'] = [[.53, .22, .026]]
data['combat/olly-hurt-2'] = [[.505, .22, .026]]
data['combat/olly-hurt-3'] = [[.573, .232, .028], [.669, .234, .02]]
data['combat/olly-hurt-4'] = [[.566, .243, .028], [.70, .246, .02]]
data['combat/olly-hurt-5'] = [[.659, .266, .028]]
data['combat/olly-hurt-6'] = [[.678, .28, .028]]
data['combat/olly-heavy-4'] = [[.505, .305, R], [.588, .319, round(R * FAR, 3)]]

with open('js/engine/olly-acid-eyes-data.js', 'w') as f:
    f.write('// Made by tools/measure_olly_eyes.py - do not edit by hand. [x, y, radius] as fractions of each Olly picture.\n')
    f.write('export const OLLY_EYES = ' + json.dumps(data, separators=(',', ':')) + ';\n')
print(len(data), 'pictures measured')
