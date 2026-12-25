'use strict';
// Under a roof he has a soft shade under him and each boot (js/farmcoop.js farmFeetFrame): on the floor he stands on, over the coop's litter, none out of doors; a lifted boot's grows small.
// And the porch: he is up on it before its edge. The hens keep further off while he bends.
const { it } = require('node:test'), assert = require('node:assert/strict'), { loadBundle } = require('./bundle-sandbox');
it('his shade lies where he stands, in the coop over the litter, in the house on the boards, not in the yard', () => {
  const { ctx, run } = loadBundle(); ctx.THREE = require('three');
  const r = JSON.parse(run(`(() => { let coop = 1, house = null; farmCoopFloorAt = () => coop; farmHouseFloorAt = () => house; farmGroup = new THREE.Group(); farmSite = () => ({}); scene = new THREE.Scene(); keloGroup = new THREE.Group(); keloLeftFoot = new THREE.Group(); keloRightFoot = new THREE.Group();
    keloGroup.add(keloLeftFoot, keloRightFoot); state.riding = null; state.botPos = { x: 5, z: 7 }; keloGroup.position.set(5, 1, 7); keloLeftFoot.position.set(0.15, 0.13, 0); keloRightFoot.position.set(-0.15, 0.7, 0.2); keloGroup.updateMatrixWorld(true);
    const at = i => { const m = new THREE.Matrix4(); farmFeet.mesh.getMatrixAt(i, m); const e = m.elements; return { x: e[12], y: e[13], z: e[14], w: Math.hypot(e[0], e[2]) }; }, out = {};
    farmFeetFrame(); out.coop = [0, 1, 2].map(at); out.on = farmFeet.mesh.visible; coop = null; house = 1; farmFeetFrame(); out.house = at(0).y; house = null; farmFeetFrame(); out.off = farmFeet.mesh.visible; out.kids = scene.children.length; out.lead = FARM_PORCH.lead; return JSON.stringify(out); })()`));
  assert.ok(r.on && !r.off); assert.equal(r.kids, 1); assert.ok(Math.abs(r.coop[0].x - 5) < 0.01 && r.coop[0].y > 1.05 && r.coop[0].y < 1.1); assert.ok(r.house > 1 && r.house < 1.03);
  assert.ok(r.coop[1].w > 0.4 && r.coop[2].w < 0.05, JSON.stringify(r.coop)); assert.ok(r.lead >= 0.1);
});
it('the coop\'s lamp burns till the hens are up on the roosts, then goes down slowly; none by day or in the night', () => {
  const r = JSON.parse(loadBundle().run('JSON.stringify([[12, 0], [20.5, 0.8], [21.2, 1], [21.6, 1], [21.8, 1], [3, 1], [5.2, 0.9]].map(a => farmCoopLight(...a)))'));
  assert.equal(r[0], 0); assert.equal(r[1], 1); assert.equal(r[2], 1); assert.ok(r[3] > 0.3 && r[3] < 0.9); assert.equal(r[4], 0); assert.equal(r[5], 0); assert.equal(r[6], 1);
});
it('an egg is brown on the screen, not red: a colour of the file\'s own is turned once', () => {
  const { ctx, run } = loadBundle(); ctx.THREE = require('three'); const c = JSON.parse(run('(() => { const m = new THREE.MeshStandardMaterial(); m.color.setRGB(0.5583, 0.2542, 0.1119); farmOwnColour(m); farmOwnColour(m); return JSON.stringify(m.color.toArray()); })()'));
  [0xc5, 0x8a, 0x5e].forEach((v, i) => assert.ok(Math.abs(c[i] - v / 255) < 0.01, String(c)));
});
