'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {loadBundle} = require('./bundle-sandbox');

test('jump shortcut leaves the menu alone and still works in the world', () => {
  const {ctx,run} = loadBundle();
  let keydown, jumps = 0;
  ctx.addEventListener = (name, fn) => { if (name === 'keydown') keydown = fn; };
  ctx.fcamJumpToKelo = () => jumps++;
  ctx.document.querySelector = () => null;
  run('fcamBindHud()');
  const event = {code:'KeyJ', target:{tagName:'BUTTON'}, stopPropagation(){}};
  ctx.document.body.classList.contains = name => name === 'menu-open';
  keydown(event);
  assert.equal(jumps, 0);
  ctx.document.body.classList.contains = () => false;
  keydown(event);
  assert.equal(jumps, 1);
});

function mailRun() {
  const {ctx,run} = loadBundle();
  const opened = [];
  Object.assign(ctx, {
    renderAllUI(){}, showToast(){}, savePersistentBrainState(){},
    setCarriedObject: undefined, onCompanionParcelArrival: undefined,
    putAwayItems: undefined, arrivalRadius: () => 0.16,
    waitForArrival: async () => {}, openParcel: async p => opened.push(p.note)
  });
  run(`state.mailbox = []; state.isBusy = state.isBuilding = state.isPracticing = state.isCollectingMail = false;
    state.botPos = {x:100,z:100};
    for(let i=0;i<4;i++) postMail({kind:'message',note:String(i)})`);
  return {ctx,run,opened};
}

test('timed out mail trip keeps parcels until Kelo reaches the office', async () => {
  const {run,opened} = mailRun();
  assert.equal(await run('pickUpMail()'), false);
  assert.equal(run('state.mailbox.length'), 4);
  assert.equal(run('state.isCollectingMail'), false);
  assert.deepEqual(opened, []);
  run('state.botPos = {...TOWN_LOCATIONS.post_office}');
  assert.equal(await run('pickUpMail()'), true);
  assert.deepEqual(opened, ['0','1','2','3']);   // (all of it, once: three a trip left the box full)
  assert.equal(run('state.mailbox.length'), 0);
});

test('an autonomous tick collects waiting mail only once on arrival', async () => {
  const {ctx,run,opened} = mailRun();
  let pending;
  Object.assign(ctx, {agendaMailWaiting: () => true, canTryKey: () => true,
    hasQueuedFreeJob: () => false, tryKey: (key, fn) => { assert.equal(key,'mail'); pending = fn(); }});
  run('state.botPos = {...TOWN_LOCATIONS.post_office}; runAutonomousLifeTick(); runAutonomousLifeTick()');
  assert.equal(await pending,true);
  assert.deepEqual(opened,['0','1','2','3']);
  assert.equal(run('state.mailbox.length'),0);
});

test('selling surplus credits only the units taken and protects reserves', () => {
  const {run} = loadBundle();
  run("state.quarry = {stock:{gravel:23},earnings:0}; walletWatch()");
  const before = run('walletBalance()');
  const sale = run("tradeCounterSell('stone:gravel', 10)");
  assert.equal(sale.got,3);
  assert.equal(run('state.quarry.stock.gravel'),20);
  assert.ok(sale.cash > 0);
  assert.equal(run('walletBalance()'),before + sale.cash);
  assert.equal(run("tradeCounterSell('stone:gravel', 1).ok"),false);
  assert.equal(run("walletSpend(walletBalance()+1,'test')"),false);
  assert.equal(run('walletBalance()'),before + sale.cash);
});

test('skin unlock checks the receipt and blocks duplicate purchases',async () => {
  const {ctx,run} = loadBundle();
  Object.assign(ctx,{showToast(){},savePersistentBrainState(){},renderKeloSkinsPanel(){}});
  const id = run("Object.keys(KELO_SKIN_BY_ID).find(id=>!keloOwnsSkin(id))");
  assert.ok(id);
  ctx.testId = id;
  run("skinPayment = {name:'test',purchase:async()=>({ok:true})}");
  assert.equal((await run('buySkin(testId)')).ok,false);
  assert.equal(run('keloOwnsSkin(testId)'),false);
  run('skinPayment = mockPayment; KELO_DEV_UNLOCK = true');
  const count = run('state.skins.purchases.length');
  const [first, second] = await run('Promise.all([buySkin(testId),buySkin(testId)])');
  assert.equal(first.receipt.mock,true);
  assert.equal(second.reason,'busy');
  assert.equal((await run('buySkin(testId)')).already,true);
  assert.equal(run('state.skins.purchases.length'),count+1);
});

