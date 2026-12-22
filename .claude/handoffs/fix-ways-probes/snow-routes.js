decideNextAction=async()=>{};renderer.render=()=>{};state.isBusy=true;const r1=v=>Math.round(v*10)/10,out={season:currentSeason(),gear:snowGear()};
let looks=[];const t0=performance.now();while(pathSnow.doneAt<0&&performance.now()-t0<60000){const a=performance.now();pathSnowLook();looks.push(performance.now()-a);await new Promise(r=>setTimeout(r,2))}
const cnt=[0,0,0];for(const k of pathSnow.kind)cnt[k]++;out.cells=cnt;looks.sort((a,b)=>b-a);out.look={slices:looks.length,max:r1(looks[0]),p99:Math.round(looks[looks.length*.01|0]*100)/100};out.costs=pathSnowCosts();
const H={x:-9.5,z:-8.5},P={house:H,netnode:{x:1.3,z:7},workshop:{x:53.8,z:3},museum:{x:-23,z:-9},meadow:{x:-28.5,z:-5},west:{x:-48,z:-6},east:{x:40,z:-6},pass:{x:62,z:-30},woods:{x:-20,z:-36},slope:{x:-36,z:-24},yard:{x:34,z:-70},pit:{x:17,z:-7}};
const pc=pathSnowCosts,c=out.costs||[1,1,1];out.rows=[];let worst=0;
const names=Object.keys(P);for(const a of ['house','netnode','workshop','west'])for(const b of names){if(a===b)continue;walkGoalCache.goal=null;const A=walkGoalFor(P[a],P[a]);walkGoalCache.goal=null;const B=walkGoalFor(P[b],A);
 pathSnowCosts=()=>null;const o=findPath(A,B),os=currentPathPartial;pathSnowCosts=pc;const t=performance.now(),n=findPath(A,B),ms=performance.now()-t,ns=currentPathPartial;worst=Math.max(worst,ms);
 const ot=pathSnowLength(A,o,c),nt=pathSnowLength(A,n,c);out.rows.push([a+'>'+b,r1(pathLength(A,o)),'>',r1(pathLength(A,n)),'u; time',r1(ot),'>',r1(nt),r1(ms)+'ms',os!==ns?'SHUT DIFFERS '+os+ns:'',nt>ot+1?'WORSE':''].join(' '));}
out.worstPlanMs=r1(worst);return out;
