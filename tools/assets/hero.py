from look import *
from mathutils import Matrix
CAMH=1.5;D=.6;PALM=CAMH-CAMH*D/10.2
def joint(v,n): return v[BM['joints'][n]].mean(0)
def rot(p,o,ax,ang):
    ax=ax/np.linalg.norm(ax);q=p-o;c,s=math.cos(ang),math.sin(ang);return o+q*c+np.cross(ax,q)*s+np.outer(q@ax,ax)*(1-c)
def weight_of(names):
    """指定した骨と、その子の重みの合計"""
    kids=set(names);ch=True
    while ch:
        ch=False
        for b in BM['bones']:
            if b['parent'] in kids and b['name'] not in kids: kids.add(b['name']);ch=True
    idx=[i for i,b in enumerate(BM['bones']) if b['name'] in kids];w=np.zeros(19158);off=BA['wOff']
    r=np.repeat(np.arange(19158),np.diff(off));m=np.isin(BA['wBone'],idx);np.add.at(w,r[m],BA['wVal'][m]);return w
def bend(v,bone,ax,ang):
    o=joint(v,bone+'____head');w=weight_of([bone])[:,None];return v*(1-w)+rot(v,o,ax,ang)*w
def hero_body(sex,race,extra={},curl=(.10,.16,.12)):
    """左手を、手のひら上・指は左・親指は手前に向けた姿勢へ"""
    v=body(sex,race,extra);h=np.ptp(v[:13378,1]);v*=17/h
    f=lambda n:joint(v,n)
    across=f('finger2-1.L____head')-f('finger5-1.L____head')
    for k in range(2,6):
        for j in (1,2,3): v=bend(v,f'finger{k}-{j}.L',-across,curl[j-1]*(1+.12*(k-2)))
    W=joint(v,'wrist.L____head');M=joint(v,'finger3-1.L____head');a=joint(v,'finger2-1.L____head')-joint(v,'finger5-1.L____head')
    d=M-W;d/=np.linalg.norm(d);a-=d*(a@d);a/=np.linalg.norm(a);n=np.cross(d,a) # 手のひら側か確認
    t=joint(v,'finger1-3.L____tail');n=n if (t-W)@n>0 else -n
    R=np.array([-d,n,a]) # x=-指, y=手のひら, z=親指
    if np.linalg.det(R)<0: raise SystemExit('flip')
    p=(v-(W+M)/2)@R.T;return v,p
def tiltx(p,t): c,s=math.cos(t),math.sin(t);return np.c_[p[:,0],p[:,1]*c-p[:,2]*s,p[:,1]*s+p[:,2]*c]
if __name__=='__main__':
    reset()
    v,p=hero_body('female',{'asian':1});p=tiltx(p,.28)*1.0
    j=lambda n:joint(p,n)
    print('wrist',j('wrist.L____head'),'mid',j('finger3-3.L____tail'),'thumb',j('finger1-3.L____tail'),'should',j('upperarm01.L____head'))
    it=item('outfits','male_casualsuit05');m,a,q=proxy(it['file'],p)
    # 衣服の補正は姿勢つきの体で計算すると軸ごとの伸縮が狂うため、元の体で作ってから移す
    armw=weight_of(['upperarm01.L']);V,U=tris({'faceVerts':BA['faceVerts'],'faceUVs':BA['faceUVs']})
    gone=set(a['deleteVerts'].tolist());ok=np.array([t.max()<13380 and armw[t].min()>.5 and not(gone&set(t.tolist())) for t in V])
    ref=a['refs'].reshape(-1,3).astype(int);w=a['weights'].reshape(-1,3);wa=(armw[ref]*w).sum(1)
    _,_,q0=proxy(it['file'],v)
    A_=np.c_[v[:13378],np.ones(13378)];T=np.linalg.lstsq(A_,p[:13378],rcond=None)[0]
    from numpy.linalg import lstsq
    sel=armw[:13378]>.99;sel&=weight_of(['wrist.L'])[:13378]<.01;T=lstsq(A_[sel],p[:13378][sel],rcond=None)[0];q=np.c_[q0,np.ones(len(q0))]@T
    V2,U2=tris(a);ok2=np.array([wa[t].min()>.5 for t in V2])
    at=(0,D+.045,PALM-.012)
    o=obj('skin',p,V[ok],U[ok],BA['uvs'],mat('skin',A+'textures/skin_young_asian_female.jpg',sss=.25,rough=.5),at);o.modifiers.new('s','SUBSURF').render_levels=3
    o2=obj('coat',q,V2[ok2],U2[ok2],a['uvs'],mat('coat',A+'textures/'+it['material']['diffuse'],rough=.9),at);o2.modifiers.new('s','SUBSURF').render_levels=2
    world(3.6,.9);bpy.ops.mesh.primitive_plane_add(size=300)
    bpy.context.object.data.materials.append(bpy.data.materials.new('g'))
    from mathutils import Vector
    bpy.data.objects['s'].rotation_euler=Vector((-.42,-.3,1)).to_track_quat('Z','Y').to_euler()
    render('sheet.png',900,900,(0,0,CAMH),(0,1,CAMH-.145),lens=36/2/math.tan(math.radians(16)),samples=48)
