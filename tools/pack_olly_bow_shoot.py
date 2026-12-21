from rebow import *
import json
d=json.load(open('/home/user/gg/assets/characters/olly/bow/bow-shoot.json'))
CW,CH=488,407
sheet=Image.new('RGBA',(4900,2863),(0,0,0,0))
outs={}
for f in range(18,61):
    outs[f]=compose(f)
fails=[f for f in range(18,61)]
for f in range(61):
    o=outs[max(f,18)]
    c=o.crop((463,247,463+976,247+814)).resize((CW,CH),Image.LANCZOS)
    x,y=d['frames'][f][0],d['frames'][f][1]
    sheet.paste(c,(x,y))
sheet.save('/tmp/shoot-new.webp',lossless=False,quality=88,method=4)
sheet.save('/tmp/shoot-new.png')
# contact sheet
W=Image.new('RGB',(8*300,3*300),(90,90,90))
for i,f in enumerate([18,20,24,28,32,36,40,44,48,50,52,54,55,56,57,58,59,60]):
    o=outs[f]; bg=Image.new('RGBA',o.size,(90,90,90,255)); bg.alpha_composite(o)
    W.paste(bg.convert('RGB').crop((600,150,1440,990)).resize((300,300)),((i%8)*300,(i//8)*300))
W.save('/tmp/contact.png')
