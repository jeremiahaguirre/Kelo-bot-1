import struct,json,numpy as np
from PIL import Image
D='/home/user/Kelo-bot-1/assets/models/la-penthouse/'
b=open(D+'great.glb','rb').read();n=struct.unpack_from('<I',b,12)[0];G=json.loads(b[20:20+n]);at=28+n
T={5120:'i1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'};C={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
def acc(i):
    a=G['accessors'][i];v=G['bufferViews'][a['bufferView']];c=C[a['type']];t=np.dtype(T[a['componentType']]);st=v.get('byteStride',t.itemsize*c);o=at+v.get('byteOffset',0)+a.get('byteOffset',0)
    return np.stack([np.frombuffer(b,t,a['count']*c if st==t.itemsize*c else 1,o)]).reshape(-1,c) if st==t.itemsize*c else np.array([np.frombuffer(b,t,c,o+k*st) for k in range(a['count'])])
L=np.asarray(Image.open(D+'great-day.webp').convert('RGB')).astype(float)/255;tx=np.asarray(Image.open('/home/user/Kelo-bot-1/assets/textures/scans/books_c.webp').convert('RGB')).astype(float)/255
for m in G['meshes']:
    if not any(k in m['name'] for k in('books','champagne','salon__ph_walnut','salon__ph_props')): continue
    p=m['primitives'][0]['attributes'];N=acc(p['NORMAL'])/127;u=acc(p['TEXCOORD_1'])/65535;w=acc(p['TEXCOORD_0'])/32767*2;I=acc(m['primitives'][0]['indices']).ravel()
    s=L[(u[:,1]*2559).astype(int),(u[:,0]*2559).astype(int)];P=acc(p['POSITION']);t=I.reshape(-1,3);fn=np.cross(P[t[:,1]]-P[t[:,0]],P[t[:,2]]-P[t[:,0]]);fn/=np.linalg.norm(fn,axis=1)[:,None]+1e-12
    print(m['name'],'light',s.mean(0).round(3),'faces -x',(fn[:,0]<-.7).sum(),'+x',(fn[:,0]>.7).sum(),'normals agree',round((np.einsum('ij,ij->i',fn,N[t[:,0]])>0).mean(),2),'uv1',u.min(0).round(3),u.max(0).round(3),'uv0',w.min(0).round(2),w.max(0).round(2), 'colour' if 'books' in m['name'] else '', tx[(w[:,1]%1*1023).astype(int),(w[:,0]%1*2047).astype(int)].mean(0).round(2) if 'books' in m['name'] else '')
