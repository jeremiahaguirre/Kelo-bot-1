'use strict';
// BUG-814: flown in Explore the lens leapt 6 to 8 u in ONE frame as soon as the view had gone through a building away from the Workshop, and stood inside it until
// then. The real camera (js/explore.js exploreCameraUpdate, with the real three.js) is flown over whole buildings, a hall of three thin walls, and round a house.
const { describe, it } = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm');
const THREE = require('three');
const src = fs.readFileSync(path.join(__dirname, '../js/explore.js'), 'utf8');
const DT = 1 / 30;

function world(boxes, extra = {}) {
  let now = 1000;
  const ctx = vm.createContext({
    THREE, console, Math, performance: { now: () => now }, Date, document: { body: { classList: { contains: () => false } }, getElementById: () => null, addEventListener() {}, querySelectorAll: () => [], readyState: "loading" }, window: { addEventListener() {} }, setTimeout: () => 0, setInterval: () => 0, localStorage: { getItem: () => null, setItem() {} },
    WORLD_EXTENT: { minX: -300, maxX: 300, minZ: -300, maxZ: 300 }, state: { cameraMode: 'explore', riding: null }, camera: new THREE.PerspectiveCamera(50, 1.6, 0.25, 900), controls: { target: new THREE.Vector3(), minDistance: 4 },
    worldObstacles: boxes, obstacleVersion: 1, islandContains: () => true, getAnalyticalGroundHeight: () => 0, scene: new THREE.Scene(), ...extra });
  vm.runInContext(src + `
    ;exploreRoofOf = b => b.roof; exploreRoofFrame = () => {}; exploreRoofCatchUp = () => {}; exploreTakeOver = () => {}; exploreCam.ready = true; exploreCam.prefs.autoReturn = false;
    this.at = (x, z, yaw, dist) => { const s = () => ({ target: new THREE.Vector3(x, 0.4, z), yaw, pitch: 0.3, dist }); exploreCam.cur = s(); exploreCam.goal = s(); exploreCam.driving = true; exploreCam.adj = null; exploreCam.arm = null; };
    this.step = () => { exploreCameraUpdate(); const c = camera.position, t = controls.target; return { x: c.x, y: c.y, z: c.z, tx: t.x, ty: t.y, tz: t.z, hard: exploreCam.adj.hard }; }; this.cam = exploreCam;`, ctx);
  // holds the key for s seconds: the largest step in a frame, frames with the lens in a building, the lens's highest and the furthest it was from what it looks at
  const fly = (key, s) => {
    const r = { step: 0, inside: 0, high: 0, far: 0, near: 99 }; let was = null;
    for (let i = 0; i < s / DT; i++) {
      now += DT * 1000; ctx.cam.keys = key ? { [key]: true } : {}; const p = ctx.step();
      if (was) r.step = Math.max(r.step, Math.hypot(p.x - was.x, p.y - was.y, p.z - was.z)); was = p;
      if ((extra.rooms || boxes).some(b => Math.abs(p.x - b.x) < b.hw && Math.abs(p.z - b.z) < b.hd && p.y < b.roof)) r.inside++;
      const d = Math.hypot(p.x - p.tx, p.y - p.ty, p.z - p.tz); r.high = Math.max(r.high, p.y); r.far = Math.max(r.far, d); r.near = Math.min(r.near, d); r.end = p;
    }
    return r;
  };
  return { at: (...a) => { ctx.at(...a); fly(null, 0.5); }, fly, ctx };
}
const box = (x, z, hw, hd, roof) => ({ x, z, hw, hd, rot: 0, r: Math.hypot(hw, hd), roof });
const glides = (r, what) => {
  assert.ok(r.step <= 1.5, `${what}: ${r.step.toFixed(2)} u in one frame`); assert.equal(r.inside, 0, `${what}: ${r.inside} frames inside the building`);
  assert.ok(r.far < 8.6 && r.near > 7, `${what}: the lens stays with the view (${r.near.toFixed(1)} to ${r.far.toFixed(1)} u off it)`);
};

