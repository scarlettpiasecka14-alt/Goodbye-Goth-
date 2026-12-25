# Level 3 walk-grid builder. Polygons are in the ORIGINAL art pixel space (1672x941); the world is 1536x864, 4px cells (384x216).
import sys, json
from PIL import Image, ImageDraw
S = 1536/1672.0
ROOMS = {
 'club': {
  'walk': [[(470,410),(1010,410),(1060,395),(1390,395),(1395,355),(1515,355),(1515,395),(1560,405),(1560,470),(1440,520),(1390,640),(1345,830),(1335,941),(475,941),(460,905),(195,640),(20,545),(130,500),(255,445),(335,410)]],
  'block': [],
 },
 'corridor': {
  'walk': [[(700,495),(1030,495),(1310,690),(1330,760),(1672,800),(1672,941),(0,941),(0,800),(130,760),(380,690)]],
  'block': [[(430,420),(670,420),(690,560),(480,570)],       # sofa
            [(1090,430),(1260,430),(1250,560),(1100,560)]],  # console table
 },
 'ritual': {
  'walk': [[(40,490),(1640,490),(1672,941),(0,941)]],
  'block': [],
 },
 'vault': {
  'walk': [[(250,675),(1420,675),(1672,941),(0,941)], [(575,590),(1105,590),(1105,690),(575,690)]],   # V11.96: plus the steps up to the round door, so Olly can stand at the vault icon
  'block': [],
 },
 # V11.85: the prison of souls is now a walkable room (floor in front of the four cages; books bottom-left and the red-clothed table right are blocked)
 'prison': {
  'walk': [[(230,672),(1390,672),(1390,941),(340,941),(340,830),(230,830)]],
  'block': [],
 },
}
def build(room):
    W,H=1536,864
    m = Image.new('L',(W,H),0); d = ImageDraw.Draw(m)
    for poly in ROOMS[room]['walk']: d.polygon([(x*S,y*S) for x,y in poly], fill=255)
    for poly in ROOMS[room]['block']: d.polygon([(x*S,y*S) for x,y in poly], fill=0)
    return m
def rle(m):
    W,H=m.size; cols,rows=W//4,H//4
    px=m.load(); out=[]
    for gy in range(rows):
        vals=[1 if px[gx*4+2,gy*4+2]>127 else 0 for gx in range(cols)]
        runs=[]; cur=0; n=0
        for v in vals:
            if v==cur: n+=1
            else: runs.append(n); cur=v; n=1
        runs.append(n)
        out.append(','.join(map(str,runs)))
    return '|'.join(out)
if __name__=='__main__':
    res={}
    for r in ROOMS:
        m=build(r); res[r]=rle(m)
        if len(sys.argv)>1:
            bg=Image.open({'vault':'assets/level3/vault-antechamber.webp','prison':'assets/level3/vault-prison-empty.webp'}.get(r,f'assets/environment/level3/{r}.webp')).convert('RGB').resize(m.size)
            ov=Image.new('RGB',bg.size,(0,255,90)); bg=Image.composite(Image.blend(bg,ov,.35),bg,m); bg.save(f'/tmp/dbg_{r}.png')
    json.dump(res,open('/tmp/walk.json','w'))
