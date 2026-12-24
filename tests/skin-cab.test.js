'use strict';
// All 30 skins on every seat with a roof (js/skins.js SKIN_SEAT, SKIN_UNDER_HOOD): his head, ears, hat, horns and what hangs from it touch nothing of the vehicle, straight on and as he looks
// into his mirrors, on the real triangles of both models (tests/skin-cab.js). In the built game, hands and feet too: scripts/skin-cabs.cjs
const { describe, it } = require('node:test'), assert = require('node:assert/strict'), { vehicle, worst, HEADS, G } = require('./skin-cab');
const ids = JSON.parse(G.run('JSON.stringify(KELO_SKINS.map(s => s.id))')), seat = JSON.parse(G.run('JSON.stringify(SKIN_SEAT)'));
describe('his head in every cab, all 30 skins', () => {
  it('30 skins, and every line of the table is a skin and a seat there is', () => { assert.equal(ids.length, 30); for (const f in seat) { assert.ok(HEADS[f] || f === 'kuber' || f === 'train', f); for (const id in seat[f]) assert.ok(ids.includes(id), `${f} ${id}`); } });
  it('he leans 15 degrees at most, and his head is at most a fifth smaller', () => { for (const f in seat) for (const [id, [a, q, t, s = 1]] of Object.entries(seat[f])) { assert.ok(Math.hypot(a, q) <= 0.26, `${f} ${id}`); assert.ok(t > 0 && t <= 1 && s >= 0.8 && s <= 1, `${f} ${id}`); } });
  for (const f of Object.keys(HEADS)) it(f, t => {
    const V = vehicle(f); if (f === 'balloon.glb' && V.T.some(m => m.name === 'body_wicker_band')) return t.skip('the old balloon: its basket is a solid block, he stands in it with every skin (fix/vehicle-looks3 has a hollow one)');
    const bad = []; for (const id of ids) { const r = worst(V, f, id, (seat[f] || {})[id] || [0, 0, 1]); if (r.deep > 0.35) bad.push(`${id} ${r.deep} cm: ${r.what}`); } assert.deepEqual(bad, []);
  });
  it('leaning, his hips stay where they are and his eyes level; out of the seat he is as he was, in every size', () => {
    G.ctx.__F = G.figure('spark'); const r = JSON.parse(G.run(`(() => { skinSeatFor = __seatFor; keloSkinBuilt = { skin: 'spark' }; state.riding = 'x'; globalThis.keloCabRiding = () => ({ climbU: 1, model: { userData: { glbModel: 'helicopter.glb' } } }); const at = [keloHead.scale.x, keloHead.scale.y], turn = n => { for (let i = 0; i < n; i++) { keloBody.rotation.set(0, 0, 0); keloHead.rotation.set(0, 0.7, 0); skinSit(1 / 30); } }, y = keloBody.position.toArray();
      turn(120); const sat = { z: keloBody.rotation.z, head: keloHead.rotation.z, s: keloHead.scale.x / at[0], same: keloBody.position.toArray().join() === y.join() }; keloCabRiding = () => null; state.riding = null; turn(240); return JSON.stringify({ sat, z: keloBody.rotation.z, yaw: keloHead.rotation.y, s: [keloHead.scale.x / at[0], keloHead.scale.y / at[1]] }); })()`));
    assert.ok(Math.abs(r.sat.z + 0.1) < 1e-3 && Math.abs(r.sat.head - 0.1) < 1e-3 && r.sat.same); assert.ok(Math.abs(r.sat.s - 0.8) < 1e-3); assert.equal(r.z, 0); assert.equal(r.yaw, 0.7); r.s.forEach(v => assert.ok(Math.abs(v - 1) < 1e-6));
  });
  // (a wall `far` ahead of the middle of his feet, the whole height of him: how far he leans, and how deep the front of his head is in it)
  const wall = (id, far) => { G.ctx.__F = G.figure(id); return JSON.parse(G.run(`(() => { keloSkinRig = __F.R; keloSkinRig.group = keloGroup; keloSkinRig.tight = 1; keloSkinBuilt = { skin: '${id}' }; state.riding = null; skinPoints.key = ''; Object.assign(skinSits, { ahead: 0, aside: 0, turn: 1, size: 1, lift: 0 }); Object.assign(skinAway, { at: -1e9, ahead: 0, aside: 0, fold: 0, x: 0, z: 0, lift: 0, size: 1, from: null });
      globalThis.keloReach = { fn: null }; globalThis.indoorTrip = { active: true, pos: { x: 0, z: 0 } };
      globalThis.solidOwn = () => []; globalThis.solidDoor = () => false; globalThis.solidNear = () => [{ o: null }]; globalThis.solidTriangles = (q, a, b, c, d, e, f, fn) => { const z = ${far}; fn([-3, -3, z, 3, -3, z, 3, 6, z]); fn([-3, -3, z, 3, 6, z, -3, 6, z]); };
      let ms = 0; performance = { now: () => ms }; let most = 0; for (let i = 0; i < 240; i++) { ms += 1000 / 30; keloBody.rotation.set(0, 0, 0); keloHead.rotation.set(0, 0, 0); skinSit(1 / 30); keloGroup.position.x = indoorTrip.pos.x; keloGroup.position.z = indoorTrip.pos.z; keloGroup.updateMatrixWorld(true); skinLook(); most = Math.max(most, Math.abs(skinSits.ahead)); } let z = 0; const v = new THREE.Vector3(); for (const q of skinHeadPoints(KELO_SKIN_BY_ID['${id}'], keloSkinRig).list) if (!q[5]) z = Math.max(z, v.set(q[0], q[1] + 0.27, q[2]).applyMatrix4(keloHead.matrixWorld).z); return JSON.stringify({ back: indoorTrip.pos.z, lift: skinSits.lift, ahead: skinSits.ahead, aside: skinSits.aside, deep: z - ${far}, most }); })()`)); };
  it('at a machine a big head lifts its chin, stands back and leans until it is no deeper than Classic\'s, and stays so; the plain one never leans, nor does anyone with room before him', () => {
    for (const [id, far] of [['ember', 0.45], ['spark', 0.4], ['aegis', 0.4], ['sunset_studio', 0.4], ['kitbot', 0.35]]) { const r = wall(id, far); assert.ok((r.back < -0.02 || r.lift > 0.02) && r.lift <= 0.55 && r.back >= -0.321 && Math.abs(r.ahead) <= 0.161, `${id} ${r.back} ${r.ahead}`); assert.ok(r.deep < 0.005, `${id} ${r.deep}`); assert.ok(Math.abs(r.aside) < 0.03, `${id} ${r.aside}`); assert.equal(wall(id, 2).ahead, 0); }
    assert.equal(wall('classic', 0.25).ahead, 0);
  });
});
