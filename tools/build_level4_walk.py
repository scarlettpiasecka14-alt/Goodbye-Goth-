# Level 4 walk-grid builder. The world is Scarlett's two Candyland maps side by side: bright (x 0-1536) + corrupted (x 1536-3072), 1024 tall.
# STROKES are the middle of each path / bridge deck, in world px, with the walkable width. 4px cells (768 x 256).
# Run: python3 tools/build_level4_walk.py [overlay.png]   (the overlay shows walkable ground in green)
import sys
from PIL import Image, ImageDraw
W, H = 3072, 1024
STROKES = [
 # ---- bright side ----
 (56, [(20,510),(100,516),(250,535),(400,548),(490,525),(566,470),(562,425),(610,400),(660,380)]),
 (40, [(625,400),(690,380),(745,366),(800,376),(850,396),(880,388)]),                      # bridge 1
 (54, [(870,388),(950,385),(1040,397),(1100,380),(1180,374),(1270,366),(1345,336),(1375,285),(1450,258)]),
 (58, [(1190,380),(1172,430),(1155,495),(1205,535),(1265,592),(1350,612),(1440,618),(1540,608)]),
 (58, [(1350,612),(1412,665),(1455,695),(1478,740),(1480,785),(1450,828),(1400,866),(1330,902),(1280,915)]),
 (40, [(1290,918),(1200,890),(1160,888),(1100,914),(1050,955)]),                             # bridge 3
 (52, [(1060,960),(960,985),(850,1003),(780,990),(715,980)]),
 (58, [(430,555),(368,608),(358,658),(410,700),(520,725),(600,752),(655,797),(675,850),(628,895),(520,930),(410,948)]),
 (38, [(550,722),(620,700),(690,660),(760,643),(830,662),(880,686)]),                        # bridge 2
 (50, [(870,684),(960,672),(1050,655),(1115,642)]),
 # ---- corrupted side ----
 (54, [(1530,608),(1640,608),(1640,548),(1712,482),(1800,440),(1900,414),(2010,396)]),
 (38, [(1990,396),(2050,388),(2150,354),(2270,374)]),                                         # bridge A (top)
 (50, [(2250,366),(2290,350),(2400,330),(2575,322)]),
 (48, [(1640,606),(1720,616)]),
 (40, [(1700,616),(1860,576),(1980,616),(2100,656),(2200,700)]),                              # bridge B (middle)
 (56, [(2190,702),(2310,680),(2395,614),(2500,588),(2600,578),(2685,556),(2690,490)]),
 (40, [(2400,790),(2450,798),(2560,776),(2725,742)]),                                         # dock
 (40, [(2200,800),(2180,846),(2080,816),(1960,866),(1900,896)]),                              # bridge C (bottom)
 (54, [(1910,898),(1800,916),(1650,900),(1565,870)]),
]
POLYS = [ [(2100,665),(2230,690),(2300,690),(2240,745),(2265,775),(2400,772),(2440,815),(2330,846),(2205,846),(2165,800),(2150,740)] ]   # the little square by the dock
def build():
    m = Image.new('L', (W, H), 0); d = ImageDraw.Draw(m)
    for w, pts in STROKES:
        d.line(pts, fill=255, width=w, joint='curve')
        for x, y in pts: d.ellipse((x-w/2, y-w/2, x+w/2, y+w/2), fill=255)
    for p in POLYS: d.polygon(p, fill=255)
    return m
def rle(m):
    cols, rows = W//4, H//4; px = m.load(); out = []
    for gy in range(rows):
        runs = []; cur = 0; n = 0
        for gx in range(cols):
            v = 1 if px[gx*4+2, gy*4+2] > 127 else 0
            if v == cur: n += 1
            else: runs.append(n); cur = v; n = 1
        runs.append(n); out.append(','.join(map(str, runs)))
    return '|'.join(out)
if __name__ == '__main__':
    m = build()
    with open('js/levels/level4-walk.js', 'w') as f:
        f.write("/* Level 4 walk grid (3072 x 1024 world, 4px cells). Made by tools/build_level4_walk.py: change the paths there, not here. */\n")
        f.write("export const LEVEL4_WALK_RLE = '%s';\n" % rle(m))
    if len(sys.argv) > 1:
        bg = Image.open('assets/environment/level4-map-bg.webp').convert('RGB')
        Image.composite(Image.blend(bg, Image.new('RGB', bg.size, (0,255,90)), .5), bg, m).save(sys.argv[1])
