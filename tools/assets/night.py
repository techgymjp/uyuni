# 星空。天の川と星を計算で描く
import numpy as np;from PIL import Image
W,H=3072,1195;rng=np.random.default_rng(12);X,Y=np.meshgrid(np.arange(W),np.arange(H))
def noise(b,lo,hi,s):
    r=np.random.default_rng(s);n=4096;fy=np.fft.fftfreq(2048)*2048;fx=np.fft.rfftfreq(n)*n;K=np.hypot(fx[None],fy[:,None]);z=(r.normal(size=K.shape)+1j*r.normal(size=K.shape))*np.where((K>=lo)&(K<=hi),np.maximum(K,1)**-b,0)
    v=np.fft.irfft2(z,(2048,n))[:H,:W];return (v-v.mean())/v.std()
n1,n2,n3=noise(1.75,3,900,1),noise(1.6,5,900,2),noise(1.9,2,500,3)
# 帯：地平線の中央やや左から、右上へ立ち上がる
t=(H-Y)/H;cx=W*.47+t*W*.13+t**2*W*.05;d=(X-cx)/(W*(.026+.012*t))+n3*.30
core=np.exp(-d**2*.9);glow=np.exp(-np.abs(d)*.75);dust=np.clip(1-1.15*np.exp(-((d+.12+n2*.38)/.36)**2)*np.clip(.75+n1*.35,0,1.2),.05,1)
band=(core*.60*(1+.45*n1).clip(.15)*dust+glow*.15)*(.55+.6*np.clip(1.15-t,0,1))
C=np.zeros((H,W,3));y=1-t
C+=np.array([.010,.018,.048])*(1-y)[...,None]+np.array([.018,.034,.07])*(y**5)[...,None]+np.array([.02,.035,.05])*(y**22)[...,None]
band*=.5;warm=np.clip(core*(1-dust*.3)*y,0,1)[...,None];C+=band[...,None]*(np.array([.30,.31,.42])*(1-warm)+np.array([.46,.33,.30])*warm)
ext=np.clip((1-y)*9,0,1)**1.4
def stars(n,pw,lo,hi):
    x=rng.uniform(0,W,n*3);yy=H*(1-rng.uniform(0,1,n*3)**.9*.999);p=.22+.78*np.clip(band[yy.astype(int),x.astype(int)]*4.8,0,1);k=rng.uniform(size=n*3)<p;x=x[k][:n];yy=yy[k][:n];m=lo+(hi-lo)*rng.uniform(size=len(x))**pw
    tc=rng.uniform(-1,1,len(x));col=np.stack([1+.22*tc,1-.02*abs(tc),1-.25*tc],-1)
    for i in range(-3,4):
        for j in range(-3,4):
            xi=(x.astype(int)+i)%W;yi=np.clip(yy.astype(int)+j,0,H-1);r2=(xi-x)**2+(yi-yy)**2;sg=.42+.32*np.clip(m,0,3);np.add.at(C,(yi,xi),(np.exp(-r2/(2*sg**2))*m*ext[yi,xi])[:,None]*col)
stars(42000,3.5,.04,.55);stars(3500,4,.25,1.6);stars(130,1.8,1.2,5)
v=1-np.exp(-C*1.7);v=np.where(v<.0031308,12.92*v,1.055*v**(1/2.4)-.055)+rng.normal(0,.004,(H,W,1));Image.fromarray((v.clip(0,1)*255).astype('u1')).save('out/night2.webp',quality=68,method=6);print(v[-50:].mean((0,1)))
