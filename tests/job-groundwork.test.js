'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

async function runJob(body, fail = 0) {
  const { run } = loadBundle();
  return JSON.parse(await run(`(async()=>{
    let walks=0, elapsed=0;
    const fail=${fail};
    showToast=renderAllUI=holdJobTool=setCarriedObject=savePersistentBrainState=sayAndLog=()=>{};
    setTimeout=(fn,ms)=>{elapsed+=ms;fn()};
    arrivalRadius=()=>0.16;
    waitForArrival=async()=>{
      walks++;
      if(fail===-1||walks===fail){state.targetPos={...state.botPos};return}
      state.botPos={...state.targetPos};
    };
    state.botPos={x:100,z:100};
    groundworkReady=readyToOperate=()=>true;
    offLimits=()=>false;
    fetchFromStorehouse=hillTerrainRefresh=removeEditMesh=renderEdit=wikiSummary=()=>{};
    state.isBusy=state.isBuilding=state.isPracticing=state.isBrowsing=state.isSleeping=false;
    state.worldEdits=[{type:'road',id:'x',surface:'gravel',x:1,z:1,toX:7,toZ:1}];
    state.belongings.unshift(...['A shovel','A load of gravel','A packet of tree seeds',HOT_MIX_ITEM,'An axe'].map(name=>({name,category:'material'})));
    ${body}
  })()`));
}

for(const action of ['buildRoad(1,1,7,1)','paveRoad("x")','plantSeeds(1,1)','raiseHill(1,1)','raiseHill(1,1,"","",true)','undoEdit("x")','researchJob("road")','researchMachine("woodlathe")','walkTo({x:1,z:1})','pcWalkTo({x:1,z:1,face:0},"garden")']){
  test('redirected travel stops '+action,async()=>{
    assert.deepEqual(await runJob(`
      const before=JSON.stringify([state.worldEdits,state.belongings,state.supplies]);
      const ok=await ${action};
      return JSON.stringify([ok,walks>0,before===JSON.stringify([state.worldEdits,state.belongings,state.supplies]),state.isPracticing,state.isBusy]);
    `,-1),[false,true,true,false,false]);
  });
}
for(const pave of [true,false]){
  const call=pave?'paveRoad("x")':'buildRoad(1,1,len+1,1)';
  for(const leg of Array.from({length:pave?15:20},(_,i)=>i+1))test(call+' stops at leg '+leg,async()=>{
    assert.deepEqual(await runJob(`
      const len=6, seen=new Set();
      renderEdit=e=>seen.add(e.id);removeEditMesh=id=>seen.delete(id);
      const ok=await ${call};
      return JSON.stringify([ok,walks,state.worldEdits.length,state.worldEdits[0].surface,seen.size,copiesOwned(HOT_MIX_ITEM),copiesOwned('A load of gravel')]);
    `,leg),[false,leg,1,'gravel',0,1,1]);
  });
  // (road.lay.per, 2 game minutes a metre for all four stages together, the hot mix half of it: it was four times that, BUG-696)
  test(call+' scales with length and consumes one load',async()=>{
    for(const len of [6,18]){
      assert.deepEqual(await runJob(`
        const len=${len};state.worldEdits[0].toX=len+1;
        const ok=await ${call};
        return JSON.stringify([ok,elapsed/30000,state.worldEdits.length,copiesOwned(HOT_MIX_ITEM),copiesOwned('A load of gravel')]);
      `),[true,(pave?0.5:1)*2*len/1.6,pave?1:2,pave?0:1,pave?1:0]);
    }
  });
}
test('an interrupted asphalt delivery cannot spend more fuel than is available',async()=>{
  assert.deepEqual(await runJob(`
    state.belongings=state.belongings.filter(b=>b.name!==HOT_MIX_ITEM);
    const truck={};plantFree=plantReadyForService=()=>true;
    findVehicle=()=>truck;plantSay=plantLog=plantShowWear=plantRefresh3D=gainSkill=requestPlantMaterials=()=>{};
    const a=plantStateOf('asphalt');Object.assign(a.stock,{coarse:20,fine:20,bitumen:5,fuel:50});
    setBitumenTankTemp(100);plantBringTruck=async()=>false;
    // (a cold tank heats by itself: he sets it going and comes back, and it is billed once, BUG-572)
    const heat=[await runAsphaltPlant(),Math.round(elapsed/30000),await runAsphaltPlant(),a.work.heaterFuel,Math.round(bitumenHeatLeftMs()/1000)<=150];
    a.heating.readyAt=Date.now()-1;
    const first=await runAsphaltPlant();
    delete a.heating;setBitumenTankTemp(100);plantBringTruck=async()=>true;
    const retry=await runAsphaltPlant(),before=[retry,a.batches,a.stock.fuel];
    a.stock.fuel+=15;const cold=await runAsphaltPlant();a.heating.readyAt=Date.now()-1;elapsed=0;
    const done=await runAsphaltPlant();
    return JSON.stringify([heat,first,before,cold,done,a.batches,a.stock.fuel,elapsed/30000,a.lastTicket.fuel]);
  `),[['bitumen-heating',1,'bitumen-heating',15,true],'truck-out-of-reach',['needs-materials',0,50],'bitumen-heating',true,1,0,1,'65 L diesel']);
});
for(const fail of [0,1])test('runway lights use actual arrival, blocked '+fail,async()=>{
  assert.deepEqual(await runJob(`
    rwGearOwned=()=>null;rwSay=rwRender=rwUsedFor=()=>{};rwNeeds=()=>({edgelight:100});rwShare=()=>1;
    let used=0;rwUse=()=>used++;
    const result=await RW_STEP_RUN.lights({title:'Runway',data:{editId:'x',runway:true,sec:0,width:10}});
    return JSON.stringify([result,used,!!state.worldEdits[0].litTo]);
  `,fail),fail?['unreachable',0,false]:[true,1,true]);
});

