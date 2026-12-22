'use strict';
// The chat and farm part of the bug audit of 2026-12-21 (BUG-38 part A, 47, 50, 51, 54, 62)
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { createGameContext, runInCtx } = require('./harness');

// js/conversation.js alone, with the game's own activities as recorders
function chat(extra = {}) {
  const did = [];
  const rec = name => (...a) => { did.push([name, ...a]); return true; };
  const c = {
    console, did, setTimeout, state: { mailbox: [{ id: 1 }], unlockedFeatures: {}, vehicles: [], vocabulary: {}, webHistory: [], chatLog: [], hobbies: [], likes: [], concepts: [], knownNeeds: {}, shapeLibrary: [], botPos: { x: 0, z: 0 } },
    laTripPhase: () => 'home', laUnlocked: () => true, laTripStart: rec('laTripStart'), renderAllUI() {}, savePersistentBrainState() {},
    keloExploreToDiscover: rec('explore'), TOWN_LOCATIONS: {}, ownedItemNames: () => [], currentPlaceLabel: () => 'here', pickUpMail: rec('mail'), tendShop: rec('shop'), workshopOnMyOwn: rec('workshop'), farm2StartGoal: rec('farm'), putAwayItems: rec('tidy'),
    worldNow: () => ({ season: 'Summer', isNight: false }), lakeFrozen: () => false,
    featureOn: k => Boolean(c.state.unlockedFeatures[k]), enableWishFeature: (k, o) => { did.push(['on', k, o.quiet]); c.state.unlockedFeatures[k] = {}; return true; },
    goFishing: rec('fish'), goSwimming: rec('swim'), playSomeMusic: rec('music'), playFetch: rec('fetch'), dropPetTreat: rec('treat'), petName: () => 'Biscuit',
    ownedItemFor: () => 'A good book', useItemFor: rec('use'), addItemRequest: rec('ask'), awaitingFor: () => false,
    waterPlants: rec('water'), pcSyncAll() {}, pcWaterThreshold: () => 0.3, pcTargets: () => [{ kind: 'bed', rec: { m: 0.1, g: 0.5 } }, { kind: 'bed', rec: { m: 0.9, g: 0.5 } }],
    refuelWith: rec('refuel'), requestFuel: rec('askfuel'), fuelNeededBy: () => 'diesel', fuelLeft: v => v.fuel, fuelCanFor: () => 'A can of diesel',
    printerName: () => 'A 3D printer', printerState: () => ({ setUp: true }), totalFilament: () => 500, printOnMyOwn: rec('printOwn'),
    printIdeaFor: w => ({ what: 'A 3D-printed ' + w.replace(/^(an?|the) /, '') }), printSomething: (idea, why) => { did.push(['print', idea.what, why]); return 'running'; },
    ...extra
  };
  c.window = c;
  vm.createContext(c);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', 'conversation.js'), 'utf8'), c);
  return c;
}
const ask = async (c, m) => { c.did.length = 0; const r = c.parseChatActionRequest(m); assert.ok(r, m); const res = await r.run(); return { r, res, did: JSON.parse(JSON.stringify(c.did)) }; };

test('BUG-38: asks for what he already does himself start it', async () => {
  const c = chat();
  const want = [
    ['go fishing', 'fish'], ['can you catch some fish?', 'fish'], ['go swimming', 'swim'], ['go for a swim', 'swim'], ['play music', 'music'], ['play a song', 'music'],
    ['read a book', 'use'], ['water the plants', 'water'], ['please water the flowers', 'water']
  ];
  for (const [m, fn] of want) assert.equal((await ask(c, m)).did.pop()[0], fn, m);
  // the pastimes are switched on for good the first time, quietly (he is not sent twice)
  const fresh = chat();
  assert.deepEqual((await ask(fresh, 'go swimming')).did, [['on', 'swimming', true], ['swim', 'Asked in Chat']]);
  assert.deepEqual((await ask(fresh, 'go swimming')).did, [['swim', 'Asked in Chat']]);
  // only the dry bed is watered
  assert.equal((await ask(c, 'water the plants')).did[0][1].length, 1);
});

