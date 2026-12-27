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
  'walk': [[(400,572),(640,564),(1035,564),(1290,568),(1500,574),(1560,585),(1600,572),(1640,612),(1672,625),(1672,871),(0,871),(0,620),(110,600),(180,578)],
           [(745,330),(930,330),(965,570),(705,570)]],                           # the purple stair carpet, all the way up
  'block': [[(100,590),(225,584),(292,628),(290,712),(185,775),(150,785),(80,785),(80,690),(95,655)],   # left sofa + side table
            [(0,712),(108,712),(108,790),(80,866),(0,866)],                        # left plant
            [(1336,668),(1500,668),(1552,752),(1552,784),(1440,778),(1336,712)],   # right sofa + candelabra: only the part touching the floor, because Olly walks BEHIND them (see `fronts` in level5-config.js)
            [(1560,712),(1672,712),(1672,866),(1590,866),(1560,790)]],             # right plant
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
def build(room):
    def fill(key):
        m = Image.new('L', (W, H), 0); d = ImageDraw.Draw(m)
        for poly in ROOMS[room][1][key]: d.polygon([(x * S, y * S) for x, y in poly], fill=255)
        return m
    m, block = fill('walk'), fill('block'); d = ImageDraw.Draw(m)
    # Olly's spot is one point, but his shoes are wide. A spot only counts as floor if BOTH shoes miss the furniture:
    # they reach 35 x his size to each side (size 2.6 at the back, 3.55 at the front, same sums as level1.js) and 8 to 27 px below the spot.
    for y in range(0, H, 4):
        reach = 35 * (2.6 + .95 * max(0, min(1, (y - 640) / 188)))
        for x in range(0, W, 4):
            if block.crop((int(x + 2 - reach), y + 8, int(x + 2 + reach), y + 28)).getbbox(): d.rectangle((x, y, x + 3, y + 3), fill=0)
    return m
if __name__ == '__main__':
    out = ['/* Level 5 walk grids, one per room (384 x 216 cells of 4px; the rooms are 1536 x 864). Same format as level3-walk.js.',
           '   Written by tools/build_level5_walk.py: change the floor outlines there, not here. See them in the game with ?level=5&walk=1 */']
    for r, (art, _) in ROOMS.items():
        m = build(r); out.append(f"export const LEVEL5_WALK_{r.upper()} = '{rle(m)}';")
        if len(sys.argv) > 1:
            bg = Image.open(f'assets/environment/level5/{art}.webp').convert('RGB').resize((W, H))
            bg = Image.composite(Image.blend(bg, Image.new('RGB', (W, H), (0, 255, 90)), .35), bg, m)
            os.makedirs(sys.argv[1], exist_ok=True); bg.save(f'{sys.argv[1]}/walk-{r}.jpg', quality=85)
    open('js/levels/level5-walk.js', 'w').write('\n'.join(out) + '\n')
