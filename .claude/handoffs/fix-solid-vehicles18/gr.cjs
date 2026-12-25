const b=require('./solid-parts-vehicles.cjs').v3b; const s=b.play.toString(); const i=s.indexOf('{',s.indexOf('=>'))+1;
const add=`
 const DBG=[]; let c=0, slab=false; const f2=q=>+q.toFixed(3);
 keloFrameHooks.push({fn:()=>{ const v=state.vehicles.find(q=>/grader/.test(q.name)); if(!v||state.riding!==v.id) return; const m=vehicleMeshes[v.id]; if(!m) return; const x=m.position.x,z=m.position.z; if(x<24||x>56||z>-135||z<-155) return;
  if(!slab){ slab=true; scene.updateMatrixWorld(true); scene.traverse(o=>{ if(!o.isMesh||!o.geometry||!o.geometry.attributes.position||o.isInstancedMesh) return; const B=new THREE.Box3().setFromObject(o), w=B.max.x-B.min.x, d=B.max.z-B.min.z; if(w>50&&w<60&&d>30&&d<36){ const P=[]; for(let q=o;q&&P.length<5;q=q.parent) P.push(q.name||q.type); DBG.push('SLAB '+P.join('<')+' '+[B.min.x,B.max.x,B.min.y,B.max.y,B.min.z,B.max.z].map(f2)+' vis '+o.visible+' tris '+(o.geometry.index?o.geometry.index.count/3:o.geometry.attributes.position.count/3)); } });
   const rs=vehicleRideStates.get(m)||{}; DBG.push('RS half '+rs.halfBase+' mid '+rs.midBase); DBG.push('LOW '+vsBoxes(v.id,m).out.filter(b=>b.y0<0.6).map(b=>[b.x,b.z,b.hl,b.hw,b.y0,b.y1].map(q=>q.toFixed(2)).join(',')).join(' / ')); }
  if(c++%4) return; const a=m.rotation.y, C=Math.cos(a), Z=-Math.sin(a), rs=vehicleRideStates.get(m)||{}, F=q=>f2(wheelFloorAt(x+C*q,z+Z*q)), G=q=>f2(getIslandGroundHeight(x+C*q,z+Z*q)); DBG.push([x,m.position.y,z,a,m.rotation.z].map(f2).join(',')+' fl '+[-8,-6,-4,-2,0,2,4,6,8].map(F).join(' ')+' gr '+[-8,0,8].map(G).join(' ')); }});
`;
module.exports={gr:{...b,play:{toString:()=>s.slice(0,i)+add+s.slice(i).replace(/\}\s*;?\s*$/,m=>`; await step('DBG',async()=>{window.__cut=30000; return DBG.join('\\n');},1000); `+m)}}};
