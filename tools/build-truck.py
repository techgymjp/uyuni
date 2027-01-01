# 軽トラックを作る。Blender（bpy）で形を作り、陰り（AO）を焼く。座標はゲームと同じ（前が -z、上が y）
# 使い方: python tools/build-truck.py assets/truck.bin
import bpy,bmesh,math,json,struct,sys,numpy as np
OUT=sys.argv[1]
bpy.ops.wm.read_factory_settings(use_empty=True);C=bpy.context
#      名前      色(線形)          つや 金属 光 ほこり
M=dict(paint=((.022,.315,.30),.92,0,0,.8),cream=((.74,.67,.50),.75,0,0,.4),glass=((.012,.017,.022),1,0,0,.25),rub=((.018,.018,.019),.10,0,0,.5),plas=((.030,.031,.034),.32,0,0,.45),chrome=((.62,.63,.65),.95,1,0,.3),steel=((.30,.31,.33),.6,1,0,.6),lamp=((1,.90,.66),.9,0,1,0),tail=((.62,.012,.008),.9,0,2,.1),amber=((.8,.26,.02),.9,0,0,.1),line=((.004,.010,.010),.1,0,0,.3),seat=((.06,.045,.035),.1,0,0,0),bed=((.30,.30,.29),.35,.6,0,.5),plate=((.72,.70,.62),.4,0,0,.5))
mats={}
for k in M: mats[k]=bpy.data.materials.new(k)
G={'body':[], 'wheel':[], 'spare':[]};cur='body'
def add(name,bm,mat,bev=0,seg=3,ang=35,sm=True,mods=()):
    me=bpy.data.meshes.new(name);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(me);bm.free();o=bpy.data.objects.new(name,me);C.collection.objects.link(o);me.materials.append(mats[mat])
    for f in me.polygons: f.use_smooth=sm
    for m in mods: m(o)
    if bev: b=o.modifiers.new('b','BEVEL');b.width=bev;b.segments=seg;b.limit_method='ANGLE';b.angle_limit=math.radians(ang);b.harden_normals=False
    w=o.modifiers.new('w','WEIGHTED_NORMAL');w.keep_sharp=True;w.weight=60
    G[cur].append(o);return o
def box(x,y,z,w,h,d,mat,bev=.02,seg=2,rot=None):
    bm=bmesh.new();bmesh.ops.create_cube(bm,size=1);bmesh.ops.scale(bm,vec=(w,h,d),verts=bm.verts)
    if rot: 
        from mathutils import Euler;bmesh.ops.rotate(bm,matrix=Euler(rot).to_matrix(),verts=bm.verts)
    bmesh.ops.translate(bm,vec=(x,y,z),verts=bm.verts);return add('box',bm,mat,min(bev,w*.45,h*.45,d*.45),seg)
def cyl(x,y,z,r,l,axis,mat,n=28,bev=.008,r2=None,seg=2):
    from mathutils import Matrix
    bm=bmesh.new();bmesh.ops.create_cone(bm,cap_ends=True,segments=n,radius1=r,radius2=r if r2 is None else r2,depth=l)
    R={'x':Matrix.Rotation(math.pi/2,3,'Y'),'y':Matrix.Rotation(-math.pi/2,3,'X'),'z':Matrix.Identity(3)}[axis];bmesh.ops.rotate(bm,matrix=R,verts=bm.verts);bmesh.ops.translate(bm,vec=(x,y,z),verts=bm.verts);return add('cyl',bm,mat,bev,seg)
def tube(pts,r,mat,n=8):
    from mathutils import Vector
    bm=bmesh.new();rows=[];P=[Vector(p) for p in pts]
    for i,p in enumerate(P):
        d=(P[min(i+1,len(P)-1)]-P[max(i-1,0)]).normalized();a=d.cross(Vector((0,1,0)) if abs(d.y)<.9 else Vector((1,0,0))).normalized();b=d.cross(a)
        rows.append([bm.verts.new(p+(a*math.cos(t)+b*math.sin(t))*r) for t in [j/n*math.tau for j in range(n)]])
    for i in range(1,len(rows)):
        for j in range(n): bm.faces.new([rows[i-1][j],rows[i-1][(j+1)%n],rows[i][(j+1)%n],rows[i][j]])
    bm.faces.new(rows[0]);bm.faces.new(rows[-1][::-1]);return add('tube',bm,mat)
