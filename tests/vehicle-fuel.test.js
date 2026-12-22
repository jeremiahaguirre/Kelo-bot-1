// Real-size fuel use (coordinator, 2026-12-21): each machine's tank in litres and its L/100 km (or L/h at its travel
// speed) at 1.6 u/m, in one table (js/vehicles.js VEHICLE_FUEL, read by js/knowhow.js fuelPerUnit). At the old
// 0.9 % a unit a full tank went 111 u (69 m), and since a machine stops where its tank empties (tests/fuel-runs-dry)
// the quarry haul and the Bridge Lane-to-deck drive stopped part way (live: a dump truck out of diesel at (-92, -150)).
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { loadBundle } = require('./bundle-sandbox');

test('the table: every fuelled machine is in it, at real sizes, L/h rows consistent with their L/100 km', () => {
  const { run } = loadBundle();
  const r = JSON.parse(run(`JSON.stringify({ T: VEHICLE_FUEL, rules: GEAR_KNOWHOW.filter(g => g.fuel && g.fuel !== 'charge' && g.fuel !== 'propane').map(g => g.key) })`));
  for (const k of r.rules) assert.ok(r.T[k], `${k} has no row`);
  for (const [k, f] of Object.entries(r.T)) {
    assert.ok(f.tankL >= 5 && f.tankL <= 1000 && f.lPer100km > 0, `${k}: ${JSON.stringify(f)}`);
    if (f.lPerH) assert.ok(Math.abs(f.lPerH / f.kmh * 100 - f.lPer100km) <= 1, `${k}: ${f.lPerH} L/h at ${f.kmh} km/h is not ${f.lPer100km} L/100 km`);
  }
  // the coordinator's examples: a dump truck 40-50 L/100 km on 300-400 L, a pickup 12-15 L/100 km on 80 L
  assert.ok(r.T.truck.lPer100km >= 40 && r.T.truck.lPer100km <= 50 && r.T.truck.tankL >= 300 && r.T.truck.tankL <= 400);
  assert.ok(r.T.pickup.lPer100km >= 12 && r.T.pickup.lPer100km <= 15 && r.T.pickup.tankL === 80);
});

test('per unit: the dump truck at 45 L/100 km on 350 L, the balloon and e-scooter as before', () => {
  const { run } = loadBundle();
  const r = JSON.parse(run(`JSON.stringify({ truck: fuelPerUnit({ name: 'A dump truck', kind: 'truck' }), balloon: fuelPerUnit({ name: 'Hot Air Balloon', kind: 'air' }), old: FUEL_PER_UNIT })`));
  assert.ok(Math.abs(r.truck - 45 / 100000 / 1.6 / 350 * 100) < 1e-12, String(r.truck));
  assert.strictEqual(r.balloon, r.old);
});

test('on a full tank the drive from Bridge Lane over the deck to the east ramp and the quarry haul finish', () => {
  const { run, ctx } = loadBundle();
  ctx.__THREE = require('three');
  const r = JSON.parse(run(`JSON.stringify((() => {
    THREE = Object.assign({}, __THREE, { TextureLoader: function () { this.load = () => new __THREE.Texture(); } });
    if (typeof scene === 'undefined' || !scene) scene = new THREE.Group();
    renderAllUI = () => {};
    state.unlockedFeatures = Object.assign(state.unlockedFeatures || {}, { laExpansion: true }); railBridgeRampCache = null;
    railBuildProfile(); railBuild3D(); railBridgeBuild3D();
    const v = { id: 'veh-t', name: 'A dump truck', kind: 'truck', x: -20, z: -106, rotY: 0, fuel: 100 };
    state.vehicles = [v]; state.riding = v.id; state.ridingMode = 'land';
    const m = new THREE.Group(); m.add(new THREE.Mesh(new THREE.BoxGeometry(9.6, 4, 4))); m.position.set(v.x, 0, v.z); vehicleMeshes[v.id] = m;
    state.botPos.x = v.x; state.botPos.z = v.z;
    const p = findPath({ x: -20, z: -106 }, { x: 240, z: -121.6 });
    let len = 0, a = { x: -20, z: -106 }; for (const q of p) { len += Math.hypot(q.x - a.x, q.z - a.z); a = q; }
    // the low-loader's haul (fix/std-vehicles3 run 9: loaded at (20.9, -99.1), to the quarry at (-226, -226)), there
    // and back, at three times the straight line (its live route was under twice)
    const haul = 2 * 3 * Math.hypot(20.9 + 226, -99.1 + 226);
    return { len, partial: currentPathPartial, truck: fuelPerUnit(v), rig: fuelPerUnit({ name: LOWLOADER_ASK, kind: 'lowloader' }), haul };
  })())`));
  assert.ok(!r.partial && r.len > 400, `the route: ${r.len} u`);
  assert.ok(r.len * r.truck < 100, `the truck uses ${(r.len * r.truck).toFixed(2)} % of its tank`);
  assert.ok(r.haul * r.rig < 100, `the rig uses ${(r.haul * r.rig).toFixed(2)} % of its tank on the haul`);
  // and the old rate would not have done it
  assert.ok(r.len * 0.9 > 100 && r.haul * 0.9 > 100);
});
