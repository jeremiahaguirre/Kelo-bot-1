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
    var state = { moodTitle: '', speechBubble: '' }, LA_GAIT = 'gait';
  `);
  loadScript(ctx, 'js/findaway.js');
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
    var realKuberRide = laKuberRide;
    laKuberRide = async function (id) { rides.push(id); indoorTrip.pos.x = 12000 + laWorld.places[id].door.x; return true; };
    LA_ACTIVITIES.length = 0;
    var paid = 0, inside = null;
    LA_ACTIVITIES.push({ key: 'cafe', place: 'cafe', weight: () => 1, async run(W) { await laGoTo('cafe', W); paid++; await new Promise(r => { inside = r; }); } });
    laLifeNow.autoHome = false;
  `);
  return ctx;
}
const tick = () => new Promise(r => setTimeout(r, 15));

describe('a stroll (Jeremiah\'s list, 2026-12-29)', () => {
  const stroll = (extra = '') => { const ctx = setup(); runInCtx(ctx, `
    var found = [], LA_LOTS = [], did = 0, looked = [];
    function laLot() { return null; } keloHasDiscovered = (w, id) => found.includes(id); keloDiscover = (w, id) => { found.push(id); }; playEmote = () => {};
    laGoTo = async id => { indoorTrip.pos.x = 12000 + laWorld.places[id].door.x; laLifeNow.at = id; laLifeNow.arrivedInAct = true; return true; };
    function laFace() { looked.push(state.moodTitle); } var keloGroup = { rotation: { y: 0 } };
    LA_ACTIVITIES.length = 0; LA_ACTIVITIES.push({ key: 'stroll', weight: () => 1 }, { key: 'cafe', place: 'cafe', weight: () => 1, async run() { if (await laGoTo('cafe')) did++; } }, { key: 'cafe2', place: 'cafe', weight: () => 9, async run() {} }, { key: 'bank', place: 'bank', weight: () => 1, async run() {} });
    laLifeNow.at = 'station'; laLifeNow.did.length = 0; ${extra}`); loadStroll(ctx); return ctx; };
  // (the stroll's own run, out of the file: setup empties the list)
  const src = require('fs').readFileSync(require('path').join(__dirname, '../js/lalife.js'), 'utf8'), a = src.indexOf('LA_ACTIVITIES.push({', src.indexOf('// A stroll:')), body = src.slice(a, src.indexOf('\n});', a) + 4);
  const loadStroll = ctx => runInCtx(ctx, body.replace('LA_ACTIVITIES.push(', 'globalThis.S = ('));
  it('finds a place and does what one does there; where there is nothing to do he looks round', async () => {
    let ctx = stroll(`found.push('station', 'bank');`);
    assert.equal(await runInCtx(ctx, `LA_ACTIVITIES.splice(2, 1); S.run(laWorld)`), 'noted');
    assert.equal(runInCtx(ctx, `did`), 1); assert.equal(runInCtx(ctx, `laLifeNow.did.join()`), 'cafe,stroll'); assert.equal(runInCtx(ctx, `found.includes('cafe')`), true);
    ctx = stroll(`found.push('station', 'bank'); LA_ACTIVITIES.length = 1;`);
    assert.equal(await runInCtx(ctx, `S.run(laWorld)`), 'noted');
    assert.equal(runInCtx(ctx, `looked.length`), 3); assert.match(runInCtx(ctx, `looked[0]`), /Looking round at Café Solana/); assert.match(runInCtx(ctx, `state.moodTitle`), /Leaving/);
  });
  it('and the next thing is not at the same place again', () => {
    const ctx = stroll(`found.push('cafe', 'bank'); laLifeNow.did.unshift('cafe');`);
    const n = JSON.parse(runInCtx(ctx, `JSON.stringify((() => { const n = {}; for (let i = 0; i < 200; i++) { const k = laPickActivity(laWorld).key; n[k] = (n[k] || 0) + 1; } return n; })())`));
    assert.ok(!n.cafe && !n.cafe2 && n.bank > 50 && n.stroll > 50, JSON.stringify(n));
  });
});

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

// Walking and running in LA the way he does at home (js/latrip.js laGaitStep reuses js/motion.js's pace and rates)
describe('LA gait: walk, run, brake, corners', () => {
  const sim = (pts, hurry = false) => {
    const ctx = createGameContext([]);
    runInCtx(ctx, `var LA_BUILDERS = []; function laOnReady() {} var KELO_GAIT = { accel: 5.0, decel: 7.0 };
      var indoorTrip = { pos: { x: 0, y: 0, z: 0 }, path: null, speed: 1.8 };`);
    loadScript(ctx, 'js/latrip.js');
    return JSON.parse(runInCtx(ctx, `
      indoorTrip.path = ${JSON.stringify(pts)}.map(p => ({ x: p[0], y: 0, z: p[1] })); laGait.on = true; laGait.v = 0; laGait.hurry = ${hurry};
      // the mover of js/basements.js updateIndoorTrip, at 60 fps
      let t = 0, peak = 0, atCorner = 99, dt = 1 / 60;
      while (indoorTrip.path && t < 120) {
        laGaitStep(dt);
        let move = indoorTrip.speed * dt; const pos = indoorTrip.pos;
        while (move > 0 && indoorTrip.path.length) {
          const p = indoorTrip.path[0], h = Math.hypot(p.x - pos.x, p.z - pos.z);
          if (h <= move) { pos.x = p.x; pos.z = p.z; move -= h; indoorTrip.path.shift(); if (indoorTrip.path.length && Math.abs(p.x - ${pts[1] ? pts[1][0] : 0}) < 1e-6 && Math.abs(p.z - ${pts[1] ? pts[1][1] : 0}) < 1e-6) atCorner = indoorTrip.speed; }
          else { pos.x += (p.x - pos.x) / h * move; pos.z += (p.z - pos.z) / h * move; move = 0; }
        }
        if (!indoorTrip.path.length) indoorTrip.path = null;
        peak = Math.max(peak, indoorTrip.speed); t += dt;
      }
      JSON.stringify({ t, peak, atCorner, last: laGait.v })`));
  };
  it('a long way: he runs (home pace 8.4 units/s), not the old stroll of 1.9', () => {
    const r = sim([[0, 0], [0, 150]]);
    assert.ok(r.peak > 8 && r.peak <= 8.41, `peak ${r.peak}`);
    assert.ok(r.t < 150 / 1.9 / 2, `took ${r.t}s`);
  });
  it('a short way: a brisk walk, no run; and he brakes to the end', () => {
    const r = sim([[0, 0], [0, 6]]);
    assert.ok(r.peak < 5, `peak ${r.peak}`);
  });
  it('asked to run (laGait.hurry): his full run (6.3+ units/s, the run cycle alone) on a way too short to run by himself; still brakes to the end', () => {
    const walk = sim([[0, 0], [0, 14]]), run = sim([[0, 0], [0, 14]], true);
    assert.ok(walk.peak < 6.3, `walking peak ${walk.peak}`);
    assert.ok(run.peak >= 6.3 && run.peak <= 8.41, `running peak ${run.peak}`);
    assert.ok(run.t < walk.t, `run ${run.t}s, walk ${walk.t}s`);
    assert.ok(run.last <= 0.61, `at the end ${run.last}`);
  });
  it('round a sharp corner he slows (no full-speed turn on the spot)', () => {
    const r = sim([[0, 0], [0, 80], [80, 80]]);
    assert.ok(r.atCorner <= 2.6, `at the corner ${r.atCorner}`);
    assert.ok(r.peak > 8, `peak ${r.peak}`);
  });
});