def extrude(pts,W,mat,bev,cuts=(),seg=4,xs=(-1,-.5,0,.5,1)): # pts=(z,y)、W(y,z)=半幅
    bm=bmesh.new();rows=[[bm.verts.new((s*W(y,z),y,z)) for z,y in pts] for s in (-1,1)];n=len(pts)
    bm.faces.new(rows[0]);bm.faces.new(rows[1][::-1])
    for i in range(n): bm.faces.new([rows[0][i],rows[0][(i+1)%n],rows[1][(i+1)%n],rows[1][i]])
    def cut(o):
        for c in cuts: m=o.modifiers.new('c','BOOLEAN');m.operation='DIFFERENCE';m.object=c;m.solver='EXACT'
    return add('ext',bm,mat,bev,seg,mods=(cut,))
def rounded(pts,r,n=5):
    out=[];k=len(pts)
    for i in range(k):
        p=np.array(pts[i],float);a=np.array(pts[i-1],float)-p;b=np.array(pts[(i+1)%k],float)-p;q=min(r,np.linalg.norm(a)*.45,np.linalg.norm(b)*.45);A=p+a/np.linalg.norm(a)*q;B=p+b/np.linalg.norm(b)*q
        for j in range(n+1): t=j/n;out.append((1-t)**2*A+2*t*(1-t)*p+t*t*B)
    return out
def panel(pts,f,r,th,mat,bev=.004): # 面に沿った、角の丸い板。f(u,v,浮かせる量)
    bm=bmesh.new();P=rounded(pts,r);a=[bm.verts.new(f(u,v,th)) for u,v in P];b=[bm.verts.new(f(u,v,-.02)) for u,v in P];n=len(P);bm.faces.new(a)
    for i in range(n): bm.faces.new([a[i],b[i],b[(i+1)%n],a[(i+1)%n]])
    return add('panel',bm,mat,bev,2)
K=.76;WY,WZ,WX=.417*K,(-1.20,1.24),.70
from mathutils import Matrix
cut=[]
bm=bmesh.new();bmesh.ops.create_cone(bm,cap_ends=True,segments=40,radius1=.395,radius2=.395,depth=3);bmesh.ops.rotate(bm,matrix=Matrix.Rotation(math.pi/2,3,'Y'),verts=bm.verts);bmesh.ops.translate(bm,vec=(0,WY+.02,WZ[0]),verts=bm.verts);me=bpy.data.meshes.new('cut');bm.to_mesh(me);bm.free();o=bpy.data.objects.new('cut',me);C.collection.objects.link(o);o.hide_render=True;cut.append(o)
# 運転席。前輪の上に座る、短くて背の高い箱
bw=lambda y,z:.805-.100*max(0,(y-1.08)/.80)**1.25-.030*max(0,(.62-y)/.25)-.045*max(0,(-z-1.72)/.28)**2
extrude([(-1.93,.40),(-2.005,.50),(-2.015,.78),(-1.965,1.08),(-1.60,1.76),(-1.44,1.855),(-1.0,1.875),(-.76,1.84),(-.70,1.72),(-.70,.44),(-.74,.38)],bw,'paint',.055,cut,5)
extrude([(-1.50,1.835),(-1.38,1.885),(-1.1,1.905),(-.82,1.89),(-.74,1.83)],lambda y,z:.715-.03*max(0,(y-1.87)/.04),'cream',.022)
bs=lambda s:(lambda z,y,o:(s*(bw(y,z)+o),y,z))
def seam(s,a,b,w=.006):
    a,b=np.array(a,float),np.array(b,float);d=(b-a)/np.linalg.norm(b-a);n=np.array([-d[1],d[0]])*w/2;panel([tuple(a+n),tuple(b+n),tuple(b-n),tuple(a-n)],bs(s),.001,.0025,'line',0)
