'use strict';

// He does not get on again while he is still climbing out (js/vehicles.js driveVehicleRun, vehWaitClimbedOut;
// the 'drive' clip's 'out' phase, js/kelo-clips.js). flyBalloon's second leg (1.5 s after the first) mounted
// mid climb-out: he was put back on the seat and a wind crash then moved him 41-58 cm a frame (Kelo #13); the
// soak's driveVehicle mount/dismount jumps came from back-to-back legs the same way.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

const SETUP = `
      setTimeout = f => { Promise.resolve().then(f); return 0; };
      renderAllUI = () => {}; renderVehicles3D = () => {}; readyToOperate = () => true; scheduleReturnHome = () => {};
      windWillCrash = () => false; plantLoopWaypoints = () => []; vehicleDestination = (v, t, g) => ({ x: g.x, z: g.z });
      waitForDriveArrival = async () => true; waitForAltitude = async () => {};
      const v = { id: 'pk', name: 'Pickup Truck', kind: 'truck', x: 0, z: 0, rotY: 0, fuel: 100 };
      state.vehicles = [v]; state.riding = null; state.botPos = boardingSpot(v); state.targetPos = { ...state.botPos };
`;

describe('mount: not while climbing out', () => {
  it('waits for the climb-out clip to end before he is on again', async () => {
    const { run } = loadBundle();
    const r = JSON.parse(await run(`(async () => {${SETUP}
      let n = 0, mountedAt = null;
      keloClip.cur = { A: { name: 'drive' }, phase: 'out', t: 0, clip: { d: 1 } };
      const real = parkReleaseOnMount;
      parkReleaseOnMount = (x) => { if (mountedAt === null) mountedAt = { n, out: Boolean(keloClip.cur) }; if (typeof real === 'function') real(x); };
      const tick = () => { if (++n >= 5) keloClip.cur = null; };
      const _st = setTimeout; setTimeout = f => _st(() => { tick(); f(); });
      await driveVehicleRun(v, { x: 30, z: 0 }, 'test');
      keloClip.cur = null;
      return JSON.stringify({ n, mountedAt });
    })()`));
    assert.ok(r.mountedAt, JSON.stringify(r));
    assert.equal(r.mountedAt.out, false, 'on again only after the climb-out: ' + JSON.stringify(r));
    assert.ok(r.mountedAt.n >= 5, JSON.stringify(r));
  });

  // (oneOf: nothing moves him here, and the new ways tried after that, js/drivekeep.js, are not what is measured)
  it('a climb-out that never ends holds him at most 6 s of game time', async () => {
    const { run } = loadBundle();
    const r = JSON.parse(await run(`(async () => {${SETUP}
      let ms = 0; driveGameMs = () => (ms += 500);
      keloClip.cur = { A: { name: 'drive' }, phase: 'out', t: 0, clip: { d: 1 } };
      let mounted = false; parkReleaseOnMount = () => { mounted = true; };
      await driveVehicleRun(v, { x: 30, z: 0 }, 'test', { oneOf: true });
      keloClip.cur = null;
      return JSON.stringify({ mounted, ms });
    })()`));
    assert.equal(r.mounted, true, JSON.stringify(r));
    assert.ok(r.ms < 20000, JSON.stringify(r));
  });

  it('any other clip (sitting, a pick-up) does not hold the drive', async () => {
    const { run } = loadBundle();
    const r = JSON.parse(await run(`(async () => {${SETUP}
      keloClip.cur = { A: { name: 'sit' }, phase: 'out', t: 0, clip: { d: 1 } };
      let mounted = false; parkReleaseOnMount = () => { mounted = Boolean(keloClip.cur); };
      await driveVehicleRun(v, { x: 30, z: 0 }, 'test');
      keloClip.cur = null;
      return JSON.stringify({ mounted });
    })()`));
    assert.equal(r.mounted, true);
  });
});
