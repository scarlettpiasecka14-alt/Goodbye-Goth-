# The Last Waltz (Level 4 curiosity): turns Scarlett's 3-second Vidu clip of Princess Scarlett turning into one seamless full turn.
# 1. removes the green   2. undoes the clip's drift to pink by matching it to her own drawing   3. spaces the turn evenly, 144 steps of 2.5 degrees
# 4. the clip stops about 42 degrees short of the front, so that last piece is a morph from its final frame into her own drawing (LM = matching points)
# 5. drops the clip's stand: the game uses the one from her drawing, whose gold the clip lost.
# Needs: pip install opencv-python-headless scipy pillow. Run:
#   python3 tools/build_last_waltz_spin.py princess-spin-received.mp4 princess-spin-START.png princess-figurine-4-views.png
import subprocess,sys,tempfile
import cv2,numpy as np
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
from scipy.interpolate import RBFInterpolator
from scipy import ndimage as nd
CLIP,START,FIG=sys.argv[1:4]
TMP=tempfile.mkdtemp();subprocess.run(['ffmpeg','-loglevel','error','-i',CLIP,TMP+'/%03d.png'],check=True)
F=[cv2.cvtColor(cv2.imread(TMP+'/%03d.png'%i),cv2.COLOR_BGR2RGB)[130:600,490:790].astype(np.float32) for i in range(1,74)]   # 300 x 470
S=cv2.imread(START);S=cv2.cvtColor(cv2.resize(S,(1280,720),interpolation=cv2.INTER_AREA),cv2.COLOR_BGR2RGB)[130:600,490:790].astype(np.float32)
def key(f):
    bg=np.median(np.concatenate([f[:60,:20].reshape(-1,3),f[-60:,:20].reshape(-1,3)]),0);d=bg[1]-max(bg[0],bg[2])
    ex=f[...,1]-np.maximum(f[...,0],f[...,2]);a=1-ex/d;a=np.clip((a-.08)/.84,0,1)
    c=(f-(1-a[...,None])*bg)/np.maximum(a[...,None],.15);c[...,1]=np.minimum(c[...,1],np.maximum(c[...,0],c[...,2]));return np.clip(c,0,255),a
K=[key(f) for f in F];KS=key(S)
def grey(k): return cv2.cvtColor((k[0]*k[1][...,None]+128*(1-k[1][...,None])).astype(np.uint8),cv2.COLOR_RGB2GRAY)
def flow(a,b):
    d=cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM);d.setFinestScale(0);return d.calc(a,b,None)
DY=372
def feat(c):
    c=c/255.;r,g,b=c[...,0],c[...,1],c[...,2];return np.stack([np.ones_like(r),r,g,b,r*r,g*g,b*b,r*g,r*b,g*b],-1)
def cls(c):   # rough groups on the drifted colours, to weigh them evenly
    s=c.sum(-1);out=np.full(c.shape[:-1],3);out[s<200]=0;sk=(c[...,1]<c[...,0]*.72)&(c[...,2]<c[...,0]*.62)&(s>=280);out[sk]=1;out[(c.min(-1)>140)]=2;return out
def fit(X,Y,w,prior,lam):
    A=feat(X)*w[:,None]**.5;B=(Y-X)*w[:,None]**.5/255
    R=np.diag([lam]*10);return np.linalg.solve(A.T@A+R,A.T@B+R@prior)
GS=grey(KS);gb=lambda g:cv2.GaussianBlur(g,(0,0),1.2)
M=[];prior=np.zeros((10,3))
for i in range(13):
    g=grey(K[i]);f=flow(g,GS);yy,xx=np.mgrid[0:470,0:300].astype(np.float32)
    tgt=cv2.remap(KS[0],xx+f[...,0],yy+f[...,1],1);ta=cv2.remap(KS[1].astype(np.float32),xx+f[...,0],yy+f[...,1],1)
    a=cv2.GaussianBlur(K[i][0],(0,0),1.5);b=cv2.GaussianBlur(tgt,(0,0),1.5);m=cv2.erode(((K[i][1]>.95)&(ta>.95)).astype(np.uint8),np.ones((5,5)))>0;m[DY:]=0
    m&=np.abs(gb(g).astype(float)-gb(GS)[0:470]*0-cv2.remap(gb(GS),xx+f[...,0],yy+f[...,1],1))<30
    X,Y=a[m],b[m];c=cls(X);w=np.zeros(len(X))
    for k in range(4):
        n=(c==k).sum();w[c==k]=1000/max(n,200)
    P=fit(X,Y,w,prior,5);prior=P;M.append(P)
def ap(c,P): return np.clip(c+feat(c)@P*255,0,255)
H,W=470,300
# her own drawing with its real see-through edges
a=np.array(Image.open(FIG).convert('RGBA'));l,n=nd.label(a[...,3]>0)
i=max((i for i in range(1,n+1) if (l==i).sum()>50000),key=lambda i:-np.where(l==i)[1].min());a[l!=i]=0;a=a.astype(np.float32);a[...,:3]*=a[...,3:]/255
ys,xs=np.where(a[...,3]>128);s=648/(ys.max()-ys.min()+3)*2/3
S0=cv2.warpAffine(cv2.GaussianBlur(a,(0,0),.75),np.float32([[s,0,150-222*s],[0,s,14-(ys.min()-1)*s]]),(W,H),flags=cv2.INTER_LINEAR)
def clean(k,P):
    c=ap(k[0],P);c[...,1]=np.minimum(c[...,1],(c[...,0]+c[...,2])/2);al=cv2.erode(k[1].astype(np.float32),np.ones((3,3)))*.6+k[1]*.4;al=cv2.GaussianBlur(np.clip((al-.2)/.75,0,1).astype(np.float32),(0,0),.6)
    m=cv2.erode((k[1]>.97).astype(np.uint8),np.ones((3,3)));idx=nd.distance_transform_edt(m==0,return_distances=False,return_indices=True)
    c=np.where((k[1]>.97)[...,None],c,c[idx[0],idx[1]]*.85);c=c+.35*(c-cv2.GaussianBlur(c,(0,0),1.1));c=np.clip(c,0,255)
    return np.dstack([c*al[...,None],al*255]).astype(np.float32)          # premultiplied
