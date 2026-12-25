(async()=>{__pictures(true);await __frames(6,1000/60);const C=window.__clock,N=150;const top=o=>{const l=[];while(o&&o!==scene){l.unshift(o.name||o.type);o=o.parent}return l.slice(0,2).join('>')};
const key=o=>{const t=top(o);return /^farm>(farmBuilding|farmImpl|farm2)/.test(t)?t.slice(5):/^farm>/.test(t)?'farm other':/atches|roxies/.test(t)?t.split('>')[0]:'rest'};
const memo=new WeakMap(),kk=o=>{let k=memo.get(o);if(!k)memo.set(o,k=key(o));return k};const t={},n={},mt={};const add=(k,d)=>{t[k]=(t[k]||0)+d;n[k]=(n[k]||0)+1};
const r=renderer.renderBufferDirect;renderer.renderBufferDirect=function(c,s,g,m,o){const a=C.real();r.apply(this,arguments);const d=C.real()-a,k=kk(o);add((m.isMeshDepthMaterial?'sh ':'')+k,d);if(k!=='rest'){const q=(m.name||m.type.slice(4,9))+'#'+k;mt[q]=mt[q]||[0,0];mt[q][0]+=d;mt[q][1]++}};
const wrap=(o,f,name)=>{const w=o[f];o[f]=function(){const a=C.real();try{return w.apply(this,arguments)}finally{add(name,C.real()-a)}};return()=>{o[f]=w}};
const un=[wrap(renderer.shadowMap,'render','=shadowpass'),wrap(renderer,'render','=render'),wrap(scene,'updateMatrixWorld','=matrix')];
const fr=await __frames(N,1000/60);renderer.renderBufferDirect=r;un.forEach(f=>f());
const o={'=frame':[fr.reduce((s,q)=>s+q[0],0)/N,1]};for(const k in t)o[k]=[t[k]/N,n[k]/N];
return {o,mt:Object.entries(mt).map(([k,v])=>[k,v[0]/N,v[1]/N]).sort((a,b)=>b[1]-a[1]).slice(0,45)}})()