test('BUG-38: his pet: fetch and a treat, or an honest no without one', async () => {
  const c = chat();
  for (const m of ['play fetch', 'feed the dog']) { const x = await ask(c, m); assert.match(x.r.reply, /don't have a pet/); assert.equal(x.did.length, 0); }
  c.state.unlockedFeatures.pet = { name: 'Biscuit' };
  assert.equal((await ask(c, 'play fetch with the dog')).did[0][0], 'fetch');
  assert.equal((await ask(c, 'feed your dog')).did[0][0], 'treat');
  assert.equal((await ask(c, 'throw the ball for the dog')).did[0][0], 'fetch');
});

test('BUG-38: filling a tank uses his can, asks for fuel, or says why not', async () => {
  const c = chat();
  assert.match((await ask(c, 'fill the truck')).r.reply, /don't have a truck/);
  c.state.vehicles = [{ name: 'A dump truck', fuel: 20 }];
  assert.deepEqual((await ask(c, 'fill up the truck')).did, [['refuel', 'A can of diesel', 'Asked in Chat']]);
  c.fuelCanFor = () => null;
  assert.equal((await ask(c, 'refuel the dump truck')).did[0][0], 'askfuel');
  c.state.vehicles[0].fuel = 100;
  assert.equal((await ask(c, 'fill the truck')).res, 'the tank is full');
});

test('BUG-38: he does not swim or fish through ice, swim in the dark, or water frozen ground', async () => {
  const c = chat({ lakeFrozen: () => true, worldNow: () => ({ season: 'Winter', isNight: false }) });
  for (const m of ['go fishing', 'go swimming', 'water the plants']) { const x = await ask(c, m); assert.equal(typeof x.res, 'string', m); assert.equal(x.did.length, 0, m); }
  assert.equal((await ask(chat({ worldNow: () => ({ season: 'Summer', isNight: true }) }), 'go swimming')).did.length, 0);
  const noBook = chat({ ownedItemFor: () => null });
  assert.equal((await ask(noBook, 'read a book')).did[0][0], 'ask');
});

test('BUG-50: friendly remarks start nothing, the same words as asks still do', () => {
  const c = chat();
  for (const m of ['Look, I love my garden', 'take care, your garden is lovely', 'get well soon, I miss your letters', 'check out this workshop video', 'Look at my garden!', 'Look! The farm is so green',
    'make yourself at home in the workshop', 'please take care, the farm needs you', 'fish is my favourite food', 'read my letters', 'play it safe on the farm']) {
    assert.equal(c.parseChatActionRequest(m), null, m);
  }
  for (const m of ['look around', 'check the mail', 'get your letters, please', 'take a look around', 'work in the garden', 'go to the workshop, the lathe is free', 'Kelo, tend your shop', 'clean up, the place is a mess']) {
    assert.ok(c.parseChatActionRequest(m), m);
  }
});

test('BUG-51: "print me a whistle" prints a whistle, and a running print counts as done', async () => {
  const c = chat();
  assert.deepEqual((await ask(c, 'Print me a whistle')).did, [['print', 'A 3D-printed whistle', 'Asked in Chat']]);
  assert.deepEqual((await ask(c, 'could you 3d print a gear for me?')).did, [['print', 'A 3D-printed gear', 'Asked in Chat']]);
  assert.match(c.parseChatActionRequest('print me a whistle').reply, /whistle/);
  assert.equal((await ask(c, 'print something')).did[0][0], 'printOwn');
  c.totalFilament = () => 0;
  assert.equal((await ask(c, 'print me a whistle')).did[0][0], 'printOwn', 'no filament: he asks for some first');
  c.totalFilament = () => 500;
  let ready = false;
  c.printerState = () => ({ setUp: ready }); c.printOnMyOwn = async () => { c.did.push(['setup']); ready = true; return true; };
  assert.deepEqual((await ask(c, 'print me a whistle')).did, [['setup'], ['print', 'A 3D-printed whistle', 'Asked in Chat']], 'set up first, then the whistle');
  const chips = [];
  c.talkAddAction = l => l; c.talkSetStatus = (x, st) => chips.push(st); c.keloIsFree = () => true;
  c.talkRunTrackedAction('Printing', () => 'running', 'v');
  await new Promise(r => setTimeout(r, 10));
  assert.equal(chips.pop(), 'done');
});

test('BUG-54: a question during a mail run is looked up from where he is; the run goes on', async () => {
  const c = chat({ setTimeout: f => setImmediate(f), currentPlaceLabel: () => 'the path', TOWN_LOCATIONS: { cyber: { x: 5, z: 5 } }, waitForArrival: async () => true, lookUpAnywhere: async () => null, keloIsFree: () => false });
  Object.assign(c.state, { isCollectingMail: true, targetPos: { x: 99, z: 9 } });
  const found = await c.walkToNetNodeAndLookUp(['quasar'], 'v');
  assert.equal(found.where, 'the path');
  assert.deepEqual([c.state.targetPos.x, c.state.targetPos.z], [99, 9], 'still on his way to the post office');
  c.state.isCollectingMail = false; c.keloIsFree = () => true;
  assert.equal((await c.walkToNetNodeAndLookUp(['quasar'], 'v')).where, 'NetNode Cyber Cafe');
});

test('BUG-62: asked in LA, he does it in LA, and is never sent back there from home', async () => {
  const c = chat({ laTripPhase: () => 'la', laLifeNow: { did: [] }, setTimeout: f => setTimeout(f, 1) });
  vm.runInContext(`var laWorld = { places: { bank: { name: 'the bank' } } }; var laPlaceInText = t => (/bank/.test(t) ? 'bank' : null); var laErrand = id => { did.push(['errand', id]); return Promise.resolve(true); };`, c);
  const a = c.parseChatActionRequest('go audition');
  assert.equal(a.now, true, 'not held until he is home');
  const p = a.run();
  assert.equal(c._laWantActivity, 'studio:act');
  c._laWantActivity = null; c.laLifeNow.did.unshift('studio:act');   // (his day picks it up)
  assert.equal(await p, true);
  assert.deepEqual((await ask(c, 'go to the bank in LA')).did, [['errand', 'bank']]);
  const h = await ask(c, 'go to Hollywood');
  assert.equal(h.r.now, true); assert.equal(h.did.length, 0, 'no new trip');
  c.laTripPhase = () => 'riding-back';
  const back = await ask(c, 'go to hollywood');
  assert.match(back.r.reply, /on my way home/); assert.equal(back.did.length, 0);
  // a job at home: he says it waits
  c.laTripPhase = () => 'la'; c.sayToVisitor = t => c.did.push(['say', t]); c.doWhenFree = () => {}; c.keloIsFree = () => false;
  c.did.length = 0;
  await c.respondToVisitor('v', 'check the mail');
  assert.match(c.did[0][1], /LA trip.*back home/);
  c.laTripPhase = () => 'home';
  assert.equal((await ask(c, 'go to hollywood')).did[0][0], 'laTripStart');
});

function farm() {
  const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/worldclock.js', 'js/seasons.js', 'js/agenda.js', 'js/farmdata.js', 'js/farm.js', 'js/farmlife.js']);
  runInCtx(ctx, `var _testDay = 100;
    function farmDayNow() { return _testDay; }
    function farmDayInfo(d) { return { day: d, doy: ((Math.floor(d) % 365) + 365) % 365, season: 'Winter', frozen: false, heat: 0.8, rainH: 0 }; }
    function worldNow() { return { year: 1, day: _testDay, season: 'Winter', hour: 12, isNight: false }; }
    function farmRefreshFieldLook() {} function farm2Refresh3D() {} function savePersistentBrainState() {} function renderAllUI() {}
    state.farm = farmDefaultState(); state.farm.mixed = farm2Default(); state.farm.mixed.startedAt = 1;
    { const X = farm2State(); X.herd = Array.from({ length: 6 }, () => farm2NewAnimal('beef')); X.flock.n = 30; X.herdOut = false; X.bunk = 0; X.feeder = 0; X.lastDay = 100; }`);
  return ctx;
}
test('BUG-47: away for 28 farm days with a full shed: the animals are fed from it and live', () => {
  const ctx = farm();
  runInCtx(ctx, `farm2State().hay.round = 60; farmState().bins.corn = { t: 20 }; farmState().bins.wheat = { t: 10 }; farmState().stock.premix = 200; farmState().stock.oyster = 200; farmState().stock.mineral = 200;`);
  const books = () => JSON.parse(runInCtx(ctx, `JSON.stringify({ hay: farm2HayKg(), corn: farmState().bins.corn.t, bunk: farm2State().bunk })`));
  const a = books();
  runInCtx(ctx, '_testDay = 128; farm2Simulate()');
  const s = JSON.parse(runInCtx(ctx, 'JSON.stringify({ herd: farm2State().herd.filter(a => !a.dead).length, thin: farm2State().herd.some(a => a.hungry), hens: farm2State().flock.n })'));
  assert.deepEqual(s, { herd: 6, thin: false, hens: 30 });
  const b = books();
  assert.ok(a.hay - b.hay > 6 * 28 * 3, `the hay came off his stack: ${a.hay} -> ${b.hay} kg`);
  assert.ok(b.corn < a.corn && b.hay >= 0 && b.bunk >= 0);
});
test('BUG-47: with no feed they still starve, and with him there nothing is fed for him', () => {
  const ctx = farm();
  runInCtx(ctx, `for (const k of ['hay_bought', 'layerfeed']) farmState().stock[k] = 0; farm2State().hay = { round: 0, square: 0, q: 0.8 }; _testDay = 200; farm2Simulate()`);
  assert.equal(runInCtx(ctx, 'farm2State().herd.length'), 0);
  const here = farm();
  runInCtx(here, 'farm2State().hay.round = 60; _testDay = 101; farm2Simulate()');
  assert.equal(runInCtx(here, 'farm2HayKg()'), 60 * 450);
});

test('BUG-38: the chores are really started from the chat, and a refusal is not reported as done', async () => {
  for (const [m, fn] of [['mow the lawn', 'mowTheLawn'], ['clean the solar panels', 'cleanTheSolarPanels'], ['wash the solar panel', 'cleanTheSolarPanels'], ['clear the snow', 'clearTheSnow'], ['could you plow the snow?', 'clearTheSnow'], ['read a book', 'readABook']]) {
    let n = 0;
    const yes = await ask(chat({ [fn]: async l => { n++; assert.equal(l, 'Asked in Chat'); return { ok: true, reason: '' }; } }), m);
    assert.equal(n, 1, m); assert.equal(yes.res, true, m);
    const busy = chat({ [fn]: async () => ({ ok: false, reason: 'busy' }) });
    assert.equal((await ask(busy, m)).res, 'busy', m); assert.match(busy.state.speechBubble, /has to wait/, m);
    const way = chat({ [fn]: async () => ({ ok: false, reason: 'way blocked' }) });
    await ask(way, m); assert.match(way.state.speechBubble, /way blocked/, m);
    const rain = chat({ [fn]: async () => ({ ok: false, reason: 'rain' }) });     // (his own words stay)
    rain.state.speechBubble = 'his own reason';
    assert.equal((await ask(rain, m)).res, 'rain', m); assert.equal(rain.state.speechBubble, 'his own reason', m);
  }
});

test('BUG-38: what he cannot do yet he says, and starts nothing', async () => {
  const c = chat();
  for (const m of ['mow the lawn', 'clean the solar panels', 'could you plow the snow?', 'shovel the snow']) {
    const x = await ask(c, m);
    assert.match(x.r.reply, /can't .* yet/, m); assert.equal(typeof x.res, 'string', m); assert.equal(x.did.length, 0, m);
  }
  for (const m of ['the snow is lovely', 'mowing is hard work', 'clear skies today']) assert.equal(c.parseChatActionRequest(m), null, m);
});

test('BUG-38: with the mower chore in, mowing runs and its reasons are passed on', async () => {
  let r = { ok: true };
  const c = chat({ mowTheLawn: async () => r });
  assert.equal((await ask(c, 'mow the lawn')).res, true);
  r = { ok: false, reason: 'way blocked by the car' };
  assert.equal((await ask(c, 'mow the lawn')).res, 'way blocked by the car');
  assert.match(c.state.speechBubble, /couldn't mow/);
  c.state.speechBubble = 'My own words'; r = { ok: false, reason: 'rain' };
  assert.equal((await ask(c, 'mow the lawn')).res, 'rain');
  assert.equal(c.state.speechBubble, 'My own words', 'he said why himself');
});

test('BUG-75: the rain wish is ready, because the weather has real rain; it never fakes a shower', async () => {
  const { loadBundle } = require('./bundle-sandbox');
  const { ctx, run } = loadBundle();
  ctx.renderAllUI = () => {};
  assert.equal(run(`wishFeatureReady(wishFeatureByKey('rain'))`), true);
  run(`rainOverride = false; worldNow = () => ({ season: 'Summer', hour: 12, day: 3 }); var rained = 0; reactToRain = async () => { rained++; return true; };`);
  await run(`wishFeatureByKey('rain').run('x')`);
  assert.match(run('state.speechBubble'), /spring/);
  assert.equal(run('rained'), 0); assert.equal(run('rainOverride'), false);
  run('rainOverride = true'); await run(`wishFeatureByKey('rain').run('x')`);
  assert.equal(run('rained'), 1);
});
