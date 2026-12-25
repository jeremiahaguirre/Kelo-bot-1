'use strict';
// BUG-568: a survey stake beside the works is pushed over by the machine that drives against it, no deeper in it than it leans away, and stays down (js/roadworks.js)
const { describe, it } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), THREE = require('../node_modules/three');
const src = fs.readFileSync(path.join(__dirname, '..', 'js/roadworks.js'), 'utf8'), part = src.slice(src.indexOf('const RW_STAKE = 0.6'), src.indexOf("if (typeof keloEveryFrame === 'function') keloEveryFrame(rwStakesFrame);"));
function works(stake, rotY) {
  const v = { id: 'r' }, m = { position: new THREE.Vector3(), rotation: { y: rotY }, userData: {} }, ctx = { THREE, Math, Map, state: { riding: 'r', vehicles: [v] }, vehicleMeshes: { r: m }, drvSize: () => ({ len: 9, half: 1.8, cx: 0 }) };
  vm.createContext(ctx); vm.runInContext(part + ';globalThis.K = { rwStakeLean, rwStakesFrame, rwStakeRows };', ctx);
  const at = { x: stake[0], y: 0, z: stake[1], o: new THREE.Object3D(), f: new THREE.Object3D() }, inst = () => ({ instanceMatrix: {}, setMatrixAt() {} }), e = { id: 'e' }; ctx.K.rwStakeLean(at, null);
  ctx.K.rwStakeRows.set('e', { parent: {}, userData: { stakes: { e, stakes: [at], lath: inst(), tape: inst() } } }); return { ctx, at, e, m, top: () => new THREE.Vector3(0, 0.3, 0).applyQuaternion(at.o.quaternion).add(at.o.position) };
}
describe('survey stakes', () => {
  it('stand until something drives against them', () => { const W = works([20, 0], 0); W.ctx.K.rwStakesFrame(); assert.equal(W.e.bent, undefined); assert.ok(Math.abs(W.top().y - 0.6) < 1e-6); });
  for (const r of [0, 0.7, 2.5, -1.9]) it(`driven against, heading ${r}: its top is never in the machine before it lies flat, and it stays down`, () => {
    const F = [Math.cos(r), -Math.sin(r)], W = works([F[0] * 10, F[1] * 10], r); let most = 0;
    for (let d = 0; d < 20; d += 0.1) { W.m.position.set(F[0] * d, 0, F[1] * d); W.ctx.K.rwStakesFrame(); const t = W.top(), a = (t.x - W.m.position.x) * F[0] + (t.z - W.m.position.z) * F[1]; if (t.y > 0.1 && a < 4.5) most = Math.max(most, 4.5 - a); }
    assert.ok(most < 0.02, `${most} u in it`); assert.ok(W.top().y < 0.06, 'flat'); assert.ok(W.e.bent[0][1] > 1.5);
    const again = works([F[0] * 10, F[1] * 10], r); again.ctx.K.rwStakeLean(again.at, W.e.bent[0]); assert.ok(again.top().y < 0.06, 'drawn again, a save loaded: still down');
  });
});