test('a requested tool enters inventory once through the agenda and Post Office', async () => {
  const {ctx,run} = loadBundle();
  // Keep routing, opening, inventory and gift history real. Skip rendering and AI.
  Object.assign(ctx, {
    renderAllUI(){}, showToast(){}, savePersistentBrainState(){},
    setCarriedObject: undefined, onCompanionParcelArrival: undefined,
    putAwayItems: undefined, lookUpItemUse: undefined, lookUpItemModel: undefined,
    decideNextAction: async () => {}, maybeStartHobbyFromItem: undefined
  });
  run(`state.mailbox = []; state.unstoredItems = []; state.toolInventory = [];
    state.isBusy = state.isPracticing = state.isBuilding = state.isSleeping = false;
    state.botPos = {...TOWN_LOCATIONS.post_office};
    state.agenda = {tasks:[{id:'work',status:'waiting',waitingFor:{items:['caliper']}}]};
    postMail({kind:'request',category:'tool',name:'Dial caliper',from:'Test visitor'})`);
  assert.equal(run('agendaMailWaiting()'),true);
  let pending;
  const pickUp = ctx.pickUpMail;
  ctx.pickUpMail = label => { pending = pickUp(label); return pending; };
  run('runAutonomousLifeTick()');
  assert.equal(await pending,true);
  assert.equal(run('agendaMailWaiting()'),false);
  assert.equal(run('state.toolInventory.filter(t=>t==="Dial caliper").length'),1);
  assert.equal(run('state.giftLog[0].name'),'Dial caliper');
  assert.equal(await run('pickUpMail()'),false);
});

test('physical order waits for arrival, consumes two bags and pays once', async () => {
  const {ctx,run} = loadBundle();
  Object.assign(ctx, {showToast(){}, renderAllUI(){}, savePersistentBrainState(){},
    travelTo: async () => {}, waitForArrival: async () => {}});
  run(`state.isBusy = state.isSleeping = state.isBuilding = false;
    state.botPos = {x:100,z:100};
    farmState().flour = 20;
    walletWatch();
    vorderEnsureState().open = [{id:'bags',kind:'farmgoods',title:'Flour',payout:14,
      reqs:[{type:'farm_flour',need:2}]}]`);
  const before = run('walletBalance()');
  assert.equal(await run("vorderDeliverAndFulfil('bags')"),false);
  assert.equal(run('farmState().flour'),20);
  assert.equal(run('walletBalance()'),before);
  run('state.botPos = {...TOWN_LOCATIONS.post_office}');
  assert.equal(await run("vorderDeliverAndFulfil('bags')"),true);
  assert.equal(await run("vorderDeliverAndFulfil('bags')"),false);
  assert.equal(run('farmState().flour'),0);
  assert.equal(run('walletBalance()'),before+14);
});

test('a daily surprise settles into the shared wallet once', () => {
  const {run} = loadBundle();
  const balance = run('walletBalance()');
  run(`const testBond = {surpriseReady:true};
    const testGame = keloSideGameState();
    keloPolishApi.claimDailySurprise(testBond,testGame,0);
    keloSideGameSettle(testGame,'Daily surprise')`);
  assert.equal(run('walletBalance()'),balance+30);
  assert.equal(run('keloPolishApi.claimDailySurprise(testBond,testGame,0)'),null);
  assert.equal(run('walletBalance()'),balance+30);
});

test('voice chat appends to the current draft, updates Talk and recovers from denial', () => {
  const {ctx,run} = loadBundle();
  const mic = new EventTarget();
  const input = new EventTarget();
  input.value = 'My draft';
  input.maxLength = 30;
  let changed = 0, opened;
  input.addEventListener('input', () => changed++);
  input.focus = () => {};
  const host = ctx.document.createElement('div');
  ctx.document.getElementById = id => ({nextGenHost:host, btnNgMic:mic, chatInput:input})[id] || null;
  ctx.openKeloMenu = tab => { opened = tab; };
  ctx.Event = Event;
  ctx.showToast = () => {};
  let result = 'new words';
  ctx.SpeechRecognition = class {
    start() {
      if (!result) throw new Error('permission denied');
      this.onresult({results:[[{transcript:result}]]});
      this.onend?.();
    }
  };
  // Bind the actual panel against the controls created above.
  run(require('node:fs').readFileSync(require.resolve('../js/nextgen-ui.js'), 'utf8'));
  mic.dispatchEvent(new Event('click'));
  assert.equal(input.value,'My draft new words');
  assert.equal(changed,1);
  assert.equal(opened,'talk');
  result = 'x'.repeat(31);
  mic.dispatchEvent(new Event('click'));
  assert.equal(input.value,'My draft new words');
  result = '';
  mic.dispatchEvent(new Event('click'));
  assert.equal(mic.disabled,false);
});
