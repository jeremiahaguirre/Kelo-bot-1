'use strict';
// The rented beach cruiser (js/lacoast.js laBikeSpinner): its wheels roll with the ground it covers and the crank
// turns at the gear ratio, measured on a bike built like the model (FrontWheel/RearWheel/Crank nodes, front +x).
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path');
const THREE = require('three');

const src = fs.readFileSync(path.join(__dirname, '..', 'js/lacoast.js'), 'utf8');
const a = src.indexOf('const LA_CRUISER_GEAR'), b = src.indexOf('async function laRentBike');
const { laBikeSpinner, LA_CRUISER_GEAR } = new Function('THREE', src.slice(a, b) + '\nreturn { laBikeSpinner, LA_CRUISER_GEAR };')(THREE);
const U = 1.6, R = 0.305;

function bike(yaw) {
  const g = new THREE.Group(), parts = new THREE.Group(); g.add(parts); g.rotation.y = yaw;
  const wheel = (name, x) => { const n = new THREE.Group(); n.name = name; n.position.set(x * U, R * U, 0); n.add(new THREE.Mesh(new THREE.TorusGeometry(0.28 * U, 0.025 * U, 6, 24))); parts.add(n); return n; };
  const F = wheel('FrontWheel', 0.53), Rw = wheel('RearWheel', -0.53), C = new THREE.Group(); C.name = 'Crank'; C.position.set(-0.02 * U, 0.27 * U, 0); parts.add(C);
  return { g, F, Rw, C };
}

describe('the rented cruiser rolls', () => {
  it('its wheels turn by the distance over their radius, the crank at half that', () => {
    for (const yaw of [0, 1.1, -2.5]) {
      const B = bike(yaw), spin = laBikeSpinner(B.g);
      assert.ok(Math.abs(spin.radius - R * U) < 0.01, `wheel radius from the model ${spin.radius}`);
      // forward is the bike's +x turned by its yaw
      const fwd = new THREE.Vector3(1, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
      for (let i = 0; i < 100; i++) { B.g.position.addScaledVector(fwd, 0.1); spin(); }
      const want = 10 / (R * U);
      assert.ok(Math.abs(B.F.rotation.z + want) < 1e-6 && Math.abs(B.Rw.rotation.z + want) < 1e-6, `rolled forward ${B.F.rotation.z} vs ${-want}`);
      assert.ok(Math.abs(B.C.rotation.z + want / LA_CRUISER_GEAR) < 1e-6, 'the crank turns with them');
      // sideways (he turns on the spot) does not roll it; backwards turns it back
      for (let i = 0; i < 10; i++) { B.g.position.addScaledVector(new THREE.Vector3(-fwd.z, 0, fwd.x), 0.1); spin(); }
      for (let i = 0; i < 100; i++) { B.g.position.addScaledVector(fwd, -0.1); spin(); }
      assert.ok(Math.abs(B.F.rotation.z) < 1e-6, 'back where it started');
    }
  });

  it('a jump (put down somewhere else) is not a roll', () => {
    const B = bike(0), spin = laBikeSpinner(B.g);
    B.g.position.x += 50; spin();
    assert.equal(B.F.rotation.z, 0);
  });
});
