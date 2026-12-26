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
  'walk': [[(400,572),(640,564),(1035,564),(1290,568),(1500,574),(1560,585),(1600,572),(1640,612),(1672,625),(1672,941),(0,941),(0,620),(110,600),(180,578)],
           [(745,330),(930,330),(965,570),(705,570)]],                           # the purple stair carpet, all the way up
  'block': [[(100,592),(225,584),(292,628),(290,712),(185,775),(150,785),(80,785),(80,690),(95,655)],   # left sofa + side table
            [(0,712),(108,712),(108,790),(80,866),(20,866),(0,800)],               # left plant
            [(1334,630),(1395,601),(1482,601),(1502,640),(1546,640),(1550,784),(1490,784),(1430,775),(1334,712)],   # right sofa + candelabra
            [(1598,712),(1672,712),(1672,800),(1650,866),(1590,866),(1590,790)]],  # right plant
 }),
 'library': ('library', {
  'walk': [[(40,700),(40,668),(106,632),(200,642),(560,642),(670,632),(760,650),(930,650),(1030,636),(1200,636),(1240,642),(1520,636),(1570,632),(1636,668),(1636,700),(1672,712),(1672,871),(0,871),(0,712)]],
  'block': [[(262,560),(390,560),(420,480),(596,560),(596,730),(585,755),(436,755),(436,790),(340,790),(285,772),(262,680)],   # table, books and armchair
            [(740,600),(940,600),(925,676),(775,676)]],                            # the plaque table
 }),
 'garden': ('garden', {
  'walk': [[(385,500),(480,496),(510,534),(640,534),(740,520),(960,520),(1060,534),(1190,534),(1235,500),(1330,500),(1400,535),(1290,575),(1190,612),(1120,665),(1060,690),(1060,765),(1140,815),(1150,905),(1185,941),(555,941),(575,890),(575,815),(662,775),(662,690),(600,665),(540,620),(500,560),(380,545)]],
  'block': [[(690,470),(1030,470),(1080,560),(1088,612),(1010,642),(858,650),(700,642),(632,612),(640,560)]],   # the fountain and its roses
 }),
 'filming': ('filming-room', {
  'walk': [[(340,722),(380,704),(530,700),(605,652),(690,640),(1080,642),(1190,650),(1205,672),(1305,672),(1345,650),(1428,646),(1445,606),(1570,606),(1585,672),(1672,690),(1672,768),(1560,768),(1475,850),(1475,871),(222,871),(172,790),(160,722)]],
  'block': [],
 }),
 'lift': ('lift-room', {
  'walk': [[(40,745),(40,712),(112,690),(280,690),(290,680),(545,668),(722,660),(722,648),(956,648),(956,660),(1175,674),(1262,674),(1275,708),(1480,712),(1500,726),(1610,726),(1672,700),(1672,871),(0,871),(0,760)]],
  'block': [],
 }),
}
def build(room):
    m = Image.new('L', (W, H), 0); d = ImageDraw.Draw(m)
    for key, val in (('walk', 255), ('block', 0)):
        for poly in ROOMS[room][1][key]: d.polygon([(x * S, y * S) for x, y in poly], fill=val)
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
