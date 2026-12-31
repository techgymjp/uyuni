# ゲーム用の人物: people.py w|m
from hero2 import *
from PIL import Image
import pickle
k=sys.argv[1];C=dict(w=WOMAN,m=MAN)[k]
HAIR=dict(w=sys.argv[2] if len(sys.argv)>2 else 'ponytail01',m='short02')[k];SHOE=dict(w='shoes02',m='shoes01')[k]
r='asian';ex={f'expression/units/{r}/mouth-corner-puller':.9,f'expression/units/{r}/mouth-retraction':.25}
v=body(C['sex'],C['race'],ex);n0=13378
BONES=['hips','spine','chest','head','uaL','laL','haL','uaR','laR','haR','ulL','llL','ftL','ulR','llR','ftR']
MAPB={'root':0,'spine05':0,'pelvis.L':0,'pelvis.R':0,'spine04':1,'spine03':1,'spine02':2,'spine01':2,'neck01':2,'neck02':3,'upperarm01.L':4,'lowerarm01.L':5,'wrist.L':6,'upperarm01.R':7,'lowerarm01.R':8,'wrist.R':9,'upperleg01.L':10,'lowerleg01.L':11,'foot.L':12,'upperleg01.R':13,'lowerleg01.R':14,'foot.R':15}
PAR={b['name']:b['parent'] for b in BM['bones']}
def red(b):
    while b not in MAPB: b=PAR[b]
    return MAPB[b]
W=np.zeros((19158,16));off=BA['wOff'];rr=np.repeat(np.arange(19158),np.diff(off));bi=np.array([red(b['name']) for b in BM['bones']]);np.add.at(W,(rr,bi[BA['wBone']]),BA['wVal'])
HEADJ=['root','spine04','spine02','neck02','upperarm01.L','lowerarm01.L','wrist.L','upperarm01.R','lowerarm01.R','wrist.R','upperleg01.L','lowerleg01.L','foot.L','upperleg01.R','lowerleg01.R','foot.R']
JP=np.array([joint(v,n+'____head') for n in HEADJ]);JP[0]=(joint(v,'upperleg01.L____head')+joint(v,'upperleg01.R____head'))/2
AT=Image.new('RGBA',(1024,1024),(128,110,95,255));pos=[];uv=[];wt=[];kind=[];hidden=set()
def add(P,V,U,uvs,w,rect,src,kd,box=(0,0,1,1),alpha=False):
    """絵を rect に縮めて貼り、その場所を指すUVに直す"""
    x,y,s,t=rect;im=Image.open(src) if isinstance(src,str) else src;im=im.convert('RGBA');iw,ih=im.size;b=box
    cr=im.crop((int(b[0]*iw),int((1-b[3])*ih),int(b[2]*iw),int((1-b[1])*ih)))
    if not alpha: cr.putalpha(255)
    else: # 透明な所の色を、髪の色で埋める
        a=np.asarray(cr).astype(float).copy();m=a[:,:,3]>128;a[~m,:3]=a[m,:3].mean(0);cr=Image.fromarray(a.astype('u1'))
    AT.paste(cr.resize((s,t),Image.LANCZOS),(x,y));q=uvs.reshape(-1,2)[U.reshape(-1)];q=(q-[b[0],b[1]])/[b[2]-b[0],b[3]-b[1]];q=q.clip(.002,.998)
    pos.append(P[V.reshape(-1)]);uv.append(np.c_[(x+q[:,0]*s)/1024,(y+(1-q[:,1])*t)/1024]);wt.append(w[V.reshape(-1)]);kind.append(np.full(len(V)*3,kd))
    print('  part',kd,len(V))
def pw(a): return np.clip((W[a['refs'].reshape(-1,3).astype(int)]*a['weights'].reshape(-1,3)[:,:,None]).sum(1),0,None)
hy=joint(v,'upperleg01.L____head')[1]
it=item('outfits',C['outfit']);m,a,p=proxy(it['file'],v);V,U=tris(a);tex=S+f'{k}_body.png';dye(A+'textures/'+it['material']['diffuse'],topmask(a,p,hy+1.5),C['rgb'],tex);hidden|=set(a['deleteVerts'].tolist());add(p,V,U,a['uvs'],pw(a),(0,0,640,640),tex,0)
it=item('shoes',SHOE);m,a,p=proxy(it['file'],v);V,U=tris(a);dv=a['deleteVerts'].astype(int);print('odd',(v[dv,1]>hy).sum());hidden|=set(dv[v[dv,1]<hy].tolist());add(p,V,U,a['uvs'],pw(a),(256,640,256,256),A+'textures/'+it['material']['diffuse'],0)
it=item('hair',HAIR);m,a,p=proxy(it['file'],v);V,U=tris(a);add(p,V,U,a['uvs'],pw(a),(640,0,384,384),A+'textures/'+it['material']['diffuse'],1,alpha=True)
it=item('eyebrows','eyebrow006');m,a,p=proxy(it['file'],v);V,U=tris(a);add(p,V,U,a['uvs'],pw(a),(512,768,128,128),A+'textures/'+it['material']['diffuse'],1,alpha=True)
m,a,p=proxy('proxies/eyes_low-poly.pack',v);V,U=tris(a);add(p,V,U,a['uvs'],pw(a),(512,640,128,128),A+'textures/eyes_darkbrown.png',2)
V,U=tris({'faceVerts':BA['faceVerts'],'faceUVs':BA['faceUVs']});ok=np.array([t.max()<n0 and not(hidden&set(t.tolist())) for t in V]);V=V[ok];U=U[ok];uvs=BA['uvs'].reshape(-1,2)
dom=W[V].mean(1).argmax(1);sk=A+'textures/'+C['skin'];rest=np.ones(len(V),bool);fx=uvs[U].mean(1)[:,0];dom=np.where((dom==3)&(fx<.6),99,dom)
for sel,rect in (((dom==3),(640,384,384,384)),((dom==6),(0,640,256,256)),((dom==9),(0,768+128,256,128))):
    b=uvs[U[sel].reshape(-1)];lo=b.min(0)-.003;hi=b.max(0)+.003;add(v,V[sel],U[sel],uvs,W,rect,sk,2,box=(*lo,*hi));rest&=~sel
