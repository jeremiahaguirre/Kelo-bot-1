'use strict';
// The grader and the wrecker stopped 3.3 u short of their bays, crooked: "near enough" ended the drive while it was still rolling in. And in a full yard the
// wrecker's bay has its nose on the gasoline pump's place: the pickup never got its fuel (js/vehicles.js waitForDriveArrival, js/fueldepot.js fuelLinePlaces)
const { it } = require('node:test'), assert = require('node:assert/strict'), { loadBundle } = require('./bundle-sandbox');
const roll = (home, bay = null) => loadBundle().run(`(async () => { let t = 0; driveGameMs = () => t; const go = []; setTimeout = f => { go.push(f); return 1; };
  state.vehicles = [{ id: 'g', name: 'A motor grader', kind: 'grader', x: 0, z: 10 }]; state.riding = 'g'; state.ridingMode = 'land'; state.botPos = { x: 0.7, z: 10 }; state.targetPos = { x: 0, z: 0 };
  drvRiding = () => ({ len: 16, half: 2.6 }); manState.traj = { exact: false }; returningVehicleHome = ${home}; homeBayFor = () => (${JSON.stringify(bay)}); let done = null; waitForDriveArrival().then(r => { done = r; });
  for (let i = 0; i < 400 && done === null; i++) { t += 100; state.botPos.z -= 0.2; const f = go.splice(0); f.forEach(q => q()); await null; await null; }
  return JSON.stringify([done, +Math.hypot(state.botPos.x, state.botPos.z).toFixed(1)]); })()`).then(JSON.parse);
it('home to its bay: it rolls on while that brings it nearer; elsewhere near enough is there', async () => {
  const home = await roll(true), out = await roll(false);
  assert.equal(home[0], true); assert.ok(home[1] < 1.2, 'stopped ' + home[1] + ' u off');
  assert.equal(out[0], true); assert.ok(out[1] > 2.5 && out[1] <= 4, 'stopped ' + out[1] + ' u off');
});
it('home from a practice run it is its own bay too: it stopped 3 u short of it and drove round the whole plant once more to park', async () => {
  const own = await roll(false, { x: 0, z: 0 }), other = await roll(false, { x: 30, z: 0 });
  assert.equal(own[0], true); assert.ok(own[1] < 1.2, 'stopped ' + own[1] + ' u off'); assert.ok(other[1] > 2.5, 'another place: near enough, ' + other[1]);
});
const pump = wrecker => JSON.parse(loadBundle().run(`(() => { const v = { id: 'p', name: 'A pickup truck', kind: 'pickup', x: 8, z: -151, rotY: 3 }, w = { id: 'w', name: 'A heavy wrecker tow truck', kind: 'wrecker', x: -0.5, z: ${wrecker}, rotY: -Math.PI / 2 };
  state.vehicles = [v, w]; vehicleMeshes.p = {}; drvSize = () => ({ half: 1.7, len: 7.5 }); vsExtent = undefined; const P = FUEL_DEPOT.pumps.gasoline; return JSON.stringify(fuelLinePlaces(v, { x: P.x, z: P.z - 7.6 }, P)); })()`));
it('the wrecker in its bay by the gasoline pump: the pickup draws up alongside the pump, within the hose and clear of it', () => {
  const nose = q => Math.abs(q.rotY + Math.PI / 2) < 0.01, shut = pump(-161), open = pump(-190);
  assert.ok(shut.length && !nose(shut[0]), JSON.stringify(shut)); assert.equal(shut[0].rotY, Math.PI);   // (it comes from the east, and goes on west)
  assert.ok(Math.abs(shut[0].z + 149.9) < 0.01 && shut[0].z + 1.7 < -145.6 - 1.3 - 0.7);
  assert.equal(open.length, 5); assert.ok(nose(open[0]) && nose(open[1]) && !nose(open[2]) && nose(open[4]));   // (the nose-on places first, as before)
});
it('told to stand still where he is, he does not forget that there was a way to the place he is going to', async () => {
  const had = JSON.parse(await loadBundle().run(`(async () => { let t = 0; driveGameMs = () => t; const go = []; setTimeout = f => { go.push(f); return 1; }; driveMuchLonger = () => false; arrivalRadius = () => 0.2;
    state.vehicles = [{ id: 's', name: 'A snowmobile', kind: 'snowmobile', x: 0, z: 0 }]; state.riding = 's'; state.ridingMode = 'snow'; state.botPos = { x: 0, z: 0 }; const out = []; drvState.keepHad = null;
    waitForDriveArrival.call(null, (state.targetPos = { x: 0, z: 60 }, 1e6)); for (const to of [{ x: 0, z: 60 }, { x: 0, z: 5 }, { x: 0, z: 1 }]) { state.targetPos = to; currentPath = [{ ...to }]; for (let i = 0; i < 30; i++) { t += 100; go.splice(0).forEach(q => q()); await null; } out.push(drvState.keepHad && drvState.keepHad.z); }
    return JSON.stringify(out); })()`));
  assert.deepEqual(had, [60, 60, 60]);
});
it('held up right by the pump the line-up comes next at once; shut out far off he keeps on for the pump', async () => {
  const drives = stopsAt => loadBundle().run(`(async () => { const v = { id: 'x', name: 'A concrete mixer truck', kind: 'mixer', x: 100, z: -57, rotY: 0 }, bay = { x: -11, z: -156.1 }, out = [];
    state.vehicles = [v]; state.riding = null; fuelLinePlaces = () => [{ x: -10, z: -156.1, rotY: 0 }];
    driveVehicle = async (q, to, l, o) => { const keeps = !(o && o.oneOf); out.push((o && o.rotY !== undefined ? 'line-up' : 'plain') + (keeps ? ' keeps on' : '')); if (!keeps) { Object.assign(v, ${JSON.stringify(stopsAt)}); return false; } v.x = to.x; v.z = to.z; return true; };
    const ok = await fuelToPump(v, bay, 'To the pump', null); return JSON.stringify([ok, out]); })()`).then(JSON.parse);
  assert.deepEqual(await drives({ x: -6.4, z: -150 }), [true, ['plain', 'line-up keeps on']]);
  assert.deepEqual(await drives({ x: 90, z: -57 }), [true, ['plain', 'plain keeps on']]);
});
