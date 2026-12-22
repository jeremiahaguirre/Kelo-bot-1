const NS=+(process.argv[2]||12),TAG=process.argv[3]||'mow';
(async()=>{const h=await require('./h.cjs')('/home/user/Kelo-bot-1/_site',{wait:9000});const p=h.p;await h.quiet();console.log(await h.season(200,11));
console.log(JSON.stringify(await p.evaluate(async NS=>{for(let i=0;i<300&&!keloIsFree();i++)await new Promise(r=>setTimeout(r,100));
 state.toolInventory.unshift('An electric lawn mower');choreState().tools.mower={at:'shelter',...choreBayPose('mower')};choreMachineSync('mower');choreBatteryPlace();
 if(NS<12){const l=choreStripList();choreStrips=l.slice(0,NS);}
 for(let i=0;i<60&&!choreBatteryMesh;i++)await new Promise(r=>setTimeout(r,100));
 window.TR=[];let lx=null,lt=0;const W=o=>o.getWorldPosition(new THREE.Vector3());
 keloEveryFrame(()=>{const M=choreMachines.mower,t=performance.now();const L=W(keloLeftHand),R=W(keloRightHand);const g=M.held?choreGrips(M):choreBat.at==='hands'?choreBatteryHands():null;const row={t:Math.round(t),dt:Math.round(t-lt),x:+keloGroup.position.x.toFixed(2),z:+keloGroup.position.z.toFixed(2),say:state.moodTitle,held:M.held,bat:choreBat.at,hc:keloClip.hint,w:state.isWalking?1:0};lt=t;
  if(g){row.l=+(L.distanceTo(g.l)/1.6*100).toFixed(1);row.r=+(R.distanceTo(g.r)/1.6*100).toFixed(1);}
  if(lx){row.mj=+Math.hypot(M.x-lx.x,M.z-lx.z).toFixed(3);row.kj=+Math.hypot(keloGroup.position.x-lx.kx,keloGroup.position.z-lx.kz).toFixed(3);row.bj=+choreBatteryMesh.position.distanceTo(lx.b).toFixed(3);}
  lx={x:M.x,z:M.z,kx:keloGroup.position.x,kz:keloGroup.position.z,b:choreBatteryMesh.position.clone()};
  if(M.held){let d=9;const s=Math.sin(M.ry),c=Math.cos(M.ry);for(const [a,b] of [[.49,1.4],[-.49,1.4],[.49,2.7],[-.49,2.7],[0,2.75]]){const x=M.x+c*a+s*b,z=M.z-s*a+c*b;for(const o of worldObstacles){const P=obstacleProbe(o,x,z).d;if(P<d){d=P;row.on=[+o.x.toFixed(1),+o.z.toFixed(1)];}}}row.cl=+d.toFixed(2);}
  TR.push(row);});
 window.RES=null;mowTheLawn('Test').then(r=>RES=r,e=>RES={err:String(e&&e.stack)});return {busy:[state.isBusy,state.isPracticing,state.isBuilding,keloIsFree(),state.moodTitle],m:[choreMachines.mower.x,choreMachines.mower.z,choreMachines.mower.ry],fps:TR.length}},NS)));
 const t0=Date.now();let k=0;const seen=new Set();
 for(;;){await p.waitForTimeout(1000);const s=await p.evaluate(()=>({r:RES,x:+state.botPos.x.toFixed(1),z:+state.botPos.z.toFixed(1),ry:state.botRotY,m:[choreMachines.mower.x,choreMachines.mower.z],held:choreMachines.mower.held,on:choreMachines.mower.on,bat:choreBat.at,h:keloClip.hint,n:TR.length,g:+choreLawnGrowth().toFixed(2)}));
  const el=Math.round((Date.now()-t0)/1000);if(k++%10===0||s.r)console.log(el,JSON.stringify(s));
  const tag=s.h==='inspect'&&s.bat==='mower'?'kneel':s.bat==='hands'?'carry':s.held&&!s.on?'push':s.on&&s.g<0.75?'mow':null;
  if(tag&&!seen.has(tag)&&process.argv[4]){seen.add(tag);const f=Math.sin(s.ry),c=Math.cos(s.ry);await h.shot(TAG+'-'+tag,[s.x+c*4+f*3,3,s.z-f*4+c*3],[s.x+f*1.2,.8,s.z+c*1.2]);}
  if(s.r||el>(+process.argv[5]||100))break;}
 console.log(JSON.stringify(await p.evaluate(()=>{const H=TR.filter(r=>r.held),B=TR.filter(r=>r.bat==='hands'&&r.l!==undefined&&!r.held);const q=(a,f)=>{a=a.slice().sort((x,y)=>x-y);return a.length?a[Math.min(a.length-1,Math.floor(a.length*f))]:null;};const st=(A,k)=>[q(A.map(r=>r[k]),.5),q(A.map(r=>r[k]),.95),q(A.map(r=>r[k]),1)];
  const w=(k,n=4)=>TR.filter(r=>r[k]!==undefined).sort((a,b)=>b[k]-a[k]).slice(0,n);
  return {n:TR.length,dt:st(TR,'dt'),barL:st(H,'l'),barR:st(H,'r'),batL:st(B,'l'),batR:st(B,'r'),mj:w('mj',2),kj:w('kj',2),bj:w('bj',2),cl:(()=>{const m={};H.forEach(r=>{const k=r.on&&r.on.join();if(!m[k]||m[k].cl>r.cl)m[k]={cl:r.cl,x:r.x,z:r.z}});return Object.entries(m).sort((a,b)=>a[1].cl-b[1].cl).slice(0,4)})(),far:H.filter(r=>r.dt<40&&Math.max(r.l,r.r)>18).filter((r,i)=>i%40==0).slice(0,8).map(r=>[r.t,r.x,r.z,r.w,r.l,r.r]),nfar:H.filter(r=>r.dt<40&&Math.max(r.l,r.r)>20).length,nH:H.length,st:choreState().tools,bt:choreState().battery}})));
 if(process.argv[4]){await h.shot(TAG+'-end',[-12,13,-36],[-3,0,-17]);await h.shot(TAG+'-shelter',[-1.5,3.2,-12],[3,1.2,-17.5]);}
 console.log('errs',h.errs);await h.close();process.exit(0)})()
