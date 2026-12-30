'use strict';
// js/naturefade.js: a crown the camera looks through is still leaves, and a trunk still a trunk. (The see-through copy had lost the word: as long as the
// camera looked through it the crown stopped the grain truck like a wall, and the trip ended in "turned-back".)
const { it } = require('node:test'), assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');
it('what gives way gives way seen through as well, and the trunk does not', () => {
  const r = JSON.parse(loadBundle().run(`(() => {
    const mat = u => ({ color: { copy() {} }, userData: { ...u }, visible: true, opacity: 1, side: 0, blending: 1, clone() { return mat({ ...this.userData }); } });
    const thing = m => ({ isMesh: true, geometry: { attributes: { position: {} }, type: 'BufferGeometry' }, material: m, userData: { natureModel: 'broadleaf' }, name: '', parent: null });
    const leaf = mat({ seasonal: 'leaf', scatCard: true }), wood = mat({}), out = [];
    for (const m of [leaf, wood]) { const c = natureFadeCopy(m); out.push([solidThingLook(thing(m)), solidThingLook(thing(c)), Boolean(c.userData.seasonal), c.userData.natureFade]); }
    return JSON.stringify(out); })()`));
  assert.deepEqual(r, [[false, false, false, true], [true, true, false, true]]);
});
