from hero import *
from mathutils import Vector
from mathutils.bvhtree import BVHTree
W_=1
def seg(P,pts):
    """点群から折れ線までの距離"""
    d=np.full(len(P),9.)
    for a,b in zip(pts[:-1],pts[1:]):
        a=np.array(a);b=np.array(b);u=b-a;t=np.clip(((P-a)@u)/(u@u),0,1);d=np.minimum(d,np.linalg.norm(P-a-t[:,None]*u,axis=1))
    return d
def curve(a,b,c,n=14): t=np.linspace(0,1,n)[:,None];a,b,c=map(np.array,(a,b,c));return (1-t)**2*a+2*t*(1-t)*b+t*t*c
def dye(src,mask,rgb,out,gain=1.0):
    from PIL import Image
    im=np.asarray(Image.open(src).convert('RGB').resize((1024,1024))).astype(float)/255;L=im@[.3,.59,.11];m=mask>0
    k=np.clip(L/np.median(L[m]),.25,1.7)**.8;c=np.array(rgb)[None,None]*k[:,:,None]*gain
    r=np.where(mask[:,:,None],c,im);Image.fromarray((np.clip(r,0,1)*255).astype('u1')).save(out)
def topmask(a,q,cut,size=1024):
    """上着だけの範囲（ズボンを除く）をUV上に塗る"""
    from PIL import Image,ImageDraw
    V,U=tris(a);par=list(range(len(q)))
    def f(x):
        while par[x]!=x: par[x]=par[par[x]];x=par[x]
        return x
    for t in V: par[f(t[0])]=f(t[1]);par[f(t[1])]=f(t[2])
    r=np.array([f(i) for i in range(len(q))]);top={k for k in set(r) if q[r==k,1].max()>cut and q[r==k,1].mean()>cut-1.0}
    im=Image.new('L',(size,size));d=ImageDraw.Draw(im);uv=a['uvs'].reshape(-1,2)
    for t,u in zip(V,U):
        if r[t[0]] in top: 
            P=[(x*size,(1-y)*size) for x,y in uv[u]];d.polygon(P,fill=255,outline=255);d.line(P+[P[0]],fill=255,width=5)
    return np.asarray(im)>0
