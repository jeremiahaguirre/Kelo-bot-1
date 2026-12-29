'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

async function scenario(body) {
  const { run } = loadBundle();
  return JSON.parse(await run(`(async()=>{
    const F=farmState(), X=farm2State(), waits=[], diary=[];
    farmPause=async ms=>waits.push(ms);
    farmSay=farmLog=renderAllUI=()=>{};
    farmDiary=title=>diary.push(title);
    farmGo=async()=>false;
    savePersistentBrainState=()=>{};
    // the stone mill runs on its own (farm.mill.run): note how long it was left to run, then let it finish
    const millRuns=[];
    const farmMillThrough=async()=>{let r=await farmSellAndMill();
      while(r&&r.type==='time'&&farmState().work?.key==='mill'&&Number.isFinite(farmState().work.readyAt)){const w=farmState().work;if(w.readyAt>Date.now())millRuns.push(Math.round((w.readyAt-Date.now())/1000)*1000);w.readyAt=0;r=await farmSellAndMill();}
      return r};
    ${body}
  })()`));
}

test('blocked coop and treatment leave supplies, health and feed intact',async()=>{
  assert.deepEqual(await scenario(`
    X.flock.n=10; X.feeder=0;
    F.stock={layerfeed:100,vetkit:1,premix:100};
    const a={id:'t',name:'Test',health:50,sick:'lameness'};
    farm2Sprite=()=>({x:0,z:0});
    const feed=await farm2FeedHens(), treat=await farm2Treat(a);
    return JSON.stringify([feed.type,treat.type,X.feeder,F.stock.layerfeed,F.stock.vetkit,a.sick,a.health,waits]);
  `),['time','time',0,100,1,'lameness',50,[]]);
});

test('a sick cow in the barn is brought out to the pen, he stands at her side, and she goes back after; let down on the way, she is no calving cow for good',async()=>{
  assert.deepEqual(await scenario(`
    const a={id:'t',name:'Test',kind:'dairy',health:50,sick:'lameness'}, s={kind:'dairy',area:'barn',path:[],pi:0,x:20,z:20,y:0,h:0,sc:1,lie:0,held:0}, seen=[];
    F.stock={vetkit:1}; state.botPos={x:18,z:18}; farm2Sprite=()=>s; farm2Place3D=()=>{ s.area=a.inPen?'pen':'barn'; seen.push(s.area); }; farm2BesideHer=async()=>{ seen.push('beside '+s.area); return ()=>seen.push('let go'); };
    const ok=await farm2Treat(a); a.sick='lameness'; farm2BesideHer=async()=>null; const no=await farm2Treat(a);
    return JSON.stringify([ok,seen,Boolean(a.inPen),no.type,a.sick]);
  `),[true,['pen','beside pen','let go','barn','pen','barn'],false,'time','lameness']);
});

test('short of seed in the middle of the season he asks for it, once; not while it waits at the Post Office; declined, he may ask again',async()=>{
  assert.deepEqual(await scenario(`
    F.stock={}; state.requestsToUser=[]; let haul={}; farmToHaul=()=>haul; showToast=()=>{}; const n=()=>state.requestsToUser.length, out=[];
    farmAskFor('seed_corn',20); out.push(n()); farmMissingInput([['seed_corn',20]]); out.push(n()); const q=state.requestsToUser[0], line=q.lines[0];
    out.push(line.key, line.qty>=1);
    q.lines.forEach(l=>{l.got=l.qty;}); haul={seed_corn:20}; farmAskFor('seed_corn',20); out.push(n());
    haul={}; farmAskFor('seed_corn',20); out.push(n()); state.requestsToUser[0].declined=true; farmAskFor('seed_corn',20); out.push(n());
    F.stock={seed_corn:50}; state.requestsToUser=[]; farmAskFor('seed_corn',20); out.push(n());
    return JSON.stringify(out);
  `),[1,1,'seed_corn',true,1,2,3,0]);
});

test('blocked second leg of layer mash leaves the inputs in stock',async()=>{
  assert.deepEqual(await scenario(`
    X.flock.n=10; X.feeder=0; F.stock={premix:100,oyster:100}; F.bins.corn={t:1};
    let visits=0; farmGo=async()=>++visits===1; farm2InHands=()=>({});   // (no models drawn here)
    const r=await farm2FeedHens();
    return JSON.stringify([r.type,visits,X.feeder,F.bins.corn.t,F.stock.premix,F.stock.oyster]);
  `),['time',2,0,1,100,100]);
});

test('a failed grain trip resumes with the same loaded truck and one delivery receipt',async()=>{
  assert.deepEqual(await scenario(`
    const truck={id:'truck'},load={crop:'wheat',t:5}; F.deliveries=[load];
    farmMachineOf=()=>truck; farmSite=()=>true; farmFuelUp=async()=>true;
    farmBuildingRect=()=>({x:0,z:0,hd:1}); farmLanePoints=()=>[[0,0]]; farmPark=async()=>true;
    let moves=0; farmDrive=async()=>++moves!==1 && moves!==3;
    const haul=()=>farmHaulSale(load.crop,load.t,load);
    const a=await haul(), b=await haul(), before=[diary.length,F.truckT,F.deliveries.length];
    const c=await haul();
    return JSON.stringify([a,b,before,c,moves,diary.length,F.truckT,F.deliveries.length,waits.reduce((a,b)=>a+b,0)]);
  `),[false,false,[0,5,1],true,4,1,0,0,275000]);
});

test('picked fruit and vegetables wait for packing and only enter stock once',async()=>{
  assert.deepEqual(await scenario(`
    const p={id:FARM2_LAYOUT.plots[0].id,name:'Test',x0:0,x1:12,z0:0,z1:12,toPack:{crop:'bean',kg:80}};
    X.orchard.blocks.apple.toPack={kg:60};
    const pack=async()=>{await farm2PackPlot(p);await farm2PackFruit('apple')};
    const stock=()=>[farm2StoreHas('bean'),farm2StoreHas('apple')];
    await pack(); const before=stock();
    farmGo=async()=>true; await pack(); await pack();
    return JSON.stringify([before,stock(),diary.length]);
  `),[[0,0],[80,60],2]);
});

test('a mill checkpoint survives the game save and load without consuming wheat early',async()=>{
  assert.deepEqual(await scenario(`
    F.owned.mill=true; F.buildings.workshop={stage:'done'}; F.bins.wheat={t:0.1}; F.stock.sacks=10;
    farmGo=async()=>true; farmBuildingRect=()=>({x:1,z:2}); farmListOnWebsite=()=>{};
    const db=new Map();Object.assign(localStorage,{getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v),removeItem:k=>db.delete(k)});
    keloStore.setItem(FRESH_WORLD_KEY,'1');
    farmPause=async ms=>{if(waits.length===2) throw Error('interrupted'); waits.push(ms)};
    try {await farmMillThrough()} catch(e){if(e.message!=='interrupted')throw e}
    savePersistentBrainStateNow(); state.farm=farmDefaultState(); loadPersistentBrainState();
    const after=farmState(), before=[after.bins.wheat.t,after.work.setup];
    farmPause=async ms=>waits.push(ms);
    await farmMillThrough();
    return JSON.stringify([before,after.bins.wheat.t,!!farmState().work,waits.reduce((a,b)=>a+b,0),diary.length,millRuns]);
  `),[[0.1,60000],0,false,300000,1,[4500000]]);
});

