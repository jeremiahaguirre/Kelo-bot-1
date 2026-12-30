import sys,json,urllib.request as u
# heights.py port out.json : the highest thing in every 4 x 4 cell of LA, from the drawn triangles (the kept-open game)
JS='''(()=>{const O=LA_ORIGIN,b=laWorld.bounds,x0=Math.floor(b.minX-O.x)-60,x1=Math.ceil(b.maxX-O.x)+60,z0=Math.floor(b.minZ-O.z)-60,z1=Math.ceil(b.maxZ-O.z)+60,c=4,nx=Math.ceil((x1-x0)/c),nz=Math.ceil((z1-z0)/c),H=new Float32Array(nx*nz).fill(-99);
laWorld.group.updateMatrixWorld(true);const v=new THREE.Vector3(),m=new THREE.Matrix4(),q=new THREE.Matrix4();let n=0;
const tri=(a,b2,c2)=>{const y=Math.max(a[1],b2[1],c2[1]);let i0=Math.floor((Math.min(a[0],b2[0],c2[0])-x0)/c),i1=Math.floor((Math.max(a[0],b2[0],c2[0])-x0)/c),j0=Math.floor((Math.min(a[2],b2[2],c2[2])-z0)/c),j1=Math.floor((Math.max(a[2],b2[2],c2[2])-z0)/c);if(i1<0||j1<0||i0>=nx||j0>=nz||i1-i0>60||j1-j0>60)return;i0=Math.max(0,i0);j0=Math.max(0,j0);for(let i=i0;i<=Math.min(nx-1,i1);i++)for(let j=j0;j<=Math.min(nz-1,j1);j++)if(H[j*nx+i]<y)H[j*nx+i]=y};
laWorld.group.traverse(o=>{if(!(o.isMesh)||/heli/.test(o.name)||/sky|cloud|sea|water/i.test(o.name))return;for(let p=o;p;p=p.parent)if(p.name==='la-heli')return;const g=o.geometry,P=g.attributes.position;if(!P)return;const I=g.index,cnt=I?I.count:P.count,k=o.isInstancedMesh?o.count:1;if(cnt*k>4e6&&!o.isInstancedMesh)return;
for(let e=0;e<k;e++){if(o.isInstancedMesh){o.getMatrixAt(e,q);m.multiplyMatrices(o.matrixWorld,q);g.boundingBox||g.computeBoundingBox();const B=g.boundingBox.clone().applyMatrix4(m),a=[B.min.x-O.x,B.max.y,B.min.z-O.z],d=[B.max.x-O.x,B.max.y,B.max.z-O.z];tri(a,d,a);continue}m.copy(o.matrixWorld);
const T=[];for(let i=0;i<cnt;i++){const w=I?I.getX(i):i;v.fromBufferAttribute(P,w).applyMatrix4(m);T.push([v.x-O.x,v.y,v.z-O.z]);if(T.length===3){tri(...T);T.length=0;n++}}}});
return JSON.stringify({x0,z0,c,nx,nz,n,b:[b.minX-O.x,b.maxX-O.x,b.minZ-O.z,b.maxZ-O.z],H:Array.from(H,h=>Math.round(h*10)/10)})})()'''
r=u.urlopen(u.Request(f'http://localhost:{sys.argv[1]}',json.dumps({"eval":JS}).encode()),timeout=300).read().decode()
r=r[:r.rindex('"')+1]; d=json.loads(json.loads(r)); json.dump(d,open(sys.argv[2],'w')); print(d['b'],d['nx'],d['nz'],d['n'],max(d['H']))
