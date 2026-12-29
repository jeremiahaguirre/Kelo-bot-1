'use strict';
// Jeremiah's own LA list of 15 December, played again (.claude/handoffs/la-check.md): what was wrong there and is cured
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, loadScript, runInCtx } = require('./harness');
const J = (ctx, src) => JSON.parse(runInCtx(ctx, `JSON.stringify((() => { ${src} })())`));
const kubers = () => {
  const ctx = createGameContext([]);
  runInCtx(ctx, `var LA_ROAD_HALF = 11.6, LA_WALK_W = 6.4, LA_CURB = 0.15, LA_LANE_INNER = 2.8, LA_ORIGIN = { x: 12000, z: 0 }, LA_BUILDERS = [], KELO_LEG_Y = 1.04, KELO_THIGH_R = 0.1;
    var indoorTrip = { pos: { x: 12000, y: 0.15, z: 0 } }, laTrip = { phase: 'la' }; function laOnReady() {}`);
  for (const f of ['latrain', 'lalife']) loadScript(ctx, `js/${f}.js`);
  // (the streets as built, js/lacity.js; the map ends at x 416 and z 310.8)
  runInCtx(ctx, `var hs = [{ z: -146, a: -272.5, b: 416 }, { z: 41.2, a: -272.5, b: 257.9 }, { z: 190.9, a: -272.5, b: 257.9 }], vs = [{ x: -156, a: -146, b: 310.8 }, { x: 95.7, a: -185.5, b: 310.8 }, { x: 257.9, a: -185.5, b: 310.8 }], crossings = [];
    hs.forEach(h => vs.forEach(v => crossings.push({ x: v.x, z: h.z }))); var W = { streets: { hs, vs, crossings }, bounds: { minX: 11500, maxX: 12416, minZ: -400, maxZ: 310.8 } };`);
  return ctx;
};
const PLACES = [[-297, -27], [-365, -17], [-291, 147], [-243, 77], [-243, 149], [95, -197], [275, 129], [111, 157], [-88, -197], [223, -77], [-41, -51]];

describe('a Kuber comes to him and goes on again, wherever he is in LA', () => {
  it('from every part of town to every other there is a ride: not from a dead end, where it cannot turn (the pier, the beach)', () => {
    const r = J(kubers(), `const P = ${JSON.stringify(PLACES)}.map(([x, z]) => laKuberStreetSpot(W, { x, z }, true)), flip = q => ({ ...q, dx: -q.dx, dz: -q.dz }), none = [];
      for (const p of P) for (const e of P) if (p !== e && ![[p, e], [p, flip(e)], [flip(p), e], [flip(p), flip(e)]].some(([a, b]) => laKuberRoute(W, a, b) && laKuberFar(W, a, true) && laKuberFar(W, b, false))) none.push([p.x, p.z, e.x, e.z]);
      return { none, west: Math.min(...P.map(p => p.x)) };`);
    assert.deepEqual(r.none, []); assert.ok(r.west >= -156, 'no stop in the dead ends by the beach');
  });
  it('it stops where no palm or lamp stands before its door, and stays clear of the crossings', () => {
    const r = J(kubers(), `const p = laKuberStreetSpot(W, { x: 275, z: 100 }, true), side = LA_ROAD_HALF + 1.4, palm = { x: p.x - p.dz * side, z: p.z + p.dx * side }; W.palmSpots = [palm];
      const q = laKuberSpotClear(W, p); return { was: laKuberSpotFree(W, p), is: laKuberSpotFree(W, q), moved: Math.hypot(q.x - p.x, q.z - p.z), cross: Math.min(...crossings.filter(c => c.x === q.x).map(c => Math.abs(c.z - q.z))) };`);
    assert.equal(r.was, false); assert.equal(r.is, true); assert.ok(r.moved > 0 && r.moved < 8, r.moved); assert.ok(r.cross >= 26);
  });
});

