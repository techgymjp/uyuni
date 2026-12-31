import sys;sys.path.insert(0,'.')
import numpy as np,hdr;from hdr import film,srgb;from PIL import Image
n,src,c,ev,sat=dict(day=('day','kloofendal_48d_partly_cloudy_puresky',965,.62,1.12),sunset=('sunset','belfast_sunset_puresky',640,.17,1.25),night=('night','qwantani_night_puresky',137,.42,1.3))[sys.argv[1]]
b=open(f'sky/{src}_8k.hdr','rb').read();i=b.index(b'\n\n')+2;j=b.index(b'\n',i);H,W=4096,8192;p=j+1;R=2080;o=np.empty((R,W,4),'u1')
for y in range(R):
    p+=4
    for k in range(4):
        x=0
        while x<W:
            m=b[p];p+=1
            if m>128: o[y,x:x+m-128,k]=b[p];p+=1;x+=m-128
            else: o[y,x:x+m,k]=np.frombuffer(b,'u1',m,p);p+=m;x+=m
a=o[:,:,:3].astype('f4')*np.exp2(o[:,:,3:].astype('f4')-136)
a=np.roll(a,W//2-c*8,1)[455:2048,W//4:W*3//4] # 正面180度、地平線から70度
g=a.mean(2,keepdims=True);med=np.median(g);
if n=='sunset': g=a.mean(2,keepdims=True);a=np.where(g>med*5,a*(med*5/g)**.45,a);g=a.mean(2,keepdims=True)
a=np.maximum(g+(a-g)*sat,0)*ev/np.median(g)
if n=='night':
    from PIL import ImageFilter
    m=np.median(g);q=(a/a.mean((0,1))).clip(0,6)
    sm=np.stack([np.asarray(Image.fromarray(q[:,:,c]).resize((26,10),Image.BOX).resize((4096,1593),Image.BICUBIC)) for c in range(3)],-1)
    up=lambda z,w,h:np.asarray(Image.fromarray(z.astype('f4')).resize((w,h),Image.BOX).resize((4096,1593),Image.BICUBIC))
    y=np.linspace(0,1,1593)[:,None,None];L=q.mean(2);mid=up(L,1024,398);far=np.maximum(up(L,340,132)-sm.mean(2)*.95,0);star=np.maximum(L-mid*1.10-.05,0)
    tint=np.stack([up(q[:,:,c],340,132) for c in range(3)],-1);tint/=tint.mean(2,keepdims=True)+1e-6;tint=.55*tint+.45
    fade=np.clip((1-y)*2.2,0,1)**1.2
    a=(far[:,:,None]*tint*np.array([1.05,.96,1.0])*.75+star[:,:,None]**1.25*np.array([.95,1,1.12])*2.4)*fade+np.array([.006,.011,.028])*(1-y)+np.array([.02,.034,.062])*y**4
    a=a*(1-.75*y**7)+np.array([.03,.045,.07])*.75*y**7
v=srgb(film(a*.8))
if n=='sunset': hi=np.clip((v[:,:,:1]-.75)*4,0,1);v=np.dstack([v[:,:,0],v[:,:,1]-hi[:,:,0]*.13*(1-v[:,:,2]),np.maximum(v[:,:,2],hi[:,:,0]*.42)])
Image.fromarray((v*255).clip(0,255).astype('u1')).resize((3072,1195),Image.LANCZOS).save(f'out/{n}.webp',quality=72 if n=='night' else 80,method=6)
print(n,'horizon',v[-60:-5].mean((0,1)).round(3),'mean',v.mean((0,1)).round(3))
