import json,struct,sys,glob,os
for f in sys.argv[1:]:
    b=open(f,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; g=json.loads(b[20:20+n]); N=g['nodes']; M=g.get('materials',[])
    print(os.path.basename(f), os.path.getsize(f)//1024,'KB')
    for i,q in enumerate(N):
        if 'mesh' in q: print('  mesh',q.get('name'),[M[p['material']]['name'] if 'material' in p else '-' for p in g['meshes'][q['mesh']]['primitives']][:14])
    print('  marks',[q['name'] for q in N if 'mesh' not in q])