// The Places list (js/explore.js) is a viewer (Jeremiah: "shouldn't send him there, it should just show me the correct
// location selected even if it is in the home map"): both worlds listed, his own first; choosing one shows that exact
// spot in the right world (js/latrip.js laViewWorld) and marks it; he is never sent anywhere
describe('Places list: a viewer of both maps', () => {
  const { loadBundle } = require('./bundle-sandbox');
  it('in LA and at home: both lists, the right world and spot for each choice, marked, and Kelo not moved', () => {
    const { run } = loadBundle();
    const r = JSON.parse(run(`(() => {
      globalThis.LA_ORIGIN = { x: 12000, z: 0 };
      globalThis.laWorld = { places: {
        bank: { id: 'bank', name: 'the bank', door: { x: 100, z: 50 } }, wheel: { id: 'wheel', name: 'the Ferris wheel', door: { x: -150, z: 20 } },
        stationBridge: { id: 'stationBridge', name: 'the station footbridge', door: { x: 150, z: 0 } } } };
      globalThis.laUnlocked = () => true;
      globalThis.LA_LOTS = [{ key: 'bankNorth', name: 'Bank' }, { key: 'bankSouth', name: 'Bank' }, { key: 'pierShops', name: 'Amusement Pier hall' }];
      globalThis.laLotLocal = l => l.key === 'pierShops' ? { cx: -150, cz: 20 } : { cx: 100, cz: 50 };
      let phase = 'la';
      globalThis.laTripPhase = () => phase;
      globalThis.laTrip = { inLA: true };
      const views = [], flights = [], moved = [];
      globalThis.laViewWorld = w => { views.push(w); return true; };
      globalThis.laErrand = id => { moved.push(id); return Promise.resolve(true); };
      exploreFlyTo = d => flights.push({ x: Math.round(d.x), z: Math.round(d.z), cut: Boolean(d.cut) });
      const inLa = explorePlaces().map(p => p.group + '|' + p.id);
      exploreGoToPlace('la-bank');
      exploreGoToPlace('house');
      const marked = (() => { exploreRenderPlaces(); const el = document.getElementById('explorePlacesList'); return el && typeof el.innerHTML === "string" ? (el.innerHTML.match(/data-place="([^"]+)" class="explore-place is-selected"/) || [])[1] || null : 'no-list'; })();
      phase = 'home'; laTrip.inLA = false;
      const home = explorePlaces().map(p => p.id);
      exploreGoToPlace('la-lot-pierShops');
      return JSON.stringify({ inLa, home, views, flights, moved, marked, house: typeof HOUSE !== 'undefined' ? [Math.round(HOUSE.x), Math.round(HOUSE.z)] : null });
    })()`));
    const ids = r.inLa.map(s => s.split('|')[1]);
    const firstHome = ids.findIndex(id => !id.startsWith('la-'));
    assert.ok(firstHome > 0 && ids.slice(0, firstHome).includes('la-bank'), 'in LA: LA places first');
    assert.ok(ids.includes('valley') && ids.includes('house'), 'in LA: the home places too');
    assert.ok(!ids.includes('la-stationBridge'));
    assert.ok(r.inLa.includes('LA: downtown|la-bank'));
    assert.ok(r.home.indexOf('valley') >= 0 && r.home.indexOf('valley') < r.home.indexOf('la-lot-bankNorth'), 'at home: home first, LA after');
    assert.ok(!r.home.includes('la-lot-bankSouth'), 'one entry per name');
    assert.deepEqual(r.moved, [], 'Places never sends him');
    assert.deepEqual(r.views, ['la', 'home', 'la'], 'each choice shows its own world');
    assert.deepEqual(r.flights[0], { x: 12116, z: 151, cut: false }, 'the middle of the bank\'s front (js/explore.js EXPLORE_LA_VIEWS), not its door: from there its sign is whole');
    assert.deepEqual(r.flights[1], { x: r.house[0], z: r.house[1], cut: true }, 'a home place from LA: the home spot, not an LA one');
    assert.deepEqual(r.flights[2], { x: 11850, z: 20, cut: true }, 'an LA place from home');
    if (r.marked !== 'no-list') assert.equal(r.marked, 'house', 'the chosen place is marked');
  });
});

// Free walking (js/lacity.js laWalkMapBuild / laWalkRoute / laWalkWay): on LA's real street plan, his own way over the
// walkable map; never on the road except over a painted zebra, never through a lot (building) or a palm's or light's foot
describe('Places: an LA shop is shown from in front (its storefront, not the hillside behind)', () => {
  const { loadBundle } = require('./bundle-sandbox');
  it('Sunset Threads from home (its block) and in LA (its place): the door on the street, the camera out front, low', () => {
    const { run } = loadBundle();
    const r = JSON.parse(run(`(() => {
      globalThis.LA_ORIGIN = { x: 12000, z: 0 };
      // the shop faces +x (its group turned a quarter): the camera belongs east of the door
      globalThis.laWorld = { places: { sunsetThreads: { id: 'sunsetThreads', name: 'Sunset Threads', door: { x: -80, z: -200 }, node: { x: -75, z: -200 } } },
        shops: { sunsetThreads: { g: { rotation: { y: Math.PI / 2 }, position: { x: -90, z: -200 } } } } };
      globalThis.laUnlocked = () => true;
      globalThis.LA_LOTS = [{ key: 'sunsetThreads', name: 'Sunset Threads' }];
      globalThis.laLotLocal = () => ({ cx: -100, cz: -230 });
      let phase = 'home';
      globalThis.laTripPhase = () => phase;
      globalThis.laTrip = { inLA: false };
      globalThis.laViewWorld = () => true;
      const flights = [];
      exploreFlyTo = d => flights.push({ x: Math.round(d.x), z: Math.round(d.z), yaw: +d.yaw.toFixed(3), pitch: d.pitch, dist: d.dist });
      exploreGoToPlace('la-lot-sunsetThreads');
      phase = 'la'; laTrip.inLA = true;
      exploreGoToPlace('la-sunsetThreads');
      return JSON.stringify(flights);
    })()`));
    const want = { x: 11920, z: -200, yaw: +(Math.PI / 2).toFixed(3), pitch: 0.34, dist: 30 };
    assert.deepEqual(r[0], want, 'from home: the block entry frames the storefront');
    assert.deepEqual(r[1], want, 'in LA: the place entry too');
  });
});

