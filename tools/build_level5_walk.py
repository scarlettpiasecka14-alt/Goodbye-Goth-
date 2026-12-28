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
  'walk': [[(68,560),(180,535),(235,560),(420,545),(600,550),(690,550),(1000,550),(1180,555),(1300,560),(1440,560),(1490,535),(1600,560),(1605,660),(1671,700),(1671,871),(0,871),(0,700),(68,660)]],
  'block': [[(745,480),(940,480),(910,592),(775,592)]],                          # the plaque table (the armchair, table and books are in PIECES)
 }),
 'garden': ('garden', {
  'walk': [[(250,440),(560,360),(1120,360),(1340,460),(1360,640),(1200,871),(500,871),(250,560)]],
  'block': [[(250,250),(540,250),(585,410),(520,476),(440,500),(230,498)],          # greenhouse
            [(560,250),(760,250),(760,345),(690,392),(560,392)], [(930,345),(930,250),(1130,250),(1130,392),(990,392)],   # back wall, hedges and flower urns
            [(1125,250),(1672,250),(1672,540),(1440,520),(1325,508),(1185,438),(1120,425)],                             # candle table and its steps
            [(1195,600),(1330,530),(1672,500),(1672,941),(1200,941),(1115,800),(1088,745),(1085,712),(1165,655)],       # pond and right wall
            [(0,525),(385,525),(440,555),(520,650),(600,705),(632,712),(630,760),(595,830),(560,941),(0,941)],          # bench, lantern and left wall
            [(700,560),(760,530),(915,530),(985,560),(985,585),(930,612),(840,618),(750,612),(695,585)]],                # the fountain where it meets the ground
 }),
 'filming': ('filming-room', {
  'walk': [[(340,722),(380,704),(530,700),(605,652),(690,640),(1080,642),(1190,650),(1205,672),(1305,672),(1345,650),(1428,646),(1445,606),(1570,606),(1585,672),(1672,690),(1672,768),(1560,768),(1475,850),(1475,871),(222,871),(172,790),(160,722)]],
  'block': [[(150,712),(500,712),(500,941),(150,941)],                          # the Lens of Desire's corner: its flight case (in PIECES) and the floor its two photos land on
            [(45,620),(165,620),(215,925),(0,941),(0,770)],                      # the camera on its tripod and the left plant
            [(1475,870),(1540,775),(1672,770),(1672,941),(1475,941)]],             # right plant
 }),
 'lift': ('lift-room', {
  'walk': [[(65,640),(175,612),(225,650),(340,622),(500,592),(620,580),(690,568),(985,568),(1050,580),(1270,590),(1671,590),(1671,871),(0,871),(0,775),(65,745)]],
  'block': [[(235,590),(305,590),(305,632),(235,632)], [(300,560),(505,540),(500,594),(335,626)],               # statue, cabinet
            [(1270,500),(1440,500),(1440,640),(1385,664),(1275,635)], [(1440,500),(1671,500),(1671,735),(1560,695),(1450,690)]],   # armchair; candle table, plant and right wall
 }),
}
# Separate furniture (Scarlett's asset sheet, cut into assets/environment/level5/pieces/). One line per piece, in the art's pixels:
#   picture, middle x, bottom y, HEIGHT (the one number to change if something looks too big or small), floor depth.
# Floor depth = how far back the piece reaches on the floor; Olly's shoes stay out of that strip and he can walk behind the rest. 0 = it hangs on the wall.
def pair(name, x, *rest):   # the same piece on both sides of the stairs (middle of the room = 836), the right-hand one flipped like a mirror
    return [(name, x, *rest), (name, 1672 - x, *rest, True)]
