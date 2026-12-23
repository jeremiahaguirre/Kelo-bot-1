'use strict';
// Walks and moves whose result used to be ignored: the side ditches (js/earthworks.js) and wading (js/vehicles.js).
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

test('the excavator digs only where it got to, and the next try carries on from there', async () => {
  const { ctx, run } = loadBundle();
  await run(`(async () => {
    const ex = { id: 'ex', name: 'An excavator', x: 0, z: 0, rotY: 0 }, digs = [];
    state.vehicles = [ex]; state.botPos = { x: 0, z: 0 };
    rwEdit = () => ({ x: 0, z: 0, toX: 26, toZ: 0 }); rwGearOwned = () => ex; rwSecRange = () => [0, 1];
    driveVehicle = async () => true; keloAtVehicle = () => true; vehClimbIn = vehClimbOut = async () => {}; renderVehicles3D = earthFlush = () => {};
    excavatorCycle = async (v, dig) => { digs.push([Math.round(dig.x), Math.sign(dig.z)].join()); };
    let left = 4;
    waitForArrival = async () => { if (left-- <= 0) return false; state.botPos = { ...state.targetPos }; return true; };
    const t = { data: { width: 5.6 } };
    let base = 0; const push = [];
    const first = await RW_STEP_RUN.drain(t), n = digs.length, at = { ...t.data.ditchAt };
    left = 1e9;
    rwSay = () => {}; rwDrive = async () => { base++; return false; };   // (the plain step after it: not under test)
    const second = await RW_STEP_RUN.drain(t);
    globalThis.__r = JSON.stringify({ first, n, at, digs, base, riding: state.riding, left: t.data.ditchAt || null });
  })()`);
  const r = JSON.parse(ctx.__r);
  assert.equal(r.first, 'unreachable');
  assert.equal(r.n, 4, 'four places reached, four dug');
  assert.equal(r.at.side, 1);
  assert.equal(r.digs.length, new Set(r.digs).size, 'no place dug twice');
  assert.equal(r.digs.length, 22, 'both sides, end to end');
  assert.equal(r.base, 1, 'then the rest of the step');
  assert.equal(r.riding, null);
  assert.equal(r.left, null);
});

test('wading: no deep water without getting to the shore, and back to the sand when he gets no further in', async () => {
  const { ctx, run } = loadBundle();
  const wade = reached => run(`(async () => {
    let n = 0; const said = [];
    lakeFrozen = () => false; findVehicle = () => null; renderAllUI = () => { said.push(state.speechBubble); };
    state.isBusy = state.isBuilding = state.isPracticing = state.isSleeping = false; state.knowsLakeDanger = false; state.botPos = { x: 0, z: 0 };
    waitForArrival = async () => { if (n++ < ${reached}) { state.botPos = { ...state.targetPos }; return true; } return false; };
    if (${reached} === 1) { const f = waitForArrival; let k = 0; waitForArrival = async () => (++k > 3 ? (state.botPos = { ...state.targetPos }, true) : f()); }
    const ok = await wadeIntoLake();
    globalThis.__w = JSON.stringify({ ok, z: state.botPos.z === 0 ? 0 : +(state.botPos.z - siteShoreZ(state.botPos.x)).toFixed(6), deep: said.includes('The water is getting deeper...'), busy: state.isPracticing });
  })()`).then(() => JSON.parse(ctx.__w));
  assert.deepEqual(await wade(0), { ok: false, z: 0, deep: false, busy: false });
  // (back on the sand: 0.8 from where the lake begins at that place, as at the old straight shore, z 8.3)
  assert.deepEqual(await wade(1), { ok: true, z: 0.8, deep: true, busy: false });
});
