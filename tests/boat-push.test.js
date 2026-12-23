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
    ${src.slice(src.indexOf('function boatDrawWay('), src.indexOf('async function boatDrawIn('))}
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
      const slide = [], P1 = P.slide; boatShipped = null; for (let i = 0; i < 130 && boatPush; i++) { boatOarFrame(v, u, rs, true, false, 0, 1 / 60); m.updateMatrixWorld(true); if (P1 && boatPush) slide.push([...W(P1), P.l === P1 || P.r === P1]); }
      boatOarFrame(v, u, rs, true, false, 0, 1 / 60);
      const d = oar.userData;
      const rest0 = oar.position.distanceTo(oar.userData.restPos), turn0 = oar.quaternion.angleTo(oar.userData.restQuat || new THREE.Quaternion()), over0 = boatPush === null;
      // back again: stern first from 7.95 u out, all of the way in
      const d0 = 7.95, bay = { x: 0, z: ${z} }, come = []; m.position.z = ${z} + d0; m.updateMatrixWorld(true); rs.oarIn = 0; boatShipped = 'b';
      const Q = boatPushStart(v, bay), way = boatDrawWay(d0, Q.draw); Object.assign(Q, { k: 1, gone: Q.draw[0], up: BOAT_PUSH.in.clear }); const see = what => { boatOarFrame(v, u, rs, true, false, 0, 1 / 60); m.updateMatrixWorld(true); come.push({ what, tip: tip(), near: W(Q.near), seat: seat(), dip: Q.dip, slide: Q.slide && W(Q.slide), z: m.position.z, hands: [Q.l, Q.r].filter(Boolean).length }); };
      for (let i = 0; i < 125; i++) see('takes');
      for (let k = 0; k <= 1; k += 0.05) { Q.up = BOAT_PUSH.in.clear * (1 - k); Q.dip = BOAT_PUSH.in.dip * k; see('sets'); }
      way.forEach(w => { m.position.z = ${z} + d0 - w.d; m.updateMatrixWorld(true); Object.assign(Q, { gone: w.gone, up: w.up, dip: w.dip }); see('in'); });
      Q.coming = false; for (let i = 50; i >= 0; i--) { Q.k = i / 50; see('down'); }
      boatPushEnd(); const left = [u.oarL, u.oarR, u.paddle].filter(Boolean).map(o => [o.position.distanceTo(o.userData.stowPos), o.quaternion.angleTo(o.userData.stowQuat)]);
      return JSON.stringify({ slide, come, left, end: ${z}, out, over: over0 && boatPush === null, kids: oar.children.filter(c => c === P.near || c === P.far).length, rest: rest0, turn: turn0 });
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
for (const [name, model, z, face] of [['A rowboat', 'rowboatModel()', 18.2, Math.PI], ['A canoe', 'canoeBoatModel()', 19, 0], ['A kayak', 'kayakBoatModel()', 18.2, 0]]) {
  describe(name + ' comes in by his own hand, not by itself', () => {
    let r;
    before(() => { r = play(name, model, z, face); });
    it('she goes stern first at a boat\'s pace and comes to a stand at the dock', () => {
      const c = r.come.filter(s => s.what === 'in');
      for (let i = 1; i < c.length; i++) { const d = c[i - 1].z - c[i].z; assert.ok(d >= -1e-9 && d * 60 < 1.2, i + ': ' + d * 60); }
      assert.ok(Math.abs(c[c.length - 1].z - r.end) < 1e-6);
    });
    it('while she gathers way the blade stands still in the water; at the last his oar is at the dock\'s edge', () => {
      const c = r.come.filter(s => s.what === 'in'); let strokes = 0;
      for (let i = 2; i < c.length; i++) {
        const v = c[i - 1].z - c[i].z, v0 = c[i - 2].z - c[i - 1].z;
        if (v > v0 + 1e-4) { assert.ok(c[i].dip > 0.5 && c[i].tip[1] < -0.2, 'faster with no blade in the water, at ' + i + ' ' + c[i].tip[1]); assert.ok(Math.abs(c[i].tip[2] - c[i - 1].tip[2]) < 0.005, 'it slips ' + (c[i].tip[2] - c[i - 1].tip[2])); }
        if (c[i].dip > 0.5 && c[i - 1].dip <= 0.5) strokes++;
      }
      assert.ok(strokes >= 4, strokes + ' strokes'); const e = c[c.length - 1]; assert.ok(Math.abs(e.tip[2] - 14.94) < 0.01 && Math.abs(e.tip[1] - 0.16) < 0.03, 'at the edge ' + e.tip);
      for (const s of c) assert.ok(s.tip[2] > 14.9, 'not through the dock: ' + s.tip);
    });
    it('his hand stays on it, within reach, from the lock to where it lies', () => {
      for (const s of r.come) { const d = Math.hypot(s.near[0] - s.seat[0], s.near[2] - s.seat[2]); assert.ok(d < 1.15, `${s.what}: ${d.toFixed(2)}`); assert.ok(s.hands >= 1); }
      for (let i = 1; i < r.come.length; i++) { const a = r.come[i - 1], b = r.come[i], q = Math.hypot(...[0, 1, 2].map(k => (b.near[k] - b.seat[k]) - (a.near[k] - a.seat[k]))); assert.ok(q < 0.09, `${a.what} to ${b.what} ${i}: ${q}`); }
      for (const [p, q] of r.left) assert.ok(p < 1e-6 && q < 1e-3, 'laid down ' + [p, q]);
    });
  });
}
it('the rowboat\'s other oar goes out and comes in with his hand on it (it swung out by itself, up to 2.5 u from him)', () => {
  const r = play('A rowboat', 'rowboatModel()', 18.2, Math.PI); assert.ok(r.slide.length > 90);
  const seat = [0, 0, 25.2 + r.out[0].seat[2] - 18.2];
  r.slide.forEach((s, i) => { const d = Math.hypot(s[0] - seat[0], s[2] - seat[2]); assert.ok(d < 1.15, i + ': ' + d); assert.equal(s[3], true); if (i) assert.ok(Math.hypot(...[0, 1, 2].map(k => s[k] - r.slide[i - 1][k])) < 0.06, 'jumps at ' + i); });
  for (const s of r.come.filter(q => q.what !== 'down')) assert.ok(Math.hypot(s.slide[0] - s.seat[0], s.slide[2] - s.seat[2]) < 1.15);
});
describe('no push where there is no dock behind him', () => {
  it('out on the lake it does not begin', () => assert.equal(play('A canoe', 'canoeBoatModel()', 26, 0), null));
});
