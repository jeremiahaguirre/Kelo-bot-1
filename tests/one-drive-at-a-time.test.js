'use strict';

// One drive at a time (js/vehicles.js driveVehicle): a skill practice asked for the pickup he was already driving
// over the rail bridge; it walked him to its boarding spot mid-drive (target 19.5, 5.1) and the drive gave up.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

describe('one drive at a time', () => {
  it('a second drive while one is under way is refused and leaves his target alone', async () => {
    const { run } = loadBundle();
    const r = await run(`(async () => {
      let walks = 0; globalThis.renderAllUI = () => {};
      globalThis.keloWalkUpTo = () => { walks++; return new Promise(() => {}); };   // the first drive stays under way
      const v = { id: 'pk', name: 'A pickup truck', x: 19, z: -106, rotY: 0, fuel: 100 };
      state.vehicles = [v]; state.riding = null; state.targetPos = { x: 0, z: 0 };
      driveVehicle(v, { x: 215, z: -183 }, 'first');
      for (let i = 0; i < 20; i++) await Promise.resolve();
      state.riding = 'pk'; state.targetPos = { x: 215, z: -183 };
      let second = 'hung'; driveVehicle(v, { x: 19.5, z: 5.1 }, 'practice').then(x => { second = x; });
      for (let i = 0; i < 50; i++) await Promise.resolve();
      return { second, walks, t: [state.targetPos.x, state.targetPos.z] };
    })()`);
    assert.equal(r.second, false);
    assert.equal(r.walks, 1);
    assert.deepEqual([...r.t], [215, -183]);
  });
});
