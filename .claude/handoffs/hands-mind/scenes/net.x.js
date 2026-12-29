const pos=()=>state.botPos.x.toFixed(1)+','+state.botPos.z.toFixed(1)+' in '+Boolean(interiorVisitNow&&!interiorVisitNow.leaving)+' | '+state.moodTitle; let last=''; setInterval(()=>{const k=pos(); if(k!==last&&!state.isWalking){last=k; __notes.push('AT '+k);}},400);
put(4,8); directKeloToActivity('cyber','','test'); for(let i=0;i<60&&!(interiorVisitNow&&interiorVisitNow.readyAt);i++) await wait(500); __notes.push('SEATED');
state.isBusy=true; await wait(1000); state.isBusy=false; await wait(6000);
let r=await doReadyDeed(readyThought('bridges')); __notes.push('THOUGHT '+r); directKeloToActivity('cyber','','again'); await wait(4000);
const dig=chooseDigSpot(); state.knowsDigging=true; state.targetPos={x:-30,z:0}; await wait(3500);
__notes.push('dig '+await digAt(dig.x,dig.z)+' | '+state.speechBubble.slice(0,60)+' chance '+diggingChance()); await wait(8000);
__notes.push('dig2 '+await digAt(dig.x,dig.z)); put(1.32,6.4); state.targetPos={x:1.32,z:6.4}; interiorLastExit={...state.targetPos}; await wait(500);
r=doReadyDeed(readyThought('stars')); await wait(15000); __notes.push('THINKS AT '+pos()); await r; await wait(3500); __notes.push('THEN '+pos()); 
r=await doReadyDeed(readyDeed('shore-sit')); __notes.push('SAT'); await wait(4000); __notes.push('AFTER '+pos()); window.__over=true; return 'ok';
