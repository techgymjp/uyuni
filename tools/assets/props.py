# 写真の小物。恐竜のおもちゃ・フライパン・塩のブロック。色と陰りは頂点に持たせる。props.py 出力先
import bpy,sys,math,json,struct,gzip,numpy as np
from mathutils import Vector,Matrix
from mathutils.bvhtree import BVHTree
out=sys.argv[1];bpy.ops.wm.read_factory_settings(use_empty=True);C=bpy.context;col=C.scene.collection
def ev(o):
    dg=C.evaluated_depsgraph_get();m=bpy.data.meshes.new_from_object(o.evaluated_get(dg));m.calc_loop_triangles()
    P=np.array([v.co[:] for v in m.vertices]);T=np.array([t.vertices[:] for t in m.loop_triangles]);return P,T
def metab(balls,res=.05):
    d=bpy.data.metaballs.new('m');d.resolution=d.render_resolution=res;d.threshold=.3;o=bpy.data.objects.new('m',d);col.objects.link(o)
    for a,b,ra,rb in balls:
        a,b=Vector(a),Vector(b);n=max(1,int((b-a).length/(min(ra,rb)*.35)))
        for i in range(n+1): e=d.elements.new();k=i/n;e.co=a.lerp(b,k);e.radius=(ra+(rb-ra)*k)*1.45
    C.view_layer.update();P,T=ev(o);bpy.data.objects.remove(o);return P,T
def prim(f,sub=0,bevel=0,**k):
    f(**k);o=C.object
    if bevel: m=o.modifiers.new('b','BEVEL');m.width=bevel;m.segments=3
    if sub: m=o.modifiers.new('s','SUBSURF');m.levels=m.render_levels=sub
    C.view_layer.update();P,T=ev(o);M=np.array(o.matrix_world);bpy.data.objects.remove(o);return P@M[:3,:3].T+M[:3,3],T
def join(L):
    P=[];T=[];K=[];n=0
    for (p,t),c in L: P.append(p);T.append(t+n);n+=len(p);K.append(np.array([c(x) for x in p]) if callable(c) else np.tile(c,(len(p),1)))
    return np.vstack(P),np.vstack(T),np.vstack(K)
def ao(P,T,floor=True,far=.6,rays=40):
    """頂点ごとに、空がどれだけ見えるか"""
    b=BVHTree.FromPolygons(P.tolist(),T.tolist());n=np.zeros_like(P);f=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]])
    for i in range(3): np.add.at(n,T[:,i],f)
    n/=np.linalg.norm(n,axis=1)[:,None]+1e-9;r=np.random.default_rng(0);D=r.normal(size=(rays,3));D/=np.linalg.norm(D,axis=1)[:,None];o=np.zeros(len(P))
    for i,(p,q) in enumerate(zip(P,n)):
        h=0
        for d in D:
            e=q+d*.98;e/=np.linalg.norm(e);s=Vector(p+q*.004*far*5);x=b.ray_cast(s,Vector(e),far)[0]
            if x is not None: h+=1
            elif floor and e[2]<0: h+=.35*(1 if p[2]<far*.5 else .5)
        o[i]=1-h/rays
    return o,n
mix=lambda a,b,k:np.array(a)*(1-k)+np.array(b)*k
# ---- 恐竜。左(-x)を向き、高さ1。実在の商品や映画に似せない、丸い2本足のおもちゃ
def dino():
    s=1
    body=[((.10,0,.52),(-.06,0,.60),.20,.18),((-.06,0,.60),(-.17,0,.76),.155,.12),((.10,0,.52),(.34,0,.42),.19,.12),((.34,0,.42),(.66,0,.40),.115,.06),((.66,0,.40),(.90,0,.48),.055,.025)]
    head=[((-.16,0,.83),(-.30,0,.875),.125,.105),((-.30,0,.87),(-.44,0,.845),.095,.075),((-.17,0,.76),(-.28,0,.715),.085,.06),((-.28,0,.71),(-.39,0,.665),.055,.045)]
    L=[]
    for y in (-.13,.13): L+=[((.10,y,.44),(.02,y*1.15,.26),.125,.085),((.02,y*1.15,.26),(.11,y*1.15,.12),.07,.05),((.11,y*1.15,.12),(.05,y*1.15,.035),.05,.05),((.05,y*1.15,.035),(-.10,y*1.3,.03),.052,.04),((.05,y*1.15,.035),(-.10,y*.85,.03),.05,.04)]
    for y in (-.13,.13): L+=[((-.10,y,.60),(-.20,y*1.25,.53),.045,.036),((-.20,y*1.25,.53),(-.27,y*1.05,.57),.034,.028)]
    sk=metab(body+head+L,.034)
    def c(p):
        x,y,z=p;belly=np.clip((-(x+.02)*1.4+(.62-z)*1.1-.02)/.10,0,1)*np.clip((.11-abs(y))/.04,0,1)*(z>.3)*(z<.74)
        st=np.clip((math.sin(x*26+z*9)-.35)/.25,0,1)*np.clip((z-.50-.12*(x>.3)*-1)/.10,0,1)*(x>-.12)
        k=mix((.93,.43,.10),(.17,.24,.52),st*.9);k=mix(k,(.99,.86,.60),belly)
        if z<.05: k=mix(k,(.60,.24,.05),.35)
        if -.40<x<-.2 and .715<z<.80 and abs(y)<.06: k=np.array((.62,.10,.12))
        return k
    R=[(sk,c)]
    for y in (-.088,.088):
        R.append((prim(bpy.ops.mesh.primitive_uv_sphere_add,segments=16,ring_count=10,radius=.036,location=(-.255,y,.915)),(.98,.98,.94)));R.append((prim(bpy.ops.mesh.primitive_uv_sphere_add,segments=12,ring_count=8,radius=.021,location=(-.275,y*1.20,.918)),(.03,.03,.05)))
        for i in range(5):
            x=-.27-.043*i;R.append((prim(bpy.ops.mesh.primitive_cone_add,vertices=8,radius1=.014,radius2=.001,depth=.045,location=(x,y*(.78-.07*i),.785-.003*i),rotation=(math.pi,0,0)),(1,1,.95)))
            if i<4: R.append((prim(bpy.ops.mesh.primitive_cone_add,vertices=8,radius1=.011,radius2=.001,depth=.035,location=(x+.01,y*(.56-.06*i),.752-.017*i)),(1,1,.95)))
    for i in range(7): x=-.08+i*.115;z=[.865,.80,.735,.66,.565,.50,.475][i];R.append((prim(bpy.ops.mesh.primitive_cone_add,vertices=6,radius1=.042-.003*i,radius2=.004,depth=.10-.008*i,location=(x,0,z),rotation=(0,.35,0)),(.17,.24,.52)))
    return join(R)
