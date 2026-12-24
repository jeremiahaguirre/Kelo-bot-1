'use strict';
// BUG-558: the low-loader's trailer lay in one plane with the tractor, so its tail went through the ground, and the weighbridge's deck, on any slope
const { it } = require('node:test');
const assert = require('node:assert/strict');
const THREE = require('three');
const { loadBundle } = require('./bundle-sandbox');

const { ctx, run } = loadBundle();
// The trailer drawn behind a tractor standing so: how high its axles come to be over the floor there
function off({ y = 1, pitch = 0, yaw = 0.7, rel = 0, floor, was, moved = 1 }) {
  const Lt = 14, kp = run('LL_KINGPIN * HV_U'), m = new THREE.Group(), t = new THREE.Group(); m.add(t);
  m.position.set(5, y, 9); m.rotation.set(0, yaw, pitch); t.position.set(kp, 0, 0);
  m.userData.llAxle = { x: 0, z: 0 }; if (was !== undefined) m.userData.llRise = was;
  ctx.__m = m; ctx.__f = floor;
  t.rotation.set(0, rel, run(`wheelFloorAt = () => __f; llTrailerPitch(__m, ${rel}, ${Lt}, ${moved})`));
  m.updateMatrixWorld(true);
  return { over: new THREE.Vector3(-Lt, 0, 0).applyMatrix4(t.matrixWorld).y - floor, u: m.userData };
}
it('its axles stand on the ground behind the tractor, straight or folded, whatever way the tractor leans', () => {
  for (const pitch of [0, 0.03, -0.08, 0.15]) for (const rel of [0, 0.5, -1]) for (const floor of [1, 0.4, 1.9]) {
    const r = off({ pitch, rel, floor });
    assert.ok(Math.abs(r.over) < 0.03, JSON.stringify({ pitch, rel, floor, over: r.over }));
  }
});
it('it takes a step up or down as it rolls on, not in one frame, and is set right at once where it is put anew', () => {
  const kerb = off({ floor: 0.8, was: 0, moved: 0.1 });
  assert.ok(kerb.over > 0.1 && kerb.over < 0.2, 'a part of the way: ' + kerb.over);
  assert.ok(Math.abs(off({ floor: 0.4, was: 0, moved: 40 }).over) < 0.03);
});
