# 塩の地面。R,G=傾き B=明るさ。繰り返しつなぎ目なし
import numpy as np;from PIL import Image
N=1024;rng=np.random.default_rng(7);g=np.stack(np.meshgrid(np.arange(N),np.arange(N)),-1)/N
f=np.fft.fftfreq(N)*N;K=np.hypot(*np.meshgrid(f,f))
def noise(b,lo=1,hi=512):
    z=np.fft.fft2(rng.normal(size=(N,N)));a=np.where((K>=lo)&(K<=hi),np.maximum(K,1)**-b,0);r=np.fft.ifft2(z*a).real;return (r-r.mean())/r.std()
wx,wy=noise(1.7,2,90),noise(1.7,2,90);q=g+np.stack([wx,wy],-1)*.0085
pts=[];n=5
for j in range(6):
    for i in range(n): pts.append(((i+.5*(j%2)+.25+rng.uniform(-.2,.2))/n,(j+.5+rng.uniform(-.2,.2))/6))
d1=np.full((N,N),9.);d2=d1.copy();c1=np.zeros((N,N),int)
P=np.array(pts)
for k,p in enumerate(P):
    e=np.abs(q-p)%1;e=np.minimum(e,1-e);d=np.hypot(e[...,0],e[...,1]);m=d<d1;d2=np.where(m,d1,np.minimum(d2,d));c1=np.where(m,k,c1);d1=np.where(m,d,d1)
edge=(d2-d1)/2
fine=noise(.55,20);mid=noise(1.3,6,200);big=noise(1.8,1,12)
w=.0062*(1+.35*big.clip(-1.5,1.5))
ridge=np.exp(-(edge/w)**2)*(1+.35*mid)*(.8+.3*big.clip(-1,1.5));groove=np.exp(-((edge-.0)/.0014)**2)*.45
h=ridge*.0125-groove*.006+mid*.00065+fine*.00034+big*.0006
s=N*.55;gx=(np.roll(h,-1,1)-np.roll(h,1,1))/2*s;gy=(np.roll(h,-1,0)-np.roll(h,1,0))/2*s
tone=.86+.05*big*.5+.035*mid*.5+.018*fine+.10*ridge.clip(0,1)-.16*groove+(rng.uniform(-.03,.03,len(P))[c1])
Image.fromarray((np.stack([gx*.5+.5,gy*.5+.5,tone],-1).clip(0,1)*255).astype('u1')).save('out/salt.webp',quality=84,method=6)
L=np.array([-.6,-.35,.7]);L/=np.linalg.norm(L);nz=1/np.sqrt(gx**2+gy**2+1);sh=((-gx*L[0]-gy*L[1]+L[2])*nz).clip(0)/L[2]
v=(tone*(.35+.65*sh)).clip(0,1.05)/1.05;Image.fromarray((np.tile(v,(2,2))*255).astype('u1')).resize((900,900)).save('sheet.png')
