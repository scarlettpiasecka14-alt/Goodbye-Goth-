import numpy as np, json, sys
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
D='/home/user/gg/assets/characters/olly/Olly bow and arrow basic/frames/'
bow=Image.open('/home/user/gg/assets/items/olly-bow.webp').convert('RGBA').transpose(Image.FLIP_LEFT_RIGHT)
# erase the art's own (unpulled) string: line between the tips, middle part only (flipped coords x -> 511-x)
ad=ImageDraw.Draw(bow)
def flipx(x): return 511-x
p0=(flipx(325),78); p1=(flipx(246),388)
for t0,t1 in [(.1,.9)]:
    a=(p0[0]+(p1[0]-p0[0])*t0,p0[1]+(p1[1]-p0[1])*t0); b=(p0[0]+(p1[0]-p0[0])*t1,p0[1]+(p1[1]-p0[1])*t1)
    arr=np.array(bow); m=Image.new('L',bow.size,0); ImageDraw.Draw(m).line([a,b],fill=255,width=7)
    arr[...,3][np.array(m)>0]=0; bow=Image.fromarray(arr)
bow.save('/tmp/bow_flip_nostring.png')
GRIP=(flipx(172),292)  # grip centre in flipped art
TIPS=((flipx(340),30),(flipx(252),470))  # top / bottom tip in flipped art
def process(f, dbg=False):
    im=Image.open(D+'frame_%04d.png'%f).convert('RGBA'); a=np.array(im); H,W=a.shape[:2]
    al=a[...,3]>40
    r,g,b=[a[...,i].astype(int) for i in range(3)]
    skin=al&(r>170)&(r-b>70)&(g>90)&(r-g>20)&(r-g<110)
    skin=ndi.binary_opening(skin,iterations=2)
    lab,n=ndi.label(skin)
    if n==0: return im,None
    best=max(range(1,n+1),key=lambda i:(lab==i).any() and np.where(lab==i)[1].max() if (lab==i).sum()>600 else -1)
    ys,xs=np.where(lab==best)
    fxr=xs.max(); sel=xs>fxr-70
    fy0,fy1=ys[sel].min(),ys[sel].max(); fx0=xs[sel].min()
    fcx,fcy=(fx0+fxr)/2,(fy0+fy1)/2
    # arrow band
    cols=slice(int(fxr+50),int(fxr+260)); best_y,best_c=None,0
    for y in range(int(fy0-60),int(fy0+30)):
        c=al[y-1:y+2,cols].any(0).sum()
        if c>best_c: best_c,best_y=c,y
    arrow = best_c>170
    keep=np.zeros_like(al)
    if arrow:
        keep[best_y-7:best_y+8,:]=True
    # body = the big blob that is left once the thin strings are opened away; the old bow is whatever is not body
    op=ndi.binary_opening(al,structure=np.ones((3,3)),iterations=2)
    lb,nb=ndi.label(op); sizes=ndi.sum(op,lb,range(1,nb+1)); body=lb==(1+int(np.argmax(sizes)))
    body=ndi.binary_dilation(body,iterations=7)
    xs_=np.arange(W)[None,:]
    inzone=(xs_>=fx0-12)
    fistskin=np.zeros_like(al); fistskin[int(fy0-4):int(fy1+6),:int(fxr+6)]=True; fistskin&=(lab==best)
    Yc=np.arange(H)[:,None]
    outband=(Yc<fy0-4)|(Yc>fy1+6)
    rem=al&((inzone&~fistskin)|(outband&(xs_>=fx0-50))|(~body))
    rem&=~keep
    Y=np.arange(H)[:,None]
    rr=rem&((Y<fy0-30)|(Y>fy1+30))
    yy,xx=np.where(rr)
    if len(yy)<200: return im,None
    top,bot=yy.min(),yy.max()
    arrowx=None
    for i in range(1,n+1):
        if i==best: continue
        yy2,xx2=np.where(lab==i)
        if len(yy2)>400 and xx2.max()<fx0-100 and abs(yy2.mean()-fy0)<90:
            arrowx=int(xx2.max())-45 if arrowx is None else max(arrowx,int(xx2.max())-45)
    if False:
        xsb=np.where(al[best_y-3:best_y+4,:].any(0))[0]; arrowx=int(xsb[xsb>fx0-500].min()) if (xsb>fx0-500).any() else None
    out=a.copy(); out[rem]=0
    return Image.fromarray(out),dict(fcx=fcx,fcy=fcy,fxr=fxr,fx0=fx0,top=top,bot=bot,arrow=arrow,ay=best_y,arrowx=arrowx,fy0=fy0)
S_FIXED=1.1
PREV={'anchor':(1010,580),'nock':(700,560)}
def compose(f):
    s=S_FIXED
    b=bow.resize((int(512*s),int(512*s)),Image.LANCZOS)
    if f>=58:
        base=Image.open(D+'frame_%04d.png'%f).convert('RGBA'); fcx,fcy=PREV['anchor']; nock=None
    else:
        base,info=process(f)
        if info is None: base=Image.open(D+'frame_%04d.png'%f).convert('RGBA'); fcx,fcy=PREV['anchor']; nock=PREV['nock']
        else:
            fcx,fcy=info['fcx'],info['fcy']
            if abs(fcx-1010)>35 or abs(fcy-580)>30: fcx,fcy=PREV['anchor']
            PREV['anchor']=(fcx,fcy)
            ax=info['arrowx'] if info['arrowx'] else PREV['nock'][0]
            nock=(ax+45,info['fy0']+4); PREV['nock']=nock
    gx,gy=GRIP[0]*s,GRIP[1]*s
    ox,oy=int(fcx-14-gx),int(fcy-gy)
    t0=(ox+TIPS[0][0]*s,oy+TIPS[0][1]*s); t1=(ox+TIPS[1][0]*s,oy+TIPS[1][1]*s)
    out=Image.new('RGBA',base.size,(0,0,0,0))
    if nock: 
        sl=Image.new('RGBA',base.size,(0,0,0,0)); ImageDraw.Draw(sl).line([t0,nock,t1],fill=(70,52,40,255),width=3); out.alpha_composite(sl)
    out.alpha_composite(b,(ox,oy)); out.alpha_composite(base)
    return out
if __name__=='__main__':
    for f in [20,30,46,58]:
        o=compose(f); bg=Image.new('RGBA',o.size,(90,90,90,255)); bg.alpha_composite(o); bg.convert('RGB').crop((640,100,1440,1100)).save('/tmp/t%d.png'%f)
