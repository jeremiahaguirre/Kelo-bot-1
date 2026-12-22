// Clearing the snow, live: node snow.cjs [shovel|blower|both] [way points] [tag]
(async()=>{const h=await require('./h.cjs')('/home/user/Kelo-bot-1/_site',{wait:7000});const p=h.p,W=process.argv[2]||'both',N=+(process.argv[3]||99),TAG=process.argv[4]||'snow',MAX=+(process.argv[5]||85);console.log(String(await h.season(60,12)));
await p.evaluate(async([W,N])=>{for(let i=0;i<100&&!keloIsFree();i++)await new Promise(r=>setTimeout(r,100));
 if(W!=='shovel'){state.toolInventory.unshift('An electric snow blower');choreState().tools.blower={at:'shelter',...choreBayPose('blower')};choreMachineSync('blower');choreBatteryPlace();state.botPos={x:4.1,z:-13};}else state.botPos={x:HOUSE.x,z:HOUSE.z+4};
 if(W!=='blower')state.toolInventory.unshift('A snow shovel');state.targetPos={...state.botPos};
 for(let i=0;i<100&&!(choreBatteryMesh||W==='shovel')&&!snowShovelMesh;i++)await new Promise(r=>setTimeout(r,100));
 snowRefresh();if(N<99)SNOW_WAY.splice(N);
 window.TR=[];const P=o=>o.getWorldPosition(new THREE.Vector3());keloEveryFrame(()=>{if(!choreRunning||!keloReach.fn)return;const g=keloReach.fn(),L=P(keloLeftHand),R=P(keloRightHand);TR.push({l:g.l?L.distanceTo(g.l)/1.6*100:0,r:g.r?R.distanceTo(g.r)/1.6*100:0,s:snowPush.held?'shovel':choreMachines.blower.held?'blower':'other',w:state.isWalking,k:snowPush.k,sn:inSnow(state.botPos)?1:0,on:choreMachines.blower.on,x:state.botPos.x,z:state.botPos.z});});
 window.RES=null;clearTheSnow('Test').then(r=>RES=r,e=>RES={err:String(e&&e.stack)});},[W,N]);
const seen=new Set(),t0=Date.now();let k=0;for(;;){await p.waitForTimeout(250);const s=await p.evaluate(()=>({r:RES,p:keloGroup.position.toArray(),y:keloGroup.rotation.y,sh:snowPush.held,b:snowPush.blade,li:snowPush.lift,on:choreMachines.blower.on,st:snowPlume.visible,t:state.moodTitle,left:snowLeft()}));
 const tag=s.r?'end':s.li>0.8?'throw':s.b?'shovel':s.on&&s.st&&s.p[2]>-9?'blow':null;if(k++%40===0)console.log(Math.round((Date.now()-t0)/1000),s.t,s.p.map(v=>+v.toFixed(1)).join(),+s.left.toFixed(2));
 if(tag&&!seen.has(tag)){seen.add(tag);const f=Math.sin(s.y),c=Math.cos(s.y),[x,y,z]=s.p;if(tag==='end')await h.shot(TAG+'-end',[-9,16,-24],[-7,0,-4]);else await h.shot(TAG+'-'+tag,[x+c*2.8+f*3,y+2.4,z-f*2.8+c*3],[x+f*.8,y+.8,z+c*.8]);}
 if(s.r||Date.now()-t0>MAX*1000)break;}
console.log(JSON.stringify(await p.evaluate(()=>{const q=(k,f)=>{const a=TR.filter(f).map(r=>r[k]).sort((a,b)=>a-b);return a.length?[a[a.length>>1],a[Math.floor(a.length*.95)],a[a.length-1]].map(v=>+v.toFixed(1)):null;};const B=r=>r.s==='blower',S=r=>r.s==='shovel'&&r.k>=1;
 return {res:RES,say:state.speechBubble,blower:[q('l',B),q('r',B)],shovel:[q('l',S),q('r',S)],sinkPct:+(TR.filter(r=>r.on&&r.sn).length/Math.max(1,TR.filter(r=>r.on).length)*100).toFixed(1),sinkAt:TR.filter(r=>r.on&&r.sn).filter((r,i,a)=>i%Math.ceil(a.length/6)===0).map(r=>[+r.x.toFixed(1),+r.z.toFixed(1)]),left:snowLeft(),bytes:JSON.stringify(state.chores.snow||0).length};})));
console.log('errs',h.errs);await h.close();process.exit(0)})()
