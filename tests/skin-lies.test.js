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
it('the pillow goes under his neck as he lies down, holds him up, never jumps, and is the old one again when he is up', () => {
  const r = JSON.parse(run(`JSON.stringify((() => {
    const P = softRests.find(p => p.name === 'bed'), B = HOUSE.bedLie, o = P.pillow, orig = o.geometry, was = [keloGroup.position.clone(), keloGroup.rotation.clone(), keloBody.rotation.x, P.on, performance.now, state.riding]; let on = true, t = performance.now() + 1e5, jump = 0, prev = null;
    P.on = () => on; performance.now = () => t; state.riding = null; const cam = typeof camera !== 'undefined' && camera ? camera : null, cp = cam && cam.position.clone(); if (cam) cam.position.set(B.x, 3, B.hipZ);
    const v = new THREE.Vector3(), box = () => { P.root.updateMatrixWorld(true); const p = o.geometry.attributes.position, b = new THREE.Box3(), A = []; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); b.expandByPoint(v); A.push(v.x, v.y, v.z); } return { b, A }; };
    const go = n => { for (let i = 0; i < n; i++) { t += 33.3; softRestFrame(0.0333); const q = box(); if (prev && prev.length === q.A.length) for (let k = 0; k < q.A.length; k++) jump = Math.max(jump, Math.abs(q.A[k] - prev[k])); prev = q.A; } };
    const before = box().b; keloGroup.position.set(B.x, B.y, B.hipZ + KELO_LEG_Y); keloGroup.rotation.set(-Math.PI / 2, 0, 0); keloBody.rotation.x += 0.2; keloGroup.position.y += 1; for (let i = 0; i < 60; i++) { keloGroup.position.y -= 1 / 60; go(1); } go(120);
    const neck = keloHead.getWorldPosition(new THREE.Vector3()).z, lying = box().b, L = P.live, c = SOFT_REST.cell; softRestBody(P, L); const top = new Float32Array(L.top.length).fill(-1e9);
    L.parts.forEach(q => { const p = q.geo.attributes.position, A = new Float32Array(p.count * 3), M = new THREE.Matrix4().copy(P.root.matrixWorld).invert().multiply(q.o.matrixWorld); for (let i = 0; i < p.count; i++) v.fromBufferAttribute(p, i).applyMatrix4(M).toArray(A, i * 3); softRestCells(L, A, q.geo.index ? q.geo.index.array : null, q.geo.index ? q.geo.index.count : p.count, (k, y) => { if (y > top[k]) top[k] = y; }); });
    let gap = -9; for (let j = 0; j < L.nz; j++) { const z = L.z0 + j * c + HOUSE.z - neck; if (z < -0.3 || z > 0.35) continue; let g = 9; for (let i = 0; i < L.nx; i++) { const k = j * L.nx + i; if (Math.abs(L.x0 + i * c + HOUSE.x - B.x) < 0.3 && L.low[k] < 5) g = Math.min(g, L.low[k] - top[k]); } if (g < 9) gap = Math.max(gap, g); }
    for (let i = 0; i < 60; i++) { keloGroup.position.y += 1 / 60; go(1); } on = false; keloGroup.position.x += 5; keloGroup.rotation.set(0, 0, 0); go(400); const out = { before: [before.min.z - neck, before.max.z - neck], lying: [lying.min.z - neck, lying.max.z - neck], high: lying.max.y - before.max.y, gap, jump, back: o.geometry === orig && !P.live };
    keloGroup.position.copy(was[0]); keloGroup.rotation.copy(was[1]); keloBody.rotation.x = was[2]; P.on = was[3]; performance.now = was[4]; state.riding = was[5]; if (cam) cam.position.copy(cp); return out;
  })())`));
  assert.ok(r.before[1] < 0 && r.lying[1] > 0.35, JSON.stringify(r));      // it was behind his neck, now it reaches down to his shoulder blades
  assert.ok(r.gap < 0.02, JSON.stringify(r)); assert.ok(r.jump < 0.06, JSON.stringify(r)); assert.equal(r.back, true, JSON.stringify(r));
});
