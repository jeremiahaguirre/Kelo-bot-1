import json,struct,glob,math
def mat(n):
    t=n.get('translation',[0,0,0]);q=n.get('rotation',[0,0,0,1]);s=n.get('scale',[1,1,1]);x,y,z,w=q
    R=[[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]]
    return [[R[i][j]*s[j] for j in range(3)]+[t[i]] for i in range(3)]
def mul(A,B): return [[sum(A[i][k]*B[k][j] for k in range(3))+(A[i][3] if j==3 else 0) for j in range(4)] for i in range(3)]
I=[[1,0,0,0],[0,1,0,0],[0,0,1,0]]
for f in sorted(glob.glob('assets/models/vehicles/*.glb')):
    b=open(f,'rb').read();L=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+L]);B=b[28+L:];N=j['nodes'];W={}
    def walk(i,M): W[i]=mul(M,mat(N[i])); [walk(c,W[i]) for c in N[i].get('children',[])]
    for r in j['scenes'][0]['nodes']: walk(r,I)
    st=[(n['name'][5:],[W[i][k][3] for k in range(3)]) for i,n in enumerate(N) if n.get('name','').startswith('mark_step_')]
    if not st: continue
    if any('Draco' in e or 'meshopt' in e for e in j.get('extensionsUsed',[])): print(f,'packed',j['extensionsUsed']);continue
    V=[]
    for i,n in enumerate(N):
        if 'mesh' not in n or i not in W: continue
        for p in j['meshes'][n['mesh']]['primitives']:
            a=j['accessors'][p['attributes']['POSITION']];v=j['bufferViews'][a['bufferView']];o=v.get('byteOffset',0)+a.get('byteOffset',0);s=v.get('byteStride',12);M=W[i]
            fm,sc={5126:('<fff',1),5122:('<hhh',1/32767 if a.get('normalized') else 1),5123:('<HHH',1/65535 if a.get('normalized') else 1)}[a['componentType']]
            if 'byteStride' not in v and a['componentType']!=5126: s=6
            for k in range(a['count']):
                q=[c*sc for c in struct.unpack_from(fm,B,o+k*s)];V.append([M[r][0]*q[0]+M[r][1]*q[1]+M[r][2]*q[2]+M[r][3] for r in range(3)])
    out=[]
    for nm,p in st:
        sg=1 if p[2]>0 else -1;c=[v[2]*sg for v in V if abs(v[1]-p[1])<.03 and abs(v[0]-p[0])<.3 and abs(v[2]-p[2])<.3]
        out.append('%s y%.2f mark %.2f edge %+.2f'%(nm[-1],p[1],p[2]*sg,(max(c)-p[2]*sg) if c else 9))
    print(f.split('/')[-1][:-4],' | '.join(out))