for s in(-1,1):
    q=[(-1.74,1.12),(-1.44,1.70),(-.85,1.70),(-.85,1.12)];c=np.mean(q,0);panel(q,bs(s),.06,.006,'rub');panel([tuple(c+(np.array(p)-c)*np.array([.93,.90])) for p in q],bs(s),.045,.010,'glass',.002)
    for a,b in(((-1.80,.72),(-1.80,1.07)),((-1.80,1.07),(-1.45,1.755)),((-1.45,1.755),(-.80,1.755)),((-.80,1.755),(-.80,.46)),((-1.62,.72),(-1.80,.72))): seam(s,a,b)
    box(s*.818,.99,-.93,.028,.032,.15,'plas',.011);panel([(-1.96,.60),(-1.96,.64),(-1.66,.64),(-1.66,.60)],bs(s),.01,.010,'plas',.004)
    box(s*.965,1.36,-1.76,.15,.24,.075,'plas',.035,3);tube([(s*.77,1.12,-1.78),(s*.90,1.16,-1.80),(s*.95,1.25,-1.78)],.014,'plas',6);panel([(-.055,-.095),(-.055,.095),(.055,.095),(.055,-.095)],lambda u,v,o,s=s:(s*.965+u,1.36+v,-1.722+o*.5),.03,.008,'chrome',.001)
    bm=bmesh.new();rows=[];n=20 # 前輪のふち
    for i in range(n+1):
        t=math.radians(-4+188*i/n);c,q=math.cos(t),math.sin(t);rows.append([bm.verts.new((s*x,WY+.02+q*r,WZ[0]+c*r)) for x,r in((.74,.385),(.822,.382),(.830,.394),(.822,.425),(.79,.440),(.74,.440))])
    for i in range(n):
        for j in range(5): bm.faces.new([rows[i][j],rows[i+1][j],rows[i+1][j+1],rows[i][j+1]])
    add('arch',bm,'plas',.005,2)
def slope(z0,y0,z1,y1):
    L=math.hypot(z1-z0,y1-y0);dz,dy=(z1-z0)/L,(y1-y0)/L;return (lambda x,t,o:(x,y0+dy*t+dz*o,z0+dz*t-dy*o)),L
f,L=slope(-1.965,1.08,-1.60,1.76);panel([(-.70,.05),(-.625,L-.03),(.625,L-.03),(.70,.05)],f,.08,.005,'rub');panel([(-.655,.085),(-.59,L-.06),(.59,L-.06),(.655,.085)],f,.06,.009,'glass',.002)
for x in(-.50,.06): tube([f(x,.03,.022),f(x+.2,.09,.024),f(x+.50,.15,.020)],.007,'rub',5)
panel([(-.56,1.24),(-.53,1.68),(.53,1.68),(.56,1.24)],lambda x,y,o:(x,y,-.70-.15*max(0,y-1.70)+o),.07,.006,'rub');panel([(-.52,1.275),(-.495,1.645),(.495,1.645),(.52,1.275)],lambda x,y,o:(x,y,-.70+o),.05,.010,'glass',.002)
# 前の顔
F=lambda y:-2.018+.17*max(0,y-.80)
box(0,.45,-2.03,1.56,.17,.12,'plas',.045,4);box(0,.455,-2.098,.34,.10,.012,'plate',.006,1);box(0,.70,F(.70)-.004,.80,.15,.03,'line',.03,3)
for i in range(4): box(0,.650+i*.034,F(.7)-.020,.74,.010,.016,'chrome',.003,1)
for s in(-1,1):
    box(s*.575,.735,-2.000,.29,.20,.065,'chrome',.05,4);box(s*.575,.735,-2.014,.255,.165,.060,'lamp',.045,4);box(s*.755,.745,-1.945,.055,.15,.10,'amber',.02,3);cyl(s*.56,.45,-2.095,.045,.02,'z','lamp',20,.006)