def hero(sex,race,skin,outfit,rgb,extra={},prefix='h',shift=.017,sleeve_gain=1):
    """アップ用の腕。(細かい網の物体, ゲーム用の網の物体)を返す"""
    v,p=hero_body(sex,race,extra,curl=(.05,.13,.12))
    # 親指を下へ開いて、手のひらを見せる
    jw=joint(p,'finger1-1.L____head');w=weight_of(['finger1-1.L'])[:,None]
    p=p*(1-w)+rot(rot(p,jw,np.array([1.,0,0]),.62),jw,np.array([0,1.,0]),-.10)*w
    flat=p.copy();tilt=.30
    J=lambda n:joint(p,n)
    armw=weight_of(['upperarm01.L']);V,U=tris({'faceVerts':BA['faceVerts'],'faceUVs':BA['faceUVs']})
    it=item('outfits',outfit);m,a,q0=proxy(it['file'],v)
    gone=set(a['deleteVerts'].tolist())
    n0=13378;sel=(armw[:n0]>.99)&(weight_of(['wrist.L'])[:n0]<.01);A_=np.c_[v[:n0],np.ones(n0)]
    T=np.linalg.lstsq(A_[sel],p[:n0][sel],rcond=None)[0];q=np.c_[q0,np.ones(len(q0))]@T
    sx=joint(v,'upperarm01.L____head')[0];hy=joint(v,'upperleg01.L____head')[1]
    arm=(q0[:,0]>sx-.15)&(q0[:,1]>hy+1)
    fq=BA['faceVerts'].reshape(-1,4).astype(int);fu=BA['faceUVs'].reshape(-1,4).astype(int)
    keep=lambda t:t.max()<n0 and armw[t].min()>.5
    # 袖の中に隠れる部分も、手首から少し奥までは残す
    wx=J('wrist.L____head')[0];ok=np.array([keep(t) and p[t,0].max()<wx+.9 for t in fq])
    aq=a['faceVerts'].reshape(-1,4).astype(int);au=a['faceUVs'].reshape(-1,4).astype(int);ok2=arm[aq].all(1)
    mask=topmask(a,q0,hy+1.5);tex=S+f'{prefix}_coat.png';dye(A+'textures/'+it['material']['diffuse'],mask,rgb,tex)
    at=(shift,D,PALM)
    def mk(name,P,F,UV,uvs,mt):
        o=obj(name,tiltx(P,tilt),F,UV,uvs,mt,at);md=o.modifiers.new('s','SUBSURF');md.levels=md.render_levels=1;return o
    ms=mat('skin',A+'textures/'+skin,sss=.22,rough=.55);nt=ms.node_tree;B=next(x for x in nt.nodes if x.type=='BSDF_PRINCIPLED');B.inputs['Specular IOR Level'].default_value=.35
    # 色むら、しわの赤み、毛穴の凹凸
    N=nt.nodes.new;L=nt.links.new;tc=N('ShaderNodeTexCoord');img=next(x for x in nt.nodes if x.type=='TEX_IMAGE')
    at_=N('ShaderNodeAttribute');at_.attribute_name='crease'
    n1=N('ShaderNodeTexNoise');n1.inputs['Scale'].default_value=70;n1.inputs['Detail'].default_value=5
    mx=N('ShaderNodeMix');mx.data_type='RGBA';mx.blend_type='MULTIPLY';r1=N('ShaderNodeValToRGB');r1.color_ramp.elements[0].position=.35;r1.color_ramp.elements[1].position=.68;r1.color_ramp.elements[0].color=(.93,.70,.62,1);r1.color_ramp.elements[1].color=(1.03,1,.95,1)
    mx.inputs[0].default_value=.8;L(tc.outputs['Object'],n1.inputs[0]);L(n1.outputs[0],r1.inputs[0]);L(img.outputs[0],mx.inputs[6]);L(r1.outputs[0],mx.inputs[7])
    m2=N('ShaderNodeMix');m2.data_type='RGBA';m2.blend_type='MULTIPLY';L(at_.outputs['Fac'],m2.inputs[0]);L(mx.outputs[2],m2.inputs[6]);m2.inputs[7].default_value=(.62,.30,.24,1);L(m2.outputs[2],B.inputs['Base Color'])
    vo=N('ShaderNodeTexVoronoi');vo.inputs['Scale'].default_value=850;vo.feature='DISTANCE_TO_EDGE';n2=N('ShaderNodeTexNoise');n2.inputs['Scale'].default_value=260;n2.inputs['Detail'].default_value=6
    ad=N('ShaderNodeMath');ad.operation='ADD';bu=N('ShaderNodeBump');bu.inputs['Strength'].default_value=.55;bu.inputs['Distance'].default_value=.0005
    for x in (vo,n2): L(tc.outputs['Object'],x.inputs['Vector'])
    L(vo.outputs[0],ad.inputs[0]);L(n2.outputs[0],ad.inputs[1]);L(ad.outputs[0],bu.inputs['Height']);L(bu.outputs[0],B.inputs['Normal'])
    mc=mat('coat',tex,rough=.95);nc=mc.node_tree;Bc=next(x for x in nc.nodes if x.type=='BSDF_PRINCIPLED');Bc.inputs['Specular IOR Level'].default_value=.1
    w1=nc.nodes.new('ShaderNodeTexNoise');w1.inputs['Scale'].default_value=1400;w1.inputs['Detail'].default_value=2;w2=nc.nodes.new('ShaderNodeTexNoise');w2.inputs['Scale'].default_value=26;w2.inputs['Detail'].default_value=5;w2.inputs['Distortion'].default_value=.6
    tcc=nc.nodes.new('ShaderNodeTexCoord');b1=nc.nodes.new('ShaderNodeBump');b1.inputs['Distance'].default_value=.0006;b1.inputs['Strength'].default_value=.5;b2=nc.nodes.new('ShaderNodeBump');b2.inputs['Distance'].default_value=.012;b2.inputs['Strength'].default_value=.55
    for x in (w1,w2): nc.links.new(tcc.outputs['Object'],x.inputs['Vector'])
    nc.links.new(w1.outputs[0],b1.inputs['Height']);nc.links.new(w2.outputs[0],b2.inputs['Height']);nc.links.new(b2.outputs[0],b1.inputs['Normal']);nc.links.new(b1.outputs[0],Bc.inputs['Normal'])
    o1=mk('hand',p,fq[ok],fu[ok],BA['uvs'],ms);o2=mk('coat',q,aq[ok2],au[ok2],a['uvs'],mc)
    sd=o2.modifiers.new('t','SOLIDIFY');sd.thickness=.003;sd.offset=-1
    return o1,o2,p,tilt,at