test('foundation retries reuse the forms and go on from the stop he had done',async()=>{
  assert.deepEqual(await scenario(`
    let n=0; farmGo=async()=>++n===1;
    holdJobTool=renderConcretePour=setCarriedObject=gainSkill=()=>{};
    farmPourRects=()=>[{x:1,z:1,w:2,d:2}];state.concretePours=[];
    const b=farmBuildingState('shed');b.stage='foundation';
    const first=await farmPourFoundation('shed'), id=state.concretePours[0].id,step=b.pourStep||0,piece=b.pourPiece;
    farmGo=async()=>{n++;return true};
    await farmPourFoundation('shed');
    return JSON.stringify([first.type,step,piece,n,state.concretePours.length,id===b.pourId,b.stage]);
  `),['time',0,1,145,1,true,'curing']);   // (12 sections of 12 stops each, BUG-696, and the one walk that failed: none done twice)
});

test('road headwalls wait for the mixer and then take two and a half game minutes',async()=>{
  assert.deepEqual(await scenario(`
    const t={data:{ditched:true}},e={};let used=0;
    rwEdit=()=>e;rwNeeds=()=>({});rwSay=rwRender=()=>{};hasItem=()=>true;findVehicle=()=>({});
    rwAlong=()=>({x:0,z:0});rwDrive=async()=>false;useReadyMixFor=()=>used++;
    setTimeout=(fn,ms)=>{waits.push(ms);fn()};
    const denied=await RW_STEP_RUN.drain(t),before=[used,!!e.headwalls];
    rwDrive=async()=>true;const ok=await RW_STEP_RUN.drain(t);
    return JSON.stringify([denied,before,ok,used,e.headwalls,waits]);
  `),['unreachable',[0,false],true,1,true,[75000]]);   // (one spot, so RW_STAND_MIN: BUG-696)
});

test('failed fallback quarry boarding or travel never signals arrival',async()=>{
  assert.deepEqual(await scenario(`
    let releases=0;farmUnboard=()=>releases++;farmBoard=async()=>false;
    const a=await quarryFallbackDrive({},{});farmBoard=async()=>true;
    const b=await quarryFallbackDrive({},{});
    return JSON.stringify([a,b,releases]);
  `),[false,false,1]);
});

test('only the working vehicle on the assigned strip crosses the crop',async()=>{
  assert.deepEqual(await scenario(`
    F.site={...FARM_SITE_CANDIDATES[0]}; farmMakeFields();
    const f=F.fields[0],z=(f.z0+f.z1)/2,a={x:f.x0-3,z},b={x:f.x1+3,z};
    segmentClear=()=>true; farmGridPath=()=>['detour'];
    state.riding='tractor';farmImplState.strip={vehicle:'tractor',end:b};
    const direct=farmPathInside(a,b)[0].x===b.x;
    const other=farmPathInside(a,{x:b.x,z:z+1})[0];
    state.riding='truck'; const truck=farmPathInside(a,b)[0];
    state.riding='tractor';segmentClear=()=>false;
    return JSON.stringify([direct,other,truck,farmPathInside(a,b)[0]]);
  `),[true,'detour','detour','detour']);
});

test('assembly resumes the unfinished part of a timed operation after pause and restore',async()=>{
  assert.deepEqual(await scenario(`
    const p={status:'gathering'},sub={};
    setTimeout=(fn,ms)=>{waits.push(ms);if(waits.length===3)p.status='paused';fn()};
    const first=await assemblyWaitForWork(p,sub,'bolt',5000),restored=JSON.parse(JSON.stringify(sub));
    p.status='gathering';
    const next=await assemblyWaitForWork(p,restored,'bolt',5000);
    return JSON.stringify([first,sub.work.done,next,waits.length,!!restored.work]);
  `),[false,2000,true,6,false]);
});

test('refused boarding keeps the truck where it was and all four loads aboard',async()=>{
  assert.deepEqual(await scenario(`
    state.botPos={x:53.536,z:2.987};
    const truck={id:'t',kind:'truck',name:'Dump truck',x:-8.5,z:-45.1,load:4};
    state.vehicles=[truck];waitForArrival=async()=>{state.targetPos={...state.botPos}};
    const result=await driveVehicle(truck,{x:10,z:0},'test');
    return JSON.stringify([result,state.botPos.x,state.botPos.z,truck.load,!!state.riding]);
  `),[false,53.536,2.987,4,false]);
});

test('a blocked quarry truck retains its load through a retry without firing another shot',async()=>{
  assert.deepEqual(await scenario(`
    const Q=quarryState(),ex={id:'ex'},tr={id:'tr',load:0};
    let drives=0,consumed=0,tips=0;
    hasItem=readyToOperate=()=>true;
    quarryMachine=re=>re===QUARRY_EXCAVATOR_RE?ex:tr;
    blastRock=async()=>({ok:true});quarryConsumeExplosive=()=>consumed++;
    farmGo=async()=>true;driveVehicle=async(v,to,say,o)=>{if(++drives===4)return false;Object.assign(v,{x:to.x,z:to.z,rotY:o&&o.rotY||0});return true;};   // (the haul: the excavator came in two legs, then the truck; then not to the foot of the crusher's ramp)
    Q.stage=5;quarryFaceWhole=()=>{};tripReverse=async(v,to)=>{Object.assign(v,to);return true;};
    truckTip=async()=>{if(state.riding==='tr')tips++;};   // (he tips it from its seat)
    keloAtVehicle=()=>true;boardingSpot=()=>({x:0,z:0});vehicleTypeFor=()=>null;vehClimbIn=async()=>{};farmUnboard=async()=>{state.riding=null;};
    renderVehicles3D=quarryRefresh=quarryNote=()=>{};
    quarrySupplyPlants=quarrySell=()=>0;
    setTimeout=(fn,ms)=>{waits.push(ms);fn()};
    const first=await quarryShift(),before=[tr.load,consumed,tips,Q.shifts];
    Q.shiftWork=JSON.parse(JSON.stringify(Q.shiftWork));
    // (the crusher runs on its own: he starts it, and is back when the load is through)
    const started=await quarryShift(),again=await quarryShift();
    Q.crush=JSON.parse(JSON.stringify(Q.crush));Q.crush.until=Date.now()-1;
    const ok=await quarryShift();
    return JSON.stringify([first,before,started,again,ok,consumed,tips,Q.shifts,tr.load,!!Q.shiftWork]);
  `),['machine out of reach',[3,1,0,0],'crushing','crushing',true,1,1,1,0,false]);
});

test('batch plant resumes completed phases and issues one load after interruption',async()=>{
  assert.deepEqual(await scenario(`
    const truck={}; plantFree=plantReadyForService=plantPreflight=()=>true;
    findVehicle=()=>truck; plantBringTruck=async()=>true;
    ownedItemNames=()=>[];hasItem=()=>false;
    plantSay=plantLog=plantShowWear=plantRefresh3D=gainSkill=sayAndLog=()=>{};
    waitForArrival=async()=>{state.botPos={...state.targetPos}};
    ensureAggregatePlantState();
    const bp=state.batchPlant;bp.stock.water=8000;bp.stock.cement=20;
    setTimeout=(fn,ms)=>{if(waits.length===3)throw Error('interrupted');waits.push(ms);fn()};
    try{await runBatchPlant('pad')}catch(e){if(e.message!=='interrupted')throw e}
    const before=[bp.batches,bp.stock.cement,bp.loads.length,!!bp.work];
    bp.work=JSON.parse(JSON.stringify(bp.work));
    setTimeout=(fn,ms)=>{waits.push(ms);fn()};
    const ok=await runBatchPlant('pad');
    return JSON.stringify([before,ok,bp.batches,bp.loads.length,!!bp.work,waits.reduce((a,b)=>a+b,0)]);
  `),[[0,20,0,true],true,1,1,false,150000]);
});

