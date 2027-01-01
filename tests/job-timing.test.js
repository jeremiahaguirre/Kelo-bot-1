'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

test('wood and brake turning each take five game minutes, independently of unattended builds', () => {
  const { run } = loadBundle();
  for (const [key, title] of [['woodturning', 'Turning the bowl with the gouge'], ['garage', 'Turning the brake rotors true']]) {
    assert.equal(run(`wsCycleFor("${key}", null, "${title}").hours * wsWorldHourMs()`), 150000);
  }
  assert.equal(run('WS_CYCLES.fdm.hours'), 3);
  assert.equal(run('wsCycleLeft({durMs:2700000,doneMs:120000})'), 2580000);
});

test('the garage\'s long steps take what the table of job times says: a tire change ten game minutes, not forty-five', () => {
  const { run } = loadBundle();
  assert.equal(Math.round(run(`wsCycleFor("garage", null, "Demounting the old tire, new one on").hours * 60`)), run(`JOB_TIMES['garage.tyre.swap']`));
  for (const [t, min] of [['Calipers cleaned, new pads in', 15], ['MIG welding the cracked frame', 15], ['Terminals cleaned, new battery in', 10]]) assert.equal(Math.round(run(`wsCycleFor("garage", null, "${t}").hours * 60`)), min, t);
});

test('asked for the engine, the oil or the battery of a bicycle he says it has none; its tires he does', () => {
  const { run } = loadBundle();
  run(`state.vehicles = [{ id: 'b', name: 'A mountain bike', kind: 'bike', x: 0, z: 0 }]`);
  for (const s of ['engine', 'oil', 'battery']) { assert.equal(run(`WORKSHOP_MACHINES.garage.plan({ vehicle: state.vehicles[0], service: '${s}' })`), null, s); assert.match(run('state.speechBubble'), /no engine/); }
  assert.ok(run(`WORKSHOP_MACHINES.garage.plan({ vehicle: state.vehicles[0], service: 'tires' }).stops.length === 3`));
});

test('all field operations use actual strip counts, lengths and implement speeds', () => {
  const { run } = loadBundle();
  const a = run(`(() => {
    const f = {x0:0,x1:118*FARM_U,z0:0,z1:66*FARM_U};
    return Object.fromEntries(Object.keys(FARM_OPS).map(key => [key, farmPassMs(f,key) * farmStrips(f,key)]));
  })()`);
  assert.equal(Math.round(a.plough), 900000);
  assert.ok(a.spray < a.seed && a.seed < a.harvest && a.harvest < a.plough);
  assert.ok(Object.values(a).every(x => Number.isFinite(x) && x > 0));
  assert.ok(run('farmPassMs({x0:0,x1:100}, "plough") < farmPassMs({x0:0,x1:150}, "plough")'));
});

for (const failure of ['approach', 'stalled', 'redirect', 'ok']) {
  test('strip credit on a resumed harvest: ' + failure, async () => {
    const { run, ctx } = loadBundle();
    ctx.failure = failure;
    const r = JSON.parse(await run(`(async () => {
      ensureCalendar().startDayOfYear=0; farmDayNow=()=>120; isRaining=()=>false;
      const f = {name:'Test',crop:'wheat',x0:0,x1:188.8,z0:0,z1:24,op:{key:'harvest',n:2,done:[1]}};
      const F = farmState(); F.owned.header=true; F.headerOn=true;
      const v={name:'Combine harvester',kind:'combine',id:'c'};
      let moves=0, credits=0, burns=0, finished=false;
      farmFuelUp=async()=>true; farmMachineOf=()=>v; farmSay=()=>{};
      farmDrive=async (_,p)=>{ moves++; state.botPos={...p}; state.riding=v.id;
        if (moves===2 && failure==='redirect') state.botPos.x+=10;
        return moves!==(failure==='approach'?1:failure==='stalled'?2:0); };
      farmStripDone=()=>credits++; farmBurnLitres=()=>burns++; fuelLeft=()=>90;
      farmUnloadCombine=farmPark=async()=>true; farmFieldOpDone=()=>{finished=true};
      farmImplParkSpot=()=>({x:0,z:0}); farmRenderImplements=()=>{};
      const ok=await farmWorkField(f,'harvest');
      return JSON.stringify([ok===true,credits,burns,finished,f.op.done, farmJobActive, farmImplState.working]);
    })()`));
    assert.deepEqual(r, failure==='ok' ? [true,1,1,true,[1,1],false,null] : [false,0,0,false,[1],false,null]);
  });
}

test('clock conversion, equipment capacity and different assembly operations', () => {
  const {run}=loadBundle();
  assert.equal(run('jobMinutesMs(1)'),30000);
  assert.equal(run('farmProcessMs("dryer",13)'),1800000);
  assert.equal(run('farmProcessMs("mill",0.04)'),1800000);
  assert.ok(run('assemblyWorkMs("weld",1)>assemblyWorkMs("inspect",1)'));
  assert.ok(run('assemblyWorkMs("bolt",12)>assemblyWorkMs("bolt",1)'));
});