for(const [action,minutes] of [['raiseHill(1,1)',30],['plantSeeds(1,1)',3],['undoEdit("x")',12],['researchJob("road")',5],['researchMachine("woodlathe")',5]]){
  test(action+' separates work time from travel',async()=>{
    assert.deepEqual(await runJob(`
      gainSkill=machineReady=()=>{};interiorKeyForTarget=()=>null;
      setTimeout=(fn,ms)=>{if(ms!==1500){elapsed+=ms;fn()}};
      const ok=await ${action};
      return JSON.stringify([ok,elapsed/30000,handWorkActive,state.isPracticing,state.isBusy]);
    `),[true,minutes,0,false,false]);
  });
}
test('leaving during planting does not consume seeds or leave a lock',async()=>{
  assert.deepEqual(await runJob(`
    setTimeout=fn=>{state.botPos.x+=10;fn()};
    const ok=await plantSeeds(1,1);
    return JSON.stringify([ok,state.worldEdits.length,supplyOf('A packet of tree seeds').cur,handWorkActive]);
  `),[false,1,4,0]);
});
test('a blocked tree approach never starts swinging the axe',async()=>{
  assert.deepEqual(await runJob(`
    nearestTree=()=>({x:2,z:2});chopWorkFor=()=>{throw Error('started chopping')};
    return JSON.stringify([await chopTree(2,2),state.worldEdits.length,state.isPracticing]);
  `,-1),[false,1,false]);
});
test('failed watering can refill prevents planting and releases the can',async()=>{
  assert.deepEqual(await runJob(`
    pcHoldCan=()=>{pcHeld={obj:{parent:null}}};pcState().can=0;
    state.belongings.unshift({name:'A watering can',category:'tool'});
    return JSON.stringify([await plantSeeds(1,1),state.worldEdits.length,pcHeld,pcState().can]);
  `,2),[false,1,null,0]);
});
