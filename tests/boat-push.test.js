'use strict';
// Shoving off from the dock (js/vehicles.js boatPushStart, boatPushPose, BUG-363): the boats glided out of their berths by
// themselves. The end of his oar or paddle is against the dock's edge until the boat has gone out by the stroke, his near hand
// starts where it lies beside him, and the shaft stays out of the hull's middle.
const { describe, it, before } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const { createGameContext, runInCtx } = require('./harness');
const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'vehicles.js'), 'utf8');
let THREE;
before(async () => { THREE = await import('three'); });

function play(name, model, z, face) {
  const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/items3d.js', 'js/gearmodels.js'], { THREE });
  return JSON.parse(runInCtx(ctx, `
    var vehicleMeshes = {}, smoothstep = k => k * k * (3 - 2 * k), DOCK_DECK = { x: 2.1, len: 8.5, z0: 13, z1: 14.92, top: 0.225 };
    var dampTo = (a, b, r, dt) => a + (b - a) * (1 - Math.exp(-r * dt));
    var keloCabOf = () => ({ face: ${face} });
    ${src.slice(src.indexOf('const PADDLE_CANOE'), src.indexOf("// The headlight's light on the ground"))}
    (() => {
      const m = ${model}; if (m.userData.mini) m.userData.mini.scale.setScalar(1);
      m.position.set(0, -0.23, ${z}); m.rotation.y = -Math.PI / 2; m.updateMatrixWorld(true);
      const v = { id: 'b', name: '${name}' }, u = m.userData; vehicleMeshes.b = m; boatShipped = 'b'; state.riding = 'b';
      const oar = u.paddle || u.oarR, rs = { oarIn: 1, oarAmp: 0, rowPhase: 0 }, out = [], W = o => { const p = o.isVector3 ? o : o.getWorldPosition(new THREE.Vector3()); return [p.x, p.y, p.z]; };
      const P = boatPushStart(v); if (!P) return JSON.stringify(null);
      const tip = () => W(oar.localToWorld(oar.userData.shaft.tip.clone()));
      const seat = () => W(m.localToWorld(new THREE.Vector3(u.seat.x, 0, 0)));
      const snap = what => { boatOarFrame(v, u, rs, true, false, 0, 1 / 60); m.updateMatrixWorld(true); out.push({ what, tip: tip(), near: W(P.near), far: P.far && W(P.far), seat: seat(), hands: Boolean(P.l) + Boolean(P.r) }); };
      snap('lies');
      for (let k = 0.1; k < 1; k += 0.1) { P.k = k; snap('set'); }
      P.k = 1; for (let g = 0; g <= BOAT_PUSH.stroke + 1e-9; g += 0.1) { m.position.z = ${z} + g; P.gone = g; m.updateMatrixWorld(true); snap('push'); }
      m.position.z = ${z} + 7; P.gone = 0; P.up = BOAT_PUSH.lift; m.updateMatrixWorld(true); snap('glide');
      boatShipped = null; for (let i = 0; i < 90 && boatPush; i++) boatOarFrame(v, u, rs, true, false, 0, 1 / 60);
      boatOarFrame(v, u, rs, true, false, 0, 1 / 60);
      const d = oar.userData;
      return JSON.stringify({ out, over: boatPush === null, kids: oar.children.filter(c => c === P.near || c === P.far).length, rest: oar.position.distanceTo(d.restPos), turn: oar.quaternion.angleTo(d.restQuat || new THREE.Quaternion()) });
    })()`));
}
for (const [name, model, z, face] of [['A rowboat', 'rowboatModel()', 18.2, Math.PI], ['A canoe', 'canoeBoatModel()', 19, 0], ['A kayak', 'kayakBoatModel()', 18.2, 0]]) {
  describe(name + ' leaves the dock', () => {
    let r;
    before(() => { r = play(name, model, z, face); });
    it('its oar or paddle stands against the edge of the boards while the boat goes out from it', () => {
      const push = r.out.filter(s => s.what === 'push');
      assert.equal(push.length, 5);
      for (const s of push) { assert.ok(Math.abs(s.tip[2] - 14.94) < 0.01, 'end at z ' + s.tip[2]); assert.ok(s.tip[1] > 0.075 && s.tip[1] < 0.225, 'at the height of the boards: ' + s.tip[1]); assert.ok(Math.abs(s.tip[0] - push[0].tip[0]) < 0.01); }
      for (const s of r.out.filter(q => q.what === 'set')) assert.ok(s.tip[2] > 14.93 || s.tip[1] > 0.3, 'not through the boards on the way: ' + s.tip);
    });
    it('his hand takes it where it lies beside him and keeps it within reach', () => {
      for (const s of r.out) { const d = Math.hypot(s.near[0] - s.seat[0], s.near[2] - s.seat[2]); assert.ok(d < 0.8, `${s.what}: ${d.toFixed(2)} u from his middle`); assert.ok(s.hands >= 1, s.what); }
      for (let i = 1; i < r.out.length; i++) { const a = r.out[i - 1], b = r.out[i], q = [0, 1, 2].map(k => (b.near[k] - b.seat[k]) - (a.near[k] - a.seat[k])); assert.ok(Math.hypot(...q) < 0.45, `${a.what} to ${b.what}: ${Math.hypot(...q)}`); }
    });
    it('afterwards it is at its lock or in his hands, and nothing is left on it', () => {
      assert.equal(r.over, true); assert.equal(r.kids, 0);
      assert.ok(r.rest < 1e-6 && r.turn < 1e-3, JSON.stringify([r.rest, r.turn]));
    });
  });
}
describe('no push where there is no dock behind him', () => {
  it('out on the lake it does not begin', () => assert.equal(play('A canoe', 'canoeBoatModel()', 26, 0), null));
});
