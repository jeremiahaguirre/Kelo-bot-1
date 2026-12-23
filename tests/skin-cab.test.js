'use strict';
// All 30 skins on every seat with a roof (js/skins.js SKIN_SEAT, SKIN_UNDER_HOOD): his head, ears, hat, horns and what hangs from it touch nothing of the vehicle, straight on and as he looks
// into his mirrors, on the real triangles of both models (tests/skin-cab.js). In the built game, hands and feet too: scripts/skin-cabs.cjs
const { describe, it } = require('node:test'), assert = require('node:assert/strict'), { vehicle, worst, HEADS, G } = require('./skin-cab');
const ids = JSON.parse(G.run('JSON.stringify(KELO_SKINS.map(s => s.id))')), seat = JSON.parse(G.run('JSON.stringify(SKIN_SEAT)'));
describe('his head in every cab, all 30 skins', () => {
  it('30 skins, and every line of the table is a skin and a seat there is', () => { assert.equal(ids.length, 30); for (const f in seat) { assert.ok(HEADS[f], f); for (const id in seat[f]) assert.ok(ids.includes(id), `${f} ${id}`); } });
  it('he leans 15 degrees at most, and his head is at most a seventh smaller', () => { for (const f in seat) for (const [id, [a, q, t, s = 1]] of Object.entries(seat[f])) { assert.ok(Math.hypot(a, q) <= 0.26, `${f} ${id}`); assert.ok(t > 0 && t <= 1 && s >= 0.86 && s <= 1, `${f} ${id}`); } });
  for (const f of Object.keys(HEADS)) it(f, t => {
    const V = vehicle(f); if (f === 'balloon.glb' && V.T.some(m => m.name === 'body_wicker_band')) return t.skip('the old balloon: its basket is a solid block, he stands in it with every skin (fix/vehicle-looks3 has a hollow one)');
    const bad = []; for (const id of ids) { const r = worst(V, f, id, (seat[f] || {})[id]); if (r.deep > 0.35) bad.push(`${id} ${r.deep} cm: ${r.what}`); } assert.deepEqual(bad, []);
  });
  it('leaning, his hips stay where they are and his eyes level; out of the seat he is as he was, in every size', () => {
    G.ctx.__F = G.figure('spark'); const r = JSON.parse(G.run(`(() => { keloSkinBuilt = { skin: 'spark' }; state.riding = 'x'; globalThis.keloCabRiding = () => ({ climbU: 1, model: { userData: { glbModel: 'helicopter.glb' } } }); const at = [keloHead.scale.x, keloHead.scale.y], turn = n => { for (let i = 0; i < n; i++) { keloBody.rotation.set(0, 0, 0); keloHead.rotation.set(0, 0.7, 0); skinSit(1 / 30); } }, y = keloBody.position.toArray();
      turn(120); const sat = { z: keloBody.rotation.z, head: keloHead.rotation.z, s: keloHead.scale.x / at[0], same: keloBody.position.toArray().join() === y.join() }; keloCabRiding = () => null; state.riding = null; turn(240); return JSON.stringify({ sat, z: keloBody.rotation.z, yaw: keloHead.rotation.y, s: [keloHead.scale.x / at[0], keloHead.scale.y / at[1]] }); })()`));
    assert.ok(Math.abs(r.sat.z + 0.2) < 1e-3 && Math.abs(r.sat.head - 0.2) < 1e-3 && r.sat.same); assert.ok(Math.abs(r.sat.s - 0.88) < 1e-3); assert.equal(r.z, 0); assert.equal(r.yaw, 0.7); r.s.forEach(v => assert.ok(Math.abs(v - 1) < 1e-6));
  });
});