test('cart fallback needs the truck at the bins before storing any dry grain',async()=>{
  assert.deepEqual(await scenario(`
    const truck={id:'truck'}; F.cartLoad={wheat:{t:3,m:10}}; F.cartT=3;
    F.buildings.bins={stage:'done'}; farmMachineOf=()=>null;
    farmBuildingRect=()=>({x:1,z:2,hd:3}); farmPark=async()=>true;
    const missing=await farmCartToDryer();
    farmMachineOf=key=>key==='truck'?truck:null;farmDrive=async()=>false;
    const blocked=await farmCartToDryer(), before=[F.cartT,!!F.bins.wheat];
    farmDrive=async()=>true;const ok=await farmCartToDryer();
    return JSON.stringify([missing,blocked,before,ok,F.cartT,F.bins.wheat.t,waits]);
  `),[false,false,[3,false],true,0,3,[30000,30000]]);
});

test('plant service refuses a redirected walk and spends the filter only at the silo', async () => {
  assert.deepEqual(await scenario(`
    const bp=plantStateOf('batch'); bp.wear.filter=100;
    const part=PLANT_SPARES.filter.ask;
    let spent=0;
    holdJobTool=setCarriedObject=plantLog=plantShowWear=gainSkill=sayAndLog=()=>{};
    useUpItem=()=>{spent++;return {used:1}};
    setTimeout=(fn,ms)=>{waits.push(ms);fn()};
    state.botPos={x:100,z:100};
    waitForArrival=async()=>{state.targetPos={...state.botPos}};
    const service=()=>servicePlantNow('batch','filter',PLANT_SPARES.filter,part,'test');
    const first=[await service(),bp.wear.filter,spent,waits.length];
    waitForArrival=async()=>{state.botPos={...state.targetPos}};
    return JSON.stringify([first,await service(),bp.wear.filter,spent,waits.reduce((a,b)=>a+b,0)]);
  `),[[false,100,0,0],true,0,1,300000]);
});

for (const failAt of [1,8,15,0]) {
  test('concrete only cures after every work point is reached, blocked leg '+failAt, async () => {
    const result=await scenario(`
      let spent=0,walks=0;
      state.botPos={x:100,z:100};state.concretePours=[];
      groundworkReady=concretePathSpotOk=startJob=()=>true;
      readyMixName=()=>'mix';findVehicle=()=>null;
      renderConcretePour=removeConcretePourMesh=plantReconcileLoads=holdJobTool=setCarriedObject=gainSkill=sayAndLog=()=>{};
      useUpItem=()=>{spent++;return {used:1}};
      setTimeout=(fn,ms)=>fn();
      waitForArrival=async()=>{
        if (++walks===${failAt}) {state.targetPos={...state.botPos};return false}
        state.botPos={...state.targetPos};
      };
      const ok=await pourConcrete('path',12,12,20,12);
      return JSON.stringify([ok,walks,spent,state.concretePours.map(p=>p.stage),concretePourActive,state.isPracticing]);
    `);
    assert.deepEqual(result,failAt?[false,failAt,0,[],null,false]:[true,15,1,['curing'],null,false]);
  });
}

for (const failAt of [0,1,3,5]) {
  test('garage refuses a failed drive or walk, blocked leg '+failAt,async()=>{
    const result=await scenario(`
      let walks=0,skills=0;
      wnBuilt.hall={userData:{parts:null}}; vehicleMeshes.t={};
      wnBoard=()=>true;buildGarageHall3D=wnPark=wnShowInsides=useWorkshopSupply=maintTransportPose=()=>{};
      machineSkill=()=>skills++;
      parkBody=()=>null; boardingSpot=()=>({x:1,z:1});
      driveVehicle=async()=>${failAt!==0};wnDriveAlong=async()=>true;
      state.botPos={x:100,z:100};
      waitForArrival=async()=>{
        if (++walks===${failAt}) {state.targetPos={...state.botPos};return false}
        state.botPos={...state.targetPos};
      };
      wnStep=async(title,ms)=>waits.push(ms);
      const v={id:'t',kind:'truck',name:'Dump truck',x:1,z:1};
      const bay={x:1,front:{x:1,z:1},label:'Test',kind:'floor'};
      const ok=await garageHallVisit(v,'battery',bay);
      return JSON.stringify([ok,walks,skills,waits.length,wnTrip.active]);
    `);
    assert.deepEqual(result,[false,failAt,0,Math.max(0,failAt-2),false]);
  });
}

for (const byTruck of [true,false]) {
  test('farm supply pickup leaves later arrivals for the next trip, truck '+byTruck,async()=>{
    assert.deepEqual(await scenario(`
      const H=F.toHaul={sacks:10}; F.stock.sacks=0;
      farmMachineOf=()=>${byTruck?'({id:"t"})':'null'};farmVehicleBlock=()=>null;
      farmBoard=async()=>true;farmUnboard=holdJobTool=setCarriedObject=()=>{};
      farmBuildingRect=()=>({x:0,z:0,hd:1});
      farmHaulPark=async()=>true;let trips=0;farmDrive=farmGo=async()=>{if(++trips===2)H.sacks+=20;return true};
      await farmHaulSupplies();const first=[F.stock.sacks,H.sacks];
      await farmHaulSupplies();
      return JSON.stringify([first,F.stock.sacks,farmToHaulKeys()]);
    `),[[10,20],30,[]]);
  });
}

test('leaving the silo stops service time and keeps the actual part until completion',async()=>{
  assert.deepEqual(await scenario(`
    const bp=plantStateOf('batch'); bp.wear.filter=100;
    const part=PLANT_SPARES.filter.ask;
    state.belongings.unshift({name:part,category:'material'});
    holdJobTool=setCarriedObject=plantLog=plantShowWear=gainSkill=sayAndLog=()=>{};
    waitForArrival=async()=>{state.botPos={...state.targetPos}};
    setTimeout=(fn,ms)=>{waits.push(ms);if(waits.length===3)state.botPos.x+=10;fn()};
    const ok=await servicePlant('batch','filter');
    const before=[ok,bp.serviceWork.filter,bp.wear.filter,copiesOwned(part),plantBusy];
    const done=await servicePlant('batch','filter');
    return JSON.stringify([before,done,bp.wear.filter,copiesOwned(part),waits.length,plantBusy]);
  `),[[false,60000,100,1,null],true,0,0,11,null]);
});

test('a failed return to the cab does not repeat garage work or charge twice',async()=>{
  assert.deepEqual(await scenario(`
    let walks=0; const charges=[];
    wnBuilt.hall={userData:{parts:null}}; vehicleMeshes.t={};
    wnBoard=()=>true;buildGarageHall3D=wnPark=wnShowInsides=machineSkill=maintTransportPose=()=>{};
    useWorkshopSupply=k=>charges.push(k);
    parkBody=()=>null; boardingSpot=()=>({x:1,z:1});
    driveVehicle=wnDriveAlong=async()=>true;
    wnWalk=async()=>++walks!==5;
    wnStep=async(title,ms)=>waits.push(ms);
    const v={id:'t',kind:'truck',name:'Dump truck',x:1,z:1};
    const bay={x:1,front:{x:1,z:1},label:'Test',kind:'floor'};
    const first=await garageHallVisit(v,'tires',bay), count=charges.length;
    const retry=await garageHallVisit(v,'tires',bay);
    return JSON.stringify([first,retry,waits,charges.length===count,count>1,v.hallWork]);
  `),[false,[true,true,true],[120000,360000,120000],true,true,{}]);
});

