// Follow shows the WHOLE vehicle from behind (js/followrig.js, BUG-729): the box round it, its trailer, tool and load decides how far off and how high the lens stands
const { it } = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm'), THREE = require('../node_modules/three');
const read = f => fs.readFileSync(path.join(__dirname, '../js', f), 'utf8'), src = read('followrig.js');
const world = () => {
  const scene = new THREE.Group(), box = (l, h, w, x = 0, y = h / 2) => { const m = new THREE.Mesh(new THREE.BoxGeometry(l, h, w), new THREE.MeshBasicMaterial()); m.position.set(x, y, 0); return m; };
  const ctx = vm.createContext({ THREE, scene, console, Math, performance: { now: () => ctx.t }, Date: { now: () => ctx.t }, t: 1e6, keloGroup: { position: new THREE.Vector3() }, keloHead: { getWorldPosition: v => v.set(0, 2.4, 0) }, state: { riding: 'v', vehicles: [{ id: 'v', kind: 'car' }], tripState: {} }, vehicleMeshes: {}, fcamFades: new Map(),
    camera: { fov: 50, aspect: 1.6 }, exploreCam: { goal: { dist: 14, pitch: 0.3, yaw: 0, target: new THREE.Vector3() } }, fcamView: { fov: 0, s: { x: 0, y: 1, z: 0 } }, fcamState: { lastUserOrbitAt: 0 }, FCAM_ORBIT_MS: 3000, FCAM_ZOOM: [0.6, 2.4], fcamCast: () => Infinity, fcamClear: (cast, a, b) => { const x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, L = Math.hypot(x, y, z); return L < 1e-4 || cast(a, { x: x / L, y: y / L, z: z / L }, 0, L + 0.35) >= L + 0.35; }, fcamSits: () => false, fcamDamp: (k, dt) => 1 - Math.exp(-k * dt), fcamWrapAngle: a => Math.atan2(Math.sin(a), Math.cos(a)) });
  vm.runInContext(src + '\nObject.assign(globalThis, { fcamRig, fcamRigPlace, fcamRigStep, fcamRigGoal, fcamRigOwns, fcamRigHold, FCAM_RIG });', ctx);
  const car = new THREE.Group(); car.add(box(5, 2, 2)); scene.add(car); ctx.vehicleMeshes.v = car; scene.updateMatrixWorld(true);
  const go = (s, each = () => {}) => { for (let i = 0; i < s * 30; i++) { ctx.t += 1000 / 30; each(i / 30); scene.updateMatrixWorld(true); if (ctx.fcamRigStep(1 / 30)) ctx.fcamRigGoal(ctx.exploreCam.goal, 1 / 30); } return ctx.exploreCam.goal; };
  // the eight corners of a thing seen from where the goal puts the lens: the furthest, 1 = the picture's edge
  const seen = o => { const g = ctx.exploreCam.goal, c = new THREE.PerspectiveCamera(ctx.camera.fov, ctx.camera.aspect, 0.1, 500), b = new THREE.Box3().setFromObject(o); c.position.set(Math.sin(g.yaw) * Math.cos(g.pitch), Math.sin(g.pitch), Math.cos(g.yaw) * Math.cos(g.pitch)).multiplyScalar(g.dist).add(g.target); c.lookAt(g.target); c.updateMatrixWorld(); let most = 0; for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) { const p = new THREE.Vector3(x, y, z).project(c); most = Math.max(most, Math.abs(p.x), Math.abs(p.y)); } return most; };
  return { ctx, scene, car, box, go, seen };
};
it('any vehicle is whole in the picture, from behind, whatever its size and the picture\'s shape', () => {
  for (const aspect of [0.46, 1.6, 2.2]) for (const [l, h, w] of [[2, 2.4, 1], [5, 2, 2], [22, 5, 4], [14, 4, 18], [9, 14, 9]]) {
    const { ctx, scene, box, go, seen, car } = world(); ctx.camera.aspect = aspect; car.clear(); car.add(box(l, h, w)); scene.updateMatrixWorld(true); const g = go(6);
    const s = seen(car); assert.ok(s <= 0.9, `${[l, h, w]} at ${aspect}: ${s.toFixed(2)}`); if (g.dist < ctx.FCAM_RIG.most - 1 && h !== 2.4) assert.ok(s > (aspect < 1 ? 0.3 : 0.45), `${[l, h, w]} at ${aspect} far too small: ${s.toFixed(2)}`);
    assert.ok(Math.abs(ctx.fcamWrapAngle(g.yaw + Math.PI / 2)) < 0.02, 'behind it: its nose is +x'); assert.ok(g.pitch >= 0.25 && g.pitch <= 0.55);
  }
});
it('the trailer on its hitch and what stands on it belong to it; one parked beside it does not', () => {
  const { ctx, scene, box, go, seen } = world(), M = ctx.vehicleMeshes, put = (id, m, x, y, z) => { const g = new THREE.Group(); g.add(m); g.position.set(x, y, z); scene.add(g); M[id] = g; return g; };
  const trailer = put('t', box(8, 1, 3), -8, 0, 0), dozer = put('d', box(5, 4, 3), -8, 1, 0), other = put('o', box(5, 3, 2), 0, 0, 5); ctx.state.tripState.hitch = { tow: 'v', trailer: 't' }; scene.updateMatrixWorld(true);
  go(8); for (const o of [trailer, dozer]) { assert.ok(ctx.fcamRigOwns(o.children[0])); assert.ok(seen(o) <= 0.9); } assert.ok(!ctx.fcamRigOwns(other.children[0]));
});
it('what he tows on the chain or the wheel-lift belongs to it while he drives, and not another one\'s load', () => {
  const { ctx, scene, box, go, seen } = world(), M = ctx.vehicleMeshes, g = new THREE.Group(); g.add(box(5, 2, 2)); g.position.set(-14, 0, 0); scene.add(g); M.p = g; scene.updateMatrixWorld(true);
  ctx.maintTow = { tow: { id: 'v' }, v: { id: 'p' } }; go(8); assert.ok(ctx.fcamRigOwns(g.children[0])); assert.ok(seen(g) <= 0.9, 'whole in the picture');
  ctx.maintTow = { tow: { id: 'x' }, v: { id: 'p' } }; go(8); assert.ok(!ctx.fcamRigOwns(g.children[0]));
});
it('a wagon he backs up to is in the picture with it, and from no further off than it stands now', () => {
  const run = coupling => { const { ctx, scene, box, go, seen } = world(), wagon = new THREE.Group(), g = ctx.exploreCam.goal; wagon.add(box(11, 3, 4)); wagon.position.set(-22, 0, 0); wagon.userData.vsVehicle = true; scene.add(wagon); ctx.farmImplMeshes = { wagon }; ctx.farmImplState = { coupling }; scene.updateMatrixWorld(true);
    go(6); assert.ok(seen(wagon) <= 0.95, 'in sight as he backs up'); go(4, t => { wagon.position.x = -22 + t * 3.4; }); const at = go(4).dist; assert.ok(seen(wagon) <= 0.9); return at; };
  const now = run({ key: 'wagon', near: true }), held = run(null); assert.ok(now < held * 0.8, `${now.toFixed(1)} against ${held.toFixed(1)}`);
});
it('a neighbour on higher ground that does not come along is no part of it, a load on the trailer stays one in a bend', () => {
  const { ctx, car, scene, box, go } = world(), M = ctx.vehicleMeshes, near = new THREE.Group(); near.add(box(9, 6, 3)); near.position.set(1, 0.6, 0.5); scene.add(near); M.n = near; scene.updateMatrixWorld(true);
  go(3); assert.ok(ctx.fcamRigOwns(near.children[0]), 'the check sees it: it was taken in as he set off'); const far = ctx.exploreCam.goal.dist; ctx.keloHead.getWorldPosition = v => v.set(car.position.x, 2.4, 0); go(8, t => { car.position.x = t * 4; });   // (he sits in it)
  assert.ok(!ctx.fcamRigOwns(near.children[0])); assert.ok(ctx.exploreCam.goal.dist < far * 0.8);
  const w = world(), put = (id, m, x, y) => { const g = new THREE.Group(); g.add(m); g.position.set(x, y, 0); w.scene.add(g); return w.ctx.vehicleMeshes[id] = g; }, t = put('t', w.box(8, 1, 3), -8, 0), d = put('d', w.box(5, 4, 3), -8, 1); w.ctx.state.tripState.hitch = { tow: 'v', trailer: 't' }; w.scene.updateMatrixWorld(true);
  w.go(6); w.go(6, s => { const a = Math.min(0.9, s * 0.3); for (const o of [t, d]) { o.position.x = -4 - 4 * Math.cos(a); o.position.z = 4 * Math.sin(a); } }); assert.ok(w.ctx.fcamRigOwns(d.children[0]));
});
it('what it looks at runs on no further than a share of the distance as it brakes', () => {
  const { ctx, go } = world(); go(4); const t = { x: 9, z: 0 }, v = { x: 20, z: 0 }; ctx.fcamRigHold(t, { x: 4, z: 0 }, v, { x: 1, z: 0 }); assert.ok(Math.abs(t.x - 4 - ctx.fcamRig.base * ctx.FCAM_RIG.slack) < 1e-6 && v.x === 1);
});
it('as he sits down: far enough off first, round behind meanwhile, softly begun and ended, in under three seconds', () => {
  const { ctx, go, seen, car } = world(), g = ctx.exploreCam.goal; ctx.exploreCam.cur = { target: new THREE.Vector3(0, 1.5, 1.5), yaw: 0, pitch: 0.3, dist: 6 }; Object.assign(ctx.fcamView, { on: true, p: { x: 1, y: 2.5, z: 5 } }); let whole = null, behind = null, was = null, most = 0;
  go(4, t => { if (t < 0.05) return; if (was !== null) most = Math.max(most, Math.abs(ctx.fcamWrapAngle(g.yaw - was)) * 30); was = g.yaw; if (whole === null && seen(car) <= 1) whole = t; if (behind === null && Math.abs(ctx.fcamWrapAngle(g.yaw + Math.PI / 2)) < 0.05) behind = t; });
  assert.ok(whole !== null && whole < 1.2, 'whole after ' + whole); assert.ok(behind > whole && behind < 2.9, 'behind after ' + behind); assert.ok(most < 1.9, 'turns at ' + most);
});
it('a boom that swings and a bucket that goes up and down do not pump the view', () => {
  const { box, car, go } = world(), arm = box(1, 1, 1, 8, 1); car.add(arm); const D = []; go(14, t => { arm.position.y = 3 + 3 * Math.sin(t); arm.position.z = 6 * Math.sin(t * 0.8); });
  const g = go(0); go(20, t => { arm.position.y = 3 + 3 * Math.sin(t); arm.position.z = 6 * Math.sin(t * 0.8); D.push(g.dist); }); assert.ok(Math.max(...D) / Math.min(...D) < 1.06, `${Math.min(...D).toFixed(1)} to ${Math.max(...D).toFixed(1)}`);
});
it('small steering does not swing the view, a bend is followed softly, and the player\'s turn comes back', () => {
  const { ctx, car, go } = world(), g = go(6), y0 = g.yaw, Y = []; go(6, t => { car.rotation.y = 0.06 * Math.sin(t * 6); Y.push(g.yaw - y0); }); assert.ok(Math.max(...Y.map(Math.abs)) < 0.02, 'follows the wheel to and fro');
  let most = 0, was = g.yaw; go(6, t => { car.rotation.y = Math.min(Math.PI / 2, t); most = Math.max(most, Math.abs(g.yaw - was) * 30); was = g.yaw; }); assert.ok(most <= 1.41); assert.ok(Math.abs(ctx.fcamWrapAngle(g.yaw - y0 - Math.PI / 2)) < 0.02, 'behind it after the bend');
  g.yaw += 1; g.dist *= 1.5; ctx.fcamState.lastUserOrbitAt = ctx.t; const held = go(3).yaw; assert.ok(Math.abs(ctx.fcamWrapAngle(held - y0 - Math.PI / 2 - 1)) < 0.02, 'left where he turned it'); go(6); assert.ok(Math.abs(ctx.fcamWrapAngle(g.yaw - y0 - Math.PI / 2)) < 0.03, 'then back behind'); assert.ok(ctx.fcamRig.zoom > 1.2, 'his zoom stays');
});
it('turning beside a building it is on its way up before the view behind it would swing into the corner', () => {
  const { ctx, car, go } = world(), g = go(6), y0 = g.yaw; let shut = false, before = null, at = null;
  ctx.exploreCam.goalSpeed = { x: 0, z: 0 }; ctx.fcamCast = (o, d, near, far) => { const off = ctx.fcamWrapAngle(Math.atan2(d.x, d.z) - y0); return off > 0.7 && Math.asin(d.y) < 0.6 ? 6 : far; };
  go(5, t => { car.rotation.y = Math.min(Math.PI / 2, t * 0.8); shut = ctx.fcamWrapAngle(g.yaw - y0) > 0.7; if (before === null && ctx.fcamRig.liftTo > 0) before = !shut; if (shut && at === null) at = ctx.fcamRig.lift; });
  assert.equal(before, true, 'it began while there was room behind it still'); assert.ok(at > 0.1, 'up as it came to the corner: ' + at);
  const w = world(); w.ctx.fcamCast = (o, d, near, far) => far; w.go(4, t => { w.car.rotation.y = t * 0.5; }); assert.ok(!(w.ctx.fcamRig.lift > 0), 'with nothing there it stays down');
});
it('there is one rule and no list of vehicles in it', () => { assert.ok(!/preset|kind ===? '(?!forklift)/i.test(src.replace(/\/\/.*$/gm, ''))); });
it('the forklift inside the Workshop, driven without state.riding: found by his clip while he drives, whole from behind and never from the ceiling', () => {
  const { ctx, scene, car, box, go, seen } = world(); ctx.state.riding = null; ctx.state.vehicles[0].kind = 'forklift'; car.clear(); car.add(box(5.3, 3.8, 2.3)); scene.updateMatrixWorld(true);
  ctx.keloClip = { cur: { A: { name: 'drive' }, phase: 'in' } }; ctx.forkliftBusy = true; assert.equal(ctx.fcamRigStep(1 / 30), false, 'still climbing up');
  ctx.keloClip.cur.phase = 'loop'; const free = { ...go(6) }; assert.ok(seen(car) <= 1.0, seen(car).toFixed(2)); assert.ok(Math.abs(ctx.fcamWrapAngle(free.yaw + Math.PI / 2)) < 0.02); assert.ok(free.dist < 9, 'nearer than out of doors: ' + free.dist.toFixed(1));
  ctx.fcamCast = (o, d, near, far) => (Math.asin(d.y) < 1 ? 3 : far); const g = go(8); assert.ok(g.pitch < 0.85, 'with no room behind it: ' + g.pitch.toFixed(2));
  ctx.forkliftBusy = false; assert.equal(ctx.fcamRigStep(1 / 30), false);
  assert.equal(ctx.fcamRig.indoors, false, 'off it, the next ride (the train) is not framed as if in a room');
});
it('he sets off: out and round behind it at no more than 0.8 u a frame (1.8 before), a long rig entered from nearly behind too, and there in 5 s at most', () => {
  for (const [l, from, dist] of [[26, 0.1, 4], [26, 2.4, 4], [26, 3, 6], [5, 1.2, 4], [36, 0.2, 3]]) {
    const { ctx, scene, box, car } = world(); car.clear(); car.add(box(l, 4, 3)); scene.updateMatrixWorld(true); const g = ctx.exploreCam.goal, T = new THREE.Vector3(l / 2, 2, 0), behind = -Math.PI / 2, a = behind + from;
    ctx.fcamView.on = true; ctx.fcamView.p = new THREE.Vector3(T.x + Math.sin(a) * dist, 3, T.z + Math.cos(a) * dist); ctx.exploreCam.cur = { target: T.clone(), yaw: a, pitch: 0.2, dist };
    const lens = () => new THREE.Vector3(Math.sin(g.yaw) * Math.cos(g.pitch), Math.sin(g.pitch), Math.cos(g.yaw) * Math.cos(g.pitch)).multiplyScalar(g.dist).add(g.target);
    let was = ctx.fcamView.p.clone(), most = 0, n = 0; do { ctx.t += 1000 / 30; if (ctx.fcamRigStep(1 / 30)) { ctx.fcamRigGoal(g, 1 / 30); const p = lens(); if (n) most = Math.max(most, p.distanceTo(was)); was = p; } n++; } while ((n < 3 || ctx.fcamRig.go) && n < 400);
    assert.ok(n / 30 <= 5.2, `${[l, from]}: ${n / 30} s`); assert.ok(most <= 0.8, `${[l, from]}: ${most.toFixed(2)} u in a frame`);
  }
});

it('he sets off with a car in tow and turns away at once: never more than 0.8 u a frame, the move takes longer instead', () => {
  const { ctx, scene, box, car } = world(); car.clear(); car.add(box(12, 4, 3), box(16, 4, 3, -14, 2)); scene.updateMatrixWorld(true); const g = ctx.exploreCam.goal, a = -Math.PI / 2 + 1.7;
  ctx.fcamView.on = true; ctx.fcamView.p = new THREE.Vector3(6 + Math.sin(a) * 6, 3, Math.cos(a) * 6); ctx.exploreCam.cur = { target: new THREE.Vector3(6, 2, 0), yaw: a, pitch: 0.2, dist: 6 };
  const lens = () => new THREE.Vector3(Math.sin(g.yaw) * Math.cos(g.pitch), Math.sin(g.pitch), Math.cos(g.yaw) * Math.cos(g.pitch)).multiplyScalar(g.dist).add(g.target);
  let was = null, most = 0, n = 0; do { if (n > 30) { car.rotation.y = -Math.min(1.4, (n - 30) / 60); car.position.x += 0.12; scene.updateMatrixWorld(true); } ctx.t += 1000 / 30; if (ctx.fcamRigStep(1 / 30)) { ctx.fcamRigGoal(g, 1 / 30); const p = lens(); if (was && ctx.fcamRig.go) most = Math.max(most, p.distanceTo(was)); was = p; } n++; } while ((n < 3 || ctx.fcamRig.go) && n < 400);
  assert.ok(n < 300, n + ' frames'); assert.ok(most > 0.3 && most <= 0.8, most.toFixed(2) + ' u in a frame');
});

it('he sets off beside a house too high to see over: round to the side of it from the first moment, the lens never goes out into the wall', () => {
  const { ctx, scene, box, car, seen } = world(); car.clear(); car.add(box(15, 6, 5)); scene.updateMatrixWorld(true); const g = ctx.exploreCam.goal, a = -Math.PI / 2 + 1.7;
  // a wall 9 u behind it, 14 u high: how far a line gets
  const wall = (o, d, near, far) => { if (!(d.x < 0)) return far; const t = (-9 - o.x) / d.x; return t < far && o.y + d.y * t < 14 ? t : far; }; ctx.fcamCast = wall;
  ctx.fcamView.on = true; ctx.fcamView.p = new THREE.Vector3(Math.sin(a) * 8, 4, Math.cos(a) * 8); ctx.exploreCam.cur = { target: new THREE.Vector3(0, 2, 0), yaw: a, pitch: 0.2, dist: 8 };
  let was = null, most = 0, n = 0; do { ctx.t += 1000 / 30; if (ctx.fcamRigStep(1 / 30)) { ctx.fcamRigGoal(g, 1 / 30); const d = { x: Math.sin(g.yaw) * Math.cos(g.pitch), y: Math.sin(g.pitch), z: Math.cos(g.yaw) * Math.cos(g.pitch) }; assert.ok(wall(g.target, d, 0.1, g.dist) >= g.dist, `into the wall at ${(n / 30).toFixed(1)} s`); const p = new THREE.Vector3(d.x, d.y, d.z).multiplyScalar(g.dist).add(g.target); if (was) most = Math.max(most, p.distanceTo(was)); was = p; } n++; } while (n < 180);
  assert.ok(!ctx.fcamRig.go && Math.abs(ctx.fcamRig.side) > 0.3 && Math.abs(ctx.fcamRig.side) < 1.25, 'beside it, and it stays there'); assert.ok(g.pitch < 0.86, 'looks down at ' + g.pitch); assert.ok(most <= 0.8, most.toFixed(2) + ' u in a frame'); assert.ok(seen(car) <= 1, 'whole in the picture');
});

// A shed is a box: how far a line gets before it (the vehicle's own is left out)
const sheds = (...B) => (o, d, near, far) => { let best = far; for (const [x0, y0, z0, x1, y1, z1] of B) { let a = near, b = best; for (const [p, q, lo, hi] of [[o.x, d.x, x0, x1], [o.y, d.y, y0, y1], [o.z, d.z, z0, z1]]) { if (Math.abs(q) < 1e-9) { if (p < lo || p > hi) { a = 1; b = 0; } continue; } const u = (lo - p) / q, v = (hi - p) / q; a = Math.max(a, Math.min(u, v)); b = Math.min(b, Math.max(u, v)); } if (a <= b && a < best) best = a; } return best; };
const lensOf = g => ({ x: g.target.x + Math.sin(g.yaw) * Math.cos(g.pitch) * g.dist, y: g.target.y + Math.sin(g.pitch) * g.dist, z: g.target.z + Math.cos(g.yaw) * Math.cos(g.pitch) * g.dist });
it('a building behind tractor and mixer (BUG-793): never steeper than 49 degrees, at most 70 off, whole in the picture, nothing before it, chosen once', () => {
  for (const [name, B] of [['a low shed', [[-30, 0, -9, -12, 5, 9]]], ['a high barn', [[-30, 0, -9, -12, 14, 9]]], ['a barn behind and a wall on one side', [[-30, 0, -20, -12, 14, 20], [-12, 0, 8, 12, 8, 12]]]]) {
    const { ctx, scene, car, box, go, seen } = world(); car.clear(); car.add(box(6, 4, 3, 5), box(8, 4, 3.4, -4)); scene.updateMatrixWorld(true); ctx.fcamView.s = { x: 0, y: 2, z: 0 }; const cast = ctx.fcamCast = sheds(...B), g = go(8), at = [];
    go(20, () => at.push([ctx.fcamRig.sideTo, ctx.fcamRig.liftTo, ctx.fcamRig.nearTo].join())); assert.equal(new Set(at).size, 1, name + ' wanders: ' + [...new Set(at)].join(' | '));
    assert.ok(g.pitch < 0.86, name + ' looks down at ' + g.pitch); assert.ok(Math.abs(ctx.fcamWrapAngle(g.yaw + Math.PI / 2)) < 1.25, name + ' off by ' + ctx.fcamWrapAngle(g.yaw + Math.PI / 2)); assert.ok(seen(car) < 0.99, name + ' cut off: ' + seen(car));
    const P = lensOf(g); let hid = 0; for (const x of [-7.5, 7.5]) for (const z of [-1.4, 1.4]) { const d = { x: x - P.x, y: 2 - P.y, z: z - P.z }, L = Math.hypot(d.x, d.y, d.z); if (cast(P, { x: d.x / L, y: d.y / L, z: d.z / L }, 0, L) < L - 0.2) hid++; } assert.equal(hid, 0, name + ' hides ' + hid);
    ctx.fcamCast = (o, d, near, far) => far; const Y = []; let was = g.yaw; go(9, () => { Y.push(Math.abs(g.yaw - was) * 30 * g.dist); was = g.yaw; }); assert.ok(Math.abs(ctx.fcamWrapAngle(g.yaw + Math.PI / 2)) < 0.03 && g.pitch < 0.45, name + ': back behind once there is room'); assert.ok(Math.max(...Y) < 20, name + ' swings back at ' + Math.max(...Y));
  }
});
it('it swings to the shorter side, and asks for a few places a frame only', () => {
  for (const side of [1, -1]) { const { ctx, scene, car, box, go } = world(); car.clear(); car.add(box(14, 4, 3)); scene.updateMatrixWorld(true); ctx.fcamView.s = { x: 0, y: 2, z: 0 }; go(4); let n = 0, most = 0; const cast = sheds([-30, 0, side > 0 ? -30 : -8, -9, 20, side > 0 ? 8 : 30]); ctx.fcamCast = (...a) => { n++; return cast(...a); };
    go(6, () => { most = Math.max(most, n); n = 0; }); assert.ok(ctx.fcamRig.sideTo !== 0, 'to the side'); assert.ok(most <= 24, most + ' rays in a frame'); }
});

it('a place whose way is shut is not taken: a silo on the arc to the nearest free one', () => {
  for (const side of [1, -1]) { const { ctx, scene, car, box, go } = world(); car.clear(); car.add(box(14, 4, 3)); scene.updateMatrixWorld(true); ctx.fcamView.s = { x: 0, y: 2, z: 0 }; const g = go(4); ctx.fcamView.on = true; const R = ctx.fcamRig, behind = -Math.PI / 2, at = (a, r, y) => ({ x: Math.sin(behind + a) * r, y, z: Math.cos(behind + a) * r });
    // (behind it a high wall further off than the lens is, which leaves no place straight behind; the lens stands close; the silo between it and the side it would try first)
    const near = at(side * 0.05, 11, 6), post = at(side * 0.5, 16, 0); ctx.fcamCast = sheds([-60, 0, -6, -13, 40, 6], [post.x - 2.4, 0, post.z - 2.4, post.x + 2.4, 40, post.z + 2.4]);
    g.yaw = behind + side * 0.05; go(3, () => { ctx.fcamView.p = near; g.yaw = behind + side * 0.05; }); ctx.fcamView.p = near; const S = { x: 0, y: 2, z: 0 }; assert.ok(R.sideTo, 'to a side'); assert.ok(ctx.fcamRigWay(S, behind, { side: R.sideTo, lift: R.liftTo, near: R.nearTo }), `the way to ${R.sideTo}/${R.liftTo} is shut`);
    assert.equal(ctx.fcamRigWay(S, behind, { side: side * 0.8, lift: 0, near: 1 }), false); assert.equal(ctx.fcamRigWay(S, behind, { side: side * -0.8, lift: 0, near: 1 }), true); }
});

it('it does not come round to the place it chose: after a second that side is given up and it takes another; on the road again all is open', () => {
  const { ctx, scene, car, box, go } = world(); car.clear(); car.add(box(14, 4, 3)); scene.updateMatrixWorld(true); const S = ctx.fcamView.s = { x: 0, y: 2, z: 0 }; go(4); ctx.fcamView.on = true; const R = ctx.fcamRig;
  ctx.fcamCast = sheds([-60, 0, -6, -13, 40, 6]); const stuck = { x: -11, y: 6, z: 0 }; let first = 0; const seen = new Set(); go(9, () => { ctx.fcamView.p = stuck; if (R.sideTo && !first) first = R.sideTo; seen.add(Math.sign(R.sideTo)); });
  assert.ok(first, 'to a side'); assert.ok(seen.has(-Math.sign(first)), 'the other side is tried too'); assert.ok(R.bad.length >= 1);
  S.x += 4; go(2, () => { const a = -Math.PI / 2 + R.sideTo; ctx.fcamView.p = { x: S.x + Math.sin(a) * 16, y: 7, z: Math.cos(a) * 16 }; }); assert.equal(R.bad.length, 0, 'forgotten once it has driven on');
});
