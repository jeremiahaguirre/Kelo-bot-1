'use strict';
// js/machinepark.js: a place for each heavy machine, clear of the next one with room for him to walk in between, and an old save's
// machines (6.4 u apart, BUG-233) moved there once.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx } = require('./harness');

const NAMES = ['A tandem vibratory asphalt roller', 'A tracked asphalt paver with a heated screed', 'A concrete mixer truck', 'A single-drum vibratory soil compactor',
  'A dump truck', 'A KX308 excavator', 'A motor grader with a 14 ft moldboard', 'A crawler bulldozer with a six-way blade'];
function park() {
  const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/agenda.js', 'js/postoffice.js', 'js/vehicles.js', 'js/roadworks.js', 'js/machinepark.js'], { sleep: () => Promise.resolve(), setInterval: () => 0, clearInterval() {}, HMA_TONNES: 10 });
  runInCtx(ctx, `var getAnalyticalGroundHeight = () => 0.5, townBuildingAt = () => false, mapLayoutCovers = () => false, keloRoadAt = () => ({ through: false }), onRunwayReserve = () => false;
    var PATH_MIN_X = -120, PATH_MAX_X = 120, PATH_MIN_Z = -200, PATH_MAX_Z = 60; renderVehicles3D = () => {}; state.vehicles = []; state.toolInventory = ${JSON.stringify(NAMES)};`);
  return ctx;
}
const J = (ctx, js) => JSON.parse(runInCtx(ctx, `JSON.stringify(${js})`));
// the least gap between two heavy machines as they stand, by the room each takes (its nose south: its width lies along x)
const gaps = ctx => {
  const B = J(ctx, 'state.vehicles.map(v => ({ k: v.kind, z: v.z, b: parkRoomBox(parkRoomOf(v.kind), v.x, v.z, v.rotY) }))').sort((p, q) => p.b.x - q.b.x);
  return B.slice(1).map((q, i) => ({ who: B[i].k + ' - ' + q.k, gap: +((q.b.x - q.b.hw) - (B[i].b.x + B[i].b.hw)).toFixed(2) }));
};

