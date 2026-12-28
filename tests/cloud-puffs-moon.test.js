'use strict';
// js/cloudpuffs.js: the clouds are drawn in one go also while the moon hangs under the ground in the same view; where the two can cover each other they draw themselves.
const { it, before } = require('node:test'), assert = require('node:assert/strict');
const { createGameContext, runInCtx } = require('./harness');
let THREE, ctx;
before(async () => { THREE = await import('three'); ctx = createGameContext(['js/cloudpuffs.js'], { THREE: { ...THREE } }); });
const parted = (moonY, moonSize, puffs, eye) => runInCtx(ctx, `(() => { const at = (y, s) => { const o = new THREE.Object3D(); o.position.set(3, y, -400); o.scale.set(s, s, 1); o.updateMatrixWorld(); return o; };
  return cloudPuffsParted(at(${moonY}, ${moonSize}), ${JSON.stringify(puffs)}.map(([y, s]) => ({ o: at(y, s) })), ${eye}); })()`);
it('a moon under the lens and puffs over it cover nothing of each other', () => assert.equal(parted(-218, 60, [[157, 62], [208, 19]], 6), true));
it('a moon in the sky, a moon that looks over the lens height, or one puff that hangs down to it: as before', () => {
  assert.equal(parted(190, 60, [[157, 62]], 6), false); assert.equal(parted(-30, 60, [[157, 62]], 6), false); assert.equal(parted(-218, 60, [[157, 62], [40, 62]], 6), false);
});
it('parted by height, no point of the one is in line with a point of the other', () => {
  const eye = new THREE.Vector3(0, 6, 0), R = Math.SQRT1_2; for (let i = 0; i < 400; i++) { const m = [Math.sin(i) * 300, -218 + R * 60 * Math.cos(i * 1.7), -580], p = [Math.sin(i * 2.3) * 300, 157 + R * 62 * Math.cos(i * 3.1), -700]; const a = new THREE.Vector3(...m).sub(eye).normalize(), b = new THREE.Vector3(...p).sub(eye).normalize(); assert.ok(a.y < 0 && b.y > 0); }
});
