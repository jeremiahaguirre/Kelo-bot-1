# room.py glb x0 x1 y0 y1 [step] : outermost left-side (z<0) and right-side metal per x slice and height band, model metres (game frame)
import bpy,sys,mathutils
a=sys.argv[sys.argv.index('--')+1:]; bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=a[0]); x0,x1,y0,y1=map(float,a[1:5]); dg=bpy.context.evaluated_depsgraph_get()
from mathutils.bvhtree import BVHTree
V=[];F=[]
for o in bpy.data.objects:
    if o.type!='MESH': continue
    n=len(V); V+=[o.matrix_world@v.co for v in o.data.vertices]; F+=[[n+i for i in p.vertices] for p in o.data.polygons]
T=BVHTree.FromPolygons(V,F); K=float(a[5]) if len(a)>5 else 1
xs=[x0+i*(x1-x0)/8 for i in range(9)]; print('GLB size',[round(max(v[i] for v in V)-min(v[i] for v in V),2) for i in range(3)])
y=y1
while y>=y0-1e-6:
    r=[]
    for x in xs:
        h=T.ray_cast(mathutils.Vector((x*K,3*K,y*K)),mathutils.Vector((0,-1,0)))   # blender y = -game z: from the left side in
        r.append('%5.2f'%(-h[0].y/K) if h[0] else '  -  ')
    print('Y %.2f'%y,' '.join(r)); y-=.15
print('Xs',[round(x,2) for x in xs])
