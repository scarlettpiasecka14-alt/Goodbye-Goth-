# Level 5 walk-grid builder (same method as build_level3_walk.py). Polygons are in the ORIGINAL art pixel space (1672x941);
# the world is 1536x864, 4px cells (384x216). 'walk' = floor Olly can stand on, 'block' = furniture cut back out of it.
# (The floor stops at 871 in the rooms where Olly is drawn very big, so his feet and head stay in the picture.)
# Run from the repo root: python3 tools/build_level5_walk.py [overlay-folder]   (the overlays show walkable floor in green)
import sys, os
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build_level3_walk import rle
W, H = 1536, 864
S = W / 1672.0
ROOMS = {
 'living': ('living-room', {
  'walk': [[(0,640),(180,478),(345,448),(625,440),(625,492),(1048,492),(1048,440),(1290,446),(1350,482),(1412,478),(1412,455),(1578,455),(1580,576),(1640,576),(1672,606),(1672,871),(0,871)],
           [(740,320),(935,320),(975,500),(700,500)]],                           # the purple stair carpet, all the way up
  'block': [],                                                                   # the furniture is separate: see PIECES
 }),
 'library': ('library', {
  'walk': [[(40,700),(40,668),(106,632),(200,642),(560,642),(670,632),(760,650),(930,650),(1030,636),(1200,636),(1240,642),(1520,636),(1570,632),(1636,668),(1636,700),(1672,712),(1672,871),(0,871),(0,712)]],
  'block': [[(290,732),(352,732),(352,715),(440,690),(585,690),(585,738),(436,752),(436,790),(340,790),(330,772),(290,768)],   # table foot, books and armchair
            [(785,600),(900,600),(900,672),(785,672)]],                            # the plaque table
 }),
 'garden': ('garden', {
  'walk': [[(385,500),(480,496),(510,534),(640,534),(740,520),(960,520),(1060,534),(1190,534),(1235,500),(1330,500),(1400,535),(1290,575),(1190,612),(1120,665),(1060,690),(1060,765),(1140,815),(1150,871),(575,871),(575,815),(662,775),(662,690),(600,665),(540,620),(500,560),(380,545)]],
  'block': [[(690,470),(1030,470),(1080,560),(1088,612),(1010,642),(858,650),(700,642),(632,612),(640,560)],   # the fountain and its roses
            [(0,470),(400,470),(440,640),(560,690),(655,705),(655,760),(570,850),(560,941),(0,941)],                # bench, lantern and the left wall
            [(1672,560),(1250,610),(1150,690),(1070,705),(1068,765),(1150,850),(1160,941),(1672,941)]],              # pond, rocks and the right wall
 }),
 'filming': ('filming-room', {
  'walk': [[(340,722),(380,704),(530,700),(605,652),(690,640),(1080,642),(1190,650),(1205,672),(1305,672),(1345,650),(1428,646),(1445,606),(1570,606),(1585,672),(1672,690),(1672,768),(1560,768),(1475,850),(1475,871),(222,871),(172,790),(160,722)]],
  'block': [[(45,620),(165,620),(215,925),(0,941),(0,770)],                      # the camera on its tripod and the left plant
            [(1475,870),(1540,775),(1672,770),(1672,941),(1475,941)]],             # right plant
 }),
 'lift': ('lift-room', {
  'walk': [[(40,745),(40,712),(112,690),(280,690),(290,680),(545,668),(722,660),(722,648),(956,648),(956,660),(1175,674),(1262,674),(1275,708),(1480,712),(1500,726),(1610,726),(1672,700),(1672,871),(0,871),(0,760)]],
  'block': [],
 }),
}
# Separate furniture (Scarlett's asset sheet, cut into assets/environment/level5/pieces/). One line per piece, in the art's pixels:
#   picture, middle x, bottom y, HEIGHT (the one number to change if something looks too big or small), floor depth.
# Floor depth = how far back the piece reaches on the floor; Olly's shoes stay out of that strip and he can walk behind the rest. 0 = it hangs on the wall.
def pair(name, x, *rest):   # the same piece on both sides of the stairs (middle of the room = 836), the right-hand one flipped like a mirror
    return [(name, x, *rest), (name, 1672 - x, *rest, True)]