panel([(-.66,.90),(-.66,1.02),(.66,1.02),(.66,.90)],lambda x,y,o:(x,y,F(y)-.004-o),.04,.006,'paint',.004)
# 車台
for s in(-1,1): box(s*.34,.50,.68,.08,.12,2.75,'plas',.01)
box(0,.52,-1.3,1.25,.2,1.1,'plas',.02)
for z in(-.5,.2,.85,1.6): box(0,.53,z,1.45,.06,.07,'plas',.01)
cyl(0,WY,WZ[1],.038,1.25,'x','steel',16,.004);cyl(0,WY,WZ[1],.11,.20,'x','steel',20,.03)
box(-.55,.50,.25,.34,.24,.56,'plas',.03);box(.58,.53,.10,.24,.19,.34,'rub',.02);cyl(.42,.36,1.85,.028,.5,'z','steel',16,.004);cyl(.42,.36,2.101,.022,.006,'z','line',16,0)
# 荷台。平らな床と、三方の低いあおり
FL=.80;B0,B1,BW=-.60,2.06,.845
box(0,FL-.035,(B0+B1)/2,BW*2,.07,B1-B0,'paint',.014)
for i in range(11): box(-.70+i*.14,FL+.006,(B0+B1)/2,.118,.014,B1-B0-.06,'bed',.004,1)
def gate(f,a,b): # 一枚のあおり。枠と、縦の押し出し
    L=b-a
    f((a+b)/2,FL+.145,0,L,.29,.030,'paint',.010)
    for y in(.016,.276): f((a+b)/2,FL+y,.008,L,.034,.046,'paint',.010)
    n=round(L/.44)
    for i in range(n): f(a+L*(i+.5)/n,FL+.146,.012,L/n-.085,.165,.022,'paint',.010)
for s in(-1,1):
    gate(lambda u,y,o,l,h,w,m,e,s=s:box(s*(BW+o),y,u,w,h,l,m,e),B0+.03,B1-.03)
    for z in(B0+.03,B1-.02): box(s*(BW+.012),FL+.15,z,.06,.33,.05,'paint',.012)
    for z in(.1,1.35): box(s*(BW+.036),FL+.03,z,.016,.11,.05,'steel',.005,1)
    box(s*(BW+.040),FL+.235,B1-.10,.02,.035,.12,'steel',.007)
gate(lambda u,y,o,l,h,w,m,e:box(u,y,B1+o,l,h,w,m,e),-BW+.03,BW-.03)
for x in(-.5,0,.5): box(x,FL+.03,B1+.036,.05,.11,.016,'steel',.005,1)
for s in(-1,1): box(s*(BW-.09),FL+.235,B1+.040,.12,.035,.02,'steel',.007)
# 運転席を守る枠（人がつかまる）
for s in(-1,1):
    tube([(s*.70,FL,-.56),(s*.70,1.90,-.56),(s*.66,1.975,-.56),(s*.58,1.99,-.56)],.021,'steel',10);tube([(s*.25,FL,-.56),(s*.25,1.99,-.56)],.014,'steel',8);tube([(s*.70,1.45,-.56),(s*.70,1.09,-.22)],.012,'steel',6)
for y,x in((1.99,.60),(1.72,.70),(1.42,.70),(1.12,.70)): tube([(-x,y,-.56),(x,y,-.56)],.019 if y>1.9 else .013,'steel',8)
# 後ろ。灯火は荷台の下に並ぶ
box(0,.60,2.03,1.52,.11,.05,'plas',.015)
for s in(-1,1):
    box(s*.60,.605,2.065,.34,.125,.045,'plas',.02,3)
    for x,m,w in((.505,'chrome',.07),(.595,'amber',.085),(.70,'tail',.10)): box(s*x,.605,2.082,w,.088,.030,m,.012,3)
    box(s*.70,.36,1.68,.24,.34,.014,'rub',.004,1)
    bm=bmesh.new();rows=[] # 後輪の泥よけ
    for i in range(13):
        t=math.radians(8+164*i/12);rows.append([bm.verts.new((s*x,WY+.01+math.sin(t)*.385,WZ[1]+math.cos(t)*.385)) for x in(.56,.82)])
    for i in range(12): bm.faces.new([rows[i][0],rows[i+1][0],rows[i+1][1],rows[i][1]])
    add('fender',bm,'rub')
