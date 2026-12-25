'use strict';
// What a skin has on his back on a chair or in bed (js/skins.js skinBackFit): a wall behind him presses it flat, its joint stays where it was, and back on his feet it is as it was, for the 15 legendary skins.
// The whole day in the built game: scripts/skin-bench.cjs <site> <out> day classic
const { describe, it } = require('node:test'), assert = require('node:assert/strict'), { G } = require('./skin-cab');
const ids = JSON.parse(G.run("JSON.stringify(KELO_SKINS.filter(s => s.rarity === 'legendary').map(s => s.id))"));
const sit = (id, wall) => { G.ctx.__F = G.figure(id); return JSON.parse(G.run(`(() => { keloSkinRig = __F.R; const R = keloSkinRig; R.group = keloGroup; R.pressed = false; R.backs = null; keloSkinBuilt = { skin: '${id}' }; const skin = keloSkinDef('${id}'); state.riding = null; globalThis.indoorTrip = { active: false };
  globalThis.keloBuiltParts = typeof keloBuiltParts === 'undefined' ? new WeakSet() : keloBuiltParts; globalThis.solidOwn = () => []; globalThis.solidNear = () => [{ o: null }]; globalThis.solidTriangles = (q, a, b, c, d, e, f, fn) => { const z = ${-wall}; fn([-9, -9, z, 9, -9, z, 9, 9, z]); fn([-9, -9, z, 9, 9, z, -9, 9, z]); };
  let ms = 1e6; const P0 = performance; performance = { now: () => ms }; keloGroup.position.set(0, 0, 0); keloGroup.rotation.set(0, 0, 0); keloBody.rotation.set(0, 0, 0); const p = new THREE.Vector3();
  const deep = () => { keloGroup.updateMatrixWorld(true); let d = 0; for (const b of R.backs || []) b.P.traverseVisible(o => { if (!o.isMesh) return; const A = o.geometry.attributes.position; for (let i = 0; i < A.count; i += 3) d = Math.min(d, p.fromBufferAttribute(A, i).applyMatrix4(o.matrixWorld).z); }); return -d; };
  const go = (seat, s) => { for (let i = 0; i < s * 30; i++) { ms += 1000 / 30; R.seat = seat; R.tight = 1; keloGroup.updateMatrixWorld(true); skinBackFit(skin, R, 1 / 30); } };
  go(1, 0.05); const before = deep(); go(1, 4); const on = deep(), n = (R.backs || []).length; go(0, 4); const off = (R.backs || []).every(b => b.g.scale.z === 1 && Math.abs(b.g.position.z) < 1e-6); performance = P0;
  return JSON.stringify({ before, on, n, off }); })()`)); };
describe('what he has on his back, leaning on something', () => {
  it('no more than 5 cm of it goes into a backrest 0.4 u behind his middle, and it all comes back', () => {
    const bad = [], seen = []; for (const id of ids) { const r = sit(id, 0.4); if (r.on > 0.4 + 0.08) bad.push(`${id} ${((r.on - 0.4) / 1.6 * 100).toFixed(1)} cm`); if (!r.off) bad.push(id + ' does not come back'); if (r.before > r.on + 0.1) seen.push(id); }
    assert.deepEqual(bad, []); assert.ok(seen.length >= 3, 'some of them have something to press: ' + seen);
  });
});
