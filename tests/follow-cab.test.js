'use strict';
// Getting in and out (js/followcam.js fcamCab): before the door opens the lens has a place from which he, the door and his way down are seen, beside a wall, another
// vehicle or behind an open door leaf alike; it goes there without a leap and stands. And a long turn round him goes by the side where no vehicle stands (fcamWayRound).
const test = require('node:test'), assert = require('node:assert/strict'), vm = require('node:vm'), fs = require('node:fs'), path = require('node:path');
const src = fs.readFileSync(path.join(__dirname, '../js/followcam.js'), 'utf8'), THREE = require('../node_modules/three');
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return src.slice(i, j) + '\n'; };
const box = (w, h, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial()); m.position.set(x, y, z); return m; };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
// (the truck stands along x at 0,0, its door on the +z side at x 2; he climbs out to 2, 2.6)
function world(things, lens, { leaf = null } = {}) {
  const scene = new THREE.Scene(), truck = new THREE.Group(); truck.add(box(9, 3, 2.4, 0, 1.7, 0)); if (leaf) { truck.add(leaf); truck.userData.door = leaf; truck.userData.doorOpen = 1.2; } scene.add(truck); things.forEach(o => scene.add(o)); scene.updateMatrixWorld(true);
  const view = { on: true, p: { ...lens }, s: { x: 0, y: 1.6, z: 0 }, base: 14, basePitch: 0.3, zoom: 1, cuts: 0, inside: false }, state = { riding: null, botRotY: 0, vehicles: [{ id: 'v1', name: 'truck', x: 0, z: 0 }] };
  const ctx = vm.createContext({ THREE, Math, Infinity, WeakMap, Map, Set, Float32Array, Array, Date, Object, state, scene, camera: new THREE.PerspectiveCamera(50, 1.6), vehicleMeshes: { v1: truck }, vehClimb: null, keloGroup: { position: V(2, 1, 0) }, fcamView: view, fcamState: { lastUserOrbitAt: 0, ridingId: null },
    performance: { now: () => ctx.T }, T: 1000, KELO_CHEST_Y: 1.55, fcamFades: new Map(), exploreCam: { goal: { yaw: 0 }, cur: { yaw: 0 } }, FCAM_ORBIT_MS: 3000, fcamClimbsOut: () => null, keloCabBoarding: () => false, exploreGroundAt: () => 0, exploreSolidGroundAt: () => 0, fcamRoomAt: () => null, fcamTownRoom: () => null, fcamInBox: () => true, boardingSpot: () => ({ x: 2, z: 2.6 }),
    fcamBoxes: [], fcamOpened: new Map(), fcamSolid: () => true, fcamRay: new THREE.Raycaster(), fcamRayO: V(), fcamRayD: V(), fcamHits: [], EXPLORE_ARM_HARD: 0.35, EXPLORE_ARM_KEEP: 0.5, BOARD_OPEN: 1.25, fcamVehicleOf: o => { for (; o; o = o.parent) if (o === truck || o.userData.veh) return o; return null; },
    EXPLORE_ARM_AXES: [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map(([x, y, z]) => ({ x, y, z })) });
  const explore = fs.readFileSync(path.join(__dirname, '../js/explore.js'), 'utf8'), i = explore.indexOf('function exploreArmLensClear('), lensClear = explore.slice(i, explore.indexOf('\n    }', i) + 6);
  vm.runInContext(cut('function fcamWrapAngle(', 'function fcamNoteUserOrbit') + cut('const fcamGeos', '// A whole city was thrown away') + cut('function fcamClear(', '// Which way is behind him') + lensClear + '\n' + cut('const FCAM_CAB =', '// Where the view belongs on foot')
    + 'const fcamHouseBehind = () => false;\n' + cut('const fcamTurnShut', '// Right behind him is no room') + 'const FCAM_OUT = { dist: 6.2, pitch: 0.24 }, FCAM_IN = { dist: 3.7, pitch: 0.15 };\n'
    + 'globalThis.look = (truckToo = true) => { const l = []; scene.traverse(o => { if (o.isMesh && (truckToo || !(fcamVehicleOf(o) === vehicleMeshes.v1))) l.push(o); }); fcamLook(l); }; globalThis.R = { C: fcamCab, step: fcamCabStep, lens: fcamCabLens, way: fcamWayRound, steep: fcamCabSteep, cab: fcamCabWay, apart: fcamApart, fill: fcamFill, behind: fcamBehindIt, sees: fcamCabSees, cast: fcamCast };', ctx);
  return { ctx, view, scene, truck };
}
function climbOut(w) {
  const { ctx, view } = w; ctx.look(false); ctx.vehClimb = { id: 'v1', dir: 'out', from: { x: 2, z: 0 }, to: { x: 2, z: 2.6 } }; let far = 0, t = 0, there = null;
  for (; t < 3; t += 1 / 30) { ctx.T += 1000 / 30; const b = { ...view.p }; if (ctx.R.step(1 / 30)) ctx.R.lens(view, { x: 2, y: 1.6, z: 0 }, 1 / 30); const d = Math.hypot(view.p.x - b.x, view.p.y - b.y, view.p.z - b.z); if (view.cuts === 0) far = Math.max(far, d); if (there === null && ctx.R.C.spot && Math.hypot(view.p.x - ctx.R.C.spot.x, view.p.z - ctx.R.C.spot.z) < 0.3) there = t; }
  return { far, there };
}
// (does anything drawn, the truck too, stand between the lens and that point?)
const hidden = (w, p) => { const o = V(w.view.p.x, w.view.p.y, w.view.p.z), d = p.clone().sub(o), L = d.length(); w.scene.updateMatrixWorld(true); return new THREE.Raycaster(o, d.normalize(), 0.1, L - 0.35).intersectObjects(w.scene.children, true).length > 0; };
const DOOR = V(2, 1.9, 2.6);
test('from high behind the truck, a wall 5 u off its door: he and the door are seen, it is there within 1.5 s, no step over 1.5 u', () => {
  const w = world([box(20, 8, 0.4, 0, 4, 7.6)], { x: -14, y: 6, z: 0 }), r = climbOut(w);
  assert.ok(!hidden(w, DOOR), JSON.stringify(w.view.p)); assert.ok(r.there !== null && r.there < 1.5, 'there after ' + r.there); assert.ok(r.far < 1.5, 'furthest step ' + r.far); assert.ok(w.view.p.z < 7.4 && w.view.p.z > 1.2, 'on his side of the wall');
});
test('another truck close beside: not behind that one', () => {
  const other = box(9, 3.4, 2.4, 0, 1.7, 6.4); other.userData.veh = true; const w = world([other], { x: -14, y: 6, z: 0 }); climbOut(w); assert.ok(!hidden(w, DOOR), JSON.stringify(w.view.p));
});
test('the door is reckoned with as it will stand open, and is left as it was', () => {
  const leaf = new THREE.Group(); leaf.position.set(3.2, 1.6, 1.25); leaf.add(box(1.2, 2.6, 0.08, -0.6, 0, 0)); const w = world([], { x: 9, y: 2.6, z: 7 }, { leaf }); climbOut(w); assert.equal(leaf.rotation.y, 0);
  leaf.rotation.y = -1.2; w.scene.updateMatrixWorld(true); assert.ok(!hidden(w, DOOR)); assert.ok(!hidden(w, V(2, 2.4, 2)), 'on the step, behind the open leaf from ' + JSON.stringify(w.view.p));
});
test('it stands still once there, and ends when he has walked off; the hand of the player ends it at once', () => {
  const w = world([], { x: -14, y: 6, z: 0 }); climbOut(w); const p = { ...w.view.p }; w.ctx.R.step(1 / 30); w.ctx.R.lens(w.view, { x: 2, y: 1.6, z: 1 }, 1 / 30); assert.deepEqual({ ...w.view.p }, p);
  w.ctx.vehClimb = null; w.ctx.keloGroup.position.set(2, 0, 3); assert.ok(w.ctx.R.step(1 / 30)); w.ctx.keloGroup.position.set(2, 0, 6); assert.ok(!w.ctx.R.step(1 / 30));
  const u = world([], { x: -14, y: 6, z: 0 }); climbOut(u); u.ctx.fcamState.lastUserOrbitAt = Date.now(); assert.ok(!u.ctx.R.step(1 / 30));
});
test('half round him: by the side without the vehicle; with one on both sides it waits, four seconds at most', () => {
  const at = (x, z, w, d) => { const b = box(w, 5, d, x, 2.5, z); b.userData.veh = true; return b; }, turn = (things, d) => { const w = world(things, { x: 0, y: 3, z: 6 }); w.truck.position.set(0, 0, -200); w.scene.updateMatrixWorld(true); w.view.s = { x: 0, y: 1.6, z: 0 }; w.ctx.look(); w.ctx.T += 1000; return w.ctx.R.way(w.view, d, 0.03); };
  assert.ok(turn([at(4, 0, 1, 5)], 3) < 0, 'something at +x: round by -x'); assert.ok(turn([at(-4, 0, 1, 5)], 3) > 0); assert.equal(turn([], 0.5), 0.5);
  const w = world([at(4, 0, 1, 5), at(-4, 0, 1, 5)], { x: 0, y: 3, z: 6 }); w.truck.position.set(0, 0, -200); w.scene.updateMatrixWorld(true); w.view.s = { x: 0, y: 1.6, z: 0 }; w.ctx.look(); let t = 0; for (; t < 9; t += 0.2) { w.ctx.T += 200; if (w.ctx.R.way(w.view, 3, 0.2) !== 0) break; } assert.ok(t > 3 && t < 5, 'waited ' + t);
});
test('nor by the side where a wall that does not fade leaves the lens no room (the farm shed)', () => {
  const w = world([box(1, 5, 9, 3, 2.5, 0)], { x: 0, y: 3, z: 6 }); w.truck.position.set(0, 0, -200); w.scene.updateMatrixWorld(true); w.view.s = { x: 0, y: 1.6, z: 0 }; w.ctx.look(); w.ctx.T += 1000; assert.ok(w.ctx.R.way(w.view, 3, 0.03) < 0);
});
test('the way there is round him, not over his head; and it looks down on him no steeper than 55 degrees on it', () => {
  const w = world([], { x: 2, y: 5, z: 9 }); w.truck.position.set(0, 0, -200); w.scene.updateMatrixWorld(true); w.ctx.look(); w.ctx.keloGroup.position.set(2, 0, 2.6);
  const P = { x: 2, y: 5, z: -4 }, H = { x: 2, y: 1.2, z: 2.6 }, way = w.ctx.R.cab(P); assert.ok(w.ctx.R.steep(w.view.p, [P], H) > 1.4, 'straight is over his head'); assert.ok(way.length > 1); assert.ok(w.ctx.R.steep(w.view.p, way, H) <= 0.96, 'steepest ' + w.ctx.R.steep(w.view.p, way, H));
});
test('its place is as high as the controls let it stand with him up in the seat', () => {
  const w = world([], { x: -14, y: 6, z: 0 }); w.ctx.vehClimb = { id: 'v1', dir: 'in', from: { x: 2, z: 2.6 }, to: { x: 2, z: 0 } }; w.ctx.keloGroup.position.set(2, 0, 2.6); for (let i = 0; i < 60; i++) { w.ctx.T += 33; if (w.ctx.R.step(1 / 30)) w.ctx.R.lens(w.view, { x: 2, y: 1.6, z: 2.6 }, 1 / 30); }
  assert.ok(w.ctx.R.C.spot && Number.isFinite(w.ctx.R.C.low)); assert.ok(w.view.p.y >= w.ctx.R.C.low - 1e-6, w.view.p.y + ' of ' + w.ctx.R.C.low);
});
test('out of the balloon, the lens 90 u off and its envelope over him: down before it and in under it, there within 1.8 s, never from above (BUG-787)', () => {
  for (const turn of [0, 0.8, 2, 3.1, -1.4]) {
    const w = world([], { x: 2 + Math.sin(turn) * 75, y: 53, z: Math.cos(turn) * 75 }), ball = new THREE.Mesh(new THREE.SphereGeometry(9, 24, 16), new THREE.MeshBasicMaterial()); ball.position.set(2, 16, 0); w.truck.children[0].scale.set(0.25, 1, 1); w.truck.children[0].position.x = 2; w.truck.add(ball); w.scene.updateMatrixWorld(true);
    w.ctx.look(false); w.ctx.vehClimb = { id: 'v1', dir: 'out', from: { x: 2, z: 0 }, to: { x: 2, z: 2.6 } }; let there = null, steep = 0;
    for (let t = 0; t < 4; t += 1 / 30) { w.ctx.T += 1000 / 30; if (w.ctx.R.step(1 / 30)) w.ctx.R.lens(w.view, { x: 2, y: 1.6, z: 0 }, 1 / 30); const p = w.view.p, h = Math.hypot(p.x - 2, p.z); steep = Math.max(steep, Math.atan2(p.y - 1.2, h)); assert.ok(Math.hypot(h, p.y - 16) > 9, 'in the envelope from ' + turn); if (there === null && Math.hypot(h, p.y - 1.6) < 12) there = t; }
    assert.ok(there !== null && there < 1.8, turn + ': there after ' + there); assert.ok(steep < 1, turn + ': steepest ' + steep); assert.ok(!hidden(w, DOOR), 'he is seen from ' + turn);
  }
});
test('out of the balloon without a climb, or its wreck gone from under him: the same (BUG-787)', () => {
  for (const wrecked of [false, true]) for (const turn of [0, 1.7, -2.5]) {
    const w = world([], { x: Math.sin(turn) * 75, y: 53, z: 4 + Math.cos(turn) * 75 }), ball = new THREE.Mesh(new THREE.SphereGeometry(9, 24, 16), new THREE.MeshBasicMaterial()); ball.position.set(0, 16, 0); if (!wrecked) w.scene.add(ball); w.scene.remove(w.truck); w.scene.updateMatrixWorld(true);
    const k = w.ctx.keloGroup.position, HEAD = V(0, 1.7, 2.6); w.ctx.look(); w.ctx.state.riding = 'v1'; k.set(0, 1, 0); w.view.rodeIn = true; w.view.inside = true; w.ctx.R.C.on = false; w.ctx.state.riding = null; k.set(0, 0, 2.6); let there = null, steep = 0;
    for (let t = 0; t < 3; t += 1 / 30) { w.ctx.T += 1000 / 30; if (w.ctx.R.step(1 / 30)) w.ctx.R.lens(w.view, { x: 0, y: 1.6, z: 2.6 }, 1 / 30); const p = w.view.p, h = Math.hypot(p.x, p.z - 2.6); steep = Math.max(steep, Math.atan2(p.y - 1.6, h)); if (!wrecked) assert.ok(Math.hypot(p.x, p.y - 16, p.z) > 9, 'in the envelope'); if (there === null && Math.hypot(h, p.y - 1.6) < 8) there = t; }
    assert.ok(there !== null && there < 1.5, `${wrecked} ${turn}: there after ${there}`); assert.ok(steep < 1, 'steepest ' + steep); assert.ok(!hidden(w, HEAD));
  }
});
test('hovering over where it comes down he is not in his seat to get out of: no place is looked for till it stands (BUG-787)', () => {
  const w = world([], { x: 40, y: 50, z: 40 }), k = w.ctx.keloGroup.position; w.ctx.look(false); w.ctx.boardingSpot = () => ({ x: 2, z: 2.6 }); w.ctx.parkingSlotsFor = () => []; w.ctx.vehicleTypeFor = () => ({}); w.ctx.state.riding = 'v1'; w.ctx.state.ridingMode = 'air'; w.truck.position.y = 17; k.set(2, 18, 0);
  for (let i = 0; i < 30; i++) { w.ctx.T += 33; w.ctx.R.step(1 / 30); } assert.ok(w.ctx.R.C.id !== 'v1', 'asked in the air');
  w.truck.position.y = 0; k.set(2, 1, 0); for (let i = 0; i < 30; i++) { w.ctx.T += 33; w.ctx.R.step(1 / 30); } assert.equal(w.ctx.R.C.id, 'v1'); assert.ok(w.ctx.R.C.low < 4, 'lowest ' + w.ctx.R.C.low);
});
test('while the place is still looked for the lens stays where it is, and no other view has it', () => {
  const w = world([], { x: 9, y: 4, z: 9 }), p = { ...w.view.p }; w.ctx.look(false); w.ctx.R.C.on = false; w.ctx.vehClimb = { id: 'v1', dir: 'in', from: { x: 2, z: 2.6 }, to: { x: 2, z: 0 } }; w.ctx.state.riding = 'v1'; let waited = 0;
  for (let i = 0; i < 60 && !w.ctx.R.C.spot; i++) { w.ctx.T += 33; assert.ok(w.ctx.R.step(1 / 30), 'handed over at ' + i); if (w.ctx.R.C.wait) { waited++; w.ctx.R.lens(w.view, { x: 2, y: 1.6, z: 2.6 }, 1 / 30); assert.deepEqual({ ...w.view.p }, p); } }
  assert.ok(w.ctx.R.C.spot, 'none found after ' + waited);
});
test('he outside, the lens shut in the shed with its place free: one cut to his open side after 0.7 s; not where the wall fades, nor again at once', () => {
  const go = fades => { const w = world([box(12, 6, 0.3, 0, 3, 3), box(12, 0.3, 6, 0, 6, 6)], { x: 0, y: 3, z: 6 }), V = w.view, S = { x: 0, y: 1.6, z: 0 }; w.truck.position.set(0, 0, -200); w.scene.updateMatrixWorld(true); w.ctx.look();
    Object.assign(V, { s: S, back: 0, bias: 0, inside: false, leave: null, rideT: 0, fillT: 0, cuts: 0 }); Object.assign(w.ctx.exploreCam.cur, { yaw: 0, dist: 6 }); Object.assign(w.ctx, { fcamOpenSide: () => Math.PI, fcamHouseAt: () => Infinity, fcamFadeable: () => fades, FCAM_MIN: 1.4 }); const cast = (o, d, a, b) => w.ctx.R.cast(o, d, a, b);
    let t = 0; for (; t < 3 && !V.cuts; t += 0.12) { V.fillT = w.ctx.R.fill(V.p, S, 4) >= 4 ? V.fillT + 0.12 : 0; w.ctx.R.apart(V, S, 0.12, cast); } return { t, V, again: w.ctx.R.apart(V, S, 0.12, cast), seen: w.ctx.R.fill(V.p, S) }; };
  const r = go(false); assert.equal(r.V.cuts, 1); assert.ok(r.t > 0.6 && r.t < 1.1, 'after ' + r.t); assert.ok(r.V.p.z < 0, 'on the open side'); assert.equal(r.seen, 0); assert.equal(r.again, false);
  assert.equal(go(true).V.cuts, 0);
});
test('in and out again without having driven: the place to get out by is looked for anew, not the one he got in by', () => {
  const w = world([], { x: -14, y: 6, z: 0 }), C = w.ctx.R.C, k = w.ctx.keloGroup.position; w.ctx.look(false); w.ctx.state.riding = 'v1'; w.ctx.vehClimb = { id: 'v1', dir: 'in', from: { x: 2, z: 2.6 }, to: { x: 2, z: 0 } }; k.set(2, 0, 2.6);
  const go = n => { for (let i = 0; i < n; i++) { w.ctx.T += 33; if (w.ctx.R.step(1 / 30)) w.ctx.R.lens(w.view, { x: k.x, y: 1.6, z: k.z }, 1 / 30); } }; go(60); assert.ok(C.spot); w.ctx.vehClimb = null; k.set(2, 1, 0); go(30);
  w.ctx.state.riding = null; w.ctx.vehClimb = { id: 'v1', dir: 'out', from: { x: 2, z: 0 }, to: { x: 2, z: -2.6 } }; go(60); assert.equal(C.dir, 'out'); assert.ok(!hidden(w, V(2, 1.9, -2.6)), 'the door on the other side is seen from ' + JSON.stringify(w.view.p)); assert.ok(w.view.p.z < -2.6, 'on his side: ' + JSON.stringify(w.view.p));
});
test('shut on both sides, but the lens itself squeezed in close behind him: it does not wait', () => {
  const at = x => { const b = box(1, 5, 5, x, 2.5, 0); b.userData.veh = true; return b; }, w = world([at(4), at(-4)], { x: 0, y: 3, z: 1.2 }); w.truck.position.set(0, 0, -200); w.scene.updateMatrixWorld(true); w.view.s = { x: 0, y: 1.6, z: 0 }; w.ctx.look(); w.ctx.exploreCam.cur.dist = 6; w.view.reach = 1.2; w.ctx.T += 200; assert.notEqual(w.ctx.R.way(w.view, 3, 0.2), 0);
});
// (the north hall: the excavator let down in there, the lens still outside above the door. It cut to its place, 17 u in a frame)
const hall = () => [box(30, 0.4, 20, 3, 7.4, 0), box(30, 7.4, 0.4, 3, 3.7, 9), box(30, 7.4, 0.4, 3, 3.7, -9), box(0.4, 7.4, 18, 18, 3.7, 0), box(0.4, 2.6, 6, -12, 6.1, 0), box(0.4, 7.4, 6.2, -12, 3.7, 6.1), box(0.4, 7.4, 6.2, -12, 3.7, -6.1)];
test('he gets out in a hall, the lens outside above its door: in by the door as he came, never a cut', () => {
  const w = world(hall(), { x: -22, y: 9, z: 0 }); w.view.trail = []; for (let x = -30; x < 0; x += 0.75) w.view.trail.push({ x, y: 1.6, z: 0 }); let r = climbOut(w); assert.equal(w.view.cuts, 0);
  assert.ok(r.far < 1.5, 'furthest step ' + r.far); assert.ok(w.view.p.x > -11.5 && w.view.p.y < 7.2, 'inside with him: ' + JSON.stringify(w.view.p)); assert.ok(!hidden(w, DOOR), JSON.stringify(w.view.p)); assert.ok(r.there !== null && r.there < 2.6, 'there after ' + r.there);
});
test('no way in at all: the lens stays where it is, it does not cut', () => {
  const things = hall(); things.push(box(0.4, 5, 6.4, -12, 2.4, 0)); const w = world(things, { x: -22, y: 9, z: 0 }), p = { ...w.view.p }; w.view.trail = []; climbOut(w); assert.equal(w.view.cuts, 0);
  assert.ok(Math.hypot(w.view.p.x - p.x, w.view.p.y - p.y, w.view.p.z - p.z) < 25 && (w.view.p.x < -12 || w.view.p.y > 7.4), 'still outside: ' + JSON.stringify(w.view.p)); assert.ok(w.ctx.R.C.spot, 'it has settled');
});
