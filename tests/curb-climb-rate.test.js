'use strict';

// A land machine rides at the ground under its two axles and climbs no faster than a tyre rolls up a step
// (js/vehicles.js vehRideGroundY). From the centre alone it stepped a whole 15-21 cm curb in one frame
// (world-integrity #7).
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

describe('curb: no one-frame step', () => {
  it('driving up a 0.3 u (19 cm) curb at 60 fps: each frame rises at most VEH_CLIMB_RATE/60, and it gets up', () => {
    const { run } = loadBundle();
    const r = JSON.parse(run(`(() => {
      getIslandGroundHeight = (x, z) => x >= 10 ? 0.3 : 0;   // the curb at x = 10
      const m = { userData: {} };
      vehicleRideStates.set(m, { halfBase: 1.2 });
      state.riding = 'pk'; state.botRotY = Math.PI / 2;   // (nose along +x)
      const ys = [];
      for (let i = 0; i < 240; i++) {
        state.botPos = { x: 7 + i * 0.03, z: 0 };   // 1.8 u/s
        ys.push(vehRideGroundY(m, getIslandGroundHeight(state.botPos.x, 0), i / 60));
      }
      return JSON.stringify({ ys, rate: VEH_CLIMB_RATE });
    })()`));
    const steps = r.ys.slice(1).map((y, i) => y - r.ys[i]);
    const maxUp = Math.max(...steps);
    assert.ok(maxUp <= r.rate / 60 + 1e-9, 'one frame rose ' + maxUp);
    assert.ok(Math.abs(r.ys[r.ys.length - 1] - 0.3) < 1e-9, 'up on the curb: ' + r.ys[r.ys.length - 1]);
  });
  it('the ride frame uses it for land machines', () => {
    const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'js', 'vehicles.js'), 'utf8');
    const body = src.slice(src.indexOf('function updateVehicles('), src.indexOf('m.position.set(state.botPos.x, y, state.botPos.z);'));
    assert.match(body, /vehRideGroundY\(m, y, t\)/);
  });
  it('parked across a kerb it stands as it is ridden there, on both axles, and does not follow him as he gets on (BUG-501)', () => {
    const { run } = loadBundle();
    const r = JSON.parse(run(`(() => {
      getIslandGroundHeight = (x, z) => x >= 10 ? 0.3 : 0; roadSurfaceTopAt = () => null;
      const v = { id: 'pk', name: 'A mountain bike', x: 9.8, z: 0, rotY: 0 }, m = { userData: {} }, out = {};
      state.vehicles = [v]; vehicleMeshes[v.id] = m;
      vehicleRideStates.set(m, { halfBase: 0.85 });
      out.parked = vehicleGroundY(v);
      state.riding = v.id; state.botRotY = Math.PI / 2;
      vehClimb = { id: v.id, dir: 'in', from: { x: 8, z: 1 }, to: { x: v.x, z: v.z } }; state.botPos = { x: 8, z: 1 };
      out.on = vehRideGroundY(m, 0, 1);
      vehClimb = null; state.botPos = { x: v.x, z: v.z }; out.ridden = vehRideGroundY(m, 0, 1.02);
      return JSON.stringify(out);
    })()`));
    assert.deepEqual(r, { parked: 0.15, on: 0.15, ridden: 0.15 });
  });
});