describe('LA free walking over the walkable map', () => {
  const build = () => {
    const ctx = createGameContext([]);
    runInCtx(ctx, `function laOnReady() {}`);
    for (const f of ['js/latrain.js', 'js/latrip.js', 'js/lamap.js', 'js/lacity.js']) loadScript(ctx, f);
    runInCtx(ctx, `laPalms = () => {}; laStreetLamps = () => {}; globalThis.laM = v => v * LA_U;
      var W = { streets: laStreetsPlan() }; laNavBuild(W); laBuildStreetTrees(W);`);
    return ctx;
  };
  it('24 trips, 6 times each: no road outside the zebras, no building, no post; the way varies; no longer than the old one', () => {
    const ctx = build();
    const r = JSON.parse(runInCtx(ctx, `(() => {
      const R = LA_ROAD_HALF, I = R + LA_WALK_KERB, O = R + 1.3, XH = 1.3;
      const lots = LA_LOTS.map(laLotLocal).filter(b => b && b.w > 0), posts = [...W.palmSpots, ...W.lampSpots];
      const bad = p => {
        if (lots.some(b => p.x > b.x0 && p.x < b.x1 && p.z > b.z0 && p.z < b.z1)) return 'building';
        if (posts.some(q => Math.hypot(q.x - p.x, q.z - p.z) < 0.35)) return 'post';
        const road = W.streets.hs.some(s => p.x > s.a - LA_WALK_W && p.x < s.b + LA_WALK_W && Math.abs(p.z - s.z) < R) || W.streets.vs.some(s => p.z > s.a - LA_WALK_W && p.z < s.b + LA_WALK_W && Math.abs(p.x - s.x) < R);
        if (!road) return null;
        return W.streets.crossings.some(c => (Math.abs(p.x - c.x) < I + 0.5 && Math.abs(Math.abs(p.z - c.z) - O) <= XH) || (Math.abs(p.z - c.z) < I + 0.5 && Math.abs(Math.abs(p.x - c.x) - O) <= XH)) ? null : 'road';
      };
      const tally = { road: 0, building: 0, post: 0, oldRoad: 0 }, len = q => q.reduce((t, p, i) => i ? t + Math.hypot(p.x - q[i - 1].x, p.z - q[i - 1].z) : 0, 0);
      const walk = (q, into) => { for (let i = 1; i < q.length; i++) { const a = q[i - 1], b = q[i], n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.25); for (let s = 0; s <= n; s++) { const k = bad({ x: a.x + (b.x - a.x) * s / n, z: a.z + (b.z - a.z) * s / n }); if (k) into(k); } } };
      let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
      let multi = 0, lenNew = 0, lenOld = 0, crossOk = 0, crossBad = 0;
      for (let k = 0; k < 24; k++) {
        const a = W.nav.nodes[Math.floor(rnd() * W.nav.nodes.length)], b = W.nav.nodes[Math.floor(rnd() * W.nav.nodes.length)];
        if (a === b) continue;
        const path = laNavPath(W, a, b), old = path.map(n => ({ x: n.x, z: n.z }));
        walk(old, k => { if (k === 'road') tally.oldRoad += 0.25; });
        const seen = new Set();
        for (let t = 0; t < 6; t++) {
          const q = [{ x: a.x, z: a.z }, ...laWalkWay(W, { x: a.x, z: a.z }, path, { rnd })];
          walk(q, k => { tally[k] += 0.25; });
          seen.add(q.map(p => Math.round(p.x) + ',' + Math.round(p.z)).join(';'));
          lenNew += len(q) / 6;
          // each step over a road: kerb to kerb, straight, long enough for the walk-signal check (js/latraffic.js)
          for (let i = 1; i < q.length; i++) { const m = { x: (q[i].x + q[i - 1].x) / 2, z: (q[i].z + q[i - 1].z) / 2 }; if (laWalkKind(W, m.x, m.z) === 2) { if (Math.hypot(q[i].x - q[i - 1].x, q[i].z - q[i - 1].z) >= R) crossOk++; else crossBad++; } }
        }
        lenOld += len(old);
        if (seen.size > 1) multi++;
      }
      return JSON.stringify({ tally, multi, ratio: lenNew / lenOld, crossOk, crossBad });
    })()`));
    assert.equal(r.tally.road, 0, 'on the road outside a zebra');
    assert.equal(r.tally.building, 0, 'through a building');
    assert.equal(r.tally.post, 0, 'through a palm or a light');
    assert.ok(r.tally.oldRoad > 0, 'the old fixed lines did cross outside the zebras (measured before)');
    assert.ok(r.multi >= 12, `trips with more than one way: ${r.multi}/24`);
    assert.ok(r.ratio < 1.03, `length vs the old lines ${r.ratio}`);
    assert.ok(r.crossOk > 0 && r.crossBad === 0, `crossings ${r.crossOk} ok, ${r.crossBad} short`);
  });
});

// laTripStart itself refuses while he is busy at home (a bike practice, a build, the post, sleep), so a home activity
// can never carry on into an LA trip ("Practising riding the bike" seen during an LA walk when a caller skipped the check)
describe('LA trip: never started while a home activity is running', () => {
  const trip = (flags) => {
    const ctx = createGameContext([]);
    // the real keloIsFree from js/agent.js
    const free = require('fs').readFileSync(require('path').join(__dirname, '..', 'js/agent.js'), 'utf8').match(/function keloIsFree\(\) \{[\s\S]*?\n    \}/)[0];
    runInCtx(ctx, `var LA_BUILDERS = []; function laOnReady() {} var indoorTrip = { active: false, pos: { x: 0, y: 0, z: 0 } }; var state = {}; ${free}`);
    loadScript(ctx, 'js/latrip.js');
    return runInCtx(ctx, `
      Object.assign(state, ${JSON.stringify(flags)});
      laUnlocked = () => true; laHomeStation = () => ({ entrance: { x: 0, z: 0 } }); globalThis.walked = 0;
      laWalkTo = async () => { walked++; return false; };   // the first step of a real trip
      savePersistentBrainState = () => {}; laSetPhase = p => { laTrip.phase = p; }; laHomeLine = () => ({ path: null, stopS: 0 });
      laTripStart('test').then(r => { globalThis.res = r; }, () => {});
      walked`);
  };
  for (const [name, flags] of [['practising the bike', { isPracticing: true }], ['busy with a job', { isBusy: true }],
    ['building', { isBuilding: true }], ['collecting the mail', { isCollectingMail: true }]]) {
    it(`refuses while ${name}: no walk, nothing marked busy by the trip`, () => {
      assert.equal(trip(flags), 0, 'he set off for the station');
    });
  }
  it('starts when he is free', () => {
    assert.equal(trip({}), 1);
  });
});

