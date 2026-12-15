'use strict';
// LA life (js/lalife.js, js/conversation.js): Kubers asked for in the Talk tab, from anywhere in LA, to the place named
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, loadScript, runInCtx } = require('./harness');

// lalife.js with a stand-in scripted walk: laWalk hands the points to indoorTrip and resolves when the test finishes
// it (walkDone) or when the walk is stopped (laStopWalkNow); a Kuber ride is recorded, not driven
function setup(phase = 'la') {
  const ctx = createGameContext([]);
  runInCtx(ctx, `
    var LA_ROAD_HALF = 11.6, LA_WALK_W = 6.4, LA_CURB = 0.15, LA_LANE_INNER = 2.8, LA_ORIGIN = { x: 12000, z: 0 }, LA_BUILDERS = [];
    var indoorTrip = { pos: { x: 12000, y: 0.15, z: 0 }, path: null, resolve: null }, laTrip = { phase: '${phase}', abort: false }, KELO_LEG_Y = 1.04, KELO_THIGH_R = 0.1;
    function laOnReady() {}
    var walks = [], rides = [], LA_TIME_SCALE = 1;
    function laWalk(pts) { walks.push(pts.map(p => ({ x: p.x - 12000, z: p.z }))); return new Promise(r => { indoorTrip.path = pts; indoorTrip.resolve = r; }); }
    function walkDone() { const p = indoorTrip.path; if (!p) return false; const last = p[p.length - 1]; indoorTrip.pos.x = last.x; indoorTrip.pos.z = last.z; indoorTrip.path = null; const r = indoorTrip.resolve; indoorTrip.resolve = null; r(); return true; }
    function laWait(ms) { return new Promise(r => setTimeout(r, 1)); }
    function keloAction() {}
    var state = { moodTitle: '', speechBubble: '' };
  `);
  loadScript(ctx, 'js/latrain.js');
  loadScript(ctx, 'js/lalife.js');
  runInCtx(ctx, `
    // a straight street: the station at 0, the cafe at 60, the bank at 90 (all under the 110 units that may pick a Kuber)
    var mk = (id, x) => ({ id, x, z: 0, y: 0.15 });
    var nodes = [mk('station', 0), mk('cafe', 60), mk('bank', 90)];
    var laWorld = { places: {}, nav: { nodes } };
    nodes.forEach(n => { laWorld.places[n.id] = { id: n.id, name: n.id === 'bank' ? 'the bank' : n.id === 'cafe' ? 'Café Solana' : 'LA Station', door: { x: n.x, z: 0 }, node: n }; });
    function laNavNearest(W, x, z) { let b = null, bd = Infinity; W.nav.nodes.forEach(n => { const d = Math.abs(n.x - x); if (d < bd) { bd = d; b = n; } }); return b; }
    function laNavPath(W, a, b) { return a === b ? [a] : [a, b]; }
    laKuberRide = async function (id) { rides.push(id); indoorTrip.pos.x = 12000 + laWorld.places[id].door.x; return true; };
    LA_ACTIVITIES.length = 0;
    var paid = 0, inside = null;
    LA_ACTIVITIES.push({ key: 'cafe', place: 'cafe', weight: () => 1, async run(W) { await laGoTo('cafe', W); paid++; await new Promise(r => { inside = r; }); } });
    laLifeNow.autoHome = false;
  `);
  return ctx;
}
const tick = () => new Promise(r => setTimeout(r, 15));

