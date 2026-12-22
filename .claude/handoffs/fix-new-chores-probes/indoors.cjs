// A winter walk without snow gear through his house and the cafe: node indoors.cjs   (speed, how deep his root is under his floor)
(async()=>{const h=await require('./h.cjs')(process.env.SITE,{wait:9000});const p=h.p;console.log(String(await h.season(60,12)));
console.log(JSON.stringify(await p.evaluate(async()=>{noticeNextAt=Infinity;state.toolInventory=[];state.belongings=[];state.knowsSnow=true;for(let i=0;i<200&&!keloIsFree();i++)await new Promise(r=>setTimeout(r,100));
 const C=TOWN_BUILDINGS.cafe,out=[];let stuck=0;const g0=getStuckInSnow;getStuckInSnow=()=>{stuck++;return g0();};
 for(const [n,a,q] of [['house in',[HOUSE.x,HOUSE.z+HOUSE.d/2+1.2],[[HOUSE.x+0.2,HOUSE.z+0.6],[HOUSE.x-1,HOUSE.z-1.2],[HOUSE.x+2.4,HOUSE.z+1.9]]],['cafe',[TOWN_LOCATIONS.cafe.x,TOWN_LOCATIONS.cafe.z],[[C.x-1,C.z+1.6],[C.x+2,C.z+1.8],[C.x-1,C.z+1.6]]],['street (outside)',[-10,-6.5],[[-5,-6.5]]]]){
  state.botPos={x:a[0],z:a[1]};state.targetPos={...state.botPos};await new Promise(r=>setTimeout(r,1200));const s0=stuck;
  for(const [x,z] of q){state.isBusy=true;const T=[];let on=true,l=null;keloEveryFrame(()=>{if(!on)return;const t=performance.now(),b=state.botPos;if(l&&state.isWalking)T.push([Math.hypot(b.x-l.x,b.z-l.z)/(t-l.t)*1000,keloFloorAt(b.x,b.z)-keloGroup.position.y]);l={x:b.x,z:b.z,t};});
   state.targetPos={x,z};const t0=performance.now();while(performance.now()-t0<9000){await new Promise(r=>setTimeout(r,100));if(Math.hypot(state.botPos.x-x,state.botPos.z-z)<.35)break;}on=false;state.isBusy=false;
   const m=k=>T.map(v=>v[k]).sort((a,b)=>a-b);const sp=m(0),dp=m(1);out.push([n,[x,z].map(v=>+v.toFixed(1)),'got '+[state.botPos.x,state.botPos.z].map(v=>+v.toFixed(1)),'speed '+(sp[sp.length>>1]||0).toFixed(2),'sunk max '+((dp[dp.length-1]||0)/1.6*100).toFixed(1)+' cm','snow '+inSnow(state.botPos),'stuck '+(stuck-s0)]);}
 }return out;}),null,1).replace(/\n\s+/g,' '),h.errs);
await h.shot('snow-house',[-3,7,-4],[-10,0,-14]);await h.shot('snow-cafe',[-12,7,11],[-19,0,1]);await h.close();process.exit(0)})()