PIECES = {
 'filming': [ ('cases', 340, 811, 172, 40) ],   # the flight case the Lens of Desire stands on
 'library': [ ('library-armchair', 460, 746, 274, -1) ],   # armchair, side table and books, cut out of the library picture and drawn in the same place
 'garden': [ ('garden-fountain', 838.5, 617, 263, -1) ],   # cut out of the garden picture itself and drawn in exactly the same place, so Olly can walk behind it (-1: no shadow, its floor shape is in ROOMS)
 'living': [
  ('fireplace', 222, 500, 232, 40), ('mirror', 232, 282, 124, 0),   # opposite the archway
  *pair('bust', 396, 474, 178, 14), *pair('plant', 508, 482, 160, 16), *pair('candle-stand', 606, 516, 215, 12),
  ('sofa-angled', 1672 - 268, 902, 385, 1), ('sofa-angled', 268, 902, 385, 1, True),   # facing each other (drawn facing left, so the LEFT one is the flipped one)
 ],
}
# Pieces drawn at an angle stand on a slanted patch of floor, not a strip: its corners as fractions of the picture (across, down).
# The first two corners are the front edge: Olly is behind the piece when his shoes are above that line.
FEET = { 'library-armchair': [(.40, 1), (.964, .803), (.971, .613), (.079, .759), (.079, .927)],
         'sofa-angled': [(.05, .71), (.71, .99), (.89, .88), (.26, .60)] }
PIECE_DIR = 'assets/environment/level5/pieces/'
# Olly's size: (how far back he stops shrinking, his size there, his size at the front). Must match level5-config.js (ollyFar, ollyScale, ollyScaleFront).
SIZES = { 'library': (440, 1.32, 2.76), 'lift': (440, 1.32, 2.76), 'living': (440, 1.7, 3.55), 'garden': (349, 1.26, 2.48) }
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
        elif depth > 0: blocks.append([(l, base - depth), (r, base - depth), (r, base), (l, base)])
    # Olly's spot is one point, but his shoes are wide. A spot only counts as floor if BOTH shoes miss the furniture: they reach 35 x his size
    # to each side and 8 to 27 px below the spot. His size is worked out once per piece, so the edges are straight and he slides along them without sticking.
    far, back, front = SIZES.get(room, (640, 2.6, 3.55))
    for poly in blocks:
        b = Image.new('L', (W, H), 0); ImageDraw.Draw(b).polygon(poly, fill=255)
        x0, y0, x1, y1 = b.getbbox()
        reach = 35 * (back + (front - back) * max(0, min(1, ((y0 + y1) / 2 - 18 - far) / (828 - far))))
        for y in range(max(0, (y0 - 32) // 4 * 4), min(H, y1), 4):
            for x in range(max(0, int(x0 - reach) // 4 * 4 - 4), min(W, int(x1 + reach) + 4), 4):
                if b.crop((int(x + 2 - reach), y + 8, int(x + 2 + reach), y + 28)).getbbox(): d.rectangle((x, y, x + 3, y + 3), fill=0)
    return m
if __name__ == '__main__':
    out = ['/* Level 5 walk grids, one per room (384 x 216 cells of 4px; the rooms are 1536 x 864). Same format as level3-walk.js.',
           '   Written by tools/build_level5_walk.py: change the floor outlines there, not here. See them in the game with ?level=5&walk=1 */']
    for r, (art, _) in ROOMS.items():
        m = build(r); out.append(f"export const LEVEL5_WALK_{r.upper()} = '{rle(m)}';")
        if r in PIECES:   # [picture, middle x, bottom y, width, height, stands on the floor? (2 = without a shadow), flipped?, then for angled pieces the corners of the floor patch: x, y, x, y...], furthest back first
            rows = [f"['{n}', {x:.0f}, {b:.0f}, {w:.0f}, {h:.0f}, {2 if dep < 0 else 1 if dep else 0}, {fl}{''.join(f', {round(q)}' for c in feet(n, x, b, w, h, fl) for q in c)}]" for n, x, b, w, h, dep, fl in sorted(pieces(r), key=lambda q: (q[5] != 0, q[2]))]
            out.append(f"export const LEVEL5_PIECES_{r.upper()} = [\n    " + ',\n    '.join(rows) + '\n];')
        if len(sys.argv) > 1:
            bg = Image.open(f'assets/environment/level5/{art}.webp').convert('RGB').resize((W, H))
            bg = Image.composite(Image.blend(bg, Image.new('RGB', (W, H), (0, 255, 90)), .35), bg, m)
            os.makedirs(sys.argv[1], exist_ok=True); bg.save(f'{sys.argv[1]}/walk-{r}.jpg', quality=85)
    open('js/levels/level5-walk.js', 'w').write('\n'.join(out) + '\n')