PIECES = {
 'living': [
  ('fireplace', 222, 500, 232, 40), ('mirror', 232, 282, 124, 0),   # opposite the archway
  *pair('bust', 396, 474, 178, 14), *pair('plant', 508, 482, 160, 16), *pair('candle-stand', 606, 516, 215, 12),
  ('sofa-angled', 1672 - 268, 902, 385, 1), ('sofa-angled', 268, 902, 385, 1, True),   # facing each other (drawn facing left, so the LEFT one is the flipped one)
 ],
}
# Pieces drawn at an angle stand on a slanted patch of floor, not a strip: its corners as fractions of the picture (across, down).
# The first two corners are the front edge: Olly is behind the piece when his shoes are above that line.
FEET = { 'sofa-angled': [(.05, .71), (.71, .99), (.89, .88), (.26, .60)] }
PIECE_DIR = 'assets/environment/level5/pieces/'
# Olly's size: (how far back he stops shrinking, his size there); the front is 3.55 everywhere. Must match level5-config.js (ollyFar, ollyScale).
SIZES = { 'living': (440, 1.7) }
def pieces(room):
    out = []
    for name, x, base, h, depth, *flip in PIECES.get(room, []):
        pw, ph = Image.open(PIECE_DIR + name + '.webp').size
        out.append((name, x * S, base * S, h * S * pw / ph, h * S, depth * S, 1 if flip else 0))
    return out

def feet(name, x, base, w, h, flip):
    return [(x + (-1 if flip else 1) * (u - .5) * w, base - h + v * h) for u, v in FEET.get(name, [])]
def build(room):
    m = Image.new('L', (W, H), 0); d = ImageDraw.Draw(m)
    for poly in ROOMS[room][1]['walk']: d.polygon([(x * S, y * S) for x, y in poly], fill=255)
    blocks = [[(x * S, y * S) for x, y in poly] for poly in ROOMS[room][1]['block']]
    for name, x, base, w, h, depth, flip in pieces(room):
        l, r = x - w * .44, x + w * .44
        if name in FEET: blocks.append(feet(name, x, base, w, h, flip))
        elif depth: blocks.append([(l, base - depth), (r, base - depth), (r, base), (l, base)])
    # Olly's spot is one point, but his shoes are wide. A spot only counts as floor if BOTH shoes miss the furniture: they reach 35 x his size
    # to each side and 8 to 27 px below the spot. His size is worked out once per piece, so the edges are straight and he slides along them without sticking.
    far, back = SIZES.get(room, (640, 2.6))
    for poly in blocks:
        b = Image.new('L', (W, H), 0); ImageDraw.Draw(b).polygon(poly, fill=255)
        x0, y0, x1, y1 = b.getbbox()
        reach = 35 * (back + (3.55 - back) * max(0, min(1, ((y0 + y1) / 2 - 18 - far) / (828 - far))))
        for y in range(max(0, (y0 - 32) // 4 * 4), min(H, y1), 4):
            for x in range(max(0, int(x0 - reach) // 4 * 4 - 4), min(W, int(x1 + reach) + 4), 4):
                if b.crop((int(x + 2 - reach), y + 8, int(x + 2 + reach), y + 28)).getbbox(): d.rectangle((x, y, x + 3, y + 3), fill=0)
    return m
if __name__ == '__main__':
    out = ['/* Level 5 walk grids, one per room (384 x 216 cells of 4px; the rooms are 1536 x 864). Same format as level3-walk.js.',
           '   Written by tools/build_level5_walk.py: change the floor outlines there, not here. See them in the game with ?level=5&walk=1 */']
    for r, (art, _) in ROOMS.items():
        m = build(r); out.append(f"export const LEVEL5_WALK_{r.upper()} = '{rle(m)}';")
        if r in PIECES:   # [picture, middle x, bottom y, width, height, stands on the floor?, flipped?, then for angled pieces the corners of the floor patch: x, y, x, y...], furthest back first
            rows = [f"['{n}', {x:.0f}, {b:.0f}, {w:.0f}, {h:.0f}, {1 if dep else 0}, {fl}{''.join(f', {round(q)}' for c in feet(n, x, b, w, h, fl) for q in c)}]" for n, x, b, w, h, dep, fl in sorted(pieces(r), key=lambda q: (q[5] > 0, q[2]))]
            out.append(f"export const LEVEL5_PIECES_{r.upper()} = [\n    " + ',\n    '.join(rows) + '\n];')
        if len(sys.argv) > 1:
            bg = Image.open(f'assets/environment/level5/{art}.webp').convert('RGB').resize((W, H))
            bg = Image.composite(Image.blend(bg, Image.new('RGB', (W, H), (0, 255, 90)), .35), bg, m)
            os.makedirs(sys.argv[1], exist_ok=True); bg.save(f'{sys.argv[1]}/walk-{r}.jpg', quality=85)
    open('js/levels/level5-walk.js', 'w').write('\n'.join(out) + '\n')
