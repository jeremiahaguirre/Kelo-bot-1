'use strict';
// BUG-513: the big build's forklift came home by the road, stood back to front in its bay, and had no way out of it for the next pallet
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');
const START = `const C = FORKLIFT_CHARGER.park, v = { id: 'f', kind: 'forklift', name: 'An electric workshop forklift', x: 10, z: -26.9, rotY: 0, plugged: false }, calls = [];
  state.vehicles = [v]; state.botPos = { x: 0, z: 0 }; state.riding = null; for (const k in vehicleMeshes) delete vehicleMeshes[k]; vehicleMeshes.f = { position: { x: v.x, y: 0, z: v.z }, rotation: { y: 0 }, userData: { load: { children: [] } } }; renderAllUI = () => {}; savePersistentBrainState = () => {}; forkliftChargerShow = () => {}; theForklift = () => v; flSpotSeen = () => false; forkliftBusy = false;`;
const J = async (run, code) => JSON.parse(await run(`(async () => { ${START} ${code} })()`));
test('from out of doors it goes home through the hangar and in by the indoor way', async () => {
  const { run } = loadBundle();
  assert.deepEqual(await J(run, `driveVehicle = async (q, at, label, o) => { calls.push('drive'); state.riding = 'f'; return true; }; forkliftHomeInside = async () => { calls.push('inside'); state.riding = null; v.plugged = true; return true; };
    const r = await forkliftToCharger(v); return JSON.stringify([r, calls, v.plugged]);`), [true, ['drive', 'inside'], true]);
});
test('back to front in its bay it is put right while nobody sees it, never before his eyes or under him', async () => {
  const { run } = loadBundle();
  assert.deepEqual(await J(run, `Object.assign(v, { x: C.x - 0.15, z: C.z, rotY: -0.11 }); const out = [];
    flSpotSeen = () => true; out.push(forkliftStandRight()); flSpotSeen = () => false; state.botPos = { x: C.x + 3, z: C.z }; out.push(forkliftStandRight()); state.botPos = { x: 0, z: 0 }; state.riding = 'f'; out.push(forkliftStandRight()); state.riding = null; out.push(forkliftStandRight(), v.rotY === C.rotY, forkliftStandRight()); return JSON.stringify(out);`), [false, false, false, true, true, false]);
});
test('left at a big project it is away, whether it still counts as plugged in or not', async () => {
  const { run } = loadBundle();
  assert.deepEqual(await J(run, `v.plugged = true; const a = forkliftAway(v); Object.assign(v, { x: C.x, z: C.z }); return JSON.stringify([a, forkliftAway(v)]);`), [true, false]);
});
test('left with its forks against the pallet by the lane it is set back to where it lines up, unseen; under the pallet from elsewhere it is not touched', async () => {
  const { run } = loadBundle();
  assert.deepEqual(await J(run, `const out = []; Object.assign(v, { x: 10, z: -31.43, rotY: 1.504 }); state.botPos = { x: 8, z: -31 }; out.push(forkliftStandRight()); state.botPos = { x: 200, z: 200 }; out.push(forkliftStandRight(), +v.z.toFixed(1), forkliftStandRight());
    Object.assign(v, { x: 10, z: -31.43, rotY: 0 }); out.push(forkliftStandRight()); return JSON.stringify(out);`), [false, true, -26.9, false, false]);
});
