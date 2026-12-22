state.isBusy=true;const out=[];
{const m=document.querySelector('meta[name="kelo-la-bundle"]');await new Promise((r,j)=>{const e=document.createElement('script');e.src=m.content;e.onload=r;e.onerror=()=>{out.push('LA not loaded');r()};document.head.appendChild(e)})}
await step(()=>false,2);
// each movement: 33 ms frames, one of 300 ms in its middle; the biggest change of what is seen in one frame, as a share of the whole
async function hitch(name,ms,run,seen){const p=run();let fin=false;Promise.resolve(p).then(()=>fin=true,e=>{fin=true;out.push(name+' error '+e.message)});const v=[];const t0=vt;let hit=false;
 for(let i=0;i<600&&!fin;i++){const at=vt-t0;if(!hit&&at>ms*0.45){hit=true;await frame(300)}else await frame(33.3);v.push(seen())}
 const lo=Math.min(...v),hi=Math.max(...v),span=hi-lo||1;let big=0;for(let i=1;i<v.length;i++)big=Math.max(big,Math.abs(v[i]-v[i-1]));out.push(`${name}: biggest step ${(big/span*100).toFixed(1)}% of the movement, ${v.length} frames, ends ${v[v.length-1]===hi||v[v.length-1]===lo}`)}
let K=0;const g=()=>K;
const go=async(n,ms,mk,seen=g)=>{K=0;try{await hitch(n,ms,mk,seen)}catch(e){out.push(n+' skipped: '+e.message)}};
await go('solarwork solarEase',1500,()=>solarEase(1500,e=>K=e));
await go('snowwork shovel lift',1500,()=>(snowPush.lift=0,snowShovelLift(1,1500)),()=>snowPush.lift);
await go('pastimes pastimeAnimate',1500,()=>pastimeAnimate(1500,u=>K=u));
await go('projects projAnimate',1500,()=>projAnimate(1500*projBenchSpeed,u=>K=u));
{const o=new THREE.Object3D();await go('woodshop woodGougeMove',1500,()=>woodGougeMove({animate:(ms,f)=>wnAnimate(ms,f)},o,1500,q=>{q.position.set(1,0,0);q.quaternion.identity()}),()=>o.position.x);try{woodGougeFollow(null)}catch(e){}}
await go('lashops curtain',1500,()=>{const c={curtain:new THREE.Object3D()};window.__c=c.curtain;return laCurtainTo(c,true,1500)},()=>window.__c.scale.x);
await go('lashops door',1500,()=>{let o=0;window.__o=()=>o;return laAnimateDoor({doorCtrl:{getOpen:()=>o,setOpen:v=>o=v}},1,1500)},()=>window.__o());
{const bike=new THREE.Group(),mk=(n,x)=>{const q=new THREE.Object3D();q.name=n;q.position.set(x,0,0);bike.add(q);return q};mk('FrontWheel',1);mk('RearWheel',0);const sp=mk('SeatPost',.3);await go('lacoast saddle post',1900,()=>laCruiseAdjust(bike,LA_CRUISE.post[1],1400),()=>sp.userData.postTop||LA_CRUISE.postAt)}
return out;
