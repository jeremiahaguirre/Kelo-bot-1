'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {loadBundle}=require('./bundle-sandbox');

async function sale(body){
  const {run}=loadBundle();
  return JSON.parse(await run(`(async()=>{
    const F=farmState(),Q=quarryState(),shop=ensureShop(),V=vorderEnsureState();
    showToast=savePersistentBrainState=renderAllUI=walletWatch=vorderRenderSoon=farmLog=()=>{};
    farmBusy='test';state.isBusy=state.isBuilding=state.isSleeping=false;
    const list=(data)=>{const l={id:'one',price:30,name:'Test',kind:data.quarry?'quarry':'farmgoods',...data};shop.listings.unshift(l);return l};
    const order=()=>V.open.push({id:'order',title:'Bakery',kind:'farmgoods',payout:20,reqs:[{type:'farm_flour',need:1}]});
    ${body}
  })()`));
}

for(const [name,setup,data] of [
  ['grain','F.bins.wheat={t:0.5}',{farm:{bulk:true,crop:'wheat',t:2}}],
  ['feed reserve','F.bins.wheat={t:2.3};farm2GrainReserveT=()=>1',{farm:{bulk:true,crop:'wheat',t:2}}],
  ['produce','farm2StoreAdd("eggs",1)',{farm:{produce:'eggs',units:6}}],
  ['flour','F.flour=10',{farm:{flour:true,kg:20}}],
  ['stone','Q.stock.gravel=205',{quarry:{material:'gravel',t:20}}]
]){
  test('short '+name+' cannot be listed, retained or paid out',async()=>{
    assert.deepEqual(await sale(`
      ${setup};const l=list(${JSON.stringify(data)}),def=SHOP_KINDS[l.kind];
      const snapshot=()=>JSON.stringify([F.flour,F.bins,F.earnings,F.deliveries,farm2StoreUnits('eggs'),Q.stock,Q.earnings,shop.sold]);
      const valid=def.isValid(l),keep=def.keepAlive(l),before=snapshot();
      markListingSold(l.id);
      return JSON.stringify([valid,keep,snapshot()===before]);
    `),[false,false,true]);
  });
}
for(const first of ['order','shop','blocked']){
  test('one bag, two buyers, first '+first,async()=>{
    assert.deepEqual(await sale(`
      F.flour=10;order();list({farm:{flour:true,kg:10}});
      state.botPos={x:100,z:100};arrivalRadius=()=>0;
      // (on foot, the goods in his arms: js/orders.js)
      waitForArrival=async()=>{if('${first}'==='shop')markListingSold('one');if('${first}'!=='blocked')state.botPos={...state.targetPos}};
      const delivered=await vorderDeliverAndFulfil('order');
      if('${first}'!=='blocked'){markListingSold('one');markListingSold('one')}
      return JSON.stringify([delivered,F.flour,F.earnings,shop.sold.length,V.completed.length,V.open.length]);
    `),first==='order'?[true,0,20,0,1,0]:first==='shop'?[false,0,30,1,0,1]:[false,10,0,0,0,1]);
  });
}

test('a complete grain sale queues exactly one load and leaves the feed reserve',async()=>{
  assert.deepEqual(await sale(`
    F.bins.wheat={t:3};farm2GrainReserveT=()=>1;
    list({farm:{bulk:true,crop:'wheat',t:2}});
    markListingSold('one');markListingSold('one');
    return JSON.stringify([F.earnings,F.bins.wheat.t,F.deliveries,shop.sold.length]);
  `),[30,1,[{crop:'wheat',t:2}],1]);
});

test('a digital grain order must also leave grain for feed',async()=>{
  assert.deepEqual(await sale(`
    F.bins.wheat={t:2.5};farm2GrainReserveT=()=>1;
    return JSON.stringify(vorderReqHave({type:'farm_grain',crop:'wheat'}));
  `),1.5);
});

for(const mode of ['redirect','sold during photo','ready']){
  test('listing at NetNode checks travel and stock, '+mode,async()=>{
    assert.deepEqual(await sale(`
      F.flour=10;state.isPracticing=false;state.botPos={x:99,z:99};
      interiorKeyForTarget=()=>null;arrivalRadius=()=>0;
      waitForArrival=async()=>{if('${mode}'==='redirect')state.targetPos={...state.botPos};else state.botPos={...state.targetPos}};
      setTimeout=fn=>fn();
      shopPicture=async()=>{if('${mode}'==='sold during photo')F.flour=0;return ''};
      const c={kind:'farmgoods',ref:'farm-flour',name:'Flour',price:30,farm:{flour:true,kg:10}};
      const ok=await listForSale(c,30,'test');
      return JSON.stringify([ok,shop.listings.length,state.isBusy,state.isBrowsing]);
    `),mode==='ready'?[true,1,false,false]:[false,0,false,false]);
  });
}

test('pruning unavailable stock hides the listing in older published shop copies',async()=>{
  assert.deepEqual(await sale(`
    F.flour=0;list({farm:{flour:true,kg:10}});
    return JSON.stringify([pruneShop(),shop.listings.length,shop.removed,pruneShop()]);
  `),[true,0,['one'],false]);
});

test('two lines in the same order cannot both claim the last flour bag',async()=>{
  assert.deepEqual(await sale(`
    F.flour=10;order();V.open[0].reqs.push({type:'farm_flour',need:1});
    const first=vorderCanFulfil(V.open[0]);
    F.flour=20;const second=vorderCanFulfil(V.open[0]);
    return JSON.stringify([first,second]);
  `),[false,true]);
});

test('a full produce case pays once and leaves the unsold units',async()=>{
  assert.deepEqual(await sale(`
    farm2StoreAdd('eggs',7);list({farm:{produce:'eggs',units:6}});
    markListingSold('one');markListingSold('one');
    return JSON.stringify([farm2StoreUnits('eggs'),F.earnings,shop.sold.length]);
  `),[1,30,1]);
});