test('400 kg mill run accounts for kitchen bags once across a blocked stand retry',async()=>{
  assert.deepEqual(await scenario(`
    F.owned.mill=true;F.buildings.workshop=F.buildings.stand={stage:'done'};
    F.stock.sacks=50; F.bins.wheat={t:0.4,m:12};
    farmBuildingRect=()=>({x:0,z:0,hw:1,hd:1});farmListOnWebsite=()=>{};
    let trips=0;farmGo=async()=>++trips!==3;   // the hopper, emptying the mill, then the stand (blocked)
    const blocked=await farmMillThrough();
    const elapsed=waits.reduce((a,b)=>a+b,0)/30000;
    await farmMillThrough();
    const home=state.belongings.filter(b=>b.name.includes('farm-milled whole-wheat')).length;
    return JSON.stringify([blocked?.type??null,elapsed,F.bins.wheat.t,F.flour,home,F.stock.sacks,trips,millRuns]);
  `),['time',10,0,360,2,12,4,[18000000]]);
});

test('dryer preserves a final 10 kg delivery and processes it on the next run',async()=>{
  // Unattended (js/jobtimes.js farm.dryer.run): he lights and loads it, leaves while it runs, comes back to unload
  assert.deepEqual(await scenario(`
    F.buildings.dryer={stage:'done'};F.stock.propane=500;
    farmBuildingRect=()=>({x:0,z:0,hw:1,hd:1});farmGo=async()=>true;
    farmStoreGrain('wheat',13,18);
    farmPause=async ms=>{waits.push(ms);if(waits.length===1)farmStoreGrain('wheat',0.01,18)};
    const started=await farmRunDryer();
    const dur=Math.round((F.wet.wheat.run.readyAt-F.wet.wheat.run.startedAt)/100)*100,setup=waits.reduce((a,b)=>a+b,0);
    const early=await farmRunDryer(),idle=waits.length;
    F.wet.wheat.run.readyAt=0;
    const more=await farmRunDryer();
    const before=[waits.reduce((a,b)=>a+b,0)-setup,F.wet.wheat?.t,F.bins.wheat.t];
    await farmRunDryer();F.wet.wheat.run.readyAt=0;
    const ok=await farmRunDryer();
    return JSON.stringify([started.type,dur,setup,early.type,idle,more.type,before[0],before[1],ok,!!F.wet.wheat,Math.round((F.bins.wheat.t-before[2])*1000)]);
  `),['time',1800000,150000,'time',5,'time',150000,0.01,true,false,10]);
});

test('drying resumes the original moisture and tonnage, leaving wetter arrivals for later',async()=>{
  assert.deepEqual(await scenario(`
    F.buildings.dryer={stage:'done'};F.stock.propane=500;
    farmBuildingRect=()=>({x:0,z:0,hw:1,hd:1});farmGo=async()=>true;
    farmStoreGrain('wheat',13,18);
    farmPause=async ms=>{if(waits.length===2)throw Error('pause');waits.push(ms)};
    try{await farmRunDryer()}catch(e){if(e.message!=='pause')throw e}
    farmStoreGrain('wheat',1,24);
    F.wet=JSON.parse(JSON.stringify(F.wet));
    farmPause=async ms=>waits.push(ms);
    await farmRunDryer();
    F.wet.wheat.run.readyAt=0;
    await farmRunDryer();
    return JSON.stringify([waits.reduce((a,b)=>a+b,0),F.wet.wheat?.t,Math.round(F.wet.wheat?.m||0),!!F.wet.wheat?.run]);
  `),[300000,1,24,false]);
});

test('dryer checks propane against the batch and a blocked walk uses none',async()=>{
  assert.deepEqual(await scenario(`
    F.buildings.dryer={stage:'done'};
    const t={step:FARM_SEASON_STEPS.findIndex(s=>s[0]==='dry')};
    farmSimulate=()=>{};farmBuildingRect=()=>({x:0,z:0,hw:1,hd:1});
    farmStoreGrain('wheat',1,17);F.stock.propane=3;
    const short=farmSeasonBlocker(t);
    F.stock.propane=4;
    const ready=farmSeasonBlocker(t),blocked=await farmRunDryer();
    const before=[F.stock.propane,F.wet.wheat.t,waits.length];
    farmGo=async()=>true;
    const lit=await farmRunDryer();F.wet.wheat.run.readyAt=0;
    return JSON.stringify([short.type,ready,blocked.type,before,lit.type,await farmRunDryer(),F.stock.propane]);
  `),['supply',null,'time',[4,1,0],'time',true,0]);
});

test('loose flour cannot be sold as bagged stock and is packed once when sacks arrive',async()=>{
  assert.deepEqual(await scenario(`
    F.owned.mill=true;F.buildings.workshop={stage:'done'};
    F.stock.sacks=1;F.bins.wheat={t:0.1,m:12};
    farmBuildingRect=()=>({x:0,z:0});farmGo=async()=>true;farmListOnWebsite=()=>{};
    await farmMillThrough();
    const before=[F.flour,F.looseFlour,F.stock.sacks];
    F.stock.sacks=10;
    await farmMillThrough();await farmMillThrough();
    const home=state.belongings.filter(b=>b.name.includes('farm-milled whole-wheat')).length;
    return JSON.stringify([before,F.flour,F.looseFlour,F.stock.sacks,home]);
  `),[[0,85,0],80,5,2,1]);
});

for(const site of [0,1]){
  test('shed walls clear the hitch and return points on site '+site, async()=>{
    assert.deepEqual(await scenario(`
      F.site={...FARM_SITE_CANDIDATES[${site}]};
      F.buildings.shed={stage:'done'};farmBuildingObstacles();
      const problems=[];
      const v={id:'tractor'};state.vehicles=[v];farmRenderImplements=()=>{};
      farmDrive=async(_,p)=>{
        if(worldObstacles.some(o=>o.farm && obstacleProbe(o,p.x,p.z).d<2)) problems.push(p);
        return true;
      };
      for(const k of ['plough','disc','drill','spreader','cart','sprayer']){
        await farmHitch(v,k);await farmUnhitch();
      }
      return JSON.stringify(problems);
    `),[]);
  });
}

test('a harvested load cannot switch from truck to a newly available cart',async()=>{
  assert.deepEqual(await scenario(`
    F.site={...FARM_SITE_CANDIDATES[0]};F.cartLoad={wheat:{t:3,m:14}};F.cartT=3;F.cartCarrier='truck';F.combineT=3;F.owned.cart=true;
    farmMachineOf=id=>({id});farmDrive=farmFuelUp=farmHitch=async()=>true;
    const ok=await farmUnloadCombine({id:'combine'},{crop:'wheat',grainM:18,x0:1,x1:3,z0:1,z1:3});
    return JSON.stringify([ok,F.cartCarrier,F.cartT,F.cartLoad.wheat.m,F.combineT]);
  `),[true,'truck',6,16,0]);
});

test('interrupted combine unloading releases the auger and preserves grain',async()=>{
  assert.deepEqual(await scenario(`
    F.site={...FARM_SITE_CANDIDATES[0]};F.combineT=3;
    farmMachineOf=id=>({id});farmDrive=farmFuelUp=async()=>true;
    farmPause=async()=>{throw Error('pause')};
    try{await farmUnloadCombine({id:'combine'},{crop:'wheat',x0:1,x1:3,z0:1,z1:3})}catch(e){if(e.message!=='pause')throw e}
    return JSON.stringify([!!F.unloading,F.combineT,F.cartT||0]);
  `),[false,3,0]);
});

