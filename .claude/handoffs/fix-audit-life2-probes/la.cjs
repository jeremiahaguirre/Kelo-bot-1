// LA unlocked and he starts at the home station's door by hand; drawing off for speed; the trip itself is the game's own
module.exports=async({p,open,log,errs})=>{const prep=()=>p.evaluate(()=>{state.unlockedFeatures=state.unlockedFeatures||{};if(typeof laSetUnlocked==='function')laSetUnlocked(true);state.unlockedFeatures.laExpansion=true;needsTick=()=>{};renderWorld=()=>{};});
 await prep();await p.waitForFunction(()=>keloIsFree(),null,{timeout:90000});
 const seen=[];const iv=setInterval(async()=>{try{const x=await p.evaluate(()=>laTripPhase()+' | '+state.moodTitle);if(seen.at(-1)!==x){seen.push(x);log('..',x);}}catch(e){}},8000);
 log('start',await p.evaluate(async()=>{await ensureLaLoaded();const e=laHomeStation().entrance;state.botPos={x:e.x,z:e.z};state.targetPos={...state.botPos};laTripStart('test');await new Promise(r=>setTimeout(r,1000));return laTripPhase();}));
 await p.waitForFunction(()=>laTripPhase()==='la'&&laLifeNow.running,null,{timeout:420000});
 log('in LA; going home',await p.evaluate(()=>{window.__r=laTripReturn();return [laTripPhase(),state.la.resume];}));
 await p.waitForFunction(()=>laTripPhase()==='riding-back'||laTripPhase()==='la',null,{timeout:420000});
 log('before reload',await p.evaluate(()=>{savePersistentBrainState();return [laTripPhase(),JSON.stringify(state.la.resume),state.vehicles.length];}));await p.waitForTimeout(2500);
 clearInterval(iv);await open();await p.waitForTimeout(8000);
 const st=()=>p.evaluate(()=>{const s=laUnlocked()&&typeof laHomeStation==='function'?laHomeStation():null;return {phase:typeof laTripPhase==='function'?laTripPhase():'n/a',away:typeof laIsAway==='function'&&laIsAway(),free:keloIsFree(),mood:state.moodTitle,at:[+state.botPos.x.toFixed(1),+state.botPos.z.toFixed(1)],fromStation:s?+Math.hypot(state.botPos.x-s.entrance.x,state.botPos.z-s.entrance.z).toFixed(1):null,vehicles:state.vehicles.length,errs:0};});
 log('after reload',await st());
 log('drink after',await p.evaluate(async()=>{const t=performance.now();while(!keloIsFree()&&performance.now()-t<60000)await new Promise(r=>setTimeout(r,300));const a={...state.botPos};state.targetPos={x:a.x-6,z:a.z+3};await waitForArrival(30000);return {moved:+Math.hypot(state.botPos.x-a.x,state.botPos.z-a.z).toFixed(1),free:keloIsFree()};}));};
