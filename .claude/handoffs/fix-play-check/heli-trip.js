// BUG-306: who sets his walking target while he is on his way to a vehicle or round it. HOW='heli' (n flights asked for as the chat does) or his own life.
window.__under=0; const names=['driveVehicle']; for(const n of names){const f=driveVehicle; driveVehicle=async function(v,...a){const m=(window.__under++),t=Date.now(),busy=[state.isBusy,state.isPracticing,state.isBuilding].map(Number).join('');let r;try{r=await f.call(this,v,...a);return r;}finally{window.__under--;if(!m)window.__notes.push('DRIVE '+(v&&v.name)+' '+((Date.now()-t)/1000).toFixed(0)+' s -> '+r+' flags at start '+busy+' | '+state.moodTitle);}}}
const tasks=new Map(); let cur=state.targetPos, title='';
for(const n of ['learnToUse','researchSnowTravel','noticeNewPlaces','decideNextAction','reactToRain','walkThere','pickUpMail','eatSomething','goToSleep','visitLookSpot','fuelDepotRefuel','firstLookAtIce','wadeIntoLake','studyWildlife','runAutonomousLifeTick','getStuckInSnow']) if(typeof window[n]==='function'){const f=window[n];window[n]=function(...a){if(window.__under>0){const k=n+' '+[state.isBusy,state.isPracticing,state.isBuilding].map(Number).join(''); if(!tasks.has(k)||n!=='decideNextAction'){tasks.set(k,1);const at=Date.now(),t0=state.moodTitle;const r=f.apply(this,a);Promise.resolve(r).then(v=>{ if(state.moodTitle!==t0||Date.now()-at>3000)window.__notes.push('DURING '+k+' -> '+v+' after '+((Date.now()-at)/1000).toFixed(0)+' s, title '+t0+' => '+state.moodTitle);});return r;}} return f.apply(this,a);};}
const SNOW=false, NEW=["An e-scooter","A tractor"];
const own=n=>{state.belongings.push({name:n,category:'vehicle',at:Date.now()});return registerVehicle(n);};
const v=own('A helicopter'); v.fuel=100; const rest=['A snowmobile','A canoe','A mountain bike'].map(own); if(SNOW)currentSeason=()=>"Winter";
renderVehicles3D(); await wait(6000);
for(const k of GEAR_KNOWHOW.filter(r=>/helic/i.test(r.key+r.label)))state.knowHow[k.key]={at:Date.now(),from:'x',how:''};
decideNextAction=__free0; runAutonomousLifeTick=__tick0; 
for(const n of NEW)own(n);
const h={x:v.x,z:v.z},t0=Date.now(); const r=await Promise.race([driveVehicle(v,{x:v.x+60,z:v.z-10},'Flying'),wait(400000).then(()=>'UNFINISHED')]); return r+' '+((Date.now()-t0)/1000).toFixed(0)+' s, '+state.moodTitle;