test('flat ploughing uses about 30 game minutes of straight passes with real acceleration and braking', () => {
  const {run}=loadBundle();
  const minutes=run(`(() => {
    const f={x0:0,x1:118*FARM_U,z0:0,z1:66*FARM_U};
    const v={id:'t',name:FARM_MACHINES.tractor.ask,kind:'farmtractor'};
    state.vehicles=[v]; state.riding=v.id; state.ridingMode='land';
    // Isolate one flat pass, excluding steering, obstacles, snow and turns.
    nextPathDirection=()=>[1,0]; keloPathAim=()=>null; vehicleTerrainFactor=snowWalkFactor=()=>1;
    walkGoalFor=x=>x; arrivalRadius=()=>0.16; drvStep=()=>null; pushOutOfObstacles=()=>{};
    const speed=vehicleTypeFor(v.name).speed;
    state.ridingSpeed=speed*farmPassSpeed(f,farmPassMs(f,'plough'),speed);
    state.botPos={x:0,z:0}; state.targetPos={x:f.x1,z:0}; state.botRotY=Math.PI/2;
    let i=0;
    while(state.botPos.x<state.targetPos.x-0.7 && i<6000) {
      keloSim.step++; i++; keloLocomote(state.targetPos.x-state.botPos.x,1/60,i/60);
    }
    return i/60*farmStrips(f,'plough')*1000/jobMinutesMs(1);
  })()`);
  assert.ok(Math.abs(minutes-30)<0.5,String(minutes));
});

test('a long stationary job keeps its lock, and a stale flag is still recoverable',async()=>{
  const {run}=loadBundle();
  const held=await run(`(async()=>{
    let tick;
    clearTimeout=()=>{}; setTimeout=fn=>{tick=fn;return 1;}; runAutonomousLifeTick=()=>{};
    state.isWalking=false; state.isSleeping=false; state.unopenedNotesQueue=[];
    const results=[];
    for(const setOwner of [v=>farmBusy=v,v=>plantBusy=v,v=>quarryBusy=v,v=>digWorkActive=v,v=>assemblyJobRunning=v,v=>paintSessionRunning=v,()=>{}]){
      state.isPracticing=true; setOwner(true); _busyStuckSince=Date.now()-60000;
      scheduleNextOrganicImpulse(); await tick(); results.push(state.isPracticing); setOwner(false);
    }
    return results;
  })()`);
  assert.deepEqual([...held],[true,true,true,true,true,true,false]);
});

test('milk and eggs produced during processing stay available for the next batch', async () => {
  const {run}=loadBundle();
  const r=await run(`(async()=>{
    const x=farm2State(), waits=[];
    x.tankL=60; x.flock.nestEggs=24; x.flock.dead=0;
    farmGo=async()=>true; farm2Spot=()=>({x:0,z:0});
    farmStock=()=>100; farm2Done=()=>true; farmDayNow=()=>1;
    farmUse=farm2StoreAdd=farmLog=farmSay=holdJobTool=setCarriedObject=()=>{};
    farmPause=async ms=>{waits.push(ms);if(waits.length===1)x.tankL+=3;else x.flock.nestEggs++;};
    farm2InHands=()=>({}); farm2ShowEggs=()=>true; realModelsPending=()=>null; farm2EggSpot=()=>({x:0,z:0}); farm2StandAt=async()=>true; farm2GatherEggs=async(flat,eggs,ms)=>farmPause(ms);   // (no models drawn here: only the time)
    await farm2BottleMilk(); await farm2CollectEggs();
    return [x.tankL,x.flock.nestEggs,...waits];
  })()`);
  assert.deepEqual([...r],[3,2,960000,60000,90000]);
});

test('plant and quarry work use the game clock while travel stays separate',async()=>{
  const {run}=loadBundle();
  const r=await run(`(async()=>{
    const waits=[];
    setTimeout=(fn,ms)=>{waits.push(ms);fn();};
    renderAllUI=()=>{}; farmGo=async()=>false;
    const denied=await quarryWorkAt({x:0,z:0},jobMinutesMs(8),'measuring','Surveying');
    farmGo=async()=>true;
    const ok=await quarryWorkAt({x:0,z:0},jobMinutesMs(8),'measuring','Surveying');
    await plantWait(jobMinutesMs(1));
    return [denied,ok,...waits];
  })()`);
  assert.deepEqual([...r],[false,true,240000,30000]);
});

test('garage services time each work phase independently from bay travel',async()=>{
  const {run}=loadBundle();
  const r=await run(`(async()=>{
    const minutes=[];
    wnBuilt.hall={userData:{parts:null}}; vehicleMeshes.t={};
    wnBoard=()=>true;buildGarageHall3D=wnPark=wnShowInsides=machineSkill=useWorkshopSupply=maintTransportPose=()=>{};
    parkBody=()=>null; boardingSpot=()=>({x:1,z:1});
    driveVehicle=wnDriveAlong=wnWalk=async()=>true;
    wnStep=async(title,ms)=>minutes.push(ms/30000);
    const v={id:'t',kind:'truck',name:'Dump truck',x:1,z:1};
    const bay={x:1,front:{x:1,z:1},label:'Test',kind:'floor'};
    for(const service of ['battery','tires','engine']) await garageHallVisit(v,service,bay);
    return minutes;
  })()`);
  assert.deepEqual([...r],[2,2,1,4,12,4,25,60,30]);
});

