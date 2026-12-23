const R=v=>Math.round(v*100)/100, L=[]; const B=o=>{const b=new THREE.Box3();o.updateMatrixWorld(true);o.traverse(c=>{if(c.isMesh&&c.visible)b.expandByObject(c)});return [R(b.min.x),R(b.min.y),R(b.min.z),R(b.max.x),R(b.max.y),R(b.max.z)].join(' ')};
const bom=bomFromTemplate('ultralight');bom.subs.forEach(s=>s.built=true);const m=applyBuildProgress(buildTargetModel(bom),bom);
L.push('scale '+BUILD_MODEL_SCALE+' ALL '+B(m));
for(const [k,l] of Object.entries(m.userData.inner.userData.parts)){const g=new THREE.Box3();l.forEach(o=>{o.updateMatrixWorld(true);if(o.visible)g.expandByObject(o)});L.push(`part ${k} n${l.length} ${g.min.toArray().map(R)} / ${g.max.toArray().map(R)}`)}
L.push('footprint '+JSON.stringify(buildFootprint('ultralight')));
const pr=SITE.roads.find(r=>r.id==='pass_road'); L.push('pass_road '+JSON.stringify(pr)); 
for(const r of SITE.roads) if(r.id!=='pass_road'){const near=r.pts.some(p=>p[0]>-10&&p[0]<100&&p[1]>-175&&p[1]<10); if(near) L.push(`road ${r.id} w${r.w} ${r.laOnly?'LA':''} ${JSON.stringify(r.pts.filter((p,i)=>i%Math.ceil(r.pts.length/6)===0))}`)}
for(const [id,r] of Object.entries(wsCraneRigs)) L.push(`crane ${id} run ${r.run} lim ${JSON.stringify(r.lim)} clearY ${r.clearY}`);
const near=(x0,x1,z0,z1)=>worldObstacles.filter(o=>{const x=o.x,z=o.z;return x>x0&&x<x1&&z>z0&&z<z1}).map(o=>`${o.name||o.kind||o.id||o.label||''}(${R(o.x)},${R(o.z)} ${o.r?'r'+R(o.r):o.minX!==undefined?[o.minX,o.maxX,o.minZ,o.maxZ].map(R):Object.keys(o).slice(0,8)})`);
const o1=near(18,62,-27,9);L.push('hangar+apron obstacles '+o1.length+': '+o1.join(' ').slice(0,3500));
const o2=near(5,63,-146,-104);L.push('north hangar '+o2.length+': '+o2.join(' ').slice(0,3000));
L.push('vehicles '+(state.vehicles||[]).map(v=>`${v.name}@${R(v.x)},${R(v.z)}`).join('; '));
for(const z of [-12,-9,-8,-6,-3,0,3,5,6,7,7.5,8,9,10,12,14,18,25]) L.push(`z${z}: `+[17,25,33,45,60,75,90].map(x=>R(getAnalyticalGroundHeight(x,z))).join(' '));
return L.join('\n');
