import struct,json,sys,numpy as np
from PIL import Image
D='/home/user/Kelo-bot-1/assets/models/la-penthouse/'
b=open(D+'great.glb','rb').read();n=struct.unpack_from('<I',b,12)[0];G=json.loads(b[20:20+n]);at=28+n
def acc(i):
    a=G['accessors'][i];v=G['bufferViews'][a['bufferView']];c={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']];t=np.dtype({5120:'i1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']]);st=v.get('byteStride',t.itemsize*c)
    return np.frombuffer(b,'u1',st*a['count'],at+v.get('byteOffset',0)).reshape(a['count'],st)[:,:t.itemsize*c].copy().view(t).reshape(-1,c)
L={k:(np.asarray(Image.open(D+f'great-{k}.webp').convert('RGB')).astype(float)/255)**2 for k in('day','night')}
if __name__=='__main__':
    for m in G['meshes']:
        p=m['primitives'][0]['attributes']; 
        if not any(k in m['name'] for k in sys.argv[1:]): continue
        u=acc(p['TEXCOORD_1'])/65535; o=[]
        for k,I in L.items(): s=I[np.minimum((u[:,1]*len(I)).astype(int),len(I)-1),np.minimum((u[:,0]*len(I)).astype(int),len(I)-1)].mean(1); o+=[k,*np.quantile(s,[.05,.5,.95]).round(3)]
        print(m['name'],len(u),*o,'uv',u.min(0).round(2),u.max(0).round(2))
