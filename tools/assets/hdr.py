import numpy as np
def load(f):
    """Radiance HDRを読む"""
    b=open(f,'rb').read();i=b.index(b'\n\n')+2;j=b.index(b'\n',i);_,h,_,w=b[i:j].split();h=int(h);w=int(w);p=j+1;o=np.empty((h,w,4),'u1')
    for y in range(h):
        p+=4
        for c in range(4):
            x=0
            while x<w:
                n=b[p];p+=1
                if n>128: o[y,x:x+n-128,c]=b[p];p+=1;x+=n-128
                else: o[y,x:x+n,c]=np.frombuffer(b,'u1',n,p);p+=n;x+=n
    return o[:,:,:3].astype('f4')*np.exp2(o[:,:,3:].astype('f4')-136)
def film(x):
    x=np.maximum(x,0);a=2.51*x*x+.03*x;return np.clip(a/(2.43*x*x+.59*x+.14),0,1)
def srgb(x): return np.where(x<.0031308,12.92*x,1.055*np.maximum(x,1e-6)**(1/2.4)-.055)