test('a failed painting trip cannot start work at the wrong easel',async()=>{
  const {run}=loadBundle();
  const result=await run(`(async()=>{
    paintReady=()=>true;paintOwnedFor=()=>[];paintSceneSpec=()=>({});
    choosePaintSpot=()=>({x:100,z:100,face:0});state.botPos={x:1,z:1};
    waitForArrival=async()=>false;
    removePaintPalette=removePaintEasel=setCarriedObject=clearKeloReach=renderAllUI=()=>{};
    placePaintEasel=()=>{throw Error('placed an unreachable easel')};
    return [await paintPicture('oil','stilllife'),paintSessionRunning,state.isPracticing];
  })()`);
  assert.deepEqual([...result],[false,false,false]);
});

test('each easel medium has a game-clock budget independent of travel',()=>{
  const {run}=loadBundle();
  assert.deepEqual([...run('Object.keys(PAINT_MEDIA).map(k=>paintWorkMs(k)/jobMinutesMs(1))')],
    [60,45,30,30,20,15,15]);
  assert.ok(Math.max(...run('Object.values(PAINT_WORK_MIN)'))<=run("jobMinutes('paint.canvas')"));
});

test('each registered workshop plan dispatches a timed main operation, including all garage services',async()=>{
  const {run}=loadBundle();
  const missing=await run(`(async()=>{
    // Follow the actual stop titles through wsCycleFor without running animations or consuming stock.
    const model=new Proxy(function(){},{
      get(_,key){
        if(key==='then')return undefined;
        if(key===Symbol.iterator)return function*(){};
        if(key===Symbol.toPrimitive)return ()=>1;
        return model;
      },
      apply(){return model},
      construct(){return model}
    });
    THREE=new Proxy({},{get:()=>model});   // (some garage steps measure a part's box)
    // (timers fire at once on a clock that moves with them: a plan that waits a while for a model goes on)
    let clock=0;performance.now=()=>clock;setTimeout=(f,ms)=>{clock+=Number(ms)||16;Promise.resolve().then(f);return 1;};
    wnBuilt.hall=model; indoorTrip.pos={x:0,y:0,z:0};   // (runGarageHallVisit builds the hall before any stop)
    keloGroup=model; workshopModel=()=>model; showToast=()=>{}; renderAllUI=()=>{}; glassToolsGlb=()=>null; glassParkTools=()=>{}; glassParkPose=()=>model;
    elStockPiece=()=>model; elWalkTo=async()=>{}; wshHands=()=>()=>{}; wshHolding=()=>false;   // (the laser: its sheet and his hands)
    glassRig=()=>({hands(){},update(){},on:()=>true,drop(){},hold:()=>({}),find:()=>null,items:[],body:{u:model},v:model}); glassPieceMesh=()=>model; glassPieceShow=glassPieceOn=()=>{};
    liftTo=northJibClampCasting=hallHoistGo=hallHoistBoom=async()=>true;
    oilBegin=async v=>(oilJob={v,done:{},S:{mode:'lift4',litres:6,up:0,plug:{x:0,y:2,z:0},stand:{x:0,z:0.6}},plug:model,stream:model}); oilKit=model; oilMark=()=>{};   // (the oil change: his hands and the pan, not its times)
    oilBringPan=oilToStand=oilWithTool=oilHandsThere=garageTurnTo=wsAnimate=async()=>true; oilReach=async()=>()=>{}; maintService=()=>({}); nitrileOn=async()=>true;
    woodMountBlank=woodTurnedRound=async()=>{}; woodLatheGouge=()=>null;   // (his hands on the lathe, no model here)
    mmSetTower=mmSphere=wsPartOn=useWorkshopSupply=()=>model;
    const ctx={model,site:{group:model},walk:async()=>{},reach(){},say(){},work(){},idle(){},face(){},world:()=>model,wait:async()=>{},animate:async()=>{}};
    const failures=[], reached=Symbol('timed');
    for(const [key,def] of Object.entries(WORKSHOP_MACHINES)){
      if(!def.plan)continue;
      for(const service of key==='garage'?Object.keys(GARAGE_SERVICES):[null]){
        const job=service?{service,vehicle:{name:'Pickup truck',id:'v',kind:'truck'}}:{};
        wnTrip.vehicle=job.vehicle||null;
        const plan=def.plan(job);
        try{
          for(const stop of plan.stops){
            ctx.def=WORKSHOP_MACHINES[stop.key]||{at:{x:0,z:0}};   // (js/garagehall.js hallContext)
            machineStep=async(_,title)=>{
              const cycle=wsCycleFor(key,stop.key,title);
              if(cycle && cycle.hours>0 && wsCycleFor(key,null,title))throw reached;
            };
            if(await stop.act(ctx)===false)break;
          }
          failures.push(service||key);
        }catch(e){if(e!==reached)throw Error((service||key)+': '+e.message)}
      }
    }
    return failures;
  })()`);
  assert.deepEqual([...missing],[]);
});