for (const dir of [1,-1]) {
  test('field turn respects obstacles and releases its route after interruption '+dir, async()=>{
    assert.deepEqual(await scenario(`
      F.site={...FARM_SITE_CANDIDATES[0]};
      const v={id:'t'}, me={v,turnR:5,len:8,half:1.8};
      const goal={x:510,z:-104};
      state.riding=v.id;state.botPos={x:510,z:-100};state.botRotY=-Math.PI/2*(${dir});
      drvRiding=()=>me;drvOffGridGrade=()=>false;worldObstacles=[];
      let drives=0, end, max=0, open=0;
      farmDrive=async()=>{
        const path=manState.traj;
        if(!path){open++;return false;}   // (no turn: on his way to open ground in the field, which he does not reach here)
        drives++;
        end=path.at(-1);
        path.slice(1).forEach((p,i)=>{max=Math.max(max,Math.hypot(p.x-path[i].x,p.z-path[i].z))});
        return false;
      };
      await farmApproachStrip(v,goal,${dir});
      worldObstacles=[{x:510+5*(${dir}),z:-102,r:2}];
      const blocked=await farmApproachStrip(v,goal,${dir});
      return JSON.stringify([drives,end.x,end.z,Math.sign(end.h),max<0.36,!!manState.traj,blocked,open>1]);
    `),[1,510,-104,dir,true,false,false,true]);
  });
}

test('he lines up with a strip from any side and heading, on one drivable curve, clear of what stands there (BUG-99)',async()=>{
  const r=await scenario(`
    F.site={...FARM_SITE_CANDIDATES[0]};
    const v={id:'t'}, me={v,turnR:5,len:8,half:1.8}, goal={x:510,z:-104}, bad=[];
    state.riding=v.id;drvRiding=()=>me;drvOffGridGrade=()=>false;worldObstacles=[];
    const step=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z);
    let tried=0;
    for(const dir of [1,-1])for(const [dx,dz] of [[0,0],[-16,0],[-11,3],[-2,-1.2],[4,6]])for(let k=0;k<12;k++){
      state.botPos={x:510+dx*dir,z:-104+dz};state.botRotY=k*Math.PI/6;tried++;
      const p=farmLineUpPath(me,goal,dir);
      if(p===null){if(Math.abs(manWrap(state.botRotY-dir*Math.PI/2))>=0.06)bad.push(['null',dir,dx,dz,k]);continue;}
      if(!p){bad.push(['none',dir,dx,dz,k]);continue;}
      const e=p.at(-1);
      if(step(e,goal)>0.05||Math.abs(manWrap(e.h-dir*Math.PI/2))>1e-6)bad.push(['end',dir,dx,dz,k]);
      p.slice(1).forEach((q,i)=>{const o=p[i],l=step(o,q),t=Math.abs(manWrap(q.h-o.h)),m=o.h+manWrap(q.h-o.h)/2;
        if(l>0.36||t>l/me.turnR*1.01+1e-6)bad.push(['bend',dir,dx,dz,k,i]);
        const s=q.rev?-1:1;if(l>1e-3&&((q.x-o.x)*Math.sin(m)+(q.z-o.z)*Math.cos(m))*s<l*0.999)bad.push(['sideways',dir,dx,dz,k,i]);});
    }
    state.botPos={x:494,z:-104};state.botRotY=0;
    const free=farmLineUpPath(me,goal,1), mid=free[Math.floor(free.length/2)];
    worldObstacles=[{x:mid.x,z:mid.z,r:1}];
    const round=farmLineUpPath(me,goal,1);
    const hits=round?round.filter(q=>Math.hypot(q.x-mid.x,q.z-mid.z)<1+1.8).length:0;
    return JSON.stringify([tried,bad.slice(0,5),hits]);
  `);
  assert.deepEqual(r,[120,[],0]);
});

test('a blocked dryer trip cannot overload a truck or drain the combine',async()=>{
  assert.deepEqual(await scenario(`
    F.site={...FARM_SITE_CANDIDATES[0]};F.cartLoad={wheat:{t:10,m:18}};F.cartT=10;F.cartCarrier='truck';F.combineT=6;
    farmMachineOf=id=>({id});
    const ok=await farmUnloadCombine({id:'combine'},{crop:'wheat'});
    return JSON.stringify([ok,F.cartT,F.combineT,F.cartLoad.wheat.t,waits]);
  `),[false,10,6,10,[]]);
});

test('finishing the shed does not teleport farm machines back from a field',async()=>{
  assert.deepEqual(await scenario(`
    F.site={...FARM_SITE_CANDIDATES[0]};
    const v={name:FARM_MACHINES.tractor.ask,id:'tractor',x:510,z:-104};
    state.vehicles=[v];renderVehicles3D=()=>{};
    F.buildings.shed={stage:'done'};farmBuildingDone('shed');
    return JSON.stringify([v.x,v.z]);
  `),[510,-104]);
});

test('short seed blocks the job and parking retries do not repeat field work', async()=>{
  assert.deepEqual(await scenario(`
    F.site={...FARM_SITE_CANDIDATES[0]}; farmMakeFields();
    const f=F.fields[0], v={id:'t',name:FARM_MACHINES.tractor.ask};
    state.vehicles=[v]; F.owned.drill=true; f.crop='wheat'; f.soil='harrowed';
    const need=farmOpUses(f,'seed')[0][1], strips=farmStrips(f,'seed');
    ensureCalendar().startDayOfYear=0; farmDayNow=()=>120; isRaining=()=>false;
    let hitches=0, passes=0, parks=0;
    farmHitch=async()=>{hitches++;return true};
    farmFuelUp=farmUnhitch=async()=>true;
    farmDrive=async(v,p)=>{state.riding=v.id;state.botPos={...p};return true};
    farmRefreshFieldLook=()=>{};farmBurnLitres=()=>passes++;fuelLeft=()=>90;
    farmPark=async()=>++parks>1;
    F.stock.seed_wheat=need*0.99;
    const short=await farmWorkField(f,'seed'), before=[short.type,hitches,passes];
    F.stock.seed_wheat=need;
    const blocked=await farmWorkField(f,'seed'), after=[blocked.type,f.soil,F.stock.seed_wheat===need];
    f.op=JSON.parse(JSON.stringify(f.op));
    const ok=await farmWorkField(f,'seed');
    return JSON.stringify([before,after,ok,passes===strips,hitches,parks,f.soil,F.stock.seed_wheat]);
  `),[['supply',0,0],['time','harrowed',true],true,true,1,2,'seeded',0]);
});

test('grain return retries unhitching then parking without unloading twice',async()=>{
  assert.deepEqual(await scenario(`
    F.site={...FARM_SITE_CANDIDATES[0]};F.buildings.bins={stage:'done'};
    const v={id:'t',name:FARM_MACHINES.tractor.ask};state.vehicles=[v];
    F.owned.cart=true;F.cartLoad={wheat:{t:3,m:12}};F.cartT=3;F.cartCarrier=v.id;
    F.hitch={vid:v.id,impl:'cart'};
    let parks=0,drops=0,trips=0;
    farmDrive=async()=>{trips++;return true};
    farmUnhitch=async()=>{if(++drops===1)return false;F.hitch=null};
    farmPark=async()=>++parks>1;
    const a=await farmCartToDryer(), first=[a,parks,F.bins.wheat.t,!!F.hitch];
    const b=await farmUnloadCombine({}, {}, true), c=await farmUnloadCombine({}, {}, true);
    return JSON.stringify([first,b,c,parks,drops,trips,F.bins.wheat.t,F.cartT,waits.length]);
  `),[[false,0,3,true],false,true,2,2,1,3,0,2]);
});

test('mixed farm requests missing hay seed and all short planting inputs before starting', async()=>{
  assert.deepEqual(await scenario(`
    const f={x0:0,x1:160,z0:0,z1:16,plan:'potato',name:'Bed',id:'bed'};
    const asked=[]; farm2SendList=(key,title,icon,q,lines)=>asked.push(lines.map(l=>l.key));
    F.stock.seed_hay=0.99*FARM_CROPS.hay.seed*farmFieldHa(f);
    F.stock.seed_potato=0.99*FARM_CROPS.potato.seed*farmFieldHa(f);
    const hay=await farm2SowHay(f), bed=await farm2Plant(f);
    return JSON.stringify([hay.type,bed.type,asked]);
  `),['supply','supply',[['seed_hay'],['seed_potato','driptape','compost']]]);
});

