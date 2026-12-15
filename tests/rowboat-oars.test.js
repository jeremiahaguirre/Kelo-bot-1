'use strict';
// The rowboat's oars sweep while he rows (js/vehicles.js vehicleRideFrame): the blade dips into the water
// on the drive (moving toward the stern) and lifts clear on the recovery, and they rest when the boat stops.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createGameContext, runInCtx } = require('./harness');
// js/animations.js's easing helper, taken from the source (that file needs the whole 3D scene to load)
const DAMP_TO = fs.readFileSync(path.join(__dirname, '..', 'js/animations.js'), 'utf8').match(/^const dampTo = .*;$/m)[0];

function rowContext() {
  const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/vehicles.js']);
  runInCtx(ctx, `
    ${DAMP_TO}
    state.vehicles = [{ id: 'row-1', name: 'A small rowboat', kind: 'boat', x: 0, z: 20, rotY: 0, load: 0, fuel: 100, wear: 0 }];
    state.riding = 'row-1';
    function renderVehicles3D() {}
    function renderAllUI() {}
    const rot = () => ({ x: 0, y: 0, z: 0, order: 'XYZ', set(a, b, c) { this.x = a; this.y = b; this.z = c; } });
    const oarL = { rotation: rot(), userData: {} }, oarR = { rotation: rot(), userData: {} };
    const boat = { position: { x: 0, y: WATER_LEVEL, z: 20 }, rotation: rot(), parent: {}, userData: { oarL, oarR },
      traverse(fn) { fn(this); fn(oarL); fn(oarR); } };
    vehicleMeshes['row-1'] = boat;
    globalThis.__row = { boat, oarL, oarR };
  `);
  return ctx;
}

// Run frames 1/60 s apart with the boat moving along its nose (+x) at speed u/s; collect the left oar
function rowFrames(ctx, frames, speed) {
  return runInCtx(ctx, `
    (() => {
      const { boat, oarL, oarR } = globalThis.__row, out = [];
      globalThis.__t = globalThis.__t || 1000;
      for (let i = 0; i < ${frames}; i++) {
        globalThis.__t += 1000 / 60;
        boat.position.x += ${speed} / 60;
        vehicleRideFrame(globalThis.__t);
        out.push({ sweep: oarL.rotation.y, dip: oarL.rotation.x, sweepR: oarR.rotation.y, dipR: oarR.rotation.x });
      }
      return out;
    })()
  `);
}

describe('rowboat: the oars row', () => {
  it('sweep while he rows, both oars together, mirrored', () => {
    const ctx = rowContext();
    const s = rowFrames(ctx, 240, 1.6);
    const sweeps = s.slice(60).map(f => f.sweep);
    assert.ok(Math.max(...sweeps) - Math.min(...sweeps) > 0.5, `the oars sweep (range ${(Math.max(...sweeps) - Math.min(...sweeps)).toFixed(2)} rad)`);
    s.forEach(f => { assert.ok(Math.abs(f.sweepR + f.sweep) < 1e-12 && Math.abs(f.dipR + f.dip) < 1e-12, 'the right oar mirrors the left'); });
  });
  it('the blade is down (in the water) on the drive, moving toward the stern, and up on the recovery', () => {
    const ctx = rowContext();
    const s = rowFrames(ctx, 300, 1.6).slice(90);
    let drive = 0, driveSternward = 0, recovery = 0, recoveryForward = 0;
    for (let i = 1; i < s.length; i++) {
      const d = s[i].sweep - s[i - 1].sweep;
      // the left oar's blade sits out at +z: turning it the negative way about y moves the blade toward -x (the stern)
      if (s[i].dip > 0.05) { drive++; if (d < 0) driveSternward++; }
      if (s[i].dip < -0.05) { recovery++; if (d > 0) recoveryForward++; }
    }
    assert.ok(drive > 20 && recovery > 20, `strokes have both halves (${drive} drive, ${recovery} recovery frames)`);
    assert.ok(driveSternward / drive > 0.95, 'the blade pulls toward the stern in the water');
    assert.ok(recoveryForward / recovery > 0.95, 'and comes forward clear of it');
  });
  it('rest level when the boat stops', () => {
    const ctx = rowContext();
    rowFrames(ctx, 200, 1.6);
    const s = rowFrames(ctx, 240, 0);
    const last = s[s.length - 1];
    assert.equal(last.sweep, 0);
    assert.equal(last.dip, 0);
  });
});

// Parked, the real rowboat's oars are shipped inside the hull (js/gearmodels.js rowboatOarPose); with Kelo-1 aboard they
// are back on the oarlocks, at rest when the boat is still
describe('rowboat: oars shipped when parked', () => {
  it('vehicleRideFrame ships them on a parked boat and puts them on the oarlocks when he is aboard', async () => {
    const THREE = await import('three');
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/items3d.js', 'js/gearmodels.js', 'js/vehicles.js'], { THREE: { ...THREE } });
    runInCtx(ctx, `${DAMP_TO}\nfunction renderVehicles3D() {}\nfunction renderAllUI() {}`);
    const r = runInCtx(ctx, `(() => {
      state.vehicles = [{ id: 'row-1', name: 'A small rowboat', kind: 'boat', x: 0, z: 20, rotY: 0, load: 0, fuel: 100, wear: 0 }];
      const w = rowboatModel(), boat = new THREE.Group(); w.userData.mini.scale.setScalar(1); boat.add(w);
      Object.assign(boat.userData, w.userData); boat.position.set(0, WATER_LEVEL, 20); new THREE.Scene().add(boat);
      vehicleMeshes['row-1'] = boat;
      const L = w.userData.oarL, at = () => ({ stowed: L.position.distanceTo(L.userData.stowPos) < 1e-9 && L.quaternion.angleTo(L.userData.stowQuat) < 1e-6,
        rest: L.position.distanceTo(L.userData.restPos) < 1e-9 && L.quaternion.angleTo(new THREE.Quaternion()) < 1e-6 });
      const out = { built: at() };
      L.position.copy(L.userData.restPos); L.rotation.set(0, 0, 0);
      let t = 1000; const frame = () => { t += 1000 / 60; vehicleRideFrame(t); };
      frame(); frame(); out.parked = at();
      state.riding = 'row-1'; frame(); frame(); out.aboard = at();
      state.riding = null; frame(); frame(); out.left = at();
      return out;
    })()`);
    const o = JSON.parse(JSON.stringify(r));
    assert.deepEqual(o.built, { stowed: true, rest: false }, 'built shipped');
    assert.deepEqual(o.parked, { stowed: true, rest: false }, 'shipped while parked');
    assert.deepEqual(o.aboard, { stowed: false, rest: true }, 'on the oarlocks with him aboard');
    assert.deepEqual(o.left, { stowed: true, rest: false }, 'shipped again when he leaves it');
  });
});
