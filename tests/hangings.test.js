'use strict';
// The cloth that hangs at his house (js/hangings.js): real sizes, clear of the wall, the door and the glass rail, moving at
// the bottom only, on materials of its own.
const { it } = require('node:test');
const assert = require('node:assert/strict');
const { loadReal } = require('./north-real');
const { run } = loadReal();
const M = JSON.parse(run(`(() => { buildHangings3D(); hangGroup.updateMatrixWorld(true); const o = {}; hangGroup.children.forEach(m => { const b = new THREE.Box3().setFromObject(m), s = b.getSize(new THREE.Vector3());
  o[m.name.split(':')[1]] = { min: [b.min.x - HOUSE.x, b.min.y - HOUSE.floorY, b.min.z - HOUSE.z], max: [b.max.x - HOUSE.x, b.max.y - HOUSE.floorY, b.max.z - HOUSE.z], sway: Boolean(m.material.userData.clothSway), key: m.material.customProgramCacheKey(), top: m.geometry.boundingBox ? m.geometry.boundingBox.max.y : (m.geometry.computeBoundingBox(), m.geometry.boundingBox.max.y), low: m.geometry.boundingBox.min.y }; }); return JSON.stringify(o); })()`));
const H = JSON.parse(run('JSON.stringify({ d: HOUSE.d / 2, w: HOUSE.w / 2, door: HOUSE.doorW / 2 })'));

it('four draws: towel, raincoat, tarp and their fittings, and the shared cloth materials do not sway', () => {
  assert.deepEqual(Object.keys(M).sort(), ['coat', 'fittings', 'tarp', 'towel']);
  assert.ok(M.towel.sway && M.coat.sway && M.tarp.sway && !M.fittings.sway);
  assert.equal(run(`Boolean(surfaceMaterial('terry', HANGINGS.towel.colour, { side: THREE.DoubleSide }).userData.clothSway)`), false);
});
it('real sizes in metres', () => {
  const near = (a, b, e) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`);
  near(M.towel.top - M.towel.low, 0.53, 0.02); near(M.coat.top - M.coat.low, 0.94, 0.04); near(M.tarp.top - M.tarp.low, 1.35, 0.03);
  near((M.tarp.max[2] - M.tarp.min[2]) / 1.6, 1.7, 0.02); near((M.coat.max[0] - M.coat.min[0]) / 1.6, 0.58, 0.08);
});
it('clear of the walls even when the wind pushes them, of the doorway and of the glass rail', () => {
  const give = 1.5 * 1.6; // (the wave is at most 1.5 times give, in units)
  assert.ok(M.coat.min[2] - 0.018 * give > H.d, 'coat in the wall'); assert.ok(M.tarp.min[0] - 0.03 * give > H.w - 0.02, 'tarp in the wall');
  assert.ok(M.coat.max[0] < -H.door - 0.02 && M.towel.min[0] - 0.05 * give > H.door, 'in the doorway');
  assert.ok(M.towel.min[1] > 1.75, 'towel in the glass rail'); assert.ok(M.coat.min[1] > 0.8 && M.coat.min[0] > -2.0);
});
it('the building models\' flat parts get the relief of what they are; the north machines and named finishes keep theirs', () => {
  const r = JSON.parse(run(`(() => { const mk = (name, color, roughness, metalness) => { const m = new THREE.MeshStandardMaterial({ color, roughness, metalness }); m.name = name; return new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), m); };
    const L = () => [mk('town_lamp_metal', 0x334155, 0.5, 0.5), mk('po_membrane', 0x3a4046, 0.9, 0), mk('po_brushed', 0xcbd5e1, 0.28, 0.7), mk('po_drop_red', 0xdc2626, 0.35, 0.3), mk('cafe_canvas_orange', 0xea580c, 0.92, 0), mk('house:trim', 0x222222, 0.6, 0), mk('town_lamp_globe', 0xffffff, 0.3, 0)];
    const own = new THREE.Group(), not = new THREE.Group(); own.add(...L()); not.add(...L()); buildingModelMaterials(own); buildingModelMaterials(not, false); const k = g => g.children.map(o => o.material.userData.surfaceKey || null);
    return JSON.stringify([k(own), k(not), own.children.map(o => [o.material.roughness, o.material.metalness])]); })()`));
  assert.deepEqual(r[0].slice(0, 6), ['paint', 'rubber', 'machined', 'paint', null, null]); assert.equal(r[0][6], null);
  assert.ok(r[1].every(k => k === null)); assert.deepEqual(r[2][0], [0.5, 0.5]);
});