test('rain between seed passes pauses the drill and clearing resumes only unfinished strips',async()=>{
  assert.deepEqual(await scenario(`
    F.site={...FARM_SITE_CANDIDATES[0]}; farmMakeFields();
    const f=F.fields[0], v={id:'t',name:FARM_MACHINES.tractor.ask};
    state.vehicles=[v]; F.owned.drill=true; f.crop='wheat'; f.soil='harrowed';
    const need=farmOpUses(f,'seed')[0][1], strips=farmStrips(f,'seed');
    F.stock.seed_wheat=need;
    let passes=0, storm=true;
    ensureCalendar().startDayOfYear=0; farmDayNow=()=>120; isRaining=()=>storm && passes>0;
    farmHitch=farmFuelUp=farmUnhitch=farmPark=async()=>true;
    farmDrive=async(v,p)=>{state.riding=v.id;state.botPos={...p};return true};
    farmRefreshFieldLook=()=>{};farmBurnLitres=()=>passes++;fuelLeft=()=>90;
    const wait=await farmWorkField(f,'seed');
    const paused=[wait.type,passes,f.soil,F.stock.seed_wheat===need,!!farmImplState.working];
    storm=false;
    const ok=await farmWorkField(f,'seed');
    return JSON.stringify([paused,ok,passes===strips,f.soil,F.stock.seed_wheat]);
  `),[['weather',1,'harrowed',true,false],true,true,'seeded',0]);
});

test('the agenda keeps a weather hold through continuing rain and releases it on clearing',async()=>{
  assert.deepEqual(await scenario(`
    F.site={...FARM_SITE_CANDIDATES[0]}; farmMakeFields();
    ensureCalendar().startDayOfYear=0; farmDayNow=()=>120;
    F.fields.forEach(f=>{f.planned='wheat';f.soil='harrowed'});
    F.stock.seed_wheat=10000; F.owned.drill=true;
    const v={id:'t',name:FARM_MACHINES.tractor.ask,fuel:100};state.vehicles=[v];
    const rule=knowHowRule(v.name); if(rule)state.knowHow[rule.key]={at:Date.now()};
    let rain=true; isRaining=()=>rain;
    const t=agendaAdd({kind:'farmseason',step:FARM_SEASON_STEPS.findIndex(s=>s[0]==='seed'),
      waitingFor:{type:'weather',label:'rain',until:Date.now()-1},quiet:true});
    agendaTick();
    const wet=[t.status,!!agendaNextTask()];
    rain=false; agendaTick();
    return JSON.stringify([wet,t.status,agendaNextTask()===t]);
  `),[['waiting',false],'open',true]);
});

test('mixed planting checkpoints re-enter the chore list after save and load', async()=>{
  assert.deepEqual(await scenario(`
    const db=new Map();
    Object.assign(localStorage,{getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v),removeItem:k=>db.delete(k)});
    keloStore.setItem(FRESH_WORLD_KEY,'1');
    const plot=(id,use,crop,key,soil)=>({id,name:id,use,crop,plan:crop,planned:crop,soil,
      x0:0,x1:160,z0:0,z1:16,op:{key,n:4,done:[1]},g:0,m:0.5,w:0});
    X.hayId='north';
    X.plots=[plot('north','hay','hay','seed','harrowed'),plot('bed','vegetable','carrot','plant','harrowed')];
    savePersistentBrainStateNow(); state.farm=farmDefaultState(); loadPersistentBrainState();
    const [hay,bed]=farm2State().plots;
    let day=120, frozen=false;
    isRaining=()=>false;
    farmDayInfo=()=>({doy:day,frozen});
    const has=key=>farm2Chores().some(c=>c.key===key);
    const seed=has('sowhay');
    hay.op.key='disc'; hay.soil='stubble'; hay.crop=null;
    const disc=has('sowhay');
    hay.op.key='mow';
    const unrelated=has('sowhay');
    day=FARM_CROPS.carrot.window[0]+1;
    const plant=has('plant:bed');
    frozen=true;
    const ice=has('plant:bed');
    frozen=false; day=1;
    return JSON.stringify([seed,disc,unrelated,plant,ice,has('plant:bed'),hay.op.done,bed.op.done]);
  `),[true,true,false,true,false,false,[1],[1]]);
});

for (const [crop,op,chore] of [['hay','seed','sowhay'],['carrot','plant','plant:bed']]) {
  test(crop+' resumes after one strip through the game save and chore scheduler',async()=>{
    assert.deepEqual(await scenario(`
      const db=new Map();
      Object.assign(localStorage,{getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v),removeItem:k=>db.delete(k)});
      keloStore.setItem(FRESH_WORLD_KEY,'1');
      F.site={...FARM_SITE_CANDIDATES[0]}; farmMakeFields();
      const f=F.fields.shift(), crop='${crop}', op='${op}', key='${chore}';
      Object.assign(f,{id:'bed',use:crop==='hay'?'hay':'vegetable',plan:crop,planned:crop,crop:null,soil:'harrowed'});
      X.plots=[f]; if(crop==='hay') X.hayId=f.id;
      state.vehicles=[{id:'t',name:FARM_MACHINES.tractor.ask}]; F.owned[FARM_OPS[op].impl]=true;
      const inputs=farmOpUses({...f,crop},op);
      for(const [k,a] of inputs) F.stock[k]=a;
      farmDayInfo=()=>({doy:crop==='hay'?120:FARM_CROPS.carrot.window[0]+1,frozen:false});
      isRaining=()=>false;
      farmHitch=farmFuelUp=farmUnhitch=farmPark=async()=>true;
      farmDrive=async(v,p)=>{state.riding=v.id;state.botPos={...p};return true};
      farmRefreshFieldLook=farm2Refresh3D=()=>{};fuelLeft=()=>90;
      let passes=0;
      farmBurnLitres=()=>{if(++passes===1){savePersistentBrainStateNow();throw Error('restart')}};
      const pick=()=>farm2Chores().find(c=>c.key===key);
      try {await pick().run()} catch(e){if(e.message!=='restart') throw e}
      state.farm=farmDefaultState(); loadPersistentBrainState();
      const saved=farm2State().plots[0], n=saved.op.n;
      const before=[saved.op.done[0],inputs.every(([k,a])=>farmStock(k)===a)];
      const ok=await pick().run();
      return JSON.stringify([before,ok,passes===n,saved.soil,saved.crop,inputs.every(([k])=>farmStock(k)===0),!!pick()]);
    `),[[1,true],true,true,'seeded',crop,true,false]);
  });
}

test('mixed year picks a runnable chore in rain and resumes planting when clear',async()=>{
  assert.deepEqual(await scenario(`
    let rain=true;
    farm2Simulate=()=>{}; isRaining=()=>rain;
    farmDayInfo=()=>({season:'Spring',doy:115,frozen:false});
    X.hayId='north';
    X.plots=[{id:'north',name:'North',use:'hay',soil:'harrowed',crop:'hay',op:{key:'seed',n:3,done:[1]}}];
    const events=[];
    farm2YearOrder=async()=>{events.push('order');X.seedYear=worldNow().year;return true};
    farm2SowHay=async f=>{events.push(rain?'wet':'dry');return true};
    const t=farm2StartYear();
    await farm2RunYear(t);
    await farm2RunYear(t);
    const wet=[...events,t.status];
    rain=false; agendaTick();
    const ready=t.status;
    await farm2RunYear(t);
    return JSON.stringify([wet,ready,events]);
  `),[['order','waiting'],'open',['order','dry']]);
});

