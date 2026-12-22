// Layout A with plain boxes at real size: every way between the work spots, with the room his body has, and the gaps
const u=1.6, PI=Math.PI; for (const k of ['paste','pnp','reflow','aoi','encbench','pcbmill','laser','gloves2']) delete WORKSHOP_MACHINES[k];
const add=(key,w,d,h,x,z,ry,off=0.8)=>registerWorkshopMachine({key,name:key,floor:2,kind:'electronics',at:{x,z,ry},size:{w:w*u,d:d*u,h:h*u},stand:{x:x+Math.sin(ry)*(d*u/2+off*0.5),z:z+Math.cos(ry)*(d*u/2+off*0.5)},model:()=>{const g=new THREE.Group();mmBox(g,w*u,h*u,d*u,'lightGrey',0,0,0);return g;}});
const F=-3.65;                                           // the line's front
add('dek',2.06,1.5,1.57,-1.4,F-1.2,0); add('juki',1.5,1.81,1.44,2.25,F-1.448,0); add('oven',2.0,1.4,1.6,5.5,F-1.12,0);
let z=-1.9; for (const [k,w,d,h] of [['aoi',0.975,1.2,1.4],['mill',0.68,0.8,1.3],['laser',0.973,0.765,1.2],['encl',1.0,0.75,1.4]]) { add(k,w,d,h,-3.8+d*u/2,z+w*u/2,PI/2); z+=w*u+0.15; }
// (the solder machine, the test bench and the shelving are the real ones now)
add('gloves',0.55,0.27,0.8,-3.6,5.0,PI/2);
const site=workshopSite(), defs=Object.values(WORKSHOP_MACHINES).filter(d=>!d.building&&d.floor===2&&d.at), out={rowEnd:r2(z)};
workshopTrip.floor=2; const s2={...site,obstacles:wsObstacles(2)}; out.siteKeys=Object.keys(site).join(',').slice(0,300);
const pts={lift:{x:3.25,z:wsLiftGateZ(2)},stair:{x:-3.5,z:7.2}}; defs.forEach(d=>{pts[d.key]=machineStand(d);});
const box=d=>{const c=Math.abs(Math.cos(d.at.ry||0)),s=Math.abs(Math.sin(d.at.ry||0)),hx=(d.size.w*c+d.size.d*s)/2,hz=(d.size.w*s+d.size.d*c)/2;return[d.at.x-hx,d.at.x+hx,d.at.z-hz,d.at.z+hz];};
out.overlap=[]; for(let i=0;i<defs.length;i++)for(let j=i+1;j<defs.length;j++){const a=box(defs[i]),b=box(defs[j]);if(a[0]<b[1]&&b[0]<a[1]&&a[2]<b[3]&&b[2]<a[3])out.overlap.push(defs[i].key+'/'+defs[j].key);}
// the widest disc that gets from the lift to each stand past the real boxes, the rails, the columns and the walls
const B=defs.map(box), rails=[[-9,-3.9,-9,9],[3.65,9,-2.2,9],[-9,9,-9,-7.35],[-9,9,7.35,9],[7.85,9,-9,9],[-4.06,-3.84,-6.11,-5.89],[3.54,3.76,-6.11,-5.89],[3.54,3.76,-2.11,-1.89],[3.54,3.76,1.89,2.11]].concat(B);
const free=(x,q)=>{let m=9;for(const b of rails){const dx=Math.max(b[0]-x,0,x-b[1]),dz=Math.max(b[2]-q,0,q-b[3]);m=Math.min(m,Math.hypot(dx,dz));}return m;};
const st=0.05,nx=240,nz=300,ox=-3.95,oz=-7.4,f=new Float32Array(nx*nz); for(let i=0;i<nx;i++)for(let j=0;j<nz;j++)f[j*nx+i]=free(ox+i*st,oz+j*st);
const best=new Float32Array(nx*nz), id=p=>Math.round((p.z-oz)/st)*nx+Math.round((p.x-ox)/st); const buckets=Array.from({length:200},()=>[]), s0=id({x:2.75,z:4.45}); best[s0]=f[s0]; buckets[Math.min(199,f[s0]*100|0)].push(s0);
for(let b=199;b>=0;b--) while(buckets[b].length){const c=buckets[b].pop();if((best[c]*100|0)!==b&&b<199)continue;for(const n of [c-1,c+1,c-nx,c+nx]){if(n<0||n>=nx*nz)continue;const v=Math.min(best[c],f[n]);if(v>best[n]+1e-6){best[n]=v;buckets[Math.min(b,v*100|0)].push(n);}}}
// (measured 0.55 m in front of each: nearer, the machine itself is what is close)
const far=d=>({x:d.at.x+Math.sin(d.at.ry||0)*(d.size.d/2+0.88),z:d.at.z+Math.cos(d.at.ry||0)*(d.size.d/2+0.88)});
out.walkwayCm=Object.fromEntries(defs.map(d=>[d.key,Math.round(best[id(far(d))]*2/u*100)])); out.startCm=Math.round(f[s0]*2/u*100);
out.route={}; for(const [k,p] of Object.entries(pts)){ if(k==='lift')continue; let got=null; const rooms=site.bodyRoom||INDOOR_BODY_ROOM.map(r=>r/(siteScale(site)||1)); for(const r of rooms){ if(routeInsideWith(site,pts.lift,p,r)){got=r;break;} } out.route[k]=got&&r2(got/u*100); }
out.boxes=Object.fromEntries(defs.map((d,i)=>[d.key,B[i].map(v=>Math.round(v*1000)/1000)])); return out;
