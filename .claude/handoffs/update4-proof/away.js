(async()=>{await __frames(120,1000/60);const nm=o=>o.name||(o.userData&&(o.userData.name||o.userData.vehicleId))||o.type,cnt=o=>{let n=0;o.traverse(()=>n++);return n};
const veh=new Set(Object.values(vehicleMeshes));const keep=scene.children.filter(homeAwayNeeded),out={kids:scene.children.length,kept:keep.length,out:homeAway.out,keptObjects:keep.reduce((a,o)=>a+cnt(o),0)};
const v=keep.filter(o=>veh.has(o)||[...veh].some(m=>{for(let q=m;q;q=q.parent)if(q===o)return true}));out.vehKept=v.length;out.vehObjects=v.reduce((a,o)=>a+cnt(o),0);
out.why={};for(const o of v)o.traverse(q=>{const c=q.layers.constructor.name;if(q.layers.constructor!==THREE.Layers||q.layers.mask&(1<<LA_LAYER)){const k=c+' '+q.layers.mask;out.why[k]=(out.why[k]||0)+1}});
out.big=keep.map(o=>[nm(o),cnt(o)]).sort((a,b)=>b[1]-a[1]).slice(0,14).map(x=>x.join(':'));return out})()