test('mixed field chores respect wet and frozen conditions and release a previous weather hold',async()=>{
  assert.deepEqual(await scenario(`
    let rain=true, frozen=false;
    farm2Simulate=()=>{}; isRaining=()=>rain;
    farmDayInfo=()=>({season:'Spring',doy:FARM_CROPS.carrot.window[0]+1,frozen});
    X.seedYear=worldNow().year;
    X.hayId='north';
    const hay={id:'north',name:'North',use:'hay',soil:'seeded',crop:'hay',g:1};
    X.plots=[hay,{id:'bed',name:'Bed',use:'vegetable',soil:'harrowed',crop:'carrot',plan:'carrot',op:{key:'plant',n:3,done:[1]}}];
    const keys=()=>farm2Chores().map(c=>c.key);
    const wet=keys();
    hay.swath={stage:'windrow',m:10};
    const wetBale=keys();
    rain=false; frozen=true;
    const ice=keys();
    frozen=false; hay.swath=null; hay.g=0;
    const t=farm2StartYear();
    X.failKey='plant:bed'; X.failAt=Date.now(); X.failWait={type:'weather',label:'rain'};
    agendaWait(t.id,X.failWait); agendaTick();
    return JSON.stringify([wet,wetBale,ice,keys(),t.status]);
  `),[[],[],[],['plant:bed'],'open']);
});

test('grain balances preserve kilogram deliveries, drying shrink and later withdrawals',async()=>{
  assert.deepEqual(await scenario(`
    F.stock.propane=500;
    farmStoreGrain('wheat',1,18);
    farmStoreGrain('wheat',0.004,24);
    const dry=farmDry('wheat',1,18);
    const wet=F.wet.wheat;
    farmStoreGrain('wheat',0.006,12);
    const taken=farmTakeGrain('wheat',0.002);
    return JSON.stringify([wet?.t,Math.round(wet?.m),Math.round((F.bins.wheat.t+taken-dry)*1e6)]);
  `),[0.004,24,6000]);
});

test('a wider tractor and an attached drill both block a turn clear for a narrow tractor',async()=>{
  assert.deepEqual(await scenario(`
    F.site={...FARM_SITE_CANDIDATES[0]};
    const v={id:'t'}, me={v,turnR:5,len:8,half:1.8};
    state.riding=v.id; state.botPos={x:510,z:-100}; state.botRotY=-Math.PI/2;
    drvOffGridGrade=()=>false; drvOtherVehicles=()=>[]; worldObstacles=[];
    const run=()=>!!farmTurnPath(me,{x:510,z:-104},1);
    worldObstacles.push({x:508.5,z:-109.5,r:0.6});
    const narrow=run(); me.half=4; const wide=run(); me.half=1.8;
    worldObstacles.length=0;
    const pose=farmTurnPath(me,{x:510,z:-104},1).find(p=>Math.abs(p.h)<0.001);
    worldObstacles.push({x:pose.x,z:pose.z-13.44,r:0.6});
    const bare=run();
    F.hitch={vid:v.id,impl:'drill'};
    const missing=run();
    vehicleMeshes.t={rotation:{y:0},userData:{hitch:{getWorldPosition:()=>new THREE.Vector3(-3.68,0,0)}}};
    farmImplMeshes.drill={rotation:{y:1},position:{x:0,z:0},updateMatrixWorld(){}};
    THREE={Vector3:THREE.Vector3,Box3:class {setFromObject(){return {min:{x:-9.76,z:-7.28},max:{x:0,z:7.28}}}}};
    const blocked=run();worldObstacles.length=0;
    const clear=run();
    // The outer rear corner at the midpoint of the first steering segment.
    const [a,b]=farmTurnPath(me,{x:510,z:-104},1),h=(a.h+b.h)/2;
    const x=(a.x+b.x)/2-13.44*Math.sin(h)+7.28*Math.cos(h);
    const z=(a.z+b.z)/2-13.44*Math.cos(h)-7.28*Math.sin(h);
    worldObstacles=[{x,z,r:0.08}];const post=run();
    worldObstacles=[{x,z,hw:0.04,hd:0.08,rot:0.8}];const fence=run();
    worldObstacles=[];drvOtherVehicles=()=>[{x,z,hl:0.08,hw:0.04,a:1}];
    return JSON.stringify([narrow,wide,bare,blocked,clear,farmImplMeshes.drill.rotation.y,missing,post,fence,run()]);
  `),[true,false,true,false,true,1,false,false,false,false]);
});

test('combine and cart checkpoints survive separate reloads without overwriting mill work',async()=>{
  assert.deepEqual(await scenario(`
    const db=new Map();
    Object.assign(localStorage,{getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v),removeItem:k=>db.delete(k)});
    keloStore.setItem(FRESH_WORLD_KEY,'1');
    F.site={...FARM_SITE_CANDIDATES[0]};farmMakeFields();
    F.fields[0].crop='wheat'; F.fields[0].grainM=12;
    F.combineT=4;F.buildings.bins={stage:'done'};
    F.work={key:'mill',ms:4500000,done:60000};
    const truck={id:'truck',name:FARM_MACHINES.truck.ask};
    state.vehicles=[truck];
    farmMachineOf=k=>k==='truck'?truck:null;
    farmDrive=farmFuelUp=farmPark=async()=>true;
    farmBuildingRect=()=>({x:1,z:2,hd:3});
    let elapsed=0, interrupt=30000;
    farmPause=async ms=>{if(elapsed===interrupt)throw Error('reload');elapsed+=ms};
    const move=()=>farmUnloadCombine({id:'c'},farmState().fields[0],true);
    const reload=async()=>{
      try{await move()}catch(e){if(e.message!=='reload')throw e}
      savePersistentBrainStateNow();state.farm=farmDefaultState();loadPersistentBrainState();
      const a=farmState();
      return [a.combineT,a.cartT||0,a.bins.wheat?.t||0,a.work?.key];
    };
    const first=await reload();interrupt=90000;
    const second=await reload();interrupt=-1;
    const ok=await move();await move();
    const a=farmState();
    return JSON.stringify([first,second,ok,elapsed,a.combineT,a.cartT,a.bins.wheat.t,a.work?.done]);
  `),[[4,0,0,'mill'],[0,4,0,'mill'],true,130000,0,0,4,60000]);
});

test('competing farm agendas switch to supplies in rain and return to the fields after clearing',async()=>{
  assert.deepEqual(await scenario(`
    F.site={...FARM_SITE_CANDIDATES[0]};farmMakeFields();
    ensureCalendar().startDayOfYear=0;farmDayNow=()=>115;
    farm2Simulate=farmSimulate=()=>{};
    const v={id:'t',name:FARM_MACHINES.tractor.ask,fuel:100};
    state.vehicles=[v];F.owned.drill=true;
    const rule=knowHowRule(v.name);if(rule)state.knowHow[rule.key]={at:Date.now()};
    F.fields.forEach(f=>{f.planned='wheat';f.soil='harrowed'});
    F.stock.seed_wheat=10000;
    X.plots=[{...F.fields.pop(),id:'bed',use:'vegetable',crop:null,plan:'carrot'}];
    let rain=true;isRaining=()=>rain;
    farmDrive=async(v,p)=>{state.riding=v.id;state.botPos={...p};return true};
    farmGo=farmHitch=farmFuelUp=farmUnhitch=farmPark=async()=>true;
    farmRefreshFieldLook=farmBurnLitres=()=>{};fuelLeft=()=>90;
    const grain=farmStartSeason();
    grain.step=FARM_SEASON_STEPS.findIndex(s=>s[0]==='seed');
    const mixed=farm2StartYear();
    const seeded=()=>F.fields.filter(f=>f.soil==='seeded').length;
    const ticks=async n=>{
      for(let i=0;i<n;i++){
        agendaTick();
        if(!agendaLifeTick())continue;
        for(let j=0;j<4000&&agendaWorking;j++)await Promise.resolve();
        if(agendaWorking)throw Error('stalled agenda');
      }
    };
    await ticks(40);
    const wet=[grain.waitingFor?.type,X.lastChore?.key,seeded()];
    rain=false;
    grain.waitingFor.until=Date.now()-1;
    await ticks(40);
    return JSON.stringify([wet,seeded(),grain.waitingFor?.type,X.lastChore?.key,mixed.waitingFor?.type]);
  `),[['weather','seedorder',0],2,'plant','plant:bed','supply']);
});

