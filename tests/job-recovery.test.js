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

test('blocked second leg of layer mash leaves the inputs in stock',async()=>{
  assert.deepEqual(await scenario(`
    X.flock.n=10; X.feeder=0; F.stock={premix:100,oyster:100}; F.bins.corn={t:1};
    let visits=0; farmGo=async()=>++visits===1;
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
    try {await farmSellAndMill()} catch(e){if(e.message!=='interrupted')throw e}
    savePersistentBrainStateNow(); state.farm=farmDefaultState(); loadPersistentBrainState();
    const after=farmState(), before=[after.bins.wheat.t,after.work.done];
    farmPause=async ms=>waits.push(ms);
    await farmSellAndMill();
    return JSON.stringify([before,after.bins.wheat.t,!!after.work,waits.reduce((a,b)=>a+b,0),diary.length]);
  `),[[0.1,60000],0,false,4500000,1]);
});

test('foundation retries reuse the forms and skip finished sections',async()=>{
  assert.deepEqual(await scenario(`
    let n=0; farmGo=async()=>++n===1;
    holdJobTool=renderConcretePour=setCarriedObject=gainSkill=()=>{};
    farmPourRects=()=>[{x:1,z:1,w:2,d:2}];state.concretePours=[];
    const b=farmBuildingState('shed');b.stage='foundation';
    const first=await farmPourFoundation('shed'), id=state.concretePours[0].id,step=b.pourStep;
    farmGo=async()=>{n++;return true};
    await farmPourFoundation('shed');
    return JSON.stringify([first.type,step,n,state.concretePours.length,id===b.pourId,b.stage]);
  `),['time',1,13,1,true,'curing']);
});

test('road headwalls wait for the mixer and then take fifteen game minutes',async()=>{
  assert.deepEqual(await scenario(`
    const t={data:{ditched:true}},e={};let used=0;
    rwEdit=()=>e;rwNeeds=()=>({});rwSay=rwRender=()=>{};hasItem=()=>true;findVehicle=()=>({});
    rwAlong=()=>({x:0,z:0});rwDrive=async()=>false;useReadyMixFor=()=>used++;
    setTimeout=(fn,ms)=>{waits.push(ms);fn()};
    const denied=await RW_STEP_RUN.drain(t),before=[used,!!e.headwalls];
    rwDrive=async()=>true;const ok=await RW_STEP_RUN.drain(t);
    return JSON.stringify([denied,before,ok,used,e.headwalls,waits]);
  `),['unreachable',[0,false],true,1,true,[450000]]);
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
    farmGo=async()=>true;driveVehicle=async()=>++drives!==3;
    truckTip=async()=>tips++;
    renderVehicles3D=quarryRefresh=quarryNote=()=>{};
    quarrySupplyPlants=quarrySell=()=>0;
    setTimeout=(fn,ms)=>{waits.push(ms);fn()};
    const first=await quarryShift(),before=[tr.load,consumed,tips,Q.shifts];
    Q.shiftWork=JSON.parse(JSON.stringify(Q.shiftWork));
    const ok=await quarryShift();
    return JSON.stringify([first,before,ok,consumed,tips,Q.shifts,tr.load,!!Q.shiftWork]);
  `),['broken',[3,1,0,0],true,1,1,1,0,false]);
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