describe('LA Kubers from the Talk tab', () => {
  it('mid-walk to the cafe, "call an Uber to get to the bank faster": he drops the walk and rides to the bank', async () => {
    const ctx = setup();
    runInCtx(ctx, `laLifeNow.at = 'station'; laLife();`);
    await tick();
    assert.equal(runInCtx(ctx, `laLifeNow.streetWalk`), true, 'walking to the cafe');
    const ask = runInCtx(ctx, `globalThis.ask = laKuberAsk("Kelo, you should call an Uber to get to the bank faster"); ask.reply`);
    assert.match(ask, /bank/);
    assert.match(ask, /right now/);
    runInCtx(ctx, `globalThis.done = null; ask.run().then(v => { done = v; });`);
    for (let i = 0; i < 20 && runInCtx(ctx, `done`) === null; i++) await tick();
    assert.equal(runInCtx(ctx, `done`), true);
    assert.deepEqual(runInCtx(ctx, `JSON.stringify(rides)`), '["bank"]', 'one Kuber, to the bank');
    assert.equal(runInCtx(ctx, `paid`), 0, 'the cafe visit was dropped, not done first');
    assert.equal(runInCtx(ctx, `laLifeNow.at`), 'bank');
    runInCtx(ctx, `laLifeNow.stop = true; laTrip.phase = 'home'; if (inside) inside();`);
  });
  it('inside the cafe (paid): he says so honestly and takes the Kuber when he is done', async () => {
    const ctx = setup();
    runInCtx(ctx, `laLifeNow.at = 'station'; laLife();`);
    await tick();
    runInCtx(ctx, `walkDone()`);
    await tick();
    assert.equal(runInCtx(ctx, `paid`), 1);
    const reply = runInCtx(ctx, `state.moodTitle = 'Having a coffee at Café Solana'; globalThis.ask = laKuberAsk('take an uber to the bank please'); ask.reply`);
    assert.match(reply, /middle of having a coffee/);
    runInCtx(ctx, `globalThis.done = null; ask.run().then(v => { done = v; });`);
    await tick();
    assert.deepEqual(runInCtx(ctx, `JSON.stringify(rides)`), '[]', 'not while inside');
    runInCtx(ctx, `inside()`);
    for (let i = 0; i < 20 && runInCtx(ctx, `done`) === null; i++) await tick();
    assert.equal(runInCtx(ctx, `done`), true);
    assert.deepEqual(runInCtx(ctx, `JSON.stringify(rides)`), '["bank"]');
    runInCtx(ctx, `laLifeNow.stop = true; laTrip.phase = 'home';`);
  });
  it('standing about with nothing running: he goes at once; the place named is the one he goes to', async () => {
    const ctx = setup();
    runInCtx(ctx, `laLifeNow.at = 'station'; globalThis.done = null; laKuberAsk('can you get a kuber to the cafe?').run().then(v => { done = v; });`);
    for (let i = 0; i < 20 && runInCtx(ctx, `done`) === null; i++) await tick();
    assert.equal(runInCtx(ctx, `done`), true);
    assert.deepEqual(runInCtx(ctx, `JSON.stringify(rides)`), '["cafe"]');
  });
  it('at home he says he is not in LA; leaving LA only the station', () => {
    const ctx = setup('home');
    assert.match(runInCtx(ctx, `laKuberAsk('call an uber to the bank').reply`), /not there/);
    runInCtx(ctx, `laTrip.phase = 'leaving-la'`);
    assert.match(runInCtx(ctx, `laKuberAsk('call an uber to the bank').reply`), /on my way back to the station/);
    assert.match(runInCtx(ctx, `laKuberAsk('call an uber').reply`), /LA Station/);
  });
  it('the place in the sentence: the bank, the pier, a name', () => {
    const ctx = setup();
    assert.equal(runInCtx(ctx, `laPlaceInText('take an uber to the bank', laWorld)`), 'bank');
    assert.equal(runInCtx(ctx, `laPlaceInText('kuber to cafe solana', laWorld)`), 'cafe');
    assert.equal(runInCtx(ctx, `laPlaceInText('call an uber', laWorld)`), null);
  });
});

describe('Talk tab: a Kuber ask is acted on at once, however it is put', () => {
  const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
  const load = () => {
    const ctx = { console, state: { unlockedFeatures: { laExpansion: true }, isBusy: true }, laUnlocked: () => true, keloIsFree: () => false,
      queued: [], doWhenFree: fn => ctx.queued.push(fn), asks: [], laKuberAsk: t => { ctx.asks.push(t); return { reply: 'ok', run: () => 'ran' }; } };
    vm.createContext(ctx);
    vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', 'conversation.js'), 'utf8'), ctx);
    return ctx;
  };
  it('suggestions count; remarks and refusals do not', () => {
    const c = load();
    for (const m of ['call an Uber to the bank', 'Kelo, you should call an Uber to get there faster', 'I suggest you take an uber to the bank',
      'why don\'t you take an Uber to the pier?', 'how about a Kuber to the beach?', 'Can you get a kuber?'])
      assert.ok(vm.runInContext(`parseChatActionRequest(${JSON.stringify(m)})`, c), m);
    for (const m of ['The Uber driver was nice', 'don\'t take an uber', 'take an uber tomorrow', 'I love Uber'])
      assert.equal(vm.runInContext(`parseChatActionRequest(${JSON.stringify(m)})`, c), null, m);
  });
  it('runs now even though he is busy in LA (not held until he is free)', () => {
    const c = load();
    vm.runInContext(`var ran = 0; const a = parseChatActionRequest('call an uber to the bank'); talkRunTrackedAction(a.label, () => { ran++; return true; }, 'J', undefined, a.now);`, c);
    assert.equal(vm.runInContext('ran', c), 1);
    assert.equal(c.queued.length, 0);
  });
});
