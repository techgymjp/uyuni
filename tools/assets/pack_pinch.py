# 「指でつまむ」手を、写真だけで読むファイルにまとめる。pack_pinch.py 焼いた場所
import json,struct,gzip,pickle,sys,os,numpy as np
from PIL import Image
S=sys.argv[1];d=pickle.load(open(S+'/pinch_w.pkl','rb'));p=d['pos'];s=float(np.abs(p).max()/32767);uv=np.c_[d['uv'][:,0],1-d['uv'][:,1]];buf=b''
def add(a):
    global buf
    o=len(buf);x=a.tobytes();buf+=x+b'\0'*(-len(x)%4);return o
h=dict(pinch_w=dict(n=len(p),i=len(d['idx']),s=s,p=add((p/s).round().astype('<i2')),uv=add((uv.clip(0,1)*65535).round().astype('<u2')),ix=add(d['idx'].astype('<u2')),shoulder=[float(x) for x in np.array(d['shoulder']).round(4)]))
j=json.dumps(h).encode();j+=b' '*(-(len(j)+4)%4);o=struct.pack('<I',len(j))+j+buf
open('assets/pinch.bin','wb').write(o);open('assets/pinch.bin.gz','wb').write(gzip.compress(o,9))
if os.path.exists(S+'/pinch_w.png'): Image.open(S+'/pinch_w.png').convert('RGB').save('assets/pinch_w.webp',quality=82,method=6)
