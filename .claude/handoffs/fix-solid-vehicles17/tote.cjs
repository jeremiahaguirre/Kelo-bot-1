const h=require('./hall.cjs').hb; let s=h.play.toString();
s=s.replace(" await step('hall '+arg.svc",` const TT=[]; let tk=''; const V9=new THREE.Vector3(); keloFrameHooks.push({fn:()=>{ if(state.botPos.z>-125||state.botPos.x<95) return; const c=carriedObject, d=toteAt.down, o=d||c; const k=[state.moodTitle.slice(0,22),c?(c.userData.itemName||c.name||'obj'):'-',d?'down '+d.getWorldPosition(V9).toArray().map(q=>q.toFixed(1)):'',JSON.stringify(state.trolleyTote||0).slice(0,140),keloGroup.position.y.toFixed(0)].join(' | '); if(k!==tk&&TT.length<40){ tk=k; TT.push(((window.__clock.now)/1000).toFixed(0)+' '+k); } }});
 step('tote',async()=>{ await wait(238000); return TT.join(' ;; '); },300000);
 await step('hall '+arg.svc`);
module.exports={tote:{...h,play:{toString:()=>s},game:252}};