describe('LA teleport (tests and owner checks) and home practice while away', () => {
  const ctxWith = (flags) => {
    const ctx = createGameContext([]);
    const free = require('fs').readFileSync(require('path').join(__dirname, '..', 'js/agent.js'), 'utf8').match(/function keloIsFree\(\) \{[\s\S]*?\n    \}/)[0];
    runInCtx(ctx, `var LA_BUILDERS = []; function laOnReady() {} var indoorTrip = { active: false, pos: { x: 0, y: 0, z: 0 } }; var state = {}; ${free}`);
    loadScript(ctx, 'js/latrip.js');
    runInCtx(ctx, `Object.assign(state, ${JSON.stringify(flags)}); laUnlocked = () => true; laHomeStation = () => ({ entrance: { x: 0, z: 0 } });
      globalThis.entered = 0; laSceneEnter = () => { entered++; return null; };`);
    return ctx;
  };
  for (const [name, flags] of [['practising the bike', { isPracticing: true }], ['busy with a job', { isBusy: true }], ['riding', { riding: 'bike1' }]]) {
    it(`laTripTeleport refuses while ${name}: the activity can't carry on into LA`, () => {
      const ctx = ctxWith(flags);
      assert.equal(runInCtx(ctx, `laTripTeleport()`), false);
      assert.equal(runInCtx(ctx, `entered`), 0, 'LA was built under a running activity');
    });
  }
  it('laTripTeleport goes ahead when he is free', () => {
    const ctx = ctxWith({});
    runInCtx(ctx, `laTripTeleport()`);
    assert.equal(runInCtx(ctx, `entered`), 1);
  });
  it('a skill or hobby practice asked for on the trip or in LA does not start; at home it does', () => {
    const ctx = createGameContext([]);
    runInCtx(ctx, `var LA_BUILDERS = []; function laOnReady() {} var indoorTrip = { active: false, pos: { x: 0, y: 0, z: 0 } }; var state = {};
      function perfEvery() {} globalThis.ran = [];
      async function practiseSkill(c) { ran.push('skill ' + c); return true; } async function practiceHobby(h) { ran.push('hobby ' + h); return true; }`);
    loadScript(ctx, 'js/latrip.js');
    runInCtx(ctx, `laInstallHooks();
      laTrip.phase = 'la'; practiseSkill('bike'); practiceHobby('kite');
      laTrip.phase = 'riding-out'; practiseSkill('bike');
      laTrip.phase = 'home'; laTrip.busy = true; practiceHobby('kite');
      laTrip.busy = false; practiseSkill('bike');`);
    assert.equal(runInCtx(ctx, `ran.join(',')`), 'skill bike');
  });
});

describe('Kuber headlamps: a real light, not a cone', () => {
  it('one SpotLight made with the town and parked dark; on the Kuber at its headlamps while it drives, lit only after dark; parked again after', () => {
    const ctx = setup();
    const r = runInCtx(ctx, `
      var LA_CAR_SPECS = { coupe: { L: 7.2, W: 2.9, belt: 1.6, cl: 0.3 } }, dark = 0;
      skyDarkness = () => dark;
      var W = { group: new THREE.Group(), ticks: [] };
      LA_BUILDERS.find(b => b.name === 'laKuberTicks')(W);
      const sp = W.kuberSpot.light, out = {};
      out.made = typeof sp.intensity === 'number' && sp.parent === W.group && sp.intensity === 0;
      const car = new THREE.Group();
      laKuberSpotMount(W, car);
      out.onCar = sp.parent === car; out.front = sp.position.x; out.y = sp.position.y;
      for (let i = 0; i < 30; i++) W.ticks.forEach(f => f(0, 1 / 30));
      out.day = sp.intensity;
      dark = 1;
      laKuberSpotPark(W); laKuberSpotMount(W, car);   // (a Kuber coming at night: the light comes up on it)
      W.ticks.forEach(f => f(0, 1 / 30)); out.fading = sp.intensity;
      for (let i = 0; i < 30; i++) W.ticks.forEach(f => f(0, 1 / 30));
      out.night = sp.intensity;
      laKuberSpotPark(W);
      out.parked = sp.parent === W.group && sp.intensity === 0 && W.kuberSpot.car === null;
      JSON.stringify(out)`);
    const o = JSON.parse(r);
    assert.equal(o.made, true, 'the light is made dark with the town');
    assert.equal(o.onCar, true, 'it rides on the Kuber');
    assert.ok(o.front > 3.6 && o.front < 4, 'just before the nose of the car, not inside it: ' + o.front);
    assert.ok(Math.abs(o.y - 1.2) < 1e-9, 'at headlamp height');
    assert.equal(o.day, 0, 'dark in daylight');
    assert.ok(o.fading > 0 && o.fading < 900, 'fades in, no pop');
    assert.equal(o.night, 900, 'full at night');
    assert.equal(o.parked, true);
    const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'js/lalife.js'), 'utf8');
    const car = src.slice(src.indexOf('function laKuberCar()'), src.indexOf('function laKuberDispose'));
    assert.doesNotMatch(car, /ConeGeometry/, 'no solid beam on the Kuber');
  });
});

describe('Run in LA from the Talk tab', () => {
  const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
  const load = (inLA = true) => {
    const ctx = { console, state: { unlockedFeatures: { laExpansion: true }, isBusy: true }, laUnlocked: () => true, keloIsFree: () => false,
      queued: [], doWhenFree: fn => ctx.queued.push(fn), asks: [], laKuberAsk: () => ({ reply: 'k', run: () => 'k' }),
      laRunAsk: t => { if (!inLA) return null; ctx.asks.push(t); return { reply: 'Running!', run: () => 'ran' }; } };
    vm.createContext(ctx);
    vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', 'conversation.js'), 'utf8'), ctx);
    return ctx;
  };
  it('asks to run or hurry are taken at once; remarks, refusals and later are not', () => {
    const c = load();
    for (const m of ['run', 'Run to the bank', 'hurry up!', 'Kelo, can you run?', 'please run to the pier', 'go faster', 'you should run', 'sprint to the beach'])
      assert.equal(vm.runInContext(`(parseChatActionRequest(${JSON.stringify(m)}) || {}).label`, c), 'Running', m);
    for (const m of ["don't run", 'run tomorrow', 'I run every day', 'the run was fun', 'never hurry'])
      assert.notEqual(vm.runInContext(`(parseChatActionRequest(${JSON.stringify(m)}) || {}).label`, c), 'Running', m);
  });
  it('not in LA: not handled as a run', () => {
    const c = load(false);
    assert.equal(vm.runInContext(`parseChatActionRequest('run')`, c), null);
  });
});

