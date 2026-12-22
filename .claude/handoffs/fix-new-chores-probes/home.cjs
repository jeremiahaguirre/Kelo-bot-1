(async()=>{const h=await require('./h.cjs')('/home/user/Kelo-bot-1/_site',{wait:8000});const p=h.p;await h.season(200,11);
console.log(JSON.stringify(await p.evaluate(async()=>{for(let i=0;i<300&&!keloIsFree();i++)await new Promise(r=>setTimeout(r,100));
 await receiveItem('An electric lawn mower','tool','Jeremiah').catch(e=>0);freeQueue.length=0;const M=choreMachines.mower;window.TR=[];
 keloEveryFrame(()=>{if(!M.held)return;let d=9,on;const s=Math.sin(M.ry),c=Math.cos(M.ry);for(const [a,b] of [[.49,1.4],[-.49,1.4],[.49,2.7],[-.49,2.7],[0,2.75]])for(const o of worldObstacles){const P=obstacleProbe(o,M.x+c*a+s*b,M.z-s*a+c*b).d;if(P<d){d=P;on=[+o.x.toFixed(1),+o.z.toFixed(1)].join()}}TR.push([+M.x.toFixed(1),+M.z.toFixed(1),+d.toFixed(2),on])});
 const saved=JSON.stringify(state.chores.tools);window.RES=null;choreBringHome('mower').then(r=>RES=r,e=>RES={err:String(e&&e.stack)});return {saved,uns:state.unstoredItems,vis:M.group.visible}})));
 for(let i=0;i<70;i++){await p.waitForTimeout(1000);const r=await p.evaluate(()=>RES);if(r){console.log(i,JSON.stringify(r));break;}}
 console.log(JSON.stringify(await p.evaluate(()=>{const m={};TR.forEach(r=>{if(!m[r[3]]||m[r[3]][2]>r[2])m[r[3]]=r});return {worst:Object.values(m).sort((a,b)=>a[2]-b[2]).slice(0,5),at:[state.botPos,state.chores.tools]}})));console.log('errs',h.errs);await h.close();process.exit(0)})()
