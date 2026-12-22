'use strict';

// A long sheet lifted off a machine by its end (js/cnc.js liftOff, js/garage.js garageTake, js/kelo-handoff.js): it keeps its
// real size in his hands, lies as it lay when he takes it, and his hands go to the part of it near him, not to its middle.
const { it } = require('node:test');
const assert = require('node:assert/strict');
const { loadReal } = require('./north-real');

it('a 1.75 m sign off the bed: full size, lying as it lay, his hands within reach on its near end', async () => {
  const { ctx, run } = loadReal();
  await run(`(async () => {
    keloGroup = keloGroup || new THREE.Group(); if (!keloGroup.parent) scene.add(keloGroup);
    keloGroup.position.set(0, 0, 0); keloGroup.rotation.set(0, Math.PI / 2, 0); keloGroup.updateMatrixWorld(true);
    const F = new THREE.Group(); F.scale.setScalar(1.6); F.position.set(1.75 * 0.8 + 0.5, 1.42, 0); scene.add(F);
    const p = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.018, 0.86)); F.add(p); F.updateMatrixWorld(true);
    garageCanCarry = () => true;
    garageTake(p.clone(true), p, null, { turned: true, bent: true });
    for (let i = 0; i < 20 && !carriedObject; i++) await null;
    const c = carriedObject; c.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(c);
    keloHandoffSides(c, 0.4, 0.4);
    globalThis.__r = JSON.stringify({ x: [b.min.x, b.max.x], z: [b.min.z, b.max.z], out: [Math.hypot(_hoL.x, 0), Math.hypot(_hoR.x, 0)] });
  })()`);
  const r = JSON.parse(ctx.__r);
  assert.ok(Math.abs(r.x[1] - r.x[0] - 1.75 * 1.6) < 0.01, `length ${r.x[1] - r.x[0]}`);
  assert.ok(Math.abs(r.z[1] - r.z[0] - 0.86 * 1.6) < 0.01, `width ${r.z[1] - r.z[0]}`);
  r.out.forEach(d => assert.ok(d >= 0.49 && d <= 0.75, `hands ${d} out`));
});