describe('LA: asked to run, he runs (laRunAsk)', () => {
  const withHurry = () => {
    const ctx = setup();
    runInCtx(ctx, `var laGait = { hurry: false }; globalThis.hurries = [];
      const w0 = laWalk; laWalk = function (pts, sp) { hurries.push(laGait.hurry); return w0(pts, sp); };`);
    return ctx;
  };
  it('"run to the bank" while standing about: he runs there (an errand), and the run ends when he is there', async () => {
    const ctx = withHurry();
    runInCtx(ctx, `laLifeNow.at = 'station'; globalThis.a = laRunAsk('run to the bank'); globalThis.done = null; a.run().then(v => { done = v; });`);
    assert.match(runInCtx(ctx, `a.reply`), /Running to the bank/);
    await tick();
    assert.deepEqual(JSON.parse(runInCtx(ctx, `JSON.stringify(hurries)`)), [true], 'walked there at a run');
    runInCtx(ctx, `walkDone()`);
    for (let i = 0; i < 20 && runInCtx(ctx, `done`) === null; i++) await tick();
    assert.equal(runInCtx(ctx, `laLifeNow.at`), 'bank');
    assert.equal(runInCtx(ctx, `laGait.hurry`), false, 'the run is over once he is there');
    runInCtx(ctx, `laLifeNow.stop = true; laTrip.phase = 'home';`);
  });
  it('mid-walk to the cafe, "hurry up": he runs the rest of that walk', async () => {
    const ctx = withHurry();
    runInCtx(ctx, `laLifeNow.at = 'station'; laLife();`);
    await tick();
    assert.equal(runInCtx(ctx, `laLifeNow.streetWalk`), true);
    const r = runInCtx(ctx, `globalThis.a = laRunAsk('hurry up'); a.run(); a.reply`);
    assert.equal(r, 'Running!');
    assert.equal(runInCtx(ctx, `laGait.hurry`), true);
    runInCtx(ctx, `walkDone()`);
    await tick();
    assert.equal(runInCtx(ctx, `laGait.hurry`), false);
    runInCtx(ctx, `laLifeNow.stop = true; laTrip.phase = 'home'; if (inside) inside();`);
  });
  it('mid-walk to the cafe, "run to the bank": the walk is dropped and the bank walk is run', async () => {
    const ctx = withHurry();
    runInCtx(ctx, `laLifeNow.at = 'station'; laLife();`);
    await tick();
    runInCtx(ctx, `laRunAsk('run to the bank').run()`);
    for (let i = 0; i < 20 && runInCtx(ctx, `hurries.length`) < 2; i++) await tick();
    assert.deepEqual(JSON.parse(runInCtx(ctx, `JSON.stringify(hurries)`)), [false, true], 'cafe walk, then the bank at a run');
    assert.equal(runInCtx(ctx, `JSON.stringify(walks[1][walks[1].length - 1])`), JSON.stringify({ x: 90, z: 0 }));
    runInCtx(ctx, `laLifeNow.stop = true; laTrip.phase = 'home'; if (inside) inside();`);
  });
  it('at home: not his to answer (null)', () => {
    const ctx = setup('home');
    runInCtx(ctx, `var laGait = { hurry: false };`);
    assert.equal(runInCtx(ctx, `laRunAsk('run')`), null);
  });
});

describe('LA: a run asked for ends once he is there, however he got there', () => {
  it('"run to the cafe" in a Kuber that is taking him to the cafe: no run left over once he is out at the cafe', async () => {
    const ctx = setup();
    runInCtx(ctx, `var laGait = { hurry: false }; laLifeNow.at = 'station';`);
    // the Kuber takes him to the cafe; the run asked for on the way is for the cafe, where he already is
    runInCtx(ctx, `laLifeNow.running = true; laLifeNow.kuberRiding = true; globalThis.a = laRunAsk('run to the cafe'); globalThis.done = null; a.run().then(v => { done = v; });`);
    assert.match(runInCtx(ctx, `a.reply`), /in a Kuber/);
    assert.equal(runInCtx(ctx, `laGait.hurry`), true);
    // (dropped at the cafe's door by the Kuber his day had called: the errand finds him there, nothing to walk)
    runInCtx(ctx, `laLifeNow.running = false; laLifeNow.kuberRiding = false; laLifeNow.at = 'cafe'; indoorTrip.pos.x = 12060; laErrandRunAll();`);
    for (let i = 0; i < 20 && runInCtx(ctx, `done`) === null; i++) await tick();
    assert.equal(runInCtx(ctx, `JSON.stringify(walks)`), '[]', 'no walk');
    assert.equal(runInCtx(ctx, `laGait.hurry`), false, 'not running on his next walk');
    runInCtx(ctx, `laLifeNow.stop = true; laTrip.phase = 'home';`);
  });
});

describe('LA: what he was asked to do somewhere goes with the errand', () => {
  it('asked on his way to something else, he does what was asked, not something of the place\'s own', async () => {
    const ctx = setup();
    runInCtx(ctx, `globalThis.ran = []; LA_ACTIVITIES.length = 0; for (const k of ['cafe:sit', 'cafe:asked', 'cafe:read']) LA_ACTIVITIES.push({ key: k, place: 'cafe', weight: () => 1, run: async () => { ran.push(k); return true; } });
      laLifeNow.at = 'cafe'; indoorTrip.pos.x = 12060; laLifeNow.running = true; laErrand('cafe', false, false, null, 'cafe:asked'); laLifeNow.meant = 'pier:lemonade'; laLifeNow.running = false; Math.random = () => 0; laErrandRunAll();`);
    for (let i = 0; i < 30 && !runInCtx(ctx, `ran.length`); i++) await tick();
    assert.equal(runInCtx(ctx, `ran[0]`), 'cafe:asked');
    runInCtx(ctx, `laLifeNow.stop = true; laTrip.phase = 'home';`);
  });
});

describe('LA: what the way was shut to is kept, but not for ever', () => {
  it('never got there: kept every time; got there and stopped inside: once more, then let go', () => {
    const ctx = setup(), of = there => runInCtx(ctx, `laLifeNow.arrivedInAct = ${there}; laLifeNow.keptAt = null; laLifeNow.nothing = null; (() => { const a = { key: 'coast:pierPretzels' }, out = []; for (let i = 0; i < 4; i++) { laLifeNow.kept = null; laKeepAct(a); out.push(laLifeNow.kept === a); } return out.join(); })()`);
    assert.equal(of(false), 'true,true,true,true'); assert.equal(of(true), 'true,false,true,false');
    assert.ok(runInCtx(ctx, `laLifeNow.nothing['coast:pierPretzels'] > 0`), 'and left alone for a while');
  });
});

describe('LA: asked by chat while he walks to something else', () => {
  const asked = async (text, id, keys) => {
    const ctx = setup();
    runInCtx(ctx, `globalThis.ran = []; LA_ACTIVITIES.length = 0; for (const k of ${JSON.stringify(keys)}) LA_ACTIVITIES.push({ key: k, place: '${id}', weight: () => 1, run: async () => { ran.push(k); return true; } });
      laLifeNow.at = '${id}'; indoorTrip.pos.x = 12060; laLifeNow.running = true; laErrand('${id}', false, false, null, laAskedAct(${JSON.stringify(text)}, '${id}')); laLifeNow.meant = 'city:cafe'; laLifeNow.running = false; Math.random = () => 0; laErrandRunAll();`);
    for (let i = 0; i < 30 && !runInCtx(ctx, `ran.length`); i++) await tick();
    const got = runInCtx(ctx, `ran[0]`); runInCtx(ctx, `laLifeNow.stop = true; laTrip.phase = 'home';`); return got;
  };
  it('a food stand, a shop, the surf: each is what he then does', async () => {
    const id = 'cafe';   // (the test city has the cafe: the keys are what counts)
    assert.equal(await asked('go to the food stalls', id, ['coast:foodStalls']), 'coast:foodStalls');
    assert.equal(await asked('go buy something at the cafe', id, ['city:sit', 'shop:cafe']), 'shop:cafe');
  });
  it('the words for the surf and the bikes', () => {
    const ctx = setup(), of = (t, id) => runInCtx(ctx, `LA_ACTIVITIES.push({ key: 'shop:pacificSurf' }); laAskedAct(${JSON.stringify(t)}, ${JSON.stringify(id)})`);
    assert.equal(of('go surfing in LA', 'pacificSurf'), 'coast:pacificSurf'); assert.equal(of('go to the surf shop', 'pacificSurf'), 'shop:pacificSurf'); assert.equal(of('buy a surfboard', 'pacificSurf'), 'shop:pacificSurf');
    assert.equal(of('ride a bike in LA', 'bikeRental'), 'coast:bikeRental'); assert.equal(of('go to the bank', 'bank'), null);
  });
});

