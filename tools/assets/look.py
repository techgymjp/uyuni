import sys;sys.path.insert(0,'work/')
from mh import *; import bpy,math
S='work/'
def reset(): bpy.ops.wm.read_factory_settings(use_empty=True)
def mat(name,tex,col=(1,1,1,1),alpha=False,sss=0,rough=.7):
    m=bpy.data.materials.new(name);m.use_nodes=True;n=m.node_tree.nodes;b=next(x for x in n if x.type=='BSDF_PRINCIPLED');t=n.new('ShaderNodeTexImage');t.image=bpy.data.images.load(tex,check_existing=True)
    m.node_tree.links.new(t.outputs[0],b.inputs['Base Color']);b.inputs['Roughness'].default_value=rough
    if alpha: m.node_tree.links.new(t.outputs[1],b.inputs['Alpha'])
    if sss: b.inputs['Subsurface Weight'].default_value=sss;b.inputs['Subsurface Radius'].default_value=(.012,.005,.003);b.inputs['Subsurface Scale'].default_value=1
    return m
def obj(name,v,V,U,uvs,m,at=(0,0,0),smooth=True):
    v=np.asarray(v)*.1;v=np.c_[v[:,0]+at[0],-v[:,2]+at[1],v[:,1]+at[2]]
    me=bpy.data.meshes.new(name);me.from_pydata(v.tolist(),[],V.tolist());l=me.uv_layers.new();l.data.foreach_set('uv',uvs.reshape(-1,2)[U.reshape(-1)].astype('f4').ravel());me.shade_smooth() if smooth else 0
    me.materials.append(m);o=bpy.data.objects.new(name,me);bpy.context.scene.collection.objects.link(o);return o
def dress(sex,race,skin,outfit,shoes,hair,at,extra={}):
    v=body(sex,race,extra);g=set();parts=[('outfits',outfit),('shoes',shoes),('hair',hair),('eyebrows','eyebrow006')]
    y0=v[:13378,1].min()
    zz=(at[0],at[1],at[2]-y0*.1)
    for k,i in parts:
        if not i: continue
        it=item(k,i);m,a,p=proxy(it['file'],v);V,U=tris(a)
        obj(i,p,V,U,a['uvs'],mat(i,A+'textures/'+it['material']['diffuse'],alpha=it['material']['alpha']!='opaque'),zz)
        if k in('outfits','shoes'): g|=set(a['deleteVerts'].tolist())
    m,a,p=proxy(CAT['eyeMesh'],v);V,U=tris(a);obj('eye',p,V,U,a['uvs'],mat('eye',A+'textures/eyes_darkbrown.png',alpha=True,rough=.1),zz)
    V,U=tris({'faceVerts':BA['faceVerts'],'faceUVs':BA['faceUVs']});ok=np.array([V.max()<0 or (t.max()<13380 and not(g&set(t.tolist()))) for t in V])
    obj('skin',v,V[ok],U[ok],BA['uvs'],mat('skin',A+'textures/'+skin,sss=.15,rough=.5),zz);return v
def world(sun=3.5,sky=1.0):
    w=bpy.data.worlds.new('w');bpy.context.scene.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.75,.87,1,1);w.node_tree.nodes['Background'].inputs[1].default_value=sky
    l=bpy.data.lights.new('s','SUN');l.energy=sun;l.angle=.01;o=bpy.data.objects.new('s',l);o.rotation_euler=(math.radians(35),math.radians(-22),0);bpy.context.scene.collection.objects.link(o)
def render(f,W,H,loc,look,lens=50,samples=24,ortho=None):
    from mathutils import Vector
    s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.samples=samples;s.cycles.use_denoising=True;s.view_settings.view_transform='Standard';s.render.resolution_x=W;s.render.resolution_y=H
    c=bpy.data.cameras.new('c');c.lens=lens;c.clip_start=.01
    if ortho:c.type='ORTHO';c.ortho_scale=ortho
    o=bpy.data.objects.new('c',c);o.location=loc;o.rotation_euler=(Vector(look)-Vector(loc)).to_track_quat('-Z','Y').to_euler();s.collection.objects.link(o);s.camera=o;s.render.filepath=S+f;bpy.ops.render.render(write_still=True)
