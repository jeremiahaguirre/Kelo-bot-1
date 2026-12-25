(async()=>{const C=__clock,o=renderer.renderBufferDirect,T={},M=new Set();let pr=new Set(),sw=0,last=null;
const name=x=>{const a=[];for(let p=x;p&&p!==scene;p=p.parent)a.push(p.name||'');const t=a.filter(Boolean);return ((t[t.length-1]||'?')+'/'+(t[t.length-2]||'')).replace(/[_\d.]+/g,'#').slice(0,60)};
renderer.renderBufferDirect=function(c,s,g,m,x,gr){const a=C.real();const r=o.apply(this,arguments);const d=C.real()-a;const sh=typeof chunkShadowPhase!=='undefined'&&chunkShadowPhase;const k=(sh?'S ':'M ')+name(x)+(sh?'':' ['+(m.name||m.type).slice(0,28)+']');const q=T[k]=T[k]||[0,0];q[0]++;q[1]+=d;if(!sh){M.add(m);if(m!==last){sw++;last=m}const p=renderer.properties.get(m).currentProgram;if(p)pr.add(p)}return r};
const N=120;await __frames(N,1000/60);renderer.renderBufferDirect=o;for(const k in T){T[k][0]/=N;T[k][1]/=N}
return {T,mats:M.size,progs:pr.size,sw:sw/N}})()