# ---- フライパン。底の中心が原点、取っ手は右(+x)。単位はメートル
def pan():
    pr=[(0,.0),(.098,.0),(.104,.003),(.124,.036),(.127,.038),(.1275,.0365),(.108,.0),(.103,-.004),(0,-.004)];N=72;P=[];T=[]
    for j,(r,z) in enumerate(pr):
        for i in range(N): a=i/N*2*math.pi;P.append((r*math.cos(a),r*math.sin(a),z))
    for j in range(len(pr)-1):
        for i in range(N): a,b=j*N+i,j*N+(i+1)%N;T+=[(a,b+N,b),(a,a+N,b+N)]
    c=lambda p:np.array((.20,.20,.22)) if next(j for j,(r,z) in enumerate(pr) if abs(math.hypot(p[0],p[1])-r)<1e-6 and abs(z-p[2])<1e-6)<4 else np.array((.80,.20,.10))
    h=prim(bpy.ops.mesh.primitive_cube_add,bevel=.006,size=1,location=(.205,0,.043),scale=(.15,.026,.016),rotation=(0,-.13,0));j=prim(bpy.ops.mesh.primitive_cube_add,bevel=.002,size=1,location=(.128,0,.030),scale=(.03,.03,.008),rotation=(0,-.13,0))
    return join([((np.array(P),np.array(T)),c),(h,(.09,.09,.10)),(j,(.75,.75,.78))])
# ---- 塩のブロック。1辺1の箱を、少しでこぼこに
def block():
    bpy.ops.mesh.primitive_cube_add(size=1,location=(0,0,.5));o=C.object;m=o.modifiers.new('b','BEVEL');m.width=.035;m.segments=2;m=o.modifiers.new('s','SUBSURF');m.subdivision_type='SIMPLE';m.levels=m.render_levels=3
    C.view_layer.update();P,T=ev(o);M=np.array(o.matrix_world);P=P+M[:3,3];bpy.data.objects.remove(o)
    from mathutils import noise
    Q=np.array([np.array(p)+np.array(noise.noise_vector(Vector(p)*4))*.012+np.array(noise.noise_vector(Vector(p)*17))*.005 for p in P])
    return Q,T,np.array([np.array((.93,.94,.96))*(.95+.07*noise.noise(Vector((p[0]*2,p[1]*2,p[2]*13)))) for p in P])
head={};buf=b''
def add(a):
    global buf
    o=len(buf);b=a.tobytes();buf+=b+b'\0'*(-len(b)%4);return o
for n,f,far,lim in (('dino',dino,.35,0),('pan',pan,.06,0),('block',block,.5,0)):
    P,T,K=f();u,inv=np.unique(np.round(P,6),axis=0,return_inverse=True)
    o,N=ao(P,T,n!='pan',far);K=np.clip(K,0,1)*(.42+.58*o)[:,None];P=np.c_[P[:,0],P[:,2],-P[:,1]];N=np.c_[N[:,0],N[:,2],-N[:,1]]
    s=float(np.abs(P).max()/32767);head[n]=dict(n=len(P),i=int(T.size),s=s,p=add((P/s).round().astype('<i2')),c=add((K*255).round().astype('u1')),nr=add((N*127).round().astype('i1')),ix=add(T.ravel().astype('<u2')));print(n,len(P),len(T),P.min(0).round(3),P.max(0).round(3))
j=json.dumps(head).encode();j+=b' '*(-(len(j)+4)%4);b=struct.pack('<I',len(j))+j+buf;open(out,'wb').write(b);open(out+'.gz','wb').write(gzip.compress(b,9));print(len(b),len(gzip.compress(b,9)))
