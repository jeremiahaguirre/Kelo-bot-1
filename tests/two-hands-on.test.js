'use strict';
// Both hands stay on what he carries (BUG-173): the post driver's two handles while he walks (js/kelo-handoff.js keloHandlesReach),
// and the watering can he brought is the one he pours with, at its own size (js/plantcare.js pcCanModel).
const test = require('node:test');
const assert = require('node:assert');
const { loadBundle } = require('./bundle-sandbox.js');
const { ctx, run } = loadBundle();
ctx.THREE = require('three');
const json = s => JSON.parse(run(`JSON.stringify(${s})`));

// (the bundle's own scratch vectors were made by the sandbox's stand-in for three: real ones here, and the size he measures things by)
run(`Object.assign(keloHandlesHeld, { l: new THREE.Vector3(), r: new THREE.Vector3(), gm: new THREE.Matrix4() });
  keloCarrySize = o => { const u = o.userData; if (!u.carrySize) { const s = new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3()); u.carryTurn = s.z > 0.7 && s.z > s.x * 1.25 ? Math.PI / 2 : 0; u.carrySize = u.carryTurn ? new THREE.Vector3(s.z, s.y, s.x) : s; } return u.carrySize; };
  keloGroup = new THREE.Group(); keloGroup.position.set(5, 1, -7); keloGroup.rotation.y = 0.8; state.riding = null;
  function held(name, w, h, d, scale) { const o = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d)); m.position.y = h / 2; o.add(m); o.scale.setScalar(scale); o.userData = { itemName: name, realSize: true }; return o; }`);

test('the post driver: a target on each handle while he walks, moving with him; none at work, standing or in a cab', () => {
  run(`carriedObject = held('A post driver', 0.426, 1.099, 0.12, 1.6); keloGroup.add(carriedObject); carriedObject.position.set(0.1, 1, 0.5); keloAnim.mode = 'walk'; keloHandlesHeld.had = false; keloIK.hasReachL = keloIK.hasReachR = false;`);
  const off = () => json(`(() => { const G = keloHandoffReach(); if (!G) return null; const l = carriedObject.worldToLocal(G.l.clone()), r = carriedObject.worldToLocal(G.r.clone()); return { l: [l.x, l.y, l.z], r: [r.x, r.y, r.z], w: G.w }; })()`);
  const a = off();
  assert.ok(Math.abs(a.l[0] + 0.213) < 1e-6 && Math.abs(a.r[0] - 0.213) < 1e-6 && Math.abs(a.l[1] - 0.815) < 1e-6 && a.w === 1, JSON.stringify(a));
  // (what his hand still had to go stays the same beside him, however fast he goes)
  run(`keloIK.hasReachL = true; keloIK.reachPosL = keloHandlesHeld.l.clone().add(new THREE.Vector3(0.05, 0, 0)); keloGroup.position.x += 0.6;`);
  off();
  assert.ok(Math.abs(json('keloIK.reachPosL.distanceTo(keloHandlesHeld.l)') - 0.05) < 1e-6);
  run(`keloAnim.mode = 'dig'`); assert.equal(off(), null);
  run(`keloAnim.mode = 'walk'; state.riding = 'bike'`); assert.equal(off(), null);
  run(`state.riding = null; carriedObject.userData.itemName = 'A box'; carriedObject.userData.handles = undefined`); assert.equal(off(), null);
});

test('the watering can: the same thing, not a smaller copy; spout ahead, not turned across; poured with again later it is taken as it is', () => {
  const r = json(`(() => { const can = held('A watering can', 0.54, 0.37, 0.2, 1.6), p = pcCanModel(can), b = new THREE.Box3().setFromObject(p.obj).getSize(new THREE.Vector3());
    p.obj.updateMatrixWorld(true); const rose = p.rose.getWorldPosition(new THREE.Vector3()); return { own: p.can === can, b: [b.x, b.y, b.z], rose: [rose.x, rose.z], turn: p.obj.userData.carryTurn || 0, across: p.obj.userData.carrySize.x, again: pcCanModel(p.obj) === p, clone: Boolean(p.obj.clone()), name: p.obj.userData.itemName }; })()`);
  assert.ok(r.own && r.again && r.clone && r.name === 'A watering can');
  assert.ok(Math.abs(r.b[2] - 0.54 * 1.6) < 1e-3 && Math.abs(r.b[0] - 0.2 * 1.6) < 1e-3 && Math.abs(r.b[1] - 0.37 * 1.6) < 1e-3, 'its real size: ' + r.b);
  assert.ok(r.rose[1] > 0.4 && Math.abs(r.rose[0]) < 0.05, 'the water comes out ahead of him: ' + r.rose);
  assert.equal(r.turn, 0); assert.ok(Math.abs(r.across - 0.32) < 1e-3, 'his hands on its narrow side');
});
