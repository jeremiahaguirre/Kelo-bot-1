import json,sys,urllib.request as u,time
port,m,h=int(sys.argv[1]),sys.argv[2],float(sys.argv[3])
import os; S=os.environ.get('TMPDIR','/tmp')
def q(d): return u.urlopen(u.Request(f'http://localhost:{port}',json.dumps(d).encode()),timeout=300).read().decode().strip()
y=h+1.5+1.65*1.6
V=[["street",184,3,2,222,6+min(h*.45,190),-99,62+min(h*.03,16)],["beach",-262,3,75,215,20+h*.36,-100,40 if h<600 else 74],
 ["west",191.6-6,y,-95,-400,y-60 if h<200 else y*.35,-60,60],["down",191.6-6,y+2,-76,60,-h*.9 if h>100 else 0,60,60],["north",191.6-6,y,-100,60,y*.6,-500,60]]
# (the game's controls hold the camera within a distance of what it looks at: aim at a point 30 u away)
import math
def near(v):
    n,x,y0,z,a,b,c,f=v; d=math.dist((x,y0,z),(a,b,c)); k=30/d; return [n,x,y0,z,x+(a-x)*k,y0+(b-y0)*k,z+(c-z)*k,f]
V=[near(v) for v in V]
if len(sys.argv)>4: V=[v for v in V if v[0] in sys.argv[4].split(',')]
q({"eval":"controls.maxPolarAngle=Math.PI;controls.minDistance=0;controls.maxDistance=1e6;1"})
print(m,q({"views":V,"hours":[13],"out":f"{S}/h{m}"}))

T="""(async()=>{const r={};const gl=renderer.getContext(),px=new Uint8Array(4);for(let i=0;i<4;i++)__rw();const n=8,t=performance.now();for(let i=0;i<n;i++){__rw();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);}return {ms:Math.round((performance.now()-t)/n),calls:renderer.info.render.calls,tris:renderer.info.render.triangles}})()"""
if len(sys.argv)>5:
    for v in V: q({"views":[v],"hours":[13],"out":f"{S}/h{m}"}); print(m,v[0],q({"eval":T}))