describe('what he is asked in the Talk tab', () => {
  it('"Uber to the pier" is an ask; a remark about Ubers is not', () => {
    const ctx = createGameContext([]); runInCtx(ctx, 'var state = {};'); loadScript(ctx, 'js/conversation.js'); runInCtx(ctx, `laUnlocked = () => true; laKuberAsk = () => ({ reply: 'yes', run: () => true });`);
    const ask = s => runInCtx(ctx, `Boolean(chatKuberAsk(${JSON.stringify(s)}))`);
    for (const s of ['Uber to the pier', 'call an Uber', 'Kelo, an Uber to the bank please', 'uber', 'go there by Uber', 'you could get there faster with an uber']) assert.equal(ask(s), true, s);
    for (const s of ['Uber is expensive', "don't take an uber", 'ubers are funny', 'my uncle drives for uber']) assert.equal(ask(s), false, s);
  });
  it('asked to run there he goes on foot; asked while a Kuber is on its way he says so; busy, he says at what', async () => {
    const ctx = kubers();
    const r = J(ctx, `laWorld = { places: { bank: { id: 'bank', name: 'the bank', door: { x: 0, z: 0 } }, cafe: { id: 'cafe', name: 'Café Solana', door: { x: 9, z: 0 } } } }; state = { moodTitle: 'On the observation deck' }; laGait = { hurry: false };
      laLifeNow.running = true; laRunAsk('run to the bank').run(); const e = laLifeNow.errand; laLifeNow.inAct = laLifeNow.arrivedInAct = true; laLifeNow.errand = null; const busy = laKuberAsk('call an uber to the bank').reply;
      laLifeNow.kuberRiding = true; laLifeNow.kuberTo = 'bank'; return { foot: e.foot, kuber: e.kuber, hurry: laGait.hurry, busy, same: laKuberAsk('call an uber').reply, other: laKuberAsk('uber to the cafe').reply };`);
    assert.deepEqual([r.foot, r.kuber, r.hurry], [true, false, true]); assert.match(r.busy, /^I'm on the observation deck\. I'll finish up here/);
    assert.equal(r.same, 'My Kuber to the bank is already on its way!'); assert.match(r.other, /already on its way\. I'll call another one to Café Solana/);
  });
});

it('sent to the pier he calls it the pier; in a car to the bank he was walking to, he still does there what he went for', async () => {
  const ctx = kubers();
  const r = JSON.parse(await runInCtx(ctx, `(async () => { state = { moodTitle: '' }; laGait = { hurry: false }; laWait = async () => {}; LA_ACTIVITIES.length = 0; const did = [];
    laWorld = { places: { bank: { id: 'bank', name: 'the bank', door: {} }, pierObs: { id: 'pierObs', name: 'the observation deck', door: {} } } }; laGoTo = async id => { laLifeNow.at = id; laLifeNow.arrivedInAct = true; return true; };
    LA_ACTIVITIES.push({ key: 'x', place: 'bank', weight: () => 1, run: async () => { did.push('x'); } }, { key: 'atm', place: 'bank', weight: () => 1, run: async W => { await laGoTo('bank'); did.push('atm'); } });
    laLifeNow.meant = 'atm'; laLifeNow.running = true; laErrand('bank', true); await laErrandRunOne(); const key = laLifeNow.did[0];
    const reply = laKuberAsk('uber to the pier').reply; laErrand('pierObs', true, false, laSay('uber to the pier', 'pierObs')); await laErrandRunOne(); return JSON.stringify({ did, key, reply, card: laPlaceSaid(laWorld, 'pierObs'), bubble: state.speechBubble, deck: laSay('the observation deck on the pier', 'pierObs') }); })()`));
  assert.deepEqual([r.did, r.key, r.card, r.deck], [['atm'], 'atm', 'the pier', null]); assert.match(r.reply, /to the pier right now/); assert.match(r.bubble, /at the pier!/);
});

it('along a long pavement he keeps to his own side of it and drifts: another line each time, never off it', () => {
  const ctx = createGameContext([]); runInCtx(ctx, 'function laOnReady() {}'); for (const f of ['latrain', 'latrip', 'lamap', 'lacity']) loadScript(ctx, `js/${f}.js`);
  const r = J(ctx, `const nx = 100, nz = 4, g = new Uint8Array(nx * nz).fill(1), lat = new Uint8Array(nx * nz).map((_, i) => ((i / nx) | 0) * 85), M = { x0: 0, z0: 0, cell: 1.6, nx, nz, g, lat }; g[2 * nx + 40] = 0;
    let s = 5; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647, a = { x: 4, z: 0.8, y: LA_CURB, kind: 1 }, b = { x: 150, z: 0.8, y: LA_CURB, kind: 1 }, ways = [0.1, 0.5, 0.9].map(l => laWalkOwnLine(M, [a, b], l, rnd));
    return ways.map(w => ({ n: w.length, z: w.slice(1, -1).reduce((t, p) => t + p.z, 0) / (w.length - 2), end: w[w.length - 1].x, clear: w.every((p, i) => !i || laWalkClear(M, w[i - 1].x, w[i - 1].z, p.x, p.z, 1)) }));`);
  assert.ok(r.every(w => w.clear && w.n > 5 && w.end === 150)); assert.ok(r[1].z - r[0].z > 0.8 && r[2].z - r[1].z > 0.8, JSON.stringify(r));
});
