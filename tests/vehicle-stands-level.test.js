'use strict';
// A vehicle dives as it brakes and stands level again once it has stopped (js/vehicles.js vehicleRideFrame): the last braking
// frame's pitch stayed for good, and a forklift that stopped at a router held its sheet 10 cm over the bed.
const { it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createGameContext, runInCtx } = require('./harness');
const DAMP_TO = fs.readFileSync(path.join(__dirname, '..', 'js/animations.js'), 'utf8').match(/^const dampTo = .*;$/m)[0];

const brake = (name, kind) => {
  const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/vehicles.js']);
  const r = JSON.parse(runInCtx(ctx, `
    ${DAMP_TO}
    state.vehicles = [{ id: 'f', name: '${name}', kind: '${kind}', x: 0, z: 0, rotY: 0, fuel: 100, wear: 0 }];
    state.riding = 'f';
    getIslandGroundHeight = () => 0; globalThis.groundKindAt = () => 'road'; globalThis.groundIsDry = () => false; _vehEmitPuff = () => {}; _vehTickDust = () => {};
    (() => {
      const m = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, order: 'XYZ' }, parent: {}, userData: {}, traverse(fn) { fn(this); } };
      vehicleMeshes.f = m;
      let t = 1000, most = 0;
      for (let i = 0; i < 60; i++) { t += 1000 / 60; m.position.x += 6 / 60; m.position.y = 0; vehicleRideFrame(t); }
      for (let i = 0; i < 30; i++) { t += 1000 / 60; vehicleRideFrame(t); most = Math.max(most, Math.abs(m.rotation.z)); }
      for (let i = 0; i < 180; i++) { t += 1000 / 60; vehicleRideFrame(t); }
      return JSON.stringify({ most, rest: m.rotation.z });
    })()`));
  return r;
};
it('a truck that braked hard stands level a second later', () => {
  const r = brake('A pickup truck', 'car');
  assert.ok(r.most > 0.01, `it dives as it stops (${r.most} rad)`);
  assert.ok(Math.abs(r.rest) < 0.002, `level again: ${r.rest} rad`);
});
// (BUG-528: the grader's tail, 8.7 u behind its middle, came down 35 cm as it pulled away, into the edge of the pad behind it)
it('what has no springs does not nod at all: the grader, the bulldozer, a roller', () => {
  for (const [n, k] of [['A motor grader with a 14 ft moldboard', 'grader'], ['A crawler bulldozer with a six-way blade', 'dozer'], ['A tandem vibratory asphalt roller', 'tandemroller']]) assert.equal(Math.abs(brake(n, k).most), 0, n);
});
