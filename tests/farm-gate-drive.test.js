'use strict';
// js/driving.js drvFarmGateWay: a vehicle goes through the farm's fence only by its gate, which he opens; on one side of it nothing changes (BUG-354)
const { it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

const { run } = loadBundle();
const way = (from, to, more = '') => JSON.parse(run(`(() => { state.farm = farmDefaultState(); state.farm.site = { ...FARM_SITE_CANDIDATES.find(s => s.id === 'east'), y: 1.3 };
  Object.assign(state.farm.land, { cleared: 1, graded: 1, drained: 1, fenced: 1, lane: 1, stones: 1 }); worldObstacles = []; drvOtherVehicles = () => []; drvOffGridGrade = () => false;
  const me = { half: 1.9, len: 9, turnR: 6, kind: 'dumptruck', v: { id: 'd' } }; let wide = 0; const w = drvWideLeg; drvWideLeg = (...a) => { wide++; return w(...a); };
  farmGateRt.k = 0; ${more}; const from = ${JSON.stringify(from)}, to = ${JSON.stringify(to)}; state.riding = 'd'; state.botPos = { ...from }; drvRiding = () => me; drvForKelo = () => true; drvAskAhead = (f, a, b) => f(a, b);
  const path = findPath(from, to), S = farmSite(), out = { path, wide, stop: farmGateStop('out', true, false), held: farmGateStop('in', true, false), wire: 0 }; drvWideLeg = w;
  let a = from; for (const q of path) { for (let k = 1; k <= 100; k++) { const x = a.x + (q.x - a.x) * k / 100, z = a.z + (q.z - a.z) * k / 100, px = a.x + (q.x - a.x) * (k - 1) / 100, pz = a.z + (q.z - a.z) * (k - 1) / 100;
    if (farmInSite(x, z, 0) !== farmInSite(px, pz, 0)) out.wire += farmGateOpen() && Math.abs(z - farmGatePoint().z) < 4 ? 0 : 1; } a = q; }
  return JSON.stringify(out); })()`));
const end = r => r.path[r.path.length - 1], at = (p, q) => Math.hypot(p.x - q.x, p.z - q.z) < 0.5;

it('with the gate shut he stops short of it, coming in and going out, from near and from far', () => {
  for (const me of ['', "me.artic = true; me.len = 20"]) {
    const near = way({ x: 300, z: -24 }, { x: 352, z: -36 }, me), far = way({ x: 200, z: -24 }, { x: 352, z: -36 }, me), out = way({ x: 352, z: -36 }, { x: 200, z: -24 }, me);
    for (const r of [near, far, out]) assert.equal(r.wire, 0, JSON.stringify(r));
    assert.ok(at(end(near), near.stop) && at(end(far), far.stop) && at(end(out), out.held), JSON.stringify([near, far, out]));
  }
});
it('with the gate open he drives through it', () => {
  const r = way({ x: 300, z: -24 }, { x: 352, z: -36 }, 'farmGateRt.k = 1'), out = way({ x: 352, z: -36 }, { x: 200, z: -24 }, 'farmGateRt.k = 1');
  assert.ok(at(end(r), { x: 352, z: -36 }) && at(end(out), out.stop) && !r.wire && !out.wire, JSON.stringify([r, out]));
});
it('both on one side of the fence: the wide way as before', () => {
  for (const [a, b] of [[{ x: 330, z: -40 }, { x: 420, z: -60 }], [{ x: 180, z: -24 }, { x: 290, z: -40 }]]) assert.ok(way(a, b).wide > 0);
});
it('a drive to somewhere goes on after the gate: while he is out of the cab opening it, his own spot is no arrival (no combine got from the farm to the garage hall)', () => {
  const r = JSON.parse(loadBundle().run(`(() => { const T = [], st = setTimeout, ride = state.riding; setTimeout = f => { T.push(f); return 0; }; const tick = () => { const q = T.splice(0); q.forEach(f => f()); }; let got = null;
    try { state.riding = null; state.botPos = { x: 336, z: -20 }; state.targetPos = { ...state.botPos }; farmGateRt.busy = true; const seen = []; waitForDriveArrival(600000, 40000).then(v => { got = v; }); const first = T.length; tick(); tick(); seen.push(T.length);
      farmGateRt.busy = false; state.riding = 'd'; state.targetPos = { x: 86, z: -120 }; tick(); seen.push(T.length); state.botPos = { x: 86, z: -120 }; tick(); return JSON.stringify({ first, seen, left: T.length }); } finally { setTimeout = st; farmGateRt.busy = false; state.riding = ride; } })()`));
  assert.deepEqual(r, { first: 1, seen: [1, 1], left: 0 });
});
it('the way through is planned on a map that has looked at the gate again: the leaf stood on it as it hung shut, and the grain truck never left the farm (BUG-602)', async () => {
  const { run } = loadBundle();
  const r = JSON.parse(await run(`(async () => { state.farm = farmDefaultState(); state.farm.site = { ...FARM_SITE_CANDIDATES.find(s => s.id === 'east'), y: 1.3 }; Object.assign(state.farm.land, { cleared: 1, graded: 1, drained: 1, fenced: 1, lane: 1, stones: 1 });
    const did = []; vsLandAgain = async (x0, z0, x1, z1) => { await 0; did.push([x0, z0, x1, z1]); }; farmGateWay = () => { did.push('way'); return null; }; farmGateShunt = async () => { did.push('shunt'); return null; };
    await farmGateThrough({ id: 'd' }, 'out'); return JSON.stringify({ did, G: farmGatePoint(), half: FARM_GATE_HALF_W }); })()`));
  assert.deepEqual(r.did.slice(1), ['way', 'shunt']);
  const [x0, z0, x1, z1] = r.did[0], w = 2 * r.half;   // (the leaf: shut across the gate, open into the farm)
  assert.ok(x0 <= r.G.x - 1 && x1 >= r.G.x + w && z0 <= r.G.z - r.half && z1 >= r.G.z + r.half, JSON.stringify(r));
});
it('between the shut gate and the spot he opens it from: straight back to that spot first, by the roll; not from further off, on foot, with the gate open or on his way out', async () => {
  const { run } = loadBundle();
  const r = JSON.parse(await run(`(async () => { state.farm = farmDefaultState(); state.farm.site = { ...FARM_SITE_CANDIDATES.find(s => s.id === 'east'), y: 1.3 }; Object.assign(state.farm.land, { cleared: 1, graded: 1, drained: 1, fenced: 1, lane: 0.25, stones: 1 });
    const v = { id: 'd' }, yard = farmWorld(9, FARM_GATE_DM), stop = farmGateStop('out', true, false), real = ownSideRoll, out = []; ownSideRoll = async (w, fits) => { for (let d = 0.4; d <= 10; d += 0.4) { const q = { x: state.botPos.x - d, z: state.botPos.z }; if (fits(q)) { out.push([+d.toFixed(1), +Math.hypot(q.x - stop.x, q.z - stop.z).toFixed(1)]); return true; } } return false; };
    const go = async (p, to, more = {}) => { state.riding = 'riding' in more ? more.riding : 'd'; farmGateRt.k = more.k || 0; state.botPos = { ...p }; return await farmGateBack(v, to); };
    try { const r = [await go({ x: 311.8, z: -24 }, yard), await go({ x: 300, z: -24 }, yard), await go({ x: 311.8, z: -24 }, yard, { k: 1 }), await go({ x: 311.8, z: -24 }, yard, { riding: null }), await go({ x: 311.8, z: -24 }, { x: 250, z: -22 }), await go(yard, { x: 250, z: -22 })]; return JSON.stringify({ r, out }); }
    finally { ownSideRoll = real; state.riding = null; farmGateRt.k = 0; } })()`));
  assert.deepEqual(r.r, [true, false, false, false, false, false]); assert.equal(r.out.length, 1); assert.ok(r.out[0][0] > 3 && r.out[0][1] < 3, JSON.stringify(r.out));
});
