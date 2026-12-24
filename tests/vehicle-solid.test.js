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
  it('exactly at a drawn wall it may still go along it, back and turn away: a hair into it is no touch, but never more than that', () => {
    const w = world(), v = w.car('a', 0, 0, 0);
    // (a wall from x 10 on: how deep a body's boxes are in it)
    const go = (a, b) => { Object.assign(w, { _v: v, _a: a, _b: b, _d: body => { const q = body.map(o => Math.max(0, o.x + Math.abs(o.ux) * o.hl + Math.abs(o.uz) * o.hw - 10)); return { max: Math.max(...q), sum: q.reduce((x, y) => x + y, 0), at: [10, 0] }; } }); return vm.runInContext('vsTry(_v, _a, _b, { drawn: _d })', w); };
    const N = 0, side = 10 - 1.3;   // (heading north or south: its side, 1.3, at the wall)
    assert.equal(go({ x: side, z: 0, h: N }, { x: side + 0.0005, z: 0.3, h: N }), null, 'along it');
    assert.equal(go({ x: side, z: 0, h: N }, { x: side + 0.0005, z: -0.3, h: N }), null, 'back');
    assert.ok(go({ x: side, z: 0, h: N }, { x: side + 0.05, z: 0, h: N }), 'not into it');
    let x = side; for (let i = 0; i < 200; i++) if (!go({ x, z: 0, h: N }, { x: x + 0.002, z: 0, h: N })) x += 0.002; assert.ok(x - side < 0.0101, 'nor by small steps: ' + (x - side));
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
describe('BUG-401: a boat at something that floats (the red buoy off the islet bobs, so it counts as moving) is never held for good', () => {
  const { run } = require('./bundle-sandbox').loadBundle();
  // one step of the driving, from pose a to b (x, z, heading), with a floating buoy of 0.8 u at bx, bz: where it came to, and how often it was held
  const step = (a, b, mode, [bx, bz], wall) => { const w = world(), v = w.car('boat', a[0], a[1], a[2] - E, 6, 2.2), st = w.state; Object.assign(st, { riding: v.id, ridingMode: mode, botPos: { x: a[0], z: a[1] }, botRotY: a[2] });
    Object.assign(w, { keloMotion: { speed: 1, yawRate: 0.3 }, drvRiding: () => null, drvState: {}, stops: 0, keloLocomote: () => { st.botPos = { x: b[0], z: b[1] }; st.botRotY = b[2]; return [0, 1, 0.1]; } });
    const src = fs.readFileSync(path.join(__dirname, '../js/vehiclesolid.js'), 'utf8'), at = src.indexOf("if (typeof keloLocomote === 'function') {");
    vm.runInContext(src.slice(at, src.indexOf('\n}\n', at) + 3), w); w.stop = () => w.stops++; w.things = [[bx, bz, 0.4, 0.4, true], ...(wall ? [[...wall, 0.4, 0.4, false]] : [])];
    vm.runInContext("vsStopped = () => stop(); vsAroundDrive = () => ({ vehicles: things.map(([x, z, hl, hw, moving], i) => ({ id: moving ? null : 'w' + i, name: 'thing', moving, boxes: [{ x, z, ux: 1, uz: 0, hl, hw, y0: 0, y1: 2.5 }] })) })", w);
    w.keloLocomote(1, 0.03, 0); return [+(st.botPos.x - a[0]).toFixed(2), +(st.botPos.z - a[1]).toFixed(2), +(st.botRotY - a[2]).toFixed(2), w.stops]; };
  it('a turn on the spot that the buoy is in the way of is held (he backs off then); on land it is as it was', () => {
    assert.deepEqual(step([0, 0, E], [0, 0, E + 0.4], 'water', [2.7, -1.6]).slice(2), [0, 1]);
    assert.deepEqual(step([0, 0, E], [0, 0, E + 0.4], 'land', [2.7, -1.6]).slice(2), [0, 0]);
    assert.deepEqual(step([0, 0, E], [0, 0, E + 0.4], 'water', [9, 9]), [0, 0, 0.4, 0]);
  });
  it('straight away from it he may go though its edge brushes the boat; toward it he may not, nor into another thing on the way', () => {
    const a = [0, 0, E], away = [0.4, -0.05, E], b = [-1, 1.4];   // (astern on his left, and the way on takes its own box a hair deeper)
    assert.deepEqual(step(a, [-0.4, 0.05, E], 'water', b), [0, 0, 0, 1]);
    assert.equal(step(a, away, 'water', b)[0], 0.4);
    assert.equal(step(a, away, 'water', b, [3.6, 0])[0], 0);
  });
  const held = q => JSON.parse(run(`(() => { const was = [state.riding, state.botPos, { ...boatSteer }]; state.riding = 'b'; state.botPos = { x: 0, z: 0 }; boatSteer.back = null; const out = []; ${q}; state.riding = was[0]; state.botPos = was[1]; Object.assign(boatSteer, was[2]); return JSON.stringify(out); })()`));
  it('held for two seconds he backs straight; held astern too, straight ahead; held there as well, back to rowing', () => {
    const r = held('const S = () => { const s = boatBackStep({ x: 0, z: 0 }); return s && [s.rev, s.rateCap]; }; out.push(boatHeld(1900), S(), boatHeld(2000), S(), boatHeld(100), S(), boatHeld(700), S(), boatHeld(700), S())');
    assert.deepEqual(r, [false, null, true, [true, 0], false, [true, 0], true, [false, 0], true, null]);
  });
  it('the ahead ends after the same way as the back', () => {
    const r = held('boatHeld(2000); boatHeld(700); out.push(boatBackStep({ x: 1, z: 0 }) !== null, boatBackStep({ x: BOAT_BACK.FAR, z: 0 }), boatSteer.back)');
    assert.deepEqual(r, [true, null, null]);
  });
});
describe('A step back in the frame the way was found in is plain driving', () => {
  // the stand-in for a way still looked for (js/driving.js drvAskAhead) is there when the step begins; found: gone when it ends
  const step = (found, h1) => { const w = world(), v = w.car('a', 0, 0, 0, 6, 2.2), st = w.state, hold = [{ x: 0, z: 0, h: E }]; hold.pending = {}; const M = { traj: hold, i: 0, s: 0, v: 0, pause: 0 }; let traj = 'none';
    Object.assign(st, { riding: v.id, ridingMode: 'land', botPos: { x: 0, z: 0 }, botRotY: E });
    Object.assign(w, { keloMotion: { speed: 1, yawRate: 0.3 }, manState: M, drvRiding: () => null, drvState: { backoff: {} }, told: t => { traj = t ? 'stand-in' : 'plain'; }, keloLocomote: () => { if (found) M.traj = null; st.botPos = { x: -0.02, z: 0 }; st.botRotY = E + h1; return [-1, 0, 0.02]; } });
    const src = fs.readFileSync(path.join(__dirname, '../js/vehiclesolid.js'), 'utf8'), at = src.indexOf("if (typeof keloLocomote === 'function') {");
    vm.runInContext(src.slice(at, src.indexOf('\n}\n', at) + 3), w); w.box = { x: 2.5, z: -1.62, ux: 1, uz: 0, hl: 0.4, hw: 0.4, y0: 0, y1: 2.5 };
    vm.runInContext("vsStopped = (v, h, t) => told(t); vsAroundDrive = () => ({ vehicles: [{ id: 'w', name: 'post', moving: false, boxes: [box] }] })", w);
    w.keloLocomote(1, 0.03, 0); return { x: +st.botPos.x.toFixed(3), turned: +(st.botRotY - E).toFixed(3), traj, back: M.traj === hold }; };
  it('its turn alone is in the way: it goes straight back, and the stand-in stays gone', () => {
    const r = step(true, 0.1); assert.equal(r.x, -0.02, JSON.stringify(r)); assert.equal(r.turned, 0); assert.equal(r.back, false);
  });
  it('while the way is still looked for nothing changes: held, and looked for on', () => {
    const r = step(false, 0.1); assert.equal(r.x, 0, JSON.stringify(r)); assert.equal(r.back, true); assert.equal(r.traj, 'stand-in');
  });
  it('leans with sloping ground: what is high on it comes out over its wheels, and that counts', () => {
    const w = world(), v = w.car('a', 0, 0, 0, 7, 2.6, [{ key: 'bed', len: 1, wid: 2.6, high: 1, x: -3, y: 5.5 }]), m = w.vehicleMeshes.a;
    Object.assign(w, { vehicleTypeFor: n => ({ mode: n === 'A a' ? 'land' : 'water' }), state: w.state });
    const back = () => vm.runInContext("Math.min(...vsLeaned('a', vehicleMeshes.a).map(b => b.x - b.hl))", w), flat = back();
    assert.ok(Math.abs(flat + 3.5) < 1e-6, 'level: ' + flat);
    m.rotation.z = 0.1; const up = back(); assert.ok(up < -4.0 && up > -4.2, 'nose up, 6 u high at the back: ' + up);
    m.rotation.z = 0.005; assert.equal(back(), flat, 'next to nothing is level');
    w.car('b', -8, 0, 0); w.vehicleMeshes.b.children[0].position.y = 5.5; w.vehicleMeshes.b.children[0].geometry = new THREE.BoxGeometry(7, 1, 2.6);
    assert.equal(w.go(v, { x: 0, z: 0, h: E }, { x: -0.7, z: 0, h: E }), null, 'level it may back up 0.7');
    m.rotation.z = 0.1; assert.equal(w.go(v, { x: 0, z: 0, h: E }, { x: -0.7, z: 0, h: E }).id, 'b', 'leaned its top is in the other');
    const u = world(); u.car('boat', 0, 0, 0); u.vehicleTypeFor = () => ({ mode: 'water' }); u.vehicleMeshes.boat.rotation.z = 0.1; assert.equal(vm.runInContext("vsLeaned('boat', vehicleMeshes.boat) === vsBoxes('boat', vehicleMeshes.boat).out", u), true, 'a boat on the swell does not');
  });
});
