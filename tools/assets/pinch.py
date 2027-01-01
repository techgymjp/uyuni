# 「指でつまむ」手。hero2 の手を左右反転して手のひらを下にし、親指と人さし指の先を合わせる。
# 試し描き: pinch.py look w / 焼き込み: pinch.py bake w
import sys,os
H=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,H)
mode,who=sys.argv[1:3];src=open(H+'/hero2.py').read().split("if __name__=='__main__'")[0]
def sub(a,b):
    global src
    assert a in src,a;src=src.replace(a,b)
TILT=float(os.environ.get('TILT','.25'));WR=float(os.environ.get('WR','.75'));AT=(.085,.6,1.47)
sub("curl=(.05,.13,.12)","curl=(.0,.0,.0)")
a=src.index("    jw=joint(p,'finger1-1.L____head')");b=src.index("    flat=p.copy()")
src=src[:a]+"    p=fingers(p)\n"+src[b:]
sub("tilt=.30",f"tilt={TILT}");sub("at=(shift,D,PALM)","at=AT")
sub("obj(name,tiltx(P,tilt),F,UV,","obj(name,tiltx(P*FLIP,tilt),F[:,::-1],UV[:,::-1],")
sub("*10,-tilt)","*10,-tilt)*FLIP");sub("nn=tiltx(g(N),-tilt)","nn=tiltx(g(N),-tilt)*FLIP")
def fingers(p):
    """中指から先はゆるく丸める。人さし指と親指は、先が1.6センチまで近づく角度を探す"""
    Z=np.array([0.,0,1.]);Y=np.array([0.,1,0]);X=np.array([1.,0,0])
    for k,c in {3:(.55,.55,.35),4:(.42,.50,.35),5:(.28,.45,.3)}.items():
        for j in (1,2,3): p=bend(p,f'finger{k}-{j}.L',-Z,c[j-1])
    def f(p,a):
        for j in (1,2,3): p=bend(p,f'finger2-{j}.L',-Z,a[j-1])
        p=bend(bend(p,'finger1-1.L',X,a[3]),'finger1-1.L',Y,a[4])
        for j in (2,3): p=bend(p,f'finger1-{j}.L',Y,a[3+j])
        return p
    c0=np.array([.60,.75,.35,-.3,-.3,-.15,-.15]);sd=np.array([.15,.2,.15,.5,.5,.25,.25]);r=np.random.default_rng(1)
    def cost(a):
        q=f(p,a);t,i=joint(q,'finger1-3.L____tail'),joint(q,'finger2-3.L____tail')
        return (np.linalg.norm(t-i-np.array([.10,-.0,.10]))*6)**2+(((a-c0)/sd)**2).sum()*.05
    best=c0;bc=cost(c0);s=1.
    for n in range(500):
        a=best+r.normal(0,1,7)*sd*s*.5;c=cost(a)
        if c<bc: best,bc=a,c
        else: s=max(.05,s*.99)
    print('pinch',best.round(2),bc);p=f(p,best)
    return bend(p,'wrist.L',-Z,WR)
exec(src);FLIP=np.array([1,-1,1.])
if mode=='look':
    reset();o1,o2,p,t,at=hero(**dict(w=WOMAN,m=MAN)[who],prefix=who);light();render(f'pinch_{who}.png',420,420,(0,0,CAMH),(0,1,CAMH-.1),lens=36/2/math.tan(math.radians(16)),samples=12)
    q=tiltx(p*FLIP,TILT)*.1+np.array([AT[0],AT[2],-AT[1]]);print('thumb',joint(q,'finger1-3.L____tail'),'index',joint(q,'finger2-3.L____tail'))
else:
    b=open(H+'/bake.py').read().replace("from hero2 import *","").replace("k=sys.argv[1]","k=who").replace("int(sys.argv[2]) if len(sys.argv)>2 else 1536","1024").replace("int(sys.argv[3]) if len(sys.argv)>3 else 128","96").replace("hand_{k}","pinch_{k}").replace("tiltx(joint(p,'upperarm01.L____head')[None]","tiltx(joint(p,'upperarm01.L____head')[None]*FLIP")
    exec(b)
