const x=require('./climb.cjs'); let s=x.cw.play.toString();
s=s.replace("for (const o of arg.offs||[null]) { off=o; await step('climb '+o,","for (const T of arg.ts) { off=T[0]; window.__cabT=T; const o=JSON.stringify(T); await step('climb '+o,");
s=s.replace("let hand={in:9,out:9}","let vf=[0,0], pv=null; let hand={in:9,out:9}").replace("const f={fn:()=>{","const f={fn:()=>{ { const q=[keloLeftFoot,keloRightFoot].map(o=>o.getWorldPosition(new THREE.Vector3())); if(pv) { const d=Math.max(q[0].distanceTo(pv[0]),q[1].distanceTo(pv[1]))/1.6*100, i=cur==='in'?0:1; if(d>vf[i]) vf[i]=d; } pv=q; }").replace("' || hand on grab '","' || foot cm/frame '+vf.map(q=>q.toFixed(1)).join('/')+' hand on grab '");
s=s.replace("state.riding=null; state.botPos","window.__cur=0; state.riding=null; state.botPos");
s=s.replace('r.z=C.A[n].z+C.side*off;','');
const T=JSON.parse(process.env.TS||'[[0.1,0],[0.3,1],[0.4,1],[0.5,1],[0.6,1]]');
for(const k of ['cw','cd','cm','cg','cp','cl']) exports[k]={...x[k],arg:{...x[k].arg,offs:1,ts:T},play:{toString:()=>s}};

const mk=(n)=>({...x.cw,arg:{...x.cw.arg,name:n,offs:1,ts:T},play:{toString:()=>s}});
Object.assign(exports,{ce:mk('A KX308 excavator'),cz:mk('A bulldozer'),cr:mk('A motor grader'),co:mk('A combine harvester'),ct:mk('A row-crop tractor'),cu:mk('A utility tractor'),cs:mk('A soil roller'),cv:mk('An asphalt paver'),cn:mk('A snowmobile'),ch:mk('A helicopter')});