describe('LA activity and station arrival accounting', () => {
  it('does not count a blocked day as six visits or start the ride home', async () => {
    const ctx = setup();
    const result = await runInCtx(ctx, `(async () => {
      let tries = 0, departures = 0;
      Math.random = () => 0;
      laLifeNow.autoHome = true;
      laNavPath = () => null;
      laTripReturn = () => departures++;
      setTimeout = fn => fn();
      laWait = async () => {};
      LA_ACTIVITIES[0].run = async W => {
        await laGoTo('cafe', W);
        if (++tries === 7) laLifeNow.stop = true;
      };
      await laLife();
      return [tries, laLifeNow.did.length, departures];
    })()`);
    assert.deepEqual(Array.from(result), [7, 0, 0]);
  });

  it('rejects two blocked approaches, then allows a real station arrival', async () => {
    const ctx = setup('leaving-la');
    const result = await runInCtx(ctx, `(async () => {
      laLifeNow.at = 'cafe';
      indoorTrip.pos.x = 12060;
      const path = laNavPath;
      let tries = 0;
      laNavPath = () => { tries++; return null; };
      const blocked = await laLifeStop();
      const before = [blocked, tries, laLifeNow.at, indoorTrip.pos.x];
      laNavPath = path;
      laWalk = async pts => Object.assign(indoorTrip.pos, pts.at(-1));
      return [...before, await laLifeStop(), laLifeNow.at, indoorTrip.pos.x];
    })()`);
    assert.deepEqual(Array.from(result), [false, 2, 'cafe', 12060, true, 'station', 12000]);
  });
});

it('resumes at the café and counts six arrivals despite a blocked first trip', async () => {
  const ctx = setup();
  const result = await runInCtx(ctx, `(async () => {
    let tries = 0, departures = 0, start;
    Math.random = () => 0;
    laLifeNow.autoHome = true;
    laLifeNow.at = 'cafe';
    indoorTrip.pos.x = 12060;
    laTripReturn = () => departures++;
    setTimeout = fn => fn();
    laWait = async () => {};
    laWalk = async pts => Object.assign(indoorTrip.pos, pts.at(-1));
    LA_ACTIVITIES[0].run = async W => {
      if (!tries) start = laLifeNow.at;
      if (++tries > 8) { laLifeNow.stop = true; return; }
      await laGoTo(tries === 1 ? 'missing' : tries % 2 ? 'cafe' : 'bank', W);
    };
    await laLife(true);
    return [start, tries, laLifeNow.did.length, departures];
  })()`);
  assert.deepEqual(Array.from(result), ['cafe', 7, 6, 1]);
});

it('checks both the station label and the physical entrance before departure', async () => {
  const ctx = setup('leaving-la');
  const result = await runInCtx(ctx, `(async () => {
    laLifeNow.at = 'station';
    indoorTrip.pos.x = 12060;
    laNavPath = () => null;
    const stale = await laLifeStop();
    indoorTrip.pos.x = 12000; indoorTrip.pos.y = 9;
    const aboveDoor = await laLifeStop();
    indoorTrip.pos.x = 12060; indoorTrip.pos.y = 0.15;
    laTrip.inHall = true;
    const missing = await laLifeStop();
    laWorld.stationBridge = { plan: { sx: 0, foot: { x: 5, z: 0, y: 1 } } };
    laTrip.inHall = true;
    const distant = await laLifeStop();
    indoorTrip.pos.x = 12005;
    indoorTrip.pos.y = 9;
    laTrip.inHall = true;
    const wrongFloor = await laLifeStop();
    indoorTrip.pos.y = 1;
    laTrip.inHall = true;
    const landed = await laLifeStop();
    indoorTrip.pos.x = 12000;
    indoorTrip.pos.y = 0.15;
    return [stale, aboveDoor, missing, distant, wrongFloor, landed, await laLifeStop(), laTrip.inHall];
  })()`);
  assert.deepEqual(Array.from(result), [false, false, false, false, false, true, true, false]);
});

it('a short footbridge walk cannot set a hall arrival, and a retry can finish', async () => {
  const ctx = setup('leaving-la');
  const result = await runInCtx(ctx, `(async () => {
    Math.random = () => 0;
    laWorld.places.stationBridge = laWorld.places.cafe;
    const foot = { x: 5, z: 0, y: 1 };
    laWorld.stationBridge = { plan: { sx: 100, foot }, up: [foot] };
    laWalk = async pts => {
      if (pts.at(-1).x !== 12005) Object.assign(indoorTrip.pos, pts.at(-1));
    };
    const first = await laGoTo('station');
    const blocked = [first, !!laTrip.inHall, laLifeNow.at];
    laWalk = async pts => Object.assign(indoorTrip.pos, pts.at(-1));
    return [...blocked, await laLifeStop(), laTrip.inHall, laLifeNow.at];
  })()`);
  assert.deepEqual(Array.from(result), [false, false, 'stationBridge', true, true, 'station']);
});

it('asked for a Kuber to the station he takes one, not the footbridge; the street way shut, he still has the bridge', async () => {
  const ctx = setup();
  const result = await runInCtx(ctx, `(async () => {
    Math.random = () => 0; indoorTrip.pos.x = 12060;
    laWorld.places.stationBridge = laWorld.places.cafe;
    const foot = { x: 5, z: 0, y: 1 };
    laWorld.stationBridge = { plan: { sx: 100, foot }, up: [foot] };
    laWalk = async pts => Object.assign(indoorTrip.pos, pts.at(-1));
    const asked = [await laGoTo('station', laWorld, { kuber: true }), rides.join(), Boolean(laTrip.inHall)];
    indoorTrip.pos.x = 12060; laLifeNow.at = null; laLifeNow.bridge = true;
    return [...asked, await laGoTo('station', laWorld, { kuber: true }), rides.join(), laTrip.inHall];
  })()`);
  assert.deepEqual(Array.from(result), [true, 'station', false, true, 'station', true]);
});

