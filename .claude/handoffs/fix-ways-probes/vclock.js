// virtual clock: rAF, performance.now, Date.now, setTimeout all step 1/30 s a frame, no drawing. step(until,maxSecs)
const RR=window.requestAnimationFrame.bind(window), realSet=window.setTimeout.bind(window), pn=performance.now.bind(performance);
let rq=[];window.requestAnimationFrame=f=>{rq.push(f);return rq.length};
await new Promise(r=>RR(()=>RR(r)));
renderer.render=()=>{};
let vt=pn(),d0=Date.now()-vt,tid=1e9;const T=new Map();
performance.now=()=>vt;const DN=Date.now;Date.now=()=>Math.round(d0+vt);
window.setTimeout=(f,ms=0,...a)=>{const id=++tid;T.set(id,{at:vt+Math.max(0,ms||0),f,a});return id};
const cT=window.clearTimeout.bind(window);window.clearTimeout=id=>{if(!T.delete(id))cT(id)};
const mc=()=>new Promise(r=>{const c=new MessageChannel();c.port1.onmessage=()=>r();c.port2.postMessage(0)});
const FR=window.FRAME_MS||1000/30;
let worst=0;
async function frame(ms=FR){vt+=ms;for(const[id,t]of[...T])if(t.at<=vt&&T.delete(id))try{typeof t.f==='function'&&t.f(...t.a)}catch(e){console.log('PROBE timer',e.message)}
 const l=rq;rq=[];const a=pn();for(const f of l)f(vt);const d=pn()-a;if(d>worst)worst=d;await mc();}
async function step(done,max=300){const e=vt+max*1000;let fin=false;const p=typeof done==='function'?null:Promise.resolve(done).then(v=>{fin=true;return v});
 while(vt<e){await frame();if(p?fin:done())return p?await p:true}return 'timeout'}
decideNextAction=async()=>{};
await step(()=>!state.isBusy&&!state.isPracticing,120);await step(()=>false,3);
const r1=v=>Math.round(v*100)/100;
