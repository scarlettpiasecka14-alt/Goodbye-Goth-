"""Packs Scarlett's Vidu 'bow away' clip (Olly lowers the bow after a shot, slings it on his back and drops into his idle stance) into assets/characters/olly/bow/bow-away.webp + .json.
Usage: python3 tools/pack_olly_bow_away.py <keyed-frames-dir containing k000.png ...>
Frames 0-17 are the shot itself (arrow still in flight), so the pack starts at frame 18."""
import json, sys
from PIL import Image
src = sys.argv[1]; A, B = 18, 73
CX0, CX1, CY0, CY1 = 300, 960, 0, 720
FEET_X, FEET_Y = 453.5, 693                    # his feet in the LAST frame (= his idle spot)
S = 0.5; cw, ch = int((CX1 - CX0) * S), int((CY1 - CY0) * S); cols = 9
N = B - A; rows = (N + cols - 1) // cols
sheet = Image.new('RGBA', (cols * (cw + 2), rows * (ch + 2)), (0, 0, 0, 0)); frames = []
for j in range(N):
    im = Image.open(f'{src}/k{A + j:03d}.png').crop((CX0, CY0, CX1, CY1)).resize((cw, ch), Image.LANCZOS)
    x, y = (j % cols) * (cw + 2), (j // cols) * (ch + 2); sheet.paste(im, (x, y))
    frames.append([x, y, cw, ch, CX0 - FEET_X, CY0 - FEET_Y])
json.dump({'scale': S, 'fps': 36, 'frames': frames}, open('assets/characters/olly/bow/bow-away.json', 'w'))
sheet.save('assets/characters/olly/bow/bow-away.webp', quality=88, method=4)