describe('the Machine Park', () => {
  it('gives each new machine its place, with room to walk in between', () => {
    const ctx = park();
    for (const n of NAMES) assert.ok(runInCtx(ctx, `registerVehicle(${JSON.stringify(n)})`), n);
    const own = J(ctx, 'MACHINE_PARK_OWN'), ownZ = J(ctx, 'PARK_OWN_Z');
    for (const v of J(ctx, 'state.vehicles.map(v => ({ kind: v.kind, x: v.x, z: v.z }))')) if (own[v.kind]) assert.deepEqual([v.x, v.z], [own[v.kind], ownZ[v.kind] || -161], v.kind);
    for (const g of gaps(ctx)) assert.ok(g.gap >= 2.3, `${g.who}: ${g.gap}`);
  });
  it('gives every vehicle an id of its own, however fast they come', () => {
    const ctx = park();
    runInCtx(ctx, `{ const n = Date.now(); Date.now = () => n; Math.random = () => 0.5; }`);
    runInCtx(ctx, `registerVehicle(${JSON.stringify(NAMES[0])}); registerVehicle(${JSON.stringify(NAMES[1])});`);
    assert.equal(new Set(J(ctx, 'state.vehicles.map(v => v.id)')).size, 2);
  });
  it('an old save: every machine on the old places comes to its new one, once, and none stands in another', () => {
    for (const turn of [0, 3, 5]) {
      const ctx = park();
      runInCtx(ctx, `state.machineParkV = 4; ${JSON.stringify(NAMES)}.forEach((n, i) => { const v = registerVehicle(n); v.x = PARK_V4_X[(i * 3 + ${turn}) % 10]; v.z = -161; v.rotY = -Math.PI / 2; }); parkMoveOld();`);
      assert.equal(runInCtx(ctx, 'state.machineParkV'), 6);
      for (const v of J(ctx, 'state.vehicles.map(v => ({ kind: v.kind, x: v.x, own: MACHINE_PARK_OWN[v.kind] }))')) { assert.ok(Math.abs(v.x) < 100, v.kind + ' has a place'); if (v.own) assert.equal(v.x, v.own, v.kind); }
      for (const g of gaps(ctx)) assert.ok(g.gap >= 2.3, `${g.who}: ${g.gap}`);
      const was = J(ctx, 'state.vehicles.map(v => v.x)');
      runInCtx(ctx, 'state.vehicles[0].x = 54.2; parkMoveOld();');
      assert.deepEqual(J(ctx, 'state.vehicles.map(v => v.x)').slice(1), was.slice(1)); assert.equal(runInCtx(ctx, 'state.vehicles[0].x'), 54.2, 'only once');
    }
  });
  it('an old save: they stand on their new places as soon as it is loaded, not seconds later in the picture', () => {
    const ctx = park();
    runInCtx(ctx, `for (const n of ${JSON.stringify(NAMES)}) registerVehicle(n); state.vehicles.forEach((v, i) => { v.x = [54.2, 60.6, 67, 73.4, 79.8, 8, 1.6, -4.8][i]; v.z = -161; }); state.machineParkV = 4; loadPersistentBrainState();`);
    assert.equal(J(ctx, 'state.machineParkV'), 6);
    for (const g of gaps(ctx)) assert.ok(g.gap >= 2.3, `${g.who}: ${g.gap}`);
  });
  it('the lane at the end of Pass Road stays free, in a new game and in a save of before it (the low-loader turns west there with the jaw crusher on it)', () => {
    const lane = ctx => J(ctx, 'state.vehicles.map(v => ({ kind: v.kind, x: v.x, z: v.z }))').filter(v => v.x > 62.5 && v.x < 71 && v.z < -140);
    const fresh = park(); runInCtx(fresh, `for (const n of ${JSON.stringify(NAMES)}) registerVehicle(n);`);
    assert.deepEqual(lane(fresh), []);
    assert.deepEqual(J(fresh, `state.vehicles.filter(v => v.kind === 'soilroller' || v.kind === 'paver').map(v => [v.kind, v.x])`).sort(), [['paver', -0.5], ['soilroller', -34.5]]);   // (the tandem roller, here before it, has 8 as ever: the compactor pushes nobody on)
    const old = park();
    runInCtx(old, `for (const n of ${JSON.stringify(NAMES)}) registerVehicle(n); const at5 = { excavator: 52.4, dozer: 59.75, grader: 67.7, truck: 75.5, soilroller: 82.45 }; state.vehicles.forEach(v => { if (at5[v.kind]) { v.x = at5[v.kind]; v.z = -161; } }); state.machineParkV = 5; parkMoveOld();`);
    assert.deepEqual(lane(old), []);
    for (const v of J(old, 'state.vehicles.map(v => ({ kind: v.kind, x: v.x, own: MACHINE_PARK_OWN[v.kind] }))')) if (v.own) assert.equal(v.x, v.own, v.kind);
    for (const g of gaps(old)) assert.ok(g.gap >= 2.3, `${g.who}: ${g.gap}`);
  });
  it('one that is broken down, on the low-loader or left somewhere else stays where it is', () => {
    const ctx = park();
    runInCtx(ctx, `state.machineParkV = 4; const [a, b, c] = ['A dump truck', 'A KX308 excavator', 'A motor grader with a 14 ft moldboard'].map(n => registerVehicle(n));
      Object.assign(a, { x: 60.6, z: -161, broken: { part: 'battery' } }); Object.assign(b, { x: 67, z: -161, llHaul: { to: { x: 0, z: 0 } } }); Object.assign(c, { x: 72, z: -100 }); parkMoveOld();`);
    assert.deepEqual(J(ctx, 'state.vehicles.map(v => [v.x, v.z])'), [[60.6, -161], [67, -161], [72, -100]]);
  });
});
