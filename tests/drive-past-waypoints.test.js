'use strict';

// The plants' one-way truck loop is driven as points on the way (js/vehicles.js drivePassing): a long truck goes on to the
// next one once it is within its turning circle of a point, or past it. It used to wait to be on the point to the metre,
// and as every curve planned to it ends further along, the mixer circled it for 90 s a point (BUG-183).
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

const drive = (last, path) => {
  const { run } = loadBundle();
  return run(`(async () => {
    const v = { id: 'mx', name: 'A concrete mixer truck' }, way = ${JSON.stringify(path)}; let i = 0, ms = 0;
    vehicleMeshes.mx = {}; drvSize = () => ({ turnR: 9.5 }); vehFramesRunning = () => true; driveGameMs = () => ms; arrivalNear = () => 0.8;
    globalThis.setTimeout = fn => { ms += 1000; if (i < way.length - 1) i++; state.botPos = { x: way[i][0], z: way[i][1] }; Promise.resolve().then(fn); };
    state.riding = 'mx'; state.botPos = { x: way[0][0], z: way[0][1] };
    const ok = await drivePassing(v, { x: 0, z: 0 }, ${last});
    return { ok, at: state.botPos.x, s: ms / 1000, aim: state.targetPos.x };
  })()`);
};

describe('points on the way are driven past', () => {
  it('on to the next one within its turning circle, not on the point itself', async () => {
    const r = await drive(false, [[40, 0], [30, 0], [20, 0], [10, 3], [0, 9], [-10, 9]]);
    assert.equal(r.ok, true); assert.equal(r.at, 10); assert.equal(r.aim, 0);
  });
  it('the last one closer, but past it he does not go round again', async () => {
    const r = await drive(true, [[20, 6], [10, 6], [5, 6], [0, 6], [-4, 6], [-8, 6], [-20, 6], [0, 0]]);
    assert.equal(r.ok, true); assert.ok(r.at < 0 && r.at >= -8, String(r.at));
  });
  it('stuck short of it he goes on after half a minute of game time', async () => {
    const r = await drive(false, [[40, 0], [30, 0]]);
    assert.equal(r.ok, false); assert.ok(r.s > 29 && r.s < 34, String(r.s));
  });
});

describe('the scooter goes right to its dock', () => {
  // (left 2 to 3.4 u out in the yard's road, it shut the corner by the town for the concrete mixer: BUG-128)
  const stop = (kind, to) => {
    const { run } = loadBundle();
    return run(`(async () => {
      let ms = 0; const way = [6, 4, 2, 1, 0.3]; let i = 0;
      state.vehicles = [{ id: 'sc', name: 'x', kind: '${kind}', x: 30, z: 5 }]; state.riding = 'sc'; state.ridingMode = 'land'; homeBayFor = () => ({ x: 21.4, z: 5 });
      arrivalRadius = () => 0.16; driveGameMs = () => ms; state.targetPos = { x: ${to}, z: 5 }; state.botPos = { x: ${to} + 6, z: 5 }; manState.traj = [{}, {}];
      globalThis.setTimeout = fn => { ms += 500; i = Math.min(way.length - 1, i + 1); state.botPos = { x: ${to} + way[i], z: 5 }; if (i === way.length - 1) manState.traj = null; Promise.resolve().then(fn); };
      const ok = await waitForDriveArrival(60000, 40000);
      return { ok, off: Math.round((state.botPos.x - ${to}) * 10) / 10 };
    })()`);
  };
  it('its last turn is driven to the end there', async () => { const r = await stop('scooter', 22.6); assert.equal(r.ok, true); assert.equal(r.off, 0.3); });
  it('anywhere else, and for the others, near enough is there, as before', async () => {
    const a = await stop('scooter', 60), b = await stop('pickup', 22.6);
    assert.equal(a.off, 2); assert.equal(b.off, 2);
  });
});
