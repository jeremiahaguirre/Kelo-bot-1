import sys,json,urllib.request as u,math
# pv.py port way outdir hours name[,name]
port,way,out,hrs,names=sys.argv[1:6]
F=51.164
W={'W':(191.6,1.6,0,-118.98,0,1.6),'S':(239.6,0,-1.6,-70.98,-1.6,0),'E':(200.16,0,1.6,-70.98,-1.6,0)}[way]
def L(p): return (W[0]+W[1]*p[0]+W[2]*p[2],F+1.6*p[1],W[3]+W[4]*p[0]+W[5]*p[2])
# P-frame views: camera, aim, fov
V={'steps':((-4.2,2.5,7.6),(-6.6,-.9,4.6),62),'ladder':((-2.6,1.7,12.4),(-5.4,-.3,15.2),52),'spa':((-2.7,1.8,14.6),(-6,-.4,17.4),56),'tiles':((-4.3,1.0,8.6),(-6.6,-1.4,9.6),55),'fire1':((1.9,.95,24.6),(-.4,.1,25.75),50),'fire2':((-.2,1.3,21.6),(-1.2,-.1,26.6),58),'oak':((8.2,1.5,16.2),(5.5,0,12.2),55),'stone':((-1.2,1.0,19.6),(-2.2,0,18.4),55),'sedum':((16.2,9.6,23.6),(18,8,18.5),55),'towerA':((-3.6,1.65,10),(-17,1.2,8),66),'hearth1':((4.7,1.3,4.0),(4.55,.8,.5),50),'hearth':((8.6,2.2,12.2),(4.6,2.3,1),66),'lib':((1.6,1.75,17.6),(12.5,2.7,8),66),'kit':((9.4,1.7,16.2),(15.5,1.2,19.4),62),'stairs':((7.6,1.7,14.2),(13,2.3,11.2),66),'books':((13.2,1.6,4.2),(14.6,1.5,3.2),50),'wall':((8.0,1.5,2.6),(11.4,1.6,.3),45),'tie':((20,-1.2,33),(12.6,-1.0,28),40),'cut':((-24,20,42),(9.5,1.6,11.5),31),'chairs':((-3.6,1.9,8.6),(-2,.4,1.5),52),'pool3':((-3.9,2.6,18.8),(-4.4,.0,7),58),'pit2':((.6,1.9,20.9),(-.6,-.1,26.5),66),'bed':((1.2,2.4,31.5),(6.5,.9,26.5),55),'sky':((26,10.4,25),(17,8.3,18),58),'roof':((-14,16,30),(14,8,13),50),'in':((2,2.2,20.5),(16,3.0,5),72),'corner':((-9,2.4,30),(4,1.5,20),60),'under':((-22,-9,32),(2,0,14),45),'pitc':((3.6,2.2,30),(-1,0,25),60),'pool':((-2.2,1.65,17.5),(-14,.2,2),62),'pool2':((-1.0,1.65,2.0),(-12,.3,20),62),'salon':((8.5,1.65,8),(-8,1.6,11),66),'pit':((2.5,1.4,23.6),(-6,1.2,32),62),
 'deck':((-0.7,1.65,6.5),(-13,.35,15),64),'salon2':((8.8,1.65,6),(-6,2.3,14.5),70),
 'draw':((-31,28,50),(10,1.5,13.5),31),'draw2':((-24,17,40),(8,1.0,15),33),'top':((12,60,14),(12,0,13.9),36),'lounge':((8.8,1.65,3),(0,1.3,20),70)}
X={'plaza':((150,3,-10),(215,34,-95),52),'plaza2':((176,3,14),(212,33,-80),50),'street':((184,3,2),(222,31,-99),62),'beach':((-262,3,75),(215,40,-100),20),'over':((120,85,40),(215,45,-90),44)}
vs=[];IN={'hearth','hearth1','oak','lib','kit','stairs','salon','salon2','in','lounge','books','wall'}
for n in names.split(','):
    if n in X: a,b,f=X[n]
    else: a,b,f=V[n]; a,b=L(a),L(b)
    d=math.dist(a,b); k=30/d; vs.append([n,*a,*[p+(q-p)*k for p,q in zip(a,b)],f])
q=lambda d:u.urlopen(u.Request(f'http://localhost:{port}',json.dumps(d).encode()),timeout=300).read().decode().strip()
q({"eval":"typeof laPhComeNear==='function'?laPhComeNear(laWorld).then(()=>JSON.stringify({longest:laWorld.phLate.longest,built:laWorld.phLate.built,took:laWorld.phLate.took})):1"})
q({"eval":"laWorld.penthouse.signs.banner.visible=false;controls.maxPolarAngle=Math.PI;controls.minDistance=0;controls.maxDistance=1e6;1"})
CUT='''(()=>{const on=%s,G=laWorld.group.getObjectByName('la-ph-near'),m=laWorld.phMats;for(const c of G.children)if(c.children.some(q=>q.name==='la-ph-roof'))c.visible=on;G.traverse(o=>{if(o.isMesh&&(o.material===m.glass||o.material===m.zinc||o.material===m.spandrel)&&!/room/.test(o.parent.name))o.visible=on;});laWorld.group.traverse(o=>{if(/^la-scrub/.test(o.name))o.visible=true});if(!on){const M=new THREE.Matrix4(),v=new THREE.Vector3();laWorld.group.traverse(q=>{if(q.isInstancedMesh&&/^la-scrub/.test(q.name)){for(let i=0;i<q.count;i++){q.getMatrixAt(i,M);v.setFromMatrixPosition(M).applyMatrix4(q.matrixWorld);if(v.y>62&&v.y<75&&Math.abs(v.x-LA_ORIGIN.x-215)<40&&Math.abs(v.z-LA_ORIGIN.z+98)<40)q.setMatrixAt(i,M.makeScale(0,0,0))}q.instanceMatrix.needsUpdate=true}})}
return G.children.map(c=>c.name+c.children.length)})()'''%('false' if 'cut' in sys.argv[6:] else 'true')
c=q({"eval":CUT}); 'cut' in sys.argv[6:] and print(c)
q({'eval':'laInteriorLight(%s);laNightPlaces(laWorld);1'%('laWorld.penthouse' if set(names.split(','))&IN else 'null')})
print(way,q({"views":vs,"hours":[float(h) if '.' in h else int(h) for h in hrs.split(',')],"out":__import__("os").path.abspath(out)}))
