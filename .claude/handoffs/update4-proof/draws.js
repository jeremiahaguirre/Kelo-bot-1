(async()=>{clearInterval(window.__iv);const p=__SPOT__;state.targetPos={...state.botPos};
const h=()=>{camera.position.set(p[0],p[1],p[2]);camera.up.set(0,1,0);camera.lookAt(p[0]+p[3]*5,p[1]-.8,p[2]+p[4]*5);camera.updateMatrixWorld()},f=exploreCameraUpdate;exploreCameraUpdate=function(...q){const r=f.apply(this,q);h();return r};
await __frames(200,1000/60);const M={},T={},N=60,g=renderer.renderBufferDirect;
renderer.renderBufferDirect=function(c,s,geo,mat,o,gr){const w=c===camera?'view':c.isOrthographicCamera?'shadow/ortho':'other';const n=[];for(let q=o;q&&q!==scene;q=q.parent)if(q.name)n.unshift(q.name);const k=w+' | '+(n.join('/')||'('+o.type+')')+' | '+(mat.name||mat.type);const m=M[k]||(M[k]=[0,0]);m[0]++;m[1]+=((geo.index?geo.index.count:geo.attributes.position.count)/3)*(o.isInstancedMesh?o.count:1);T[w]=(T[w]||0)+1;return g.apply(this,arguments)};
const r=await __frames(N,1000/60);renderer.renderBufferDirect=g;const ms=r.map(q=>q[0]).sort((a,b)=>a-b);for(const k in M)M[k]=[+(M[k][0]/N).toFixed(2),Math.round(M[k][1]/N)];for(const k in T)T[k]=+(T[k]/N).toFixed(1);
return{T,M,draws:r.map(q=>q[2]).filter((_,i)=>i%6==0),ms:ms[N>>1],him:[state.botPos.x,state.botPos.z]}})()
