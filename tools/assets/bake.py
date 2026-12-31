# 手の光と影を画像に焼き込む: bake.py w|m
from hero2 import *
import pickle
k=sys.argv[1];C=dict(w=WOMAN,m=MAN)[k];N=int(sys.argv[2]) if len(sys.argv)>2 else 1536;SP=int(sys.argv[3]) if len(sys.argv)>3 else 128
reset();o1,o2,p,t,at=hero(**C,prefix=k)
o2.modifiers.remove(o2.modifiers['t'])
apply(o1);apply(o2);n1=len(o1.data.polygons)
bpy.ops.object.select_all(action='DESELECT')
for o in (o1,o2):
    l=o.data.uv_layers.new(name='bake');l.active=True
for o in (o1,o2): o.select_set(True)
bpy.context.view_layer.objects.active=o1;bpy.ops.object.join();o=o1
bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.select_all(action='SELECT');bpy.ops.uv.average_islands_scale();bpy.ops.object.mode_set(mode='OBJECT')
me=o.data;l=me.uv_layers['bake'];uv=np.empty(len(l.data)*2,'f4');l.data.foreach_get('uv',uv);uv=uv.reshape(-1,2)
mi=np.empty(len(me.polygons),'i4');me.polygons.foreach_get('material_index',mi);lt=np.empty(len(me.polygons),'i4');me.polygons.foreach_get('loop_total',lt);uv[np.repeat(mi,lt)==1]*=.42;uv[np.repeat(mi,lt)==1]+=5
l.data.foreach_set('uv',uv.ravel())
bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.select_all(action='SELECT');bpy.ops.uv.pack_islands(margin=.006,rotate=True);bpy.ops.object.mode_set(mode='OBJECT')
# ゲーム用の網を書き出す
me=o.data;me.calc_loop_triangles();T=np.empty(len(me.loop_triangles)*3,'i4');me.loop_triangles.foreach_get('loops',T);lv=np.empty(len(me.loops),'i4');me.loops.foreach_get('vertex_index',lv)
P=np.empty(len(me.vertices)*3,'f4');me.vertices.foreach_get('co',P);P=P.reshape(-1,3);uv=np.empty(len(me.loops)*2,'f4');me.uv_layers['bake'].data.foreach_get('uv',uv);uv=uv.reshape(-1,2)
K=np.c_[lv,(uv*8192).round().astype('i4')];u,first,inv=np.unique(K,axis=0,return_index=True,return_inverse=True);inv=inv.ravel()
G=P[lv[first]];pickle.dump(dict(pos=np.c_[G[:,0],G[:,2],-G[:,1]],uv=uv[first],idx=inv[T],shoulder=tiltx(joint(p,'upperarm01.L____head')[None],t)[0]*.1+np.array([at[0],at[2],-at[1]])),open(S+f'hand_{k}.pkl','wb'));print('tris',len(T)//3,'verts',len(G),'shoulder',tiltx(joint(p,'upperarm01.L____head')[None],t)[0])
# 細かい網にして、しわを彫り、焼く
hi=o;split(hi,2);me=hi.data
mi=np.empty(len(me.polygons),'i4');me.polygons.foreach_get('material_index',mi)
crease(hi,p,t,at)
img=bpy.data.images.new('bake',N,N);me.uv_layers.active=me.uv_layers['bake'];me.uv_layers['bake'].active_render=False
src=me.uv_layers[0].name
for m in me.materials:
    nt=m.node_tree;x=nt.nodes.new('ShaderNodeTexImage');x.image=img;um=nt.nodes.new('ShaderNodeUVMap');um.uv_map=src
    for q in nt.nodes:
        if q.type=='TEX_IMAGE' and q!=x: nt.links.new(um.outputs[0],q.inputs[0])
        q.select=False
    x.select=True;nt.nodes.active=x
light();s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.samples=SP;s.cycles.use_denoising=False;s.render.bake.margin=10
c=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',c);co.location=(0,0,CAMH);co.rotation_euler=(math.radians(85),0,0);s.collection.objects.link(co);s.camera=co;s.render.bake.view_from='ACTIVE_CAMERA'
bpy.ops.object.select_all(action='DESELECT');hi.select_set(True);bpy.context.view_layer.objects.active=hi
bpy.ops.object.bake(type='COMBINED');img.filepath_raw=S+f'hand_{k}.png';img.file_format='PNG';img.save();print('done')
