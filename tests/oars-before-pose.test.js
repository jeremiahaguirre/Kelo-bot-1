'use strict';

// The boat he rides has its oars posed before his pose each frame (js/vehicles.js boatOarsBeforePose, through
// finishKeloPose): his hands read the grips there (js/kelo-clips.js keloClipRideReach). Posed after it, in the
// frame hooks, his hands trailed the oars by a frame (fix/std-blender-kelo).
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

describe('oars before his pose', () => {
  it('the ridden boat\'s oars are at this frame\'s stroke when his pose reads them', () => {
    const { run } = loadBundle();
    const r = run(`(() => {
      const rot = () => ({ x: 0, y: 0, z: 0, set(a, b, c) { this.x = a; this.y = b; this.z = c; } });
      const u = { oarL: { rotation: rot() }, oarR: { rotation: rot() } };
      const v = { id: 'rb', name: 'A rowboat' }, m = { userData: u };
      state.vehicles = [v]; state.riding = 'rb'; vehicleMeshes.rb = m;
      const rs = vehicleRideStateFor(Object.assign(m, { position: { x: 0, z: 0 }, rotation: { y: 0 }, traverse() {} }));
      rs.oarAmp = 1; rs.rowPhase = 0; rs.oarNext = { v, u, moving: true, speedAbs: 1.1 };
      const seen = [];
      vehicleKeloPoseBase = () => seen.push({ phase: rs.rowPhase, oar: u.oarL.rotation.y });
      finishKeloPose(0);
      return { seen, phase: rs.rowPhase, oar: u.oarL.rotation.y };
    })()`);
    assert.equal(r.seen.length, 1, 'his pose ran once');
    assert.ok(r.seen[0].phase > 0, 'the stroke moved on before his pose');
    assert.equal(r.seen[0].oar, r.oar, 'the oar his hands read is the oar drawn');
    assert.ok(Math.abs(r.oar) > 0, String(r.oar));
  });
  it('a boat he is not in is not posed there', () => {
    const { run } = loadBundle();
    const r = run(`(() => {
      const u = { oarL: { rotation: { y: 0, set(a, b) { this.y = b; } } } };
      const v = { id: 'rb', name: 'A rowboat' }, m = { userData: u, position: { x: 0, z: 0 }, rotation: { y: 0 }, traverse() {} };
      state.vehicles = [v]; state.riding = null; vehicleMeshes.rb = m;
      const rs = vehicleRideStateFor(m); rs.oarAmp = 1; rs.oarNext = { v, u, moving: true, speedAbs: 1.1 };
      vehicleKeloPoseBase = () => {};
      finishKeloPose(0);
      return u.oarL.rotation.y;
    })()`);
    assert.equal(r, 0);
  });
  it('the steering wheel he holds is turned before his pose (hands trailed its grips a frame, up to 7.6 cm)', () => {
    const { run } = loadBundle();
    const r = run(`(() => {
      const v = { id: 'rc', name: 'A row-crop tractor' }, m = { userData: {}, position: { x: 0, z: 0 }, rotation: { y: 0 }, traverse() {} };
      state.vehicles = [v]; state.riding = 'rc'; vehicleMeshes.rc = m;
      const rs = vehicleRideStateFor(m), wheel = { rotation: { z: 0 } };
      rs.steering = [{ o: wheel, base: 0.1 }]; rs.steer = 0.2; rs.steerNext = v;
      let seen = null;
      vehicleKeloPoseBase = () => { seen = wheel.rotation.z; };
      finishKeloPose(0);
      return seen;
    })()`);
    assert.ok(Math.abs(r - (0.1 - 0.2 * 5)) < 1e-9, String(r));
  });
});
