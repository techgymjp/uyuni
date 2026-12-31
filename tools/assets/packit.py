# 人物と手を1つのファイルにまとめる
import pickle,json,struct,numpy as np,os
from PIL import Image
S='work/';D='assets/'
head={};buf=b''
def add(a):
    global buf
    o=len(buf);b=a.tobytes();buf+=b+b'\0'*(-len(b)%4);return o
for k in 'wm':
    for t in('person','hand'):
        d=pickle.load(open(S+f'{t}_{k}.pkl','rb'));p=d['pos'];s=float(np.abs(p).max()/32767);uv=d['uv'] if t=='person' else np.c_[d['uv'][:,0],1-d['uv'][:,1]]
        h=dict(n=len(p),i=len(d['idx']),s=s,p=add((p/s).round().astype('<i2')),uv=add((uv.clip(0,1)*65535).round().astype('<u2')),ix=add(d['idx'].astype('<u2')))
        if t=='person':
            w=(d['sw']*255).round();w[:,0]+=255-w.sum(1)
            h.update(nr=add((d['nor']*127).round().astype('i1')),ao=add((d['ao']*255).round().astype('u1')),si=add(d['si'].astype('u1')),sw=add(w.astype('u1')),body=d['body'],joints=d['joints'].round(4).tolist())
        else: h['shoulder']=[float(x) for x in d['shoulder'].round(4)]
        head[f'{t}_{k}']=h
        im=Image.open(S+f'{t}_{k}.png');im.save(D+f'{t}_{k}.webp',quality=82 if t=='hand' else 80,method=6)
j=json.dumps(head).encode();j+=b' '*(-(len(j)+4)%4);open(D+'people.bin','wb').write(struct.pack('<I',len(j))+j+buf)
for f in('day','sunset','night','salt'): open(D+f+'.webp','wb').write(open(S+f'out/{f}'+('2' if f in('night','salt') else '')+'.webp','rb').read())
import gzip;open(D+'people.bin.gz','wb').write(gzip.compress(open(D+'people.bin','rb').read(),9))
for f in sorted(os.listdir(D)): print(f,os.path.getsize(D+f)//1024,'KB')
