const b=require('./solid-parts-vehicles.cjs').v7; const s=b.play.toString(); const i=s.indexOf('{',s.indexOf('=>'))+1;
const add=`
 window.__D=[]; let c=0, seen=false; keloFrameHooks.push({fn:()=>{ const v=state.vehicles.find(q=>/KX308/.test(q.name)); if(!v||state.riding) return; const m=vehicleMeshes[v.id], d=m&&m.userData.door; if(!d) return; const P=d.parent.worldToLocal(new THREE.Vector3(state.botPos.x,m.position.y,state.botPos.z)); const r=Math.hypot(P.x-d.position.x,P.z-d.position.z); if(r>5||Math.abs(d.rotation.y)<0.01) return; if(!seen){ seen=true; __D.push('hinge '+d.position.toArray().map(q=>q.toFixed(2))+' '+(m.userData.doorHinge||'back')+' len '+(typeof boardDoorLen==='function'?boardDoorLen(d).toFixed(2):'')+' parent '+(d.parent===m?'m':d.parent.name)+' scale '+d.getWorldScale(new THREE.Vector3()).x.toFixed(2)); }
  if(c++%6===0) __D.push([(window.__clock.now/1000).toFixed(1),'door',d.rotation.y.toFixed(2),'he',(P.x-d.position.x).toFixed(2),(P.z-d.position.z).toFixed(2),keloSim.walking?'walk':'-',currentPath.length].join(' ')); }});
 const RR=setInterval;`;
module.exports={dr:{...b,play:{toString:()=>s.slice(0,i)+add+s.slice(i)}}};