describe('Explore flown over buildings (BUG-814)', () => {
  for (const [name, b] of [['a house', box(0, 0, 5, 4, 7)], ['a long barn', box(0, 0, 9, 20, 11)], ['a tower of 60', box(0, 0, 12, 12, 60)]]) for (const [key, yaw] of [['KeyW', 0], ['KeyS', Math.PI], ['KeyA', Math.PI / 2]])
    it(`${name}, flown with ${key}: it rises over the roof and comes down behind it`, () => {
      // (each key flies it towards -z from the south side: forward, backward, sideways)
      const W = world([b]), side = key === 'KeyA' ? -Math.PI / 2 : yaw; W.at(0, b.hd + 30, side, 8);
      const r = W.fly(key, (2 * b.hd + 62) / 10.8); glides(r, name); if (key !== 'KeyA' || b.hw > 7) assert.ok(r.high > b.roof, 'over the roof'); assert.ok(r.end.tz < -b.hd - 20, `it got to the other side (${r.end.tz.toFixed(0)})`);
      const on = W.fly(key, 2), rest = W.fly(null, 8); assert.ok(on.step <= 1.5); assert.ok(rest.end.y < 4, `and is down again: ${rest.end.y.toFixed(1)}`);
    });
  it('a hall is one building, though its boxes are three thin walls and a side is open', () => {
    const walls = [box(-16, 0, 0.3, 13, 11), box(16, 0, 0.3, 13, 11), box(0, -13, 16, 0.3, 11)], W = world(walls, { rooms: [box(0, 0, 15, 12, 10)] });
    W.at(0, 40, 0, 8); glides(W.fly('KeyW', 8), 'the hall from its open side'); W.at(40, 0, Math.PI / 2, 8); glides(W.fly('KeyW', 8), 'the hall through its walls');
  });
  it('from far out too: no cut to the wall (40 u off it was 41 u in one frame)', () => {
    const W = world([box(0, 0, 5, 4, 7)]); W.at(0, 25, 0, 40); const r = W.fly('KeyW', 2.5); assert.ok(r.step < 2.6, `${r.step.toFixed(2)} u`); assert.equal(r.inside, 0); assert.ok(r.near > 30);
  });
  it('stood before a front it stays as it was, and begun in a room it stays in the room', () => {
    const W = world([box(0, 0, 9, 9, 7)]); W.at(0, 11, 0, 8); const f = W.fly(null, 1); assert.ok(f.high < 8.6 && f.step < 0.1, `a look at a front is tipped up as it was before, no more: ${f.high.toFixed(1)}`);
    W.at(0, -3, 0, 8); const r = W.fly('KeyA', 0.4); assert.ok(r.high < 4 && r.inside > 0, 'he looks round inside');
  });
  it('the way in from outside: stopped at the front, zoomed in close, flown on he is in the room', () => {
    for (const walls of [[box(0, 0, 9, 9, 7)], [box(-9, 0, 0.3, 9, 7), box(9, 0, 0.3, 9, 7), box(0, 9, 9, 0.3, 7), box(0, -9, 9, 0.3, 7)]]) {
      const W = world(walls, { rooms: [box(0, 0, 8.6, 8.6, 6.5)] }); W.at(0, 6, 0, 9); const z = W.fly('Equal', 2.5), r = W.fly('KeyW', 0.6), on = W.fly(null, 1.5);
      assert.ok(Math.max(z.step, r.step, on.step) <= 1.5, `${Math.max(z.step, r.step, on.step).toFixed(1)} u in a frame`); assert.ok(on.inside > 35 && on.high < 6.5, `in the room: ${on.inside} of 45 frames, ${on.high.toFixed(1)} high`);
      const out = W.fly('KeyW', 3); assert.ok(out.step <= 1.5, `out of it ${out.step.toFixed(2)} u in a frame, ${walls.length} boxes`); const back = W.fly('KeyS', 4); assert.ok(back.step <= 1.5 && back.inside === 0, 'and from out there over the roof again');
    }
  });
  it('turned on the spot past a house the lens glides in front of it', () => {
    const W = world([box(0, -7, 4, 3, 7)]); W.at(0, 0, 0, 8); const r = W.fly('KeyQ', 4); assert.ok(r.step <= 1.5, `${r.step.toFixed(2)} u in a frame`);
  });
  it('the arm of a room lets go on a flight to a place: what it was short of is glided off, and the lens gets where it belongs', () => {
    const W = world([]); W.at(0, 0, 0, 8); const A = W.ctx.cam; A.arm = { p: { x: 0, y: 1, z: 3 }, d: 3, settled: false }; A.goal.dist = 40; A.cur.dist = 20;
    const r = W.fly(null, 3); assert.equal(A.arm, null); assert.ok(Math.abs(r.end.z - 40 * Math.cos(0.3)) < 0.5, `the lens stands ${r.end.z.toFixed(1)} off`);
  });
  it('a long flight is not left behind: what it catches up goes with the view', () => {
    const W = world([]), c = W.ctx; W.at(0, 0, 0, 30); const P = { x: 0, y: 9, z: 90 }; c.cam.arm = { p: P, d: 30 }; c.cam.adj.way = 3;
    const left = vm.runInContext(`(() => { const T = new THREE.Vector3(), w = new THREE.Vector3(); for (let i = 0; i < 90; i++) { T.z -= 3; w.set(T.x, 9, T.z + 28.6); if (!exploreArmBehind(T, w, 1 / 30)) return 0; } return Math.abs(w.z - T.z - 28.6); })()`, c);
    assert.ok(left < 3, `${left.toFixed(0)} u behind after 3 s`);
  });
});