with ThreadPoolExecutor(4) as ex: C=list(ex.map(lambda i:clean(K[i],M[min(i,12)]),range(73)))
LM=[(149,25,144,26),(145,15,141,16),(130,21,126,23),(130,62,120,63),(113,40,108,42),(177,38,181,45),(158,64,146,64),(173,58,165,57),(175,67,160,70),(172,73,160,76),(170,82,158,83),(143,75,137,74),
(238,31,257,29),(208,27,225,27),(187,72,198,72),(197,100,218,100),(190,78,196,76),(151,96,141,97),(127,111,107,111),(138,135,122,136),(138,118,112,118),(113,123,75,125),(107,137,63,137),(97,150,49,150),(103,158,55,157),
(194,120,176,121),(157,126,149,122),(163,146,157,148),(187,152,184,152),(188,167,174,167),(165,90,158,90),(170,183,145,184),(144,160,122,162),(64,201,57,203),(233,197,240,196),(125,231,122,233),(185,231,183,234),(226,217,225,222),(76,179,74,178),
(104,75,97,75),(197,50,212,50),(137,222,128,222),(168,222,168,222),(135,270,135,270),(168,270,160,270),(148,315,148,315),(150,377,151,377),(100,377,100,377),(200,377,200,377)]+[(x,y,x,y) for x in (0,150,299) for y in (0,469)]+[(0,235,0,235),(299,235,299,235)]
L=np.array(LM,float);A,B=L[:,:2],L[:,2:]
gy,gx=np.mgrid[0:H+6:6,0:W+6:6];pts=np.stack([gx.ravel(),gy.ravel()],1).astype(float)
def wmap(Lt,D):
    o=RBFInterpolator(Lt,D-Lt,kernel='thin_plate_spline',smoothing=20)(pts).reshape(gx.shape+(2,)).astype(np.float32)
    yy,xx=np.mgrid[0:H,0:W].astype(np.float32);d=cv2.remap(o,xx/6,yy/6,1);return xx+d[...,0],yy+d[...,1]
def morph(t):
    Lt=A*(1-t)+B*t;mx=wmap(Lt,A);my=wmap(Lt,B);p=cv2.remap(C[72],*mx,cv2.INTER_CUBIC);q=cv2.remap(S0,*my,cv2.INTER_CUBIC)
    u=np.clip((t-.15)/.5,0,1);u=u*u*(3-2*u);return np.clip(p*(1-u)+q*u,0,255)
def g8(p): return cv2.cvtColor(np.clip(p[...,:3]+(255-p[...,3:])*.4,0,255).astype(np.uint8),cv2.COLOR_RGB2GRAY)
def mid(p,q,t):
    t=float(t)
    if t<.02:return p
    if t>.98:return q
    f=flow(g8(p),g8(q));b=flow(g8(q),g8(p));yy,xx=np.mgrid[0:H,0:W].astype(np.float32)
    return cv2.remap(p,xx-t*f[...,0],yy-t*f[...,1],1)*(1-t)+cv2.remap(q,xx-(1-t)*b[...,0],yy-(1-t)*b[...,1],1)*t
v=[];G=[g8(c) for c in C]
for i in range(72):
    f=flow(G[i],G[i+1]);v.append(-np.median(f[160:215,90:210,0]))
GAP=42;ang=np.concatenate([[0],np.cumsum(v)])/sum(v)*(360-GAP);print(np.round(ang[::6]))
N=144
def one(k):
    th=k*360/N
    if th>=ang[-1]:
        t=(th-ang[-1])/GAP;r=morph(t)
    else:
        i=min(71,np.searchsorted(ang,th,'right')-1);r=mid(C[i],C[i+1],(th-ang[i])/(ang[i+1]-ang[i]))
        if th<10: w=1-th/10;r=mid(S0,r,1-w) if k else S0          # ease from her own drawing into the clip
    r=r.copy()                                                    # drop the stand, keep the shoe tips that stand on it
    row=np.where(r[362:369,90:210,3].min(0)>128)[0]+90;lo,hi=row.min()-1.,row.max()+1.
    X=np.arange(W)
    for y in range(369,H):
        u=(y-369)/10
        if u>=1:r[y]=0;continue
        ins=(hi-lo)*.17*u**1.5+ (4*max(0,u-.7)/.3);r[y]*=(np.clip(X-(lo+ins)+.5,0,1)*np.clip(hi-ins-X+.5,0,1))[:,None]
    return r[8:382]
with ThreadPoolExecutor(4) as ex: R=list(ex.map(one,range(N)))
for h in range(2):
    sh=np.zeros((374*6,300*12,4),np.uint8)
    for k in range(72):
        p=R[h*72+k].astype(np.float32);q=p.copy();q[...,:3]=np.clip(p[...,:3]*255/np.maximum(p[...,3:],1),0,255);y,x=k//12*374,k%12*300;sh[y:y+374,x:x+300]=q
    Image.fromarray(sh,'RGBA').save('assets/items/last-waltz/princess-spin-%d.webp'%(h+1),quality=86,alpha_quality=95,method=4)
