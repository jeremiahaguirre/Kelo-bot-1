'use strict';
// js/vehiclesolid.js (BUG-233): the last check before a vehicle moves. Its whole drawn body with its load and trailer, against the
// other vehicles as they are drawn; one that stands in another may come out of it, never go deeper.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path'), vm = require('vm'), THREE = require('three');

function world() {
  const notes = [];
  const ctx = vm.createContext({ THREE, Math, Map, Set, console, performance, window: { KELO_SOLID_OFF: true }, state: { vehicles: [], riding: null, botPos: { x: 0, z: 0 }, botRotY: 0 }, vehicleMeshes: {}, keloGroup: null,
    getIslandGroundHeight: () => 0, notes, drvNote: (w, e) => notes.push([w, e]), renderAllUI() {} });
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../js/vehiclesolid.js'), 'utf8'), ctx);
  // a body len x wid x 2, 0.5 off the ground, its nose on +x; parts: [{ key, len, wid, high, x, y, z }] beside it, movable
  ctx.car = (id, x, z, rotY, len = 7, wid = 2.6, parts = []) => {
    const g = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(len, 2, wid), new THREE.MeshBasicMaterial());
    m.position.y = 1.5; g.add(m); g.position.set(x, 0, z); g.rotation.y = rotY;
    for (const p of parts) { const o = new THREE.Mesh(new THREE.BoxGeometry(p.len, p.high, p.wid), new THREE.MeshBasicMaterial()); o.position.set(p.x, p.y, p.z || 0); g.add(o); g.userData[p.key] = o; }
    ctx.vehicleMeshes[id] = g; new THREE.Scene().add(g);
    const v = { id, name: 'A ' + id, kind: 'pickup', x, z, rotY }; ctx.state.vehicles.push(v); return v;
  };
  ctx.go = (v, a, b) => { ctx._v = v; ctx._a = a; ctx._b = b; return vm.runInContext('vsTry(_v, _a, _b)', ctx); };
  return ctx;
}
const E = Math.PI / 2;   // (heading east: rotation 0)

describe('the last check before a vehicle moves', () => {
  it('one measured before anything of it was drawn is measured again: its empty body is not kept', () => {
    const w = world(); let t = 0; w.performance = { now: () => t }; w.car('late', 0, 0, 0); const m = w.vehicleMeshes.late, body = m.children[0], out = () => vm.runInContext("vsBoxes('late', vehicleMeshes.late).out.length", w);
    const g = body.geometry; body.geometry = new THREE.BufferGeometry(); assert.equal(out(), 0); body.geometry = g; t = 1600; assert.ok(out() > 0);
  });
  it('stops nose, side and tail short of another, and lets it pass beside', () => {
    const w = world(), v = w.car('a', 0, 0, 0); w.car('b', 10, 0, 0);
    assert.equal(w.go(v, { x: 0, z: 0, h: E }, { x: 2.8, z: 0, h: E }), null, 'up to it');
    assert.equal(w.go(v, { x: 0, z: 0, h: E }, { x: 3.1, z: 0, h: E }).id, 'b', 'into it');
    assert.equal(w.go(v, { x: 20, z: 0, h: E }, { x: 16, z: 0, h: E }).id, 'b', 'backing into it');
    assert.equal(w.go(v, { x: 10, z: 3, h: E }, { x: 10, z: 2.5, h: E }).id, 'b', 'sideways');
    assert.equal(w.go(v, { x: 0, z: 2.8, h: E }, { x: 20, z: 2.8, h: E }), null, 'past it, 0.2 u off');
  });
  it('is swept: a long step does not jump over a thin one, and a turn on the spot swings its ends', () => {
    const w = world(), v = w.car('a', 0, 0, 0); w.car('thin', 10, 0, E, 6, 0.4);
    assert.equal(w.go(v, { x: 0, z: 0, h: E }, { x: 20, z: 0, h: E }).id, 'thin');
    const u = world(), t = u.car('a', 0, 0, 0); u.car('b', 0, 4, 0);
    assert.equal(u.go(t, { x: 0, z: 0, h: E }, { x: 0, z: 0, h: E + 1.2 }).id, 'b');
  });
  it('two that stand in each other come apart, and never go deeper', () => {
    const w = world(), v = w.car('a', 0, 0, 0); w.car('b', 5, 0, 0);
    assert.equal(w.go(v, { x: 0, z: 0, h: E }, { x: 0.2, z: 0, h: E }).id, 'b');
    let x = 0; for (; x > -4; x -= 0.1) assert.equal(w.go(v, { x, z: 0, h: E }, { x: x - 0.1, z: 0, h: E }), null, 'out at ' + x);
  });
  it('counts a mirror, a boom where it is now, and passes under one that is up', () => {
    const w = world(), v = w.car('a', 0, 0, 0); w.car('m', 10, 3.4, 0, 7, 2.6, [{ key: 'mirror', len: 0.3, high: 0.4, wid: 0.5, x: 0, y: 1.9, z: -1.5 }]);
    assert.equal(w.go(v, { x: 0, z: 0.4, h: E }, { x: 12, z: 0.4, h: E }).id, 'm', 'its mirror');
    const u = world(), t = u.car('a', 0, 0, 0), ex = u.car('ex', 12, 0, 0, 3, 2.6, [{ key: 'boom', len: 6, high: 0.4, wid: 0.5, x: -4, y: 1.5 }]); void ex;
    assert.equal(u.go(t, { x: 0, z: 0, h: E }, { x: 3, z: 0, h: E }).id, 'ex', 'its boom down');
    u.vehicleMeshes.ex.userData.boom.position.y = 4;
    assert.equal(u.go(t, { x: 0, z: 0, h: E }, { x: 3, z: 0, h: E }), null, 'its boom up');
  });
  it('what it carries counts with it, and is not in its own way', () => {
    const w = world(), v = w.car('rig', 0, 0, 0, 12, 2.6), c = w.car('load', -2, 0, 0, 6, 4.4); w.car('b', -2, 5, 0, 7, 2.6);
    v.load = c.id;
    assert.equal(w.go(v, { x: 0, z: 0, h: E }, { x: 1, z: 0, h: E }), null);
    assert.equal(w.go(v, { x: 0, z: 0, h: E }, { x: 0, z: 1.7, h: E }).id, 'b', 'the load, wider than the rig, is stopped');
  });
  it('one that is not drawn counts where it stands', () => {
    const w = world(), v = w.car('a', 0, 0, 0); w.state.vehicles.push({ id: 'z', name: 'z', x: 9, z: 0, rotY: 0 });
    assert.equal(w.go(v, { x: 0, z: 0, h: E }, { x: 4, z: 0, h: E }).id, 'z');
  });
});
