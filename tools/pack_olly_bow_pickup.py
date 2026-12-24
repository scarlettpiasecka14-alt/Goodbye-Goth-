"""Packs Scarlett's Vidu 'bow pick-up' clip (Olly picks the bow up off the grass, it glows pink and turns into his) into assets/characters/olly/bow/bow-transform.webp + .json.
Usage: python3 tools/pack_olly_bow_pickup.py <keyed-frames-dir containing k000.png ...>   (RGBA frames, green already keyed out, Vidu watermark removed)"""
import json, sys
from PIL import Image
src = sys.argv[1]; N = 73
CX0, CX1, CY0, CY1 = 300, 1020, 0, 720
ANCHOR_X, ANCHOR_Y = 535, 703          # his final standing feet sit 20 world px left of the anchor (the game parks him at the pick-up spot - 20), floor line
S = 0.5; cw, ch = int((CX1 - CX0) * S), int((CY1 - CY0) * S); cols = 9
rows = (N + cols - 1) // cols
sheet = Image.new('RGBA', (cols * (cw + 2), rows * (ch + 2)), (0, 0, 0, 0)); frames = []
for i in range(N):
    im = Image.open(f'{src}/k{i:03d}.png').crop((CX0, CY0, CX1, CY1)).resize((cw, ch), Image.LANCZOS)
    x, y = (i % cols) * (cw + 2), (i // cols) * (ch + 2); sheet.paste(im, (x, y))
    frames.append([x, y, cw, ch, CX0 - ANCHOR_X, CY0 - ANCHOR_Y])
json.dump({'scale': S, 'fps': 24, 'frames': frames}, open('assets/characters/olly/bow/bow-transform.json', 'w'))
sheet.save('assets/characters/olly/bow/bow-transform.webp', quality=88, method=4)
