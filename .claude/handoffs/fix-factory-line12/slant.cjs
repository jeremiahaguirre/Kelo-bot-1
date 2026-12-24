// machine metres, placer: can the right pair be led out in front of the bench? node plan.cjs A|B toe
const [,,CASE='B',TOE='0.144']=process.argv, toe=+TOE;
const box=(x0,x1,z0,z1)=>({x0,x1,z0,z1}),D=(b,x,z)=>Math.hypot(Math.max(b.x0-x,0,x-b.x1),Math.max(b.z0-z,0,z-b.z1));
const bench=box(.00625,.756,1.811,3.3),oven=box(1.03,3,-1,.905),post=box(.806,.944,1.867,2),body=box(-.758,.758,-.924,.905);
const feet=[-.63,.63].flatMap(x=>[-.785,.785].map(z=>box(x-.05,x+.05,z-.05,z+.05)));
const jack=box(.69,1.0,.18,.42),lever=box(.90,.96,.42,1.2);
const under=x=>CASE==='A'?.110+(x+.37)/1.12*(toe-.110):.090+(x+.625)/1.375*(toe-.090);
const HE=+process.env.HE||.23, M=+process.env.M||.01;
const other=CASE==='A'?[box(-.51,-.23,-.59,.59),box(-.39,-.35,.5,.94),box(-.52,-.22,.91,.95)]:[];
const flo=[bench,oven,post,jack,lever,...feet,...other];
function ok(x,z,h,q){const s=Math.sin(h),c=Math.cos(h),P=t=>[x+s*t,z+c*t];
 for(const e of [-.45,.45]){const [a,b]=P(e); if(flo.some(o=>D(o,a,b)<.175+M))return false;
  if(D(body,a,b)<.084&&Math.min(under(a-.084),under(a+.084))<.112)return false;}
 for(let t=-.45;t<=.575+q+.001;t+=.05){const [a,b]=P(t);if(flo.some(o=>D(o,a,b)<.02+M))return false}
 const [hx,hz]=P(.575+q); if(D(body,hx,hz)<.016&&hz<.92)return false;
 for(let t=.575+q;t<=.575+q+.42;t+=.05){const[a,b]=P(t);if(D(body,a,b)<.012)return false}
 const g=P(.575+q+.42);for(const w of[-.15,0,.15]){const a=g[0]+c*w,b=g[1]-s*w;if([bench,oven,post,body].some(o=>D(o,a,b)<.02))return false}
 const H=P(.575+q+.42+.26);if([bench,oven,post,body,lever].some(o=>D(o,H[0],H[1])<HE))return false;
 return true}
const dx=.02,dh=Math.PI/60,Qs=[.35,.25,.15,.05];
const key=n=>n.join();const S0=[Math.round(.37/dx),0,0,0];const pos=n=>[n[0]*dx,n[1]*dx,n[2]*dh,Qs[n[3]]];
const seen=new Map();let i=0;const start=(()=>{for(const n of[S0,[18,1,0,0],[19,1,0,0],[18,2,0,0],[17,1,0,0]])if(ok(...pos(n)))return n;return null})();
console.log('start',start&&pos(start));if(!start){const [x,z,h,q]=pos(S0);console.log('hinge',z+.575+q,'under',under(x-.084));process.exit()}
const B=[[start]];seen.set(key(start),null);let end=null,maxz=0;
const Q=[start];while(i<Q.length&&!end){const n=Q[i++],p=pos(n);if(p[1]>maxz){maxz=p[1]}
 if(p[1]>1.62&&p[0]<-.1||p[1]>=1.75){end=n;break}
 for(const m of[[1,0,0,0],[-1,0,0,0],[0,1,0,0],[0,-1,0,0],[0,0,1,0],[0,0,-1,0],[-1,1,0,0],[1,1,0,0],[-1,0,-1,0],[-1,1,-1,0],[0,1,-1,0],[0,0,0,1],[0,0,0,-1]]){const c=n.map((v,k)=>v+m[k]);if(Math.abs(c[0])>90||c[1]<-15||c[1]>100||Math.abs(c[2])>30||c[3]<0||c[3]>3)continue;const k=key(c);if(seen.has(k))continue;if(ok(...pos(c))){seen.set(k,n);Q.push(c)}}}
console.log(CASE,toe,'states',seen.size,'max z',maxz.toFixed(2),end?'WAY':'NO WAY');
if(end){const w=[];for(let n=end;n;n=seen.get(key(n)))w.unshift(pos(n));let l=null;w.forEach((p,k)=>{if(k%4===0||k===w.length-1)console.log(p.map(v=>v.toFixed(2)).join(' '))})}
