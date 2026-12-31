import gzip,json,struct,numpy as np
A='work/ara3d-data/assets/'
def pack(f):
    b=gzip.open(A+f).read();n=struct.unpack('<I',b[4:8])[0];h=json.loads(b[8:8+n]);o=8+n
    T={'Float32Array':'<f4','Uint32Array':'<u4','Uint16Array':'<u2','Int16Array':'<i2','Uint8Array':'u1'}
    return h['meta'],{a['name']:np.frombuffer(b,T[a['type']],a['length'],o+a['offset']) for a in h['arrays']}
BM,BA=pack('base.pack'); TM,TA=pack('targets.pack'); CAT=json.load(open(A+'catalog.json'))
def target(name,w,v):
    o,n,s=TM['targets'][name];i=TA['idx'][o:o+n].astype(np.int64).cumsum()&65535
    for k,c in enumerate('xyz'):
        d=(TA[c+'lo'][o:o+n].astype(np.int64)|(TA[c+'hi'][o:o+n].astype(np.int64)<<8)).cumsum()&65535
        d=np.where(d>32767,d-65536,d); v[i,k]+=d*s*w
def body(sex,race,extra={},muscle='averagemuscle',weight='averageweight'):
    v=BA['positions'].reshape(-1,3).astype(float).copy()
    for r,w in race.items(): target(f'macrodetails/{r}-{sex}-young',w,v)
    target(f'macrodetails/universal-{sex}-young-{muscle}-{weight}',1,v)
    for k,w in extra.items(): target(k,w,v)
    return v
def item(kind,id): return next(x for x in CAT[kind] if x['id']==id)
def proxy(f,v):
    m,a=pack(f);r=a['refs'].reshape(-1,3).astype(int);w=a['weights'].reshape(-1,3);o=a['offsets'].reshape(-1,3)
    s=np.array([abs(v[q[0],k]-v[q[1],k])/q[2] if q else 1 for k,q in enumerate(m['scale'])])
    return m,a,(v[r]*w[:,:,None]).sum(1)+o*s
def tris(a):
    """四角形を三角形に。頂点番号とUV番号の組で返す"""
    fv=a['faceVerts'].astype(int);fu=a['faceUVs'].astype(int)
    if 'faceSizes' in a: st=np.r_[0,np.cumsum(a['faceSizes'].astype(int))][:-1];sz=a['faceSizes']; 
    else: st=np.arange(0,len(fv),4);sz=np.full(len(st),4)
    step=len(fv)//len(st) if len(st) and len(fv)%len(st)==0 else 0
    if step==4: st=np.arange(0,len(fv),4)
    V=[];U=[]
    for s,n in zip(st,sz):
        for k in range(1,int(n)-1): V.append((fv[s],fv[s+k],fv[s+k+1]));U.append((fu[s],fu[s+k],fu[s+k+1]))
    return np.array(V),np.array(U)