it('does not count a studio gate arrival when the casting office is unreachable', async () => {
  const ctx = setup();
  loadScript(ctx, 'js/lastudio.js');
  const result = await runInCtx(ctx, `(async () => {
    laWorld.studio = { offices: {} };
    laWorld.places.studioGate = laWorld.places.cafe;
    laWorld.places.casting = laWorld.places.bank;
    laWalk = async pts => Object.assign(indoorTrip.pos, pts.at(-1));
    laWait = async () => {};
    const path = laNavPath;
    let blocked = 0;
    laNavPath = (W, from, to) => {
      if (to.id === 'bank') { blocked++; return null; }
      return path(W, from, to);
    };
    laBuildStudioNorth = laBuildStudioSouth = function* () {}; laBuildWalkOfFameStar = () => {};
    laRunAll(LA_BUILDERS.find(build => build.name === 'laStudio')(laWorld));
    const activity = LA_ACTIVITIES.find(a => a.key === 'studio:act');
    laPickActivity = () => activity;
    laWait = async ms => { if (ms === 1500) laLifeNow.stop = true; };
    await laLife();
    return [laLifeNow.at, blocked, ...laLifeNow.did];
  })()`);
  assert.deepEqual(Array.from(result), ['studioGate', 1]);
});

for (const [stage, credit] of [['wardrobe', 0], ['shoot', 0], ['callback', 1], ['wrapped', 1]]) {
  it('counts the correct LA visit after ' + stage, async () => {
    const ctx = setup();
    loadScript(ctx, 'js/lastudio.js');
    const visits = await runInCtx(ctx, `(async () => {
      laBuildStudioNorth = laBuildStudioSouth = function* () {}; laBuildWalkOfFameStar = () => {};
      laRunAll(LA_BUILDERS.find(build => build.name === 'laStudio')(laWorld));
      laPickActivity = () => LA_ACTIVITIES.find(a => a.key === 'studio:act');
      const stage = '${stage}';
      laAudition = async () => {
        laLifeNow.arrivedInAct = true;
        return stage === 'callback' ? null : {};
      };
      laMakeup = async () => stage !== 'wardrobe';
      laShoot = async () => stage === 'shoot' ? null : { prog: { earnedStar: true } };
      laVisitWalkOfFame = async () => false;
      laWait = async () => { laLifeNow.stop = true; };
      await laLife();
      return laLifeNow.did.length;
    })()`);
    assert.equal(visits, credit);
  });
}

it('a solid barrier cancels the route instead of appending the unreachable door', () => {
  const ctx = createGameContext([]);
  runInCtx(ctx, 'function laOnReady() {}');
  for (const f of ['latrain', 'latrip', 'lamap', 'lacity']) loadScript(ctx, 'js/' + f + '.js');
  const result = runInCtx(ctx, `(() => {
    const a = {x:1.5,z:1.5,y:LA_CURB}, b = {x:7.5,z:1.5,y:LA_CURB};
    const M = {x0:0,z0:0,cell:1,nx:9,nz:3,g:new Uint8Array(27).fill(1),stamp:0};
    for (const key of ['lat','gs','from','seen','heap','hf']) M[key] = new Float64Array(128);
    const W = {walkMap:M};
    const path = () => laWalkWay(W, a, [a,b]);
    const clear = path();
    for (let i=4; i<27; i+=9) M.g[i]=0;
    const blocked = path();
    const noRoute = laWalkRoute(W,a.x,a.z,b.x,b.z) === null;
    M.g[13] = 1;
    return [clear.at(-1).x, noRoute, blocked.length, path().at(-1).x];
  })()`);
  assert.deepEqual(Array.from(result), [7.5, true, 0, 7.5]);
});

it('Kuber foot travel rejects missing street and sidewalk routes, then resumes', async () => {
  const ctx = setup();
  const out = await runInCtx(ctx, `(async () => {
    const spot = laWorld.places.cafe.door, path = laNavPath;
    laWalkLocal = async pts => { walks.push(pts.at(-1).x); indoorTrip.pos.x = 12000 + pts.at(-1).x; };
    laNavPath = () => null;
    const disconnected = await laKuberWalkTo(laWorld, spot);
    laNavPath = path;
    laWorld.streets = {};
    laWalkWayAsync = async () => [];
    const blocked = await laKuberWalkTo(laWorld, spot);
    laWalkWayAsync = async () => [spot];
    const open = await laKuberWalkTo(laWorld, spot);
    return [disconnected, blocked, open, ...walks];
  })()`);
  assert.deepEqual(Array.from(out), [false, false, true, 60]);
});

it('an interrupted Kuber trip cannot reuse a walking route from the old position', async () => {
  const ctx = setup();
  const out = await runInCtx(ctx, `(async () => {
    laLifeNow.at = 'station';
    laKuberRide = async () => { indoorTrip.pos.x = 12030; return null; };
    laWalkLocal = async () => walks.push('stale path');
    const ok = await laGoTo('bank', laWorld, { kuber: true });
    return [ok,laLifeNow.at,laLifeNow.arrivedInAct,walks.length];
  })()`);
  assert.deepEqual(Array.from(out), [false, 'station', false, 0]);
});

it('a walk ending short or above the door cannot grant arrival', async () => {
  const ctx = setup();
  const out = await runInCtx(ctx, `(async () => {
    laLifeNow.at = 'station';
    laWalkLocal = async () => {};
    const short = await laGoTo('bank');
    indoorTrip.pos.x = 12090;
    indoorTrip.pos.y = 9;
    const above = await laGoTo('bank');
    return [short, above, laLifeNow.at, laLifeNow.arrivedInAct];
  })()`);
  assert.deepEqual(Array.from(out), [false, false, 'station', false]);
});

it('settles a station request when departure starts at the door', async () => {
  const ctx = setup('leaving-la');
  const result = await runInCtx(ctx, `(async () => {
    laLifeNow.at = 'station';
    let answer = 'pending';
    laErrand('station').then(ok => { answer = ok; });
    const ready = await laLifeStop();
    await Promise.resolve();
    return [ready, answer, Boolean(laLifeNow.errand), walks.length];
  })()`);
  assert.deepEqual(Array.from(result), [true, true, false, 0]);
});

it('cancels a queued bank errand when departure takes over', async () => {
  const ctx = setup();
  const result = await runInCtx(ctx, `(async () => {
    laLifeNow.running = true;
    laLifeNow.at = 'cafe';
    indoorTrip.pos.x = 12060;
    let answer = 'pending';
    laErrand('bank').then(ok => { answer = ok; });
    laLifeNow.running = false;
    laTrip.phase = 'leaving-la';
    laWalk = async pts => { walks.push(pts.at(-1).x); Object.assign(indoorTrip.pos, pts.at(-1)); };
    const ready = await laLifeStop();
    return [ready, answer, ...walks];
  })()`);
  assert.deepEqual(Array.from(result), [true, false, 12000]);
});

it('stays at the kerb after a signal timeout and crosses on a green retry', async () => {
  const ctx = setup();
  const result = await runInCtx(ctx, `(async () => {
    let green = false, waits = 0;
    globalThis.laWalkSignalOk = () => green;
    laWait = async () => { waits++; };
    laWalk = async pts => { walks.push(pts); Object.assign(indoorTrip.pos, pts.at(-1)); };
    const failed = await laGoTo('bank');
    const before = [failed, waits, walks.length, indoorTrip.pos.x, state.moodTitle];
    green = true;
    return [...before, await laGoTo('bank'), walks.length, indoorTrip.pos.x];
  })()`);
  assert.deepEqual(Array.from(result), [false, 600, 0, 12000, 'Walking to the bank', true, 1, 12090]);
});

