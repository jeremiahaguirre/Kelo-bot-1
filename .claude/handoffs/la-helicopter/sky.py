# sky.py: the sky with the old box and the new one, four headings, at home and in LA: the largest difference of any dot, and how many dots differ by more than 3
import json,sys,os,urllib.request as u
from PIL import Image, ImageChops
S=os.environ['S']
q=lambda d:u.urlopen(u.Request('http://localhost:8901',json.dumps(d).encode()),timeout=100).read().decode()
hrs=[float(sys.argv[1])]
P={'la':(210,95,-90)}
for k in ('old','new'):
    n=1 if k=='old' else 6
    q({"eval":f"(()=>{{skyMesh.geometry=new THREE.BoxGeometry(1,1,1,{n},{n},{n});return 1}})()"})
    os.makedirs(f'{S}/sky/{k}',exist_ok=True)
    q({"views":[[f'{p}{i}',x,y,z,x+dx*30,y+6,z+dz*30,60] for p,(x,y,z) in P.items() for i,(dx,dz) in enumerate(((1,.13),(.13,1),(-1,.13),(.13,-1)))],"hours":[int(hrs[0])],"out":f'{S}/sky/{k}'})
for f in sorted(os.listdir(S+'/sky/old')):
    if not f.endswith(f'-{int(hrs[0])}.jpg'): continue
    a,b=[Image.open(f'{S}/sky/{k}/{f}').convert('L') for k in ('old','new')]; h=ImageChops.difference(a,b).histogram(); print(f,'most',max(i for i,v in enumerate(h) if v),'dots over 3:',f'{100*sum(h[4:])/sum(h):.2f} %')