def crease(o,p,tilt,at):
    """細かく割った手の網に、手相と関節のしわを彫る"""
    me=o.data;n=len(me.vertices);P=np.empty(n*3,'f4');me.vertices.foreach_get('co',P);P=P.reshape(-1,3);N=np.empty(n*3,'f4');me.vertices.foreach_get('normal',N);N=N.reshape(-1,3)
    g=lambda Q,a=np.zeros(3):np.c_[Q[:,0]-a[0],Q[:,2]-a[2],-(Q[:,1]-a[1])]
    q=tiltx(g(P,np.array(at))*10,-tilt);nn=tiltx(g(N),-tilt)
    J=lambda k:joint(p,k);palm=np.clip((nn[:,1]-.15)/.4,0,1);xz=q[:,[0,2]]
    i5=J('finger5-1.L____head');i2=J('finger2-1.L____head');i3=J('finger3-1.L____head');w=J('wrist.L____head');X=lambda t,s:(i3[0]*(1-t)+w[0]*t, i5[2]+(i2[2]-i5[2])*s)
    rng=np.random.default_rng(4);wob=lambda c:c+np.cumsum(rng.normal(0,.004,(len(c),2)),0)
    lines=[(curve(X(.10,-.22),X(.12,.45),X(-.22,.70)),.012,1),(curve(X(.10,1.2),X(.18,.55),X(.52,-.05)),.012,1),(curve(X(.10,1.22),X(.30,.30),X(.96,.42)),.014,1.1),(curve(X(.85,.40),X(.5,.42),X(.05,.5)),.008,.35)]
    for k in range(9):
        t,s=rng.uniform(0,.8),rng.uniform(0,1);lines.append((curve(X(t,s),X(t+.06,s+.1),X(t+rng.uniform(-.1,.2),s+rng.uniform(-.25,.25))),.006,.22))
    dep=np.zeros(n)
    for c,wd,a in lines: dep=np.maximum(dep,a*np.exp(-(seg(xz,wob(c))/wd)**2)*palm*(q[:,1]>-.35))
    for f in range(1,6):
        js=[J(f'finger{f}-{k}.L____head') for k in (1,2,3)]+[J(f'finger{f}-3.L____tail')]
        for (a,b,ts) in ((js[0],js[1],(.50,.55)),(js[1],js[2],(-.03,.035)),(js[2],js[3],(-.02,.04))):
            if f==1 and a is js[0]: continue
            d=(b-a);L_=np.linalg.norm(d);d=d/L_;s=(q-a)@d/L_;r=np.linalg.norm(q-a-np.outer((q-a)@d,d),axis=1)
            for t in ts: dep=np.maximum(dep,.5*np.exp(-((s-t+.012*np.sin(q[:,2]*38+f))*L_/.0065)**2)*(r<.16)*np.clip((nn[:,1]-.35)/.45,0,1))
    P2=P-N*(dep*.00075)[:,None];me.vertices.foreach_set('co',P2.astype('f4').ravel());at_=me.attributes.new('crease','FLOAT','POINT');at_.data.foreach_set('value',np.clip(dep*.6,0,1).astype('f4'));me.update()
def apply(o):
    dg=bpy.context.evaluated_depsgraph_get();m=bpy.data.meshes.new_from_object(o.evaluated_get(dg));o.modifiers.clear();o.data=m
def split(o,k):
    md=o.modifiers.new('s','SUBSURF');md.levels=md.render_levels=k;md.uv_smooth='NONE';apply(o)
def light(sun=2.5,sky=.62):
    world(sun,sky);bpy.data.objects['s'].rotation_euler=Vector((-.42,-.3,1)).to_track_quat('Z','Y').to_euler()
    bpy.ops.mesh.primitive_plane_add(size=300);g=bpy.data.materials.new('g');g.use_nodes=True;next(x for x in g.node_tree.nodes if x.type=='BSDF_PRINCIPLED').inputs['Base Color'].default_value=(.8,.83,.88,1);bpy.context.object.data.materials.append(g)
WOMAN=dict(sex='female',race={'asian':1},skin='skin_young_asian_female_bare.jpg',outfit='male_casualsuit03',rgb=(.86,.50,.07))
MAN=dict(sex='male',race={'asian':.75,'caucasian':.25},skin='skin_young_asian_male.jpg',outfit='male_casualsuit05',rgb=(.72,.13,.06))
if __name__=='__main__':
    reset();w=MAN if 'man' in sys.argv else WOMAN
    o1,o2,p,t,at=hero(**w,prefix='w');apply(o1);apply(o2);split(o1,2);split(o2,1);crease(o1,p,t,at);light()
    render('H%s.png'%('m' if 'man' in sys.argv else 'w'),760,640,(0,0,CAMH),(0,1,CAMH-.145),lens=36/2/math.tan(math.radians(13)),samples=48)