box(0,.50,2.075,.34,.115,.012,'plate',.006,1)
tube([(-.70,1.10,-1.90),(-.735,1.75,-1.50)],.005,'line',4)
# 車輪（中心は原点、軸は x、外側が +x）
def wheel():
    bm=bmesh.new();n=72;prof=[(-.115,.25),(-.128,.30),(-.128,.385),(-.108,.408),(-.06,.416),(0,.417),(.06,.416),(.108,.408),(.128,.385),(.130,.30),(.118,.25)];rows=[[bm.verts.new((x,math.cos(i/n*math.tau)*r,math.sin(i/n*math.tau)*r)) for x,r in prof] for i in range(n)]
    for i in range(n):
        for j in range(len(prof)-1): bm.faces.new([rows[i][j],rows[(i+1)%n][j],rows[(i+1)%n][j+1],rows[i][j+1]])
    add('tyre',bm,'rub')
    from mathutils import Matrix
    bm=bmesh.new() # 溝のブロック
    for i in range(30):
        for x,w,d,o in((-.088,.055,.055,0),(-.030,.046,.050,.5),(.030,.046,.050,0),(.088,.055,.055,.5)):
            b2=bmesh.new();bmesh.ops.create_cube(b2,size=1);bmesh.ops.scale(b2,vec=(w,.020,d),verts=b2.verts);bmesh.ops.translate(b2,vec=(x,.418 if abs(x)<.05 else .411,0),verts=b2.verts);bmesh.ops.rotate(b2,matrix=Matrix.Rotation((i+o)/30*math.tau,3,'X'),verts=b2.verts);me=bpy.data.meshes.new('t');b2.to_mesh(me);b2.free();bm.from_mesh(me);bpy.data.meshes.remove(me)
    bm.faces.ensure_lookup_table();add('tread',bm,'rub',0)
    bm=bmesh.new();pr=[(.118,.252),(.124,.246),(.112,.232),(.03,.222),(.0,.20),(-.02,.0)];n=48;rows=[[bm.verts.new((x,math.cos(i/n*math.tau)*max(r,.001),math.sin(i/n*math.tau)*max(r,.001))) for x,r in pr] for i in range(n)]
    for i in range(n):
        for j in range(len(pr)-1): bm.faces.new([rows[i][j],rows[(i+1)%n][j],rows[(i+1)%n][j+1],rows[i][j+1]])
    bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=.0005);add('rim',bm,'steel')
    for i in range(6):
        a=i/6*math.tau;bm=bmesh.new();P=[(.072,.045,.050),(.088,.13,.036),(.108,.226,.046)];rows=[[bm.verts.new((x+dx,r,w)) for dx,w in((0,-h),(.012,-h*.6),(.012,h*.6),(0,h),(-.03,h),(-.03,-h))] for x,r,h in P]
        for k in range(2):
            for j in range(6): bm.faces.new([rows[k][j],rows[k][(j+1)%6],rows[k+1][(j+1)%6],rows[k+1][j]])
        bmesh.ops.rotate(bm,matrix=Matrix.Rotation(a,3,'X'),verts=bm.verts);add('spoke',bm,'chrome',.004,2);cyl(.096,math.cos(a+.52)*.048,math.sin(a+.52)*.048,.010,.02,'x','steel',6,0)
    cyl(.082,0,0,.068,.03,'x','chrome',28,.008);cyl(.104,0,0,.030,.03,'x','plas',20,.006)
    cyl(-.02,0,0,.15,.02,'x','steel',28,.003)
cur='wheel';wheel()
for o in G['wheel']:
    for v in o.data.vertices: v.co*=K
    for m in o.modifiers:
        if m.type=='BEVEL': m.width*=K
