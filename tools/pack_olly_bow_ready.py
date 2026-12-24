"""Packs Scarlett's Vidu 'bow out' clip (Olly in his combat stance takes the bow off his back and aims) into assets/characters/olly/bow/bow-ready.webp + .json.
Usage: python3 tools/pack_olly_bow_ready.py <keyed-frames-dir containing k000.png ...>   (frames are RGBA, green already keyed out; the Vidu watermark is cropped away)"""
import json, sys
from PIL import Image
src = sys.argv[1]; N = 45                      # frames 0-44: standing -> bow raised and aimed (the rest of the clip just holds the pose)
CX0, CX1, CY0, CY1 = 260, 860, 0, 720          # crop box in the 1280x720 source
FEET_X, FEET_Y = 467.5, 710                    # where his feet are in frame 0 (the anchor the game stands on the floor)
S = 0.5; cw, ch = int((CX1 - CX0) * S), int((CY1 - CY0) * S); cols = 9
rows = (N + cols - 1) // cols
sheet = Image.new('RGBA', (cols * (cw + 2), rows * (ch + 2)), (0, 0, 0, 0)); frames = []
for i in range(N):
    im = Image.open(f'{src}/k{i:03d}.png').crop((CX0, CY0, CX1, CY1)).resize((cw, ch), Image.LANCZOS)
    x, y = (i % cols) * (cw + 2), (i // cols) * (ch + 2); sheet.paste(im, (x, y))
    frames.append([x, y, cw, ch, CX0 - FEET_X, CY0 - FEET_Y])
json.dump({'scale': S, 'fps': 36, 'frames': frames}, open('assets/characters/olly/bow/bow-ready.json', 'w'))
sheet.save('assets/characters/olly/bow/bow-ready.webp', quality=88, method=4)
