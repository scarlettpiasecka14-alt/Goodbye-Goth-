# Packs Scarlett's Pink Princess frames (branch claude/project-thread-bgytb4, 1440x1440 transparent PNGs) into two small sheets for Level 4's boss preview.
# Pictures are only trimmed and scaled, never redrawn. Run: python3 tools/build_level4_boss_preview.py <folder holding PGwalk/ and PGdancing/>
import sys, glob, json, os
from PIL import Image
SRC, OUT, H = sys.argv[1], 'assets/characters/pinkprincess/preview', 560
os.makedirs(OUT, exist_ok=True); info = {}
for clip in ('PGwalk', 'PGdancing'):
    ims = [Image.open(f).convert('RGBA') for f in sorted(glob.glob(f'{SRC}/{clip}/frames/*.png'))]
    bbs = [i.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox() for i in ims]
    box = (min(b[0] for b in bbs), min(b[1] for b in bbs), max(b[2] for b in bbs), max(b[3] for b in bbs))
    k = H / (box[3] - box[1]); w = round((box[2] - box[0]) * k); cols = 8; rows = -(-len(ims) // cols)
    sheet = Image.new('RGBA', (cols * w, rows * H))
    for n, i in enumerate(ims): sheet.paste(i.crop(box).resize((w, H), Image.LANCZOS), ((n % cols) * w, (n // cols) * H))
    name = {'PGwalk': 'walk', 'PGdancing': 'dance'}[clip]
    sheet.save(f'{OUT}/{name}.webp', quality=86, method=4)
    info[name] = dict(w=w, h=H, cols=cols, n=len(ims)); print(name, info[name], sheet.size, os.path.getsize(f'{OUT}/{name}.webp'), 'height of figure', H)
print(json.dumps(info))
