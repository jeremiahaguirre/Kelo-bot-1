import json,struct,sys
for f in sys.argv[1:]:
    b=open('/home/user/Kelo-bot-1/assets/models/vehicles/'+f+'.glb','rb').read(); n=struct.unpack('<I',b[12:16])[0]; g=json.loads(b[20:20+n]); N=g['nodes']; par={c:i for i,q in enumerate(N) for c in q.get('children',[])}
    for i,q in enumerate(N):
        nm=q.get('name','')
        if nm in('door','house') or nm.startswith(('mark_step','mark_hp','mark_grab','mark_door','mark_floor')): print(f,nm,[round(v,2) for v in q.get('translation',[0,0,0])],'<',N[par[i]].get('name') if i in par else '')
