// Does joining (js/shadowbatch.js, js/chunks.js) lose or add a shadow? What casts with it on, against what casts without it, at one moment
// of the running game: MISSING may only be the merged copies of far chunks (their parts cast instead), EXTRA must be 0.
//   node scripts/shadow-casters-check.cjs <siteDir> <area,area,...>      (areas: scripts/perf-lib.cjs holdArea)
const path=require('path'),{serve,boot,holdArea}=require('./perf-lib.cjs');
(async()=>{const srv=await serve(path.resolve(process.argv[2])),{browser,page,errors}=await boot(srv,{level:'high',nodraw:true,seed:7,width:640,height:400});
await page.evaluate(()=>{window.__check=()=>{
 const inv=k=>{const s=new Set();chunkShadowPhase=true;try{const w=o=>{if(!o.visible)return;if(o.layers.test(camera.layers)&&o.isMesh&&o.castShadow)s.add(o);for(const c of o.children)w(c);};w(scene);}finally{chunkShadowPhase=false;}return s;};
 scene.updateMatrixWorld();
 const on=inv();shadowBatch.live.forEach(b=>{if(b.chunk.shadow&&b.chunk.shadowJoined===b.set)b.parts.forEach(r=>{if(r.on)on.add(r.mesh);});});
 // as it is without joining: nothing of js/chunks.js' joined shadows; a merged chunk's parts count when they are in the merge
 const kept=[...chunkMap.values()].map(c=>{const j=c.shadowJoined;c.shadowJoined=null;return j;});window.KELO_SHADOW_BATCH_OFF=true;
 const off=inv();[...chunkMap.values()].forEach((c,i)=>{c.shadowJoined=kept[i];});window.KELO_SHADOW_BATCH_OFF=false;
 const inMerge=o=>o.layers instanceof KeloChunkLayers&&o.layers.chunk&&o.layers.chunk.proxyOn&&o.layers.gen===o.layers.chunk.gen;
 const special=o=>o.userData&&(o.userData.castLocked&&o.name==='')||o.isInstancedMesh;
 const nm=o=>{const p=[];for(let a=o;a&&p.length<5;a=a.parent)p.push(a.name||a.type);return p.join('<')+(inMerge(o)?' [merged]':'')+' ch '+(o.layers.chunk&&o.layers.chunk.key);};
 const batchMesh=new Set();shadowBatch.live.forEach(b=>batchMesh.add(b.mesh));
 const miss=[...off].filter(o=>!on.has(o)&&!batchMesh.has(o)),extra=[...on].filter(o=>!off.has(o)&&!batchMesh.has(o));
 let mm=0,mc=0;const lost=[];chunkMap.forEach(c=>{if(!c.proxyOn||!c.shadow)return;c.entries.forEach(e=>e.obj.traverseVisible(o=>{if(!o.isMesh||!inMerge(o))return;mm++;if(o.castShadow){mc++;if(!on.has(o)&&c.shadowJoined)lost.push(nm(o));}}));});return{merged:mm+' merged parts, '+mc+' cast, not covered '+lost.length+' '+lost.slice(0,3),proxyCast:(()=>{let t=0,p=0;[...off].filter(o=>o.layers instanceof KeloProxyLayers).forEach(o=>{p+=o.geometry.index?o.geometry.index.count:o.geometry.attributes.position.count;});chunkMap.forEach(c=>{if(!c.proxyOn||!c.shadow)return;c.entries.forEach(e=>e.obj.traverseVisible(o=>{if(o.isMesh&&inMerge(o)&&o.castShadow)t+=o.geometry.index?o.geometry.index.count:o.geometry.attributes.position.count;}));});return 'corners: merged copies '+p+', parts '+t;})(),on:on.size,off:off.size,miss:miss.map(nm),extraN:extra.filter(o=>!inMerge(o)).map(nm),extraMerged:extra.filter(inMerge).filter(o=>!o.castShadow).length,proxies:[...off].filter(o=>o.layers instanceof KeloProxyLayers).length};};});
for(const a of process.argv[3].split(',')){await holdArea(page,a);for(const t of [2000,9000]){await page.waitForTimeout(t);const r=await page.evaluate(()=>window.__check());const c={};r.miss.forEach(m=>{c[m]=(c[m]||0)+1;});const e={};r.extraN.forEach(m=>{e[m]=(e[m]||0)+1;});console.log(a,'+'+t,'on',r.on,'off',r.off,'proxies',r.proxies,'MISSING',r.miss.length,'','|',r.merged,'|',r.proxyCast,'| EXTRA',r.extraN.length,Object.entries(e).slice(0,3).map(x=>x.join(' x')).join(' ; '));}}
console.log('errors',errors.length);await browser.close();srv.close();})().catch(e=>{console.error(e);process.exit(1);});