it('out of a Kuber he goes on at once: the empty car drives off by itself and is taken away when it is out of town (BUG-326)', async () => {
  const ctx = setup();
  runInCtx(ctx, 'laKuberRide = realKuberRide;');   // (setup() stands in for the ride)
  const out = await runInCtx(ctx, `(async () => {
    LA_ACTIVITIES.length = 0; laTrip.walkRoot = { add() {} }; laWorld.streets = {}; laWorld.traffic = {}; indoorTrip.pos.x = 12000;
    const spot = { x: 0, z: 0, dx: 1, dz: 0, side: 1 }, gone = [], drives = [];
    laKuberStreetSpot = () => spot; laKuberRoute = laKuberFar = () => [spot]; laDriveLane = (W, p, a, b) => ({ plan: { t: [1], step: 1 }, n: [a, b] });
    laKuberCar = () => ({ rotation: { y: 0 }, position: { x: 0, y: 0, z: 0 }, userData: { kuber: {} } }); laKuberSpotMount = laKuberSpotPark = () => {}; laKuberDispose = c => gone.push(c);
    laKuberDoor = laKuberTurn = laKuberSeatClip = laWalkLocal = async () => {}; laKuberAt = () => ({ x: 0, y: 0, z: 0 }); laState = () => ({});
    laKuberWalkTo = async (W, to) => { indoorTrip.pos.x = 12000 + (to.x || 0); return true; };
    let off = null; laKuberGo = (W, d) => { drives.push(d); d.s = 0; return drives.length < 3 ? Promise.resolve() : new Promise(r => { off = r; }); };
    const there = await Promise.race([laGoTo('bank', laWorld, { kuber: true }), new Promise(r => setTimeout(r, 500)).then(() => 'still waiting for the car')]);
    const now = [there, gone.length, laWorld.traffic.others.length, state.moodTitle];
    off(); await new Promise(r => setTimeout(r, 5));
    return [...now, gone.length, laWorld.traffic.others.length];
  })()`);
  assert.deepEqual(Array.from(out), [true, 0, 1, 'At the bank', 1, 0]);
});

describe('something solid in his way in LA (BUG-650)', () => {
  const HELD = `var let = 0, went = []; SOLID_OUT = { FAR: 40 }; solidLookAnew = () => {}; solidLetThrough = q => { let++; went.push('let out'); }; console.warn = () => {}; laWalk = async pts => { const q = pts[pts.length - 1]; went.push(q.x - 12000); indoorTrip.pos.x = q.x; indoorTrip.pos.z = q.z; };`.replace(/\blet\b(?! out)/g, 'lets');
  const wall = `Object.assign(new Error('something solid in the way'), { solid: true })`;
  it('shut for minutes: he turns back over a free way, does something else, and what he was at comes first again; never let through', async () => {
    const ctx = setup();
    const r = JSON.parse(await runInCtx(ctx, `(async () => { ${HELD} solidWayOutSteps = function* () { yield; return { way: [{ x: 12005, z: 0 }, { x: 12000, z: 0 }] }; };
      const said = []; let n = 0; LA_ACTIVITIES.length = 0;
      LA_ACTIVITIES.push({ key: 'shop:surf', weight: () => 1e6, async run() { if (++n > 1) { laLifeNow.stop = true; return; } throw ${wall}; } }, { key: 'rest', weight: () => 1e-6, async run() { said.push(state.moodTitle, state.speechBubble, laLifeNow.kept && laLifeNow.kept.key); laLifeNow.shut = {}; } }, { key: 'never', weight: () => 0, async run() {} });
      await laLife(true); return JSON.stringify({ n, lets, went, said, kept: laLifeNow.kept });
    })()`));
    assert.deepEqual([r.n, r.lets, r.went, r.kept], [2, 0, [0], null]); assert.equal(r.said.length, 3, 'one other thing between'); assert.equal(r.said[0], 'Thinking of something else to do in LA'); assert.match(r.said[1], /come back to this first/); assert.equal(r.said[2], 'shop:surf');
  });
  it('the street shut: back to the street and by another way to the same place, twice if need be, the outing is not given up', async () => {
    const ctx = setup();
    const r = JSON.parse(await runInCtx(ctx, `(async () => { ${HELD} solidWayOutSteps = function* () { return { way: [{ x: 12003, z: 0 }] }; }; let n = 0; const said = [];
      laWalkLocal = async pts => { said.push(state.moodTitle, laLifeNow.shutAt ? laLifeNow.shutAt.length : 0); if (++n < 3) throw ${wall}; const q = pts[pts.length - 1]; indoorTrip.pos.x = 12000 + q.x; indoorTrip.pos.z = q.z; };
      return JSON.stringify([await laGoTo('cafe'), n, laLifeNow.at, lets, laLifeNow.shutAt.length, Boolean(laLifeNow.shut), state.moodTitle]); })()`));
    assert.deepEqual(r, [true, 3, 'cafe', 0, 2, false, 'At Café Solana']);
  });
  it('shut in on every side, looked at twice: only then let out', async () => {
    const ctx = setup();
    const r = JSON.parse(await runInCtx(ctx, `(async () => { ${HELD} let looks = 0; solidWayOutSteps = function* () { looks++; return { inside: [{ x: 12001, z: 0 }], through: { x: 12002, z: 0 }, way: [{ x: 12009, z: 0 }] }; };
      const ok = await laTurnBack(${wall}, 'x'); return JSON.stringify({ ok, looks, went }); })()`));
    assert.deepEqual(r, { ok: true, looks: 2, went: [1, 'let out', 2, 9] });
  });
  it('and when the thing is gone at the second look, not even then', async () => {
    const ctx = setup();
    const r = JSON.parse(await runInCtx(ctx, `(async () => { ${HELD} let looks = 0; solidWayOutSteps = function* () { return looks++ ? { way: [{ x: 12004, z: 0 }] } : { inside: [], through: { x: 12002, z: 0 }, way: [] }; };
      await laTurnBack(${wall}, 'x'); return JSON.stringify({ lets, went }); })()`));
    assert.deepEqual(r, { lets: 0, went: [4] });
  });
  it('on his way to the station he takes the other way, and the trip home goes on', async () => {
    const ctx = setup('leaving-la');
    const r = JSON.parse(await runInCtx(ctx, `(async () => { ${HELD} solidWayOutSteps = function* () { return { way: [] }; }; let n = 0; const tried = []; indoorTrip.pos.x = 12060;
      laWalkLocal = async pts => { tried.push(laLifeNow.bridge); if (++n < 3) throw ${wall}; const q = pts[pts.length - 1]; indoorTrip.pos.x = 12000 + q.x; indoorTrip.pos.z = q.z; };
      return JSON.stringify([await laLifeStop(), n, laLifeNow.at, tried[1], lets]);
    })()`));
    assert.deepEqual(r, [true, 3, 'station', true, 0]);
  });
});
