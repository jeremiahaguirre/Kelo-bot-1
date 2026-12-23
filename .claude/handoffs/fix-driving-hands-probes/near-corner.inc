// Starts spread along the approach to the corner by the town (x 42 to 19), a little off in place and heading; SD = seed, LIM ms, UMIN 0-8 how near the first
const v=await REG('A concrete mixer truck');await sleep(1200);const all=[...CONCRETE_PATH_SEEDS,...CONCRETE_PAD_SEEDS].map(([x,z,toX,toZ],i)=>plantPourStop(v,{x,z,toX,toZ,w:i>3?3.6:1.2}));
const rnd=(s=>()=>{s=(s+0x6D2B79F5)>>>0;let t=Math.imul(s^(s>>>15),1|s);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296;})(SD),LINE=[[42,4.7,-1.57],[37,4.3,-1.65],[34,2.7,-1.9],[30,1.8,-1.95],[27,.2,-2.1],[25,-1,-2.2],[22.8,-2.6,-2.28],[21,-4.2,-2.25],[19.9,-5.2,-2.3]];
let n=0,ok=0,dp=0,out=0,nd=0,sec=0,slow=0;const B0=performance.now(),st={};
for(let q=0;q<400&&performance.now()-B0<LIM;q++){v.x=300;const u=UMIN+rnd()*(8-UMIN),k=Math.floor(u),f=u-k,a=LINE[k],b=LINE[k+1],s={x:a[0]+(b[0]-a[0])*f+(rnd()-.5)*.8,z:a[1]+(b[1]-a[1])*f+(rnd()-.5)*.8,h:a[2]+(b[2]-a[2])*f+(rnd()-.5)*.24};
 state.riding=v.id;const me=drvSize(v,vehicleMeshes[v.id]),fp=manFootprint(me),d0=manTownDepth(s.x,s.z,s.h,me,fp),hit=!rigClear(me,rigGround(me,s,s,[],RIG_FINE),drvOtherVehicles(me))(s);state.riding=null;if(d0>0||hit){out++;continue;}
 globalThis.FS=[1,2,4][q%3];const r=fast(v,s,{x:17,z:-60},70);const past=!r.gave&&r.end[1]<-24;n++;if(past)ok++;if(r.deep>0)nd++;dp=Math.max(dp,r.deep);sec+=r.s;
 if((!past||r.deep>0)&&(slow++<SHOWN)){log('BAD start',R(s.x),R(s.z),R(s.h),'fs',FS,r.gave,'end',r.end.join(),r.s+'s deep',r.deep,r.at&&r.at.join(),sumn(r.n));log('   '+r.n.filter(q=>!/^route/.test(q)).slice(0,NN).join('\n   '));}await sleep(0);}
log('NEAR passed',ok,'of',n,'in town',nd,'deepest',dp,'avg s',R(sec/n,0),'starts in something',out,'wall',R((performance.now()-B0)/1000,0));