add(v,V[rest],U[rest],uvs,W,(640,768,256,256),sk,2)
P=np.concatenate(pos);UV=np.concatenate(uv);WT=np.concatenate(wt);KD=np.concatenate(kind)
y0=P[:,1].min();h=P[:,1].max()-y0;sc=1.7/h;P=(P-[0,y0,0])*sc;JP=(JP-[0,y0,0])*sc;print('height before',h*.1)
# 面ごとの法線を、同じ位置の点で平均する
T=P.reshape(-1,3,3);fn=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]);key=(P*20000).round().astype(int);_,g=np.unique(np.c_[key,KD],axis=0,return_inverse=True);g=g.ravel();ns=np.zeros((g.max()+1,3));np.add.at(ns,g,np.repeat(fn,3,0));N=ns[g];N/=np.linalg.norm(N,axis=1)[:,None]+1e-12
if True: # 髪は頭の中心から外向きに。毛束の裏表で明るさが割れない
    c=JP[3]+[0,.12,0];hm=KD==1;d=P[hm]-c;N[hm]=d/np.linalg.norm(d,axis=1)[:,None]*.75+N[hm]*.25
# くぼみの暗さ（周りの空がどれだけ見えるか）
bv=BVHTree.FromPolygons(P.tolist(),np.arange(len(P)).reshape(-1,3).tolist());cen=np.zeros((g.max()+1,3));cen[g]=P;nn=np.zeros_like(cen);nn[g]=N;rng=np.random.default_rng(1);D_=rng.normal(size=(40,3));D_/=np.linalg.norm(D_,axis=1)[:,None];ao=np.zeros(len(cen))
for i in range(len(cen)):
    n=nn[i];o=Vector(cen[i]+n*.006);hit=0
    for d in D_:
        q=d+n*1.02;q/=np.linalg.norm(q)
        if bv.ray_cast(o,Vector(q),.35)[0] is not None: hit+=1
    ao[i]=1-hit/40
AO=.35+.65*ao[g]**1.1;AO[KD==1]=np.clip(AO[KD==1]*1.15,.55,1)
# 左腕は別に並べ、手の持ち主になる時は隠す
o4=np.argsort(-WT,1)[:,:4];w4=np.take_along_axis(WT,o4,1);w4/=w4.sum(1)[:,None]
larm=np.isin(o4[:,0],[4,5,6]).reshape(-1,3).sum(1)>=2;order=np.argsort(larm,kind='stable');K=np.c_[(P*20000).round(),(UV*8192).round(),(N*60).round()].astype(int);_,first,inv=np.unique(K,axis=0,return_index=True,return_inverse=True);inv=inv.ravel().reshape(-1,3)[order]
pickle.dump(dict(pos=P[first],nor=N[first],uv=UV[first],ao=AO[first],si=o4[first],sw=w4[first],idx=inv.ravel(),body=int((~larm).sum()*3),joints=JP),open(S+f'person_{k}.pkl','wb'))
AT.save(S+f'person_{k}.png');print('tris',len(inv),'verts',len(first))
# 見た目の確認
reset();world(2.5,.62);bpy.data.objects['s'].rotation_euler=Vector((-.42,-.3,1)).to_track_quat('Z','Y').to_euler()
mt=mat('p',S+f'person_{k}.png',alpha=True);o=obj('p',P*10,np.arange(len(P)).reshape(-1,3),np.arange(len(P)).reshape(-1,3),np.c_[UV[:,0],1-UV[:,1]],mt,smooth=False);me=o.data;me.shade_smooth();me.normals_split_custom_set([(n[0],-n[2],n[1]) for n in N.tolist()])
render(f'P{k}{sys.argv[2] if len(sys.argv)>2 else ""}.png',500,600,(0.6,-5,1.2),(0,0,1.15),lens=150,samples=16)