# 陰りの計算：実際の位置に車輪を置いた状態で焼く
C.scene.render.engine='CYCLES';C.scene.cycles.samples=48;C.scene.cycles.device='CPU';w=bpy.data.worlds.new('w');C.scene.world=w;w.light_settings.distance=1.1
def join(obs,name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs: o.select_set(True)
    C.view_layer.objects.active=obs[0];bpy.ops.object.convert(target='MESH');bpy.ops.object.join();o=C.view_layer.objects.active;o.name=name;return o
body=join(G['body'],'body');wh=join(G['wheel'],'wheel')
for o in cut: bpy.data.objects.remove(o)
cp=[]
for s in(-1,1):
    for z in WZ: d=bpy.data.objects.new('c',wh.data);C.collection.objects.link(d);d.location=(s*WX,WY,z);d.rotation_euler=(0,0 if s>0 else math.pi,0);cp.append(d)
bpy.ops.mesh.primitive_plane_add(size=12,rotation=(math.pi/2,0,0),location=(0,0,0));
res={};buf=b'';head={}
def bake(o):
    me=o.data;a=me.color_attributes.new('ao','FLOAT_COLOR','CORNER');me.color_attributes.active_color=a;bpy.ops.object.select_all(action='DESELECT');o.select_set(True);C.view_layer.objects.active=o;bpy.ops.object.bake(type='AO',target='VERTEX_COLORS')
bake(body)
for d in cp: bpy.data.objects.remove(d)
bpy.data.objects.remove(bpy.data.objects['Plane']);bake_w=(setattr(body,'hide_render',True),bake(wh))
keys=list(M)
def put(a):
    global buf
    o=len(buf);b=a.tobytes();buf+=b+b'\0'*(-len(b)%4);return o
for name,o in(('body',body),('wheel',wh)):
    me=o.data;me.calc_loop_triangles();n=len(me.loops);co=np.zeros(len(me.vertices)*3,'f4');me.vertices.foreach_get('co',co);co=co.reshape(-1,3);vi=np.zeros(n,'i4');me.loops.foreach_get('vertex_index',vi);nr=np.zeros(n*3,'f4');me.corner_normals.foreach_get('vector',nr);nr=nr.reshape(-1,3);ao=np.zeros(n*4,'f4');me.color_attributes['ao'].data.foreach_get('color',ao);ao=ao.reshape(-1,4)[:,0]
    mi=np.zeros(n,'i4');
    for p in me.polygons: mi[p.loop_start:p.loop_start+p.loop_total]=keys.index(me.materials[p.material_index].name)
    tr=np.zeros(len(me.loop_triangles)*3,'i4');me.loop_triangles.foreach_get('loops',tr)
    # 同じ頂点の陰りをならしてから、重なる頂点を1つにする
    q=np.c_[(co[vi]*8000).round(),(nr*60).round(),mi].astype('i8');u,inv=np.unique(q,axis=0,return_inverse=True);inv=inv.ravel();N=len(u);cnt=np.bincount(inv,minlength=N);av=np.bincount(inv,ao,minlength=N)/cnt;av=np.where(av<.04,.72,av);P=np.stack([np.bincount(inv,co[vi][:,k],minlength=N)/cnt for k in range(3)],1);NN=np.stack([np.bincount(inv,nr[:,k],minlength=N) for k in range(3)],1);NN/=np.linalg.norm(NN,axis=1,keepdims=True)+1e-9
    ix=inv[tr].reshape(-1,3);ix=ix[(ix[:,0]!=ix[:,1])&(ix[:,1]!=ix[:,2])&(ix[:,0]!=ix[:,2])];assert N<65536,N
    head[name]=dict(n=N,i=int(ix.size),p=put((P/2.6*32767).round().astype('<i2')),nr=put(np.c_[(NN*127).round(),np.zeros(N)].astype('i1')),k=put(np.c_[(av.clip(0,1)*255).round(),u[:,6]].astype('u1')),ix=put(ix.astype('<u2')));print(name,N,'verts',ix.size//3,'tris')
head['mats']=[[*[round(float(c),4) for c in M[k][0]],*M[k][1:]] for k in keys]
j=json.dumps(head).encode();j+=b' '*(-(len(j)+4)%4);open(OUT,'wb').write(struct.pack('<I',len(j))+j+buf)
import gzip;open(OUT+'.gz','wb').write(gzip.compress(open(OUT,'rb').read(),9));import os;print(os.path.getsize(OUT)//1024,os.path.getsize(OUT+'.gz')//1024,'KB')
