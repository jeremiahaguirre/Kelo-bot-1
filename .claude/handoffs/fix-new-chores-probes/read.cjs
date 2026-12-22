// Reading at home, live: node read.cjs [turns] [tag]  (shots at the shelf, carrying, seated, turning a leaf)
(async()=>{const h=await require('./h.cjs')(process.env.SITE||'/home/user/Kelo-bot-1/_site',{wait:8000});const p=h.p,TAG=process.argv[3]||'read';console.log(await h.season(200,14));
await p.evaluate(async n=>{for(let i=0;i<100&&!keloIsFree();i++)await new Promise(r=>setTimeout(r,100));
 state.botPos={x:HOUSE.x-0.4,z:HOUSE.z+1.5};state.targetPos={...state.botPos};
 window.TR=[];const W=o=>o.getWorldPosition(new THREE.Vector3());let last=null;
 keloEveryFrame(()=>{const B=readBook;if(!choreRunning)return;const g=keloReach.fn?readBookHands():null,L=W(keloLeftHand),R=W(keloRightHand),c=B.g.position;
  const r={t:Math.round(performance.now()),m:B.mode,k:+B.k.toFixed(2),o:+B.open.toFixed(2),tu:+B.turn.toFixed(2),seat:!!readingSeat(),y:+keloGroup.position.y.toFixed(2)};
  if(g){if(g.l)r.l=+(L.distanceTo(g.l)/1.6*100).toFixed(1);if(g.r)r.r=+(R.distanceTo(g.r)/1.6*100).toFixed(1);}
  if(last){r.bj=+c.distanceTo(last.c).toFixed(3);r.kj=+keloGroup.position.distanceTo(last.k).toFixed(3);r.dt=r.t-last.t;}last={c:c.clone(),k:keloGroup.position.clone(),t:r.t};TR.push(r);});
 window.RES=null;readABook('Test',{turns:n}).then(r=>RES=r,e=>RES={err:String(e&&e.stack)});},+(process.argv[2]||2));
const seen=new Set(),t0=Date.now();for(;;){await p.waitForTimeout(150);const s=await p.evaluate(()=>({r:RES,m:readBook.mode,k:readBook.k,o:readBook.open,tu:readBook.turn,seat:!!readingSeat(),p:keloGroup.position.toArray(),y:keloGroup.rotation.y,t:state.moodTitle}));
 const tag=s.r?'end':s.m==='carry'&&s.k<0.5?'take':s.m==='carry'&&s.k>=1&&!s.seat?'carry':s.tu>0.2&&s.tu<0.6?'turn':s.o>=1?'sit':null;
 if(tag&&!seen.has(tag)){seen.add(tag);const f=Math.sin(s.y),c=Math.cos(s.y),[x,y,z]=s.p;await h.shot(TAG+'-'+tag,[x+c*0.5+f*1.9,y+2.1,z-f*0.5+c*1.9],[x+f*.2,y+1.1,z+c*.2]);if(tag==='sit')await h.shot(TAG+'-over',[x-c*.5-f*.7,y+2.6,z+f*.5-c*.7],[x+f*.5,y+1.2,z+c*.5]);}
 if(s.r||Date.now()-t0>+(process.env.MAX||80)*1000)break;}
console.log(Math.round((Date.now()-t0)/1000)+'s',JSON.stringify(await p.evaluate(()=>{const q=(k,f)=>{const a=TR.filter(f||(()=>1)).map(r=>r[k]).filter(v=>v!==undefined).sort((a,b)=>a-b);return a.length?[a[a.length>>1],a[Math.floor(a.length*.95)],a[a.length-1]]:null;};
 const S={};for(const [n,f] of [['shelf',r=>r.m==='shelf'&&r.k>=1],['lift',r=>r.m==='carry'&&r.k<1&&!r.seat],['put',r=>r.m==='shelf'&&r.k<1],['carry',r=>r.m==='carry'&&r.k>=1&&!r.seat],['seatShut',r=>r.seat&&r.o<.5],['read',r=>r.o>=1&&!r.tu],['turn',r=>r.tu>0]])S[n]={l:q('l',f),r:q('r',f)};
 return {res:RES,say:state.speechBubble,S,bj:TR.filter(r=>r.dt<40).sort((a,b)=>b.bj-a.bj)[0],kj:TR.filter(r=>r.dt<40).sort((a,b)=>b.kj-a.kj)[0],st:state.chores.reading,mode:readBook.mode,busy:state.isBusy,d:(state.diaryEntries[0]||{}).text};})));
console.log('errs',h.errs);await h.close();process.exit(0)})()
