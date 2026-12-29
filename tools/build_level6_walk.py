# Level 6 walk-grid builder (same method as build_level5_walk.py). Outlines are where his SHOES may stand, in the pixels of Scarlett's pictures
# (fairground 1536x1024, funhouse rooms 1672x941). His spot is 27 px above his shoes, and both shoes must be on the floor.
# Run from the repo root: python3 tools/build_level6_walk.py [overlay-folder]   (the overlays show where his shoes can go, in green)
import sys, os
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build_level3_walk import rle
FRONT = [(1640, 800), (1640, 832), (1012, 832), (1012, 941), (658, 941), (658, 832), (35, 832), (35, 800)]   # the front rail with its gap, the same in all four rooms
ROOMS = {   # name: (world height, picture width, size of his shoes to each side at the back and at the front, outlines, holes)
 'fairground': (1024, 1536, 8, 9, [
   [(500,150),(600,168),(620,158),(780,172),(905,205),(985,215),(985,150),(1040,168),(1000,225),(1010,290),(1045,300),(1020,375),(975,410),(955,445),(918,480),(912,505),(850,530),(815,562),(690,580),(560,578),(488,575),(478,530),(440,505),(405,470),(390,425),(365,385),(372,350),(440,322),(485,300),(530,255),(540,212),(520,180)],   # right round the funhouse
   [(500,520),(560,575),(700,582),(760,520),(860,512),(815,560),(812,585),(850,610),(858,680),(885,725),(960,752),(1140,758),(1160,745),(1280,765),(1290,785),(1230,800),(1160,830),(1155,850),(1200,890),(1300,935),(1430,985),(1300,1000),(1220,965),(1180,925),(1110,905),(1010,905),(900,925),(760,925),(640,925),(480,935),(330,945),(250,925),(130,890),(60,870),(60,770),(110,735),(190,715),(300,665),(400,645),(470,612),(488,575)],   # the big loop round the stalls
   [(905,95),(1000,140),(1105,145),(1140,202),(1170,204),(1040,170),(985,165)],   # the pier
   [(420,335),(408,400),(300,362),(210,352),(130,372),(130,392),(20,392),(20,375),(140,335),(330,350)],   # between the carousel and the dodgems
 ], [
   [(505,600),(780,600),(800,690),(870,740),(890,780),(1010,800),(1040,835),(1010,868),(860,888),(580,890),(330,905),(200,905),(110,850),(115,780),(165,735),(290,700),(420,692),(490,650)],   # the stalls and the grass round them
   [(408,378),(470,345),(540,318),(562,250),(600,238),(640,212),(780,212),(905,238),(960,252),(990,292),(986,328),(962,385),(932,440),(850,500),(800,532),(778,520),(778,500),(698,500),(698,515),(560,545),(512,530),(468,484),(424,425)],   # the funhouse and its grass
   [(520,515),(690,515),(694,562),(676,572),(580,572)],   # bench in front of the funhouse
   [(565,150),(612,150),(612,164),(565,164)],
 ]),
 'tunnel': (864, 1672, 17, 28, [
   [(245,482),(1428,482),(1440,536),(1600,536)] + FRONT + [(75,536),(230,536)],
   *[[(w(112),350),(w(205),350),(w(235),378),(w(235),425),(w(207),428),(w(207),545),(w(108),545),(w(108),428),(w(82),425),(w(82),378)] for w in (lambda x: x, lambda x: 1672 - x)] ], []),
 'clowns': (864, 1672, 22, 28, [
   [(136,440),(238,440),(238,480),(306,480),(306,452),(1335,452),(1345,512),(1620,516)] + FRONT + [(85,480),(136,480)],
   [(1376,515),(1586,515),(1600,400),(1440,400)] ], []),
 'mirrors': (864, 1672, 22, 28, [
   [(118,440),(210,440),(210,482),(300,470),(1470,470),(1500,494),(1610,532)] + FRONT + [(70,482),(118,482)],
   [(1500,492),(1612,530),(1640,480),(1640,400),(1560,440)] ], []),
 'seesaw': (864, 1672, 22, 28, [
   [(345,440),(1408,440),(1408,466),(1466,466),(1466,440),(1572,440),(1572,470),(1620,474)] + FRONT + [(45,532),(345,532)],
   [(90,536),(300,536),(262,440),(230,400),(180,400),(140,440)] ], []),
}
def build(room):
    WH, art_w, back, front, walk, block = ROOMS[room]
    s = 1536 / art_w
    m = Image.new('L', (1536, WH + 40), 0); d = ImageDraw.Draw(m)
    for polys, fill in ((walk, 255), (block, 0)):
        for poly in polys: d.polygon([(x * s, y * s) for x, y in poly], fill=fill)
    out = Image.new('L', (1536, WH), 0); px = m.load(); o = ImageDraw.Draw(out)
    for y in range(0, WH, 4):
        r = back + (front - back) * max(0, min(1, (y - 400) / 400))
        for x in range(0, 1536, 4):
            fy = y + 2 + 27
            if fy < WH + 40 and all(0 <= x + 2 + q < 1536 and px[int(x + 2 + q), fy] for q in (-r, 0, r)): o.rectangle((x, y, x + 3, y + 3), fill=255)
    return out
if __name__ == '__main__':
    out = ['/* Level 6 walk grids, one per room (cells of 4px). Same format as level3-walk.js.',
           '   Written by tools/build_level6_walk.py: change the floor outlines there, not here. See them in the game with ?level=6&walk=1 */']
    for r in ROOMS:
        m = build(r); out.append(f"export const LEVEL6_WALK_{r.upper()} = '{rle(m)}';")
        if len(sys.argv) > 1:
            bg = Image.open(f'assets/environment/level6/{r}.webp').convert('RGB').resize(m.size)
            feet = Image.new('L', m.size, 0); feet.paste(m, (0, 27))
            bg.paste(Image.new('RGB', m.size, (0, 255, 90)), (0, 0), feet.point(lambda v: 110 if v else 0)); bg.save(f'{sys.argv[1]}/walk-{r}.png')
    open('js/levels/level6-walk.js', 'w').write('\n'.join(out) + '\n')
