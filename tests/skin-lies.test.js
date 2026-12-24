'use strict';
// How he lies and kneels in a big skin (js/skins.js): his chest raised as far as the back of his head needs on the bedding, and on one knee
// what hangs behind him drawn in as on a seat.
const { it } = require('node:test');
const assert = require('node:assert/strict');
const { loadReal } = require('./north-real');
const { run, ctx } = loadReal(); ctx.queueMicrotask = () => {};
run('terrainSwapGroup = new THREE.Group(); scene.add(terrainSwapGroup); keloGroup = null; buildKelo1Character3D(); scene.add(keloGroup); buildKeloHouse3D()');
const json = s => JSON.parse(run(`JSON.stringify((() => { ${s} })())`));

it('in bed his chest is up only once he is down, and no more than it may be', () => {
  const r = json(`keloSkinRig = keloSkinRig || {}; const R = keloSkinRig, was = keloGroup.rotation.x; R.bedTilt = 0.3; const at = x => { keloGroup.rotation.x = x; return skinBedTilt(); };
    const out = [at(0), at(-0.8), at(-1.2), at(-Math.PI / 2)]; R.bedTilt = 0; keloGroup.rotation.x = was; return out;`);
  assert.equal(r[0], 0); assert.equal(r[1], 0); assert.ok(r[2] > 0 && r[2] < r[3]); assert.ok(Math.abs(r[3] - 0.3) < 1e-9);
});
it('the bedding he lies on: pillow over mattress, nothing beside the bed', () => {
  const r = json(`const B = HOUSE.bedLie, f = B.floor; return [skinBedTop(B, B.x, B.head + 0.29) - f, skinBedTop(B, B.x, B.head + 1) - f, skinBedTop(B, B.x + 1.2, B.head + 1)];`);
  assert.ok(Math.abs(r[0] - 0.82) < 0.01 && Math.abs(r[1] - 0.63) < 0.01 && r[2] < -5, String(r));
});
it('looked at over and over he settles: a big head raises his chest, and it does not go on rising', () => {
  const r = json(`const B = HOUSE.bedLie, skin = keloSkinDef('classic'), R = keloSkinRig, rot = keloGroup.rotation, now = performance.now; let t = now.call(performance) + 1e5; performance.now = () => t; const big = new THREE.Mesh(new THREE.SphereGeometry(0.75, 24, 16), new THREE.MeshBasicMaterial()); big.position.y = 0.3; keloHead.add(big);
    rot.set(-Math.PI / 2, 0, 0); keloGroup.position.set(B.x, B.y, B.hipZ + KELO_LEG_Y); R.bedAt = 0; R.bedTilt = R.tiltTo = R.bedDown = 0; const out = [], x0 = keloBody.rotation.x;
    for (let i = 0; i < 400; i++) { t += 33; keloBody.rotation.x = x0 + skinBedTilt(); skinBedLook(skin, R, 0.033); if (i % 100 === 99) out.push(R.bedTilt); } keloBody.rotation.x = x0; keloHead.remove(big); performance.now = now; R.bedTilt = R.tiltTo = 0; rot.set(0, 0, 0); return out;`);
  assert.ok(r[0] > 0.05 && r[3] < 0.34, String(r)); assert.ok(Math.abs(r[3] - r[1]) < 0.02, String(r));
});
it('on one knee counts as seated; standing, on a step and walking do not', () => {
  const r = json(`const L = (a, k, b, m) => ({ group: null, lLeg: { rotation: { x: a } }, lKnee: { rotation: { x: k } }, rLeg: { rotation: { x: b } }, rKnee: { rotation: { x: m } } });
    return [skinSeated(L(0.1, 1.45, -1.4, 1.4)), skinSeated(L(-1.4, 1.4, 0.1, 1.45)), skinSeated(L(0, 0, 0, 0)), skinSeated(L(-0.9, 0.9, 0.1, 0.2))];`);
  assert.ok(r[0] > 0.95 && r[1] > 0.95, String(r)); assert.ok(r[2] === 0 && r[3] === 0, String(r));
});
