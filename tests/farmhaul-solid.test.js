'use strict';
// js/farmhaul.js, js/scriptmoves.js: the livestock hauler waits short of what is in its way, goes on when that is gone, and is solid to the others.
const { it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path'), vm = require('vm'), THREE = require('three');

function world() {
  const scene = new THREE.Scene();
  const ctx = vm.createContext({ THREE, Math, Map, Set, Infinity, console, performance: { now: () => ctx.t }, t: 0, window: { addEventListener() {} }, setTimeout, state: { vehicles: [], riding: null, botPos: { x: 500, z: 500 } }, vehicleMeshes: {}, notes: [],
    keloGroup: { position: { x: 500, z: 500, y: 0 } }, getIslandGroundHeight: () => 0, getAnalyticalGroundHeight: () => 0, drvNote(w, e) { ctx.notes.push([w, e]); }, renderAllUI() {}, keloClock: () => { const t0 = ctx.t; return () => ctx.t - t0; },
    keloNextFrame: async () => { ctx.t += 50; ctx.each && ctx.each(); }, FARM_U: 1.6, FARM_HAUL_DIM: { truckL: 5.9, hitch: 4.4, trailerL: 7.3, neckL: 2.2, rigL: 13.9 }, farmFastK: () => 1, solid: { pass: 9, grid: new Map(), frames: 1e4 }, SOLID: { CELL: 2 }, rayFastBuild() {}, drvOtherVehicles: () => [] });
  for (const f of ['farmhaul', 'vehiclesolid', 'scriptmoves']) vm.runInContext(fs.readFileSync(path.join(__dirname, `../js/${f}.js`), 'utf8'), ctx);
  const body = (len, x) => { const g = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(len, 2, 2.6)); m.position.set(x, 1, 0); g.add(m); scene.add(g); return g; };
  ctx.rig = [body(9, -4.5), body(15, -7.5)]; ctx.rig.forEach(m => { m.visible = false; });
  vm.runInContext('farmHaulV.truck = rig[0]; farmHaulV.trailer = rig[1]; farmHaulV.trailer.visible = false;', ctx);
  ctx.car = (id, x, z) => { const g = body(7, 0); g.position.set(x, 0, z); ctx.vehicleMeshes[id] = g; ctx.state.vehicles.push({ id, name: 'A ' + id, kind: 'pickup', x, z, rotY: 0 }); return g; };
  ctx.ask = code => vm.runInContext(code, ctx);
  return ctx;
}
const WAY = '[{ x: 0, z: 0 }, { x: 100, z: 0 }]';

it('measured although it is hidden, and it sees what stands on its way and what does not', () => {
  const w = world(); w.car('pickup', 60, 0); w.car('van', 30, 20);
  assert.deepEqual([...w.ask(`farmHaulSolidOn() && farmHaulInWay([[${WAY}, false, 0]])`)], ['pickup']);
  assert.equal(w.rig[0].visible, false);
});

it('it stops short of a vehicle on its way, and drives on to the end once that is gone', async () => {
  const w = world(), g = w.car('pickup', 60, 0); let near = Infinity, waited = 0;
  w.each = () => { const gap = g.position.x - 3.5 - w.rig[0].position.x; if (g.position.z === 0) near = Math.min(near, gap); if (w.ask('Boolean(farmHaulV.run && farmHaulV.run.held)')) waited++; if (w.t > 30000) g.position.z = 40; };
  assert.equal(await w.ask(`farmHaulDrive(${WAY}, false, 4.2)`), true);
  assert.ok(near > 1.5 && near < 6, `stood ${near} short of it`); assert.ok(waited > 50, 'it waited');
  assert.ok(Math.abs(w.rig[0].position.x - 100) < 0.01, 'and got to the end');
});

it('one that never goes: the drive ends where it stands', async () => {
  const w = world(); w.car('pickup', 60, 0);
  assert.equal(await w.ask(`farmHaulDrive(${WAY}, false, 4.2)`), false);
  assert.ok(w.rig[0].position.x < 56 && w.rig[0].position.x > 45);
});

it('it is as solid as any vehicle to the last check and, standing, to the planners', () => {
  const w = world(); w.ask(`farmHaulSolidOn(); farmHaulPlace(${WAY}, 50, false)`);
  const near = w.ask('(() => { const o = []; vsVehiclesNear(45, 0, 5, new Set(), o); return o; })()');
  assert.deepEqual([...near].map(q => q.id).sort(), ['haul-trailer', 'haul-truck']);
  assert.equal(w.ask('drvOtherVehicles(null)').length, 2);
  assert.equal(w.ask('farmHaulV.run = { s: 50 }, drvOtherVehicles(null)').length, 0, 'on its way it is no reason to plan another route');
});

it('while it comes through the gate he stands clear of it: at the latch where there is room, else further in, not across the next fence', () => {
  const w = world();
  // (a gate at x 0, the lane straight in along z 0; the rig comes up to it straight, or round a corner as at the west farm, its trailer cutting in)
  w.ask('var FARM_GATE_HALF_W = 4; farmGateSpot = (a, along = 0) => ({ x: a * 1.6, z: -along * 1.6 }); farmGateLatch = () => farmGateSpot(1.8, -2.2); pointBlocked = () => false;');
  const run = P => JSON.parse(w.ask(`(() => { const P = ${P}, sG = farmHaulLen(P) - 80, p = farmHaulAside(P, sG); let d = Infinity;
    for (let s = sG - 25; s <= sG + 45; s++) { const T = farmHaulPose(P, s, false); for (const [a, b] of [[T.f, T.h], [T.h, T.r]]) for (let k = 0; k <= 1; k += 0.05) d = Math.min(d, Math.hypot(a.x + (b.x - a.x) * k - p.x, a.z + (b.z - a.z) * k - p.z)); }
    return JSON.stringify([p, d]); })()`));
  const [p, d] = run('[{ x: -60, z: 0 }, { x: 80, z: 0 }]'), [q, e] = run('[{ x: -40, z: 60 }, { x: 0, z: 0 }, { x: 80, z: 0 }]');
  assert.ok(Math.abs(p.x - 2.88) < 0.01 && Math.abs(p.z - 3.52) < 0.01, 'at the latch: ' + JSON.stringify(p)); assert.ok(d > 3.2);
  assert.ok(e > 3.2, 'clear of the rig: ' + e); assert.ok(q.x > 5 && Math.abs(q.z - 3.52) < 0.01, 'further in: ' + JSON.stringify(q));
});