test('legacy unload time survives starting a mill job before the cart returns',async()=>{
  assert.deepEqual(await scenario(`
    F.work={key:'unload',ms:90000,done:60000};
    await farmTimedWork(F,'mill',60000);
    await farmTimedWork(F,'unload',90000);
    return JSON.stringify([waits,!!F.work,!!F.cartTransfer.work]);
  `),[[30000,30000,30000],false,false]);
});

test('a field too short for a safe turn does not leave farm privileges active',async()=>{
  assert.deepEqual(await scenario(`
    F.site={...FARM_SITE_CANDIDATES[0]};farmMakeFields();
    const f=F.fields[0];f.x0=F.site.maxX-5;f.x1=F.site.maxX-2;
    state.vehicles=[{id:'t',name:FARM_MACHINES.tractor.ask}];F.owned.plough=true;
    farmHitch=farmFuelUp=async()=>true;
    const r=await farmWorkField(f,'plough');
    return JSON.stringify([r.label,farmJobActive,f.op.done.length]);
  `),['room to turn at the field edge',false,0]);
});

test('two blocked planting jobs yield to the seed order and do not count as completed chores',async()=>{
  assert.deepEqual(await scenario(`
    farm2Simulate=farm2SendList=farm2Log=()=>{};
    farmDayInfo=()=>({season:'Spring',doy:115,frozen:false});isRaining=()=>false;
    const plot={x0:0,x1:160,z0:0,z1:16,soil:'harrowed'};
    X.hayId='north';X.plots=[
      {...plot,id:'north',name:'North',use:'hay',crop:'hay',op:{key:'seed',n:3,done:[1]}},
      {...plot,id:'bed',name:'Bed',use:'vegetable',crop:null,plan:'carrot'}
    ];
    const t=farm2StartYear(), seen=[];
    for(let i=0;i<3;i++){await farm2RunYear(t);seen.push(X.lastChore?.key)}
    await farm2RunYear(t);agendaTick();
    return JSON.stringify([seen,t.data.chores,t.status,X.seedYear===worldNow().year]);
  `),[['sowhay','plant:bed','seedorder'],1,'waiting',true]);
});

test('an interrupted mill batch retains its size when the cart adds wheat',async()=>{
  assert.deepEqual(await scenario(`
    F.owned.mill=true;F.buildings.workshop={stage:'done'};F.bins.wheat={t:0.1,m:12};
    F.work={key:'mill',ms:4500000,done:60000};
    farmStoreGrain('wheat',4,12);
    farmGo=async()=>true;farmBuildingRect=()=>({x:1,z:2});farmListOnWebsite=()=>{};
    await farmMillThrough();
    return JSON.stringify([F.bins.wheat.t,waits.reduce((a,b)=>a+b,60000),!!F.work,millRuns]);
  `),[4,210000,false,[4440000]]);
});

test('saved bagging cannot be replaced by a larger batch or consume missing sacks',async()=>{
  assert.deepEqual(await scenario(`
    F.buildings.workshop={stage:'done'};F.looseFlour=80;F.stock.sacks=1;
    F.work={key:'bagFlour',ms:90000,done:30000};
    farmGo=async()=>true;farmBuildingRect=()=>({x:1,z:2});farmListOnWebsite=()=>{};
    const wait=await farmSellAndMill();
    const before=[wait?.type,F.looseFlour,F.work?.done];
    F.stock.sacks=6;await farmSellAndMill();
    return JSON.stringify([before,F.looseFlour,F.stock.sacks,waits.reduce((a,b)=>a+b,0)]);
  `),[['supply',80,30000],50,3,60000]);
});

test('a delivered truck retries parking without repeating the sale or receipt',async()=>{
  assert.deepEqual(await scenario(`
    const truck={id:'truck'}; F.deliveries=[{crop:'wheat',t:5}];
    farmMachineOf=()=>truck;farmSite=()=>true;farmFuelUp=async()=>true;
    farmBuildingRect=()=>({x:0,z:0,hd:1});farmLanePoints=()=>[[0,0]];
    let moves=0,parks=0;farmPark=async()=>++parks===2;farmDrive=async()=>{moves++;return true};
    const haul=()=>farmHaulSale('wheat',5,F.deliveries[0]);
    const first=await haul(), before=[first,F.deliveries.length,F.truckT,diary.length];
    F.deliveries=JSON.parse(JSON.stringify(F.deliveries));
    const retry=await haul();
    return JSON.stringify([before,retry,F.deliveries.length,parks,moves,diary.length]);
  `),[[false,1,0,1],true,0,2,2,1]);
});

test('an older mill save can use its exact fractional balance after drying',async()=>{
  assert.deepEqual(await scenario(`
    F.owned.mill=true;F.buildings.workshop={stage:'done'};F.stock.propane=100;
    farmStoreGrain('wheat',0.105,18);farmDry('wheat',0.105,18);
    const ms=farmProcessMs('mill',F.bins.wheat.t);
    F.work={key:'mill',ms,done:60000};
    farmGo=async()=>true;farmBuildingRect=()=>({x:1,z:2});farmListOnWebsite=()=>{};
    const r=await farmMillThrough();
    return JSON.stringify([r?.type,F.bins.wheat.t,Math.abs(millRuns[0]+60000-ms)<1000]);
  `),[null,0,true]);
});

test('the stand and orders cannot sell wheat already in the mill batch',async()=>{
  assert.deepEqual(await scenario(`
    F.owned.mill=true;F.buildings.workshop={stage:'done'};F.bins.wheat={t:0.1,m:12};
    F.stand={open:true,day:119,sales:0};farmDayNow=()=>120;
    farmDayInfo=()=>({season:'Summer',doy:120});windHash=()=>0.4;
    farmGo=async()=>true;farmBuildingRect=()=>({x:1,z:2});farmListOnWebsite=()=>{};
    let available;
    farmPause=async()=>{if(available===undefined){
      available=vorderReqHave({type:'farm_grain',crop:'wheat'});farmStandTick();
    }};
    const result=await farmMillThrough();
    return JSON.stringify([available,F.stand.sales,result?.type,F.bins.wheat.t,!!F.work]);
  `),[0,0,null,0,false]);
});

test('a partially sold legacy batch finishes only the wheat still present',async()=>{
  assert.deepEqual(await scenario(`
    F.owned.mill=true;F.buildings.workshop={stage:'done'};F.bins.wheat={t:0.08,m:12};
    F.work={key:'mill',ms:4500000,done:30000};
    farmGo=async()=>true;farmBuildingRect=()=>({x:1,z:2});farmListOnWebsite=()=>{};
    await farmMillThrough();
    return JSON.stringify([F.bins.wheat.t,waits.reduce((a,b)=>a+b,30000),!!F.work,millRuns]);
  `),[0,180000,false,[3570000]]);
});
