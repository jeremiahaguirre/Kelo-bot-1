'use strict';
// BUG-180: the pallet the big hangar's own forklift starts with stood in parking 4 out of nothing, and what it left in bays 3
// and 4 stayed there. Now it has a stack of empties by the back wall (js/northpallets.js), and each comes back to it.
// BUG-216: the pallet of building goods stands by the lane before he comes for it (js/projects.js megaPalletPut).
const { describe, it, before } = require('node:test');
const assert = require('node:assert/strict');
const { loadReal } = require('./north-real');

const SETUP = `buildNorthHangar3D(); setTimeout = f => { Promise.resolve().then(f); return 0; }; renderAllUI = () => {}; savePersistentBrainState = () => {}; keloNextFrame = async () => {}; renderVehicles3D = () => {}; showToast = () => {}; readyToOperate = () => true;
  addItemRequest = () => true; vehClimbStart = () => {}; vehWaitClimb = async () => {}; travelTo = async () => {}; waitForArrival = async () => { state.botPos = { ...state.targetPos }; return true; }; wsHoldVehicle = wsSeatKelo = () => {};
  var S = WORKSHOP_SITE, C = forkliftNorthCharger().park, M = forkliftModel(), V = { id: 'f2', name: FORKLIFT_NORTH_NAME, charge: 90, setUp: 1, plugged: true }, counts = new Set(), looked = false;
  M.userData.mini.scale.setScalar(1); scene.add(M); vehicleMeshes.f2 = M; flSpotSeen = () => looked;
  var all = () => { const l = []; scene.traverse(o => { if (o.userData && o.userData.own) l.push(o); }); return l; }, look = () => counts.add(all().length);
  forkliftAnim = async (ms, fn) => { for (let i = 1; i <= 12; i++) { fn(i / 12); look(); } };
  forkliftDrivePoses = async (v, poses, o, y) => { const e = poses[poses.length - 1]; M.position.set(S.x + e.x, flNorthY(), S.z + e.z); M.rotation.set(0, e.ry, 0); M.updateMatrixWorld(true); look(); };
  var fresh = () => { state.vehicles = [V]; V.charge = 90; state.isBusy = state.isBuilding = state.isPracticing = state.isSleeping = forkliftBusy = false; all().forEach(o => o.parent && o.parent.remove(o)); flOwnDrawn.clear(); forkliftPartsPallet = null; state.workshop = { rack: [null, null], pallets: [] }; state.buildProjects = [];
    Object.assign(flFetch.north, { fails: 0, rests: 0, until: 0, why: '' }); flStoreWorldSync(); state.botPos = { x: C.x, z: C.z }; M.position.set(C.x, flNorthY(), C.z); M.rotation.set(0, C.rotY, 0); forkliftMast(V, 0, 0); M.updateMatrixWorld(true); };
  var bay3 = workshopAssemblyBay(3), build = () => ({ id: 'b3', status: 'gathering', bom: { name: 'Plane', subs: [{ name: 'Engine', forked: true, stepsDone: 0, steps: [1] }] }, site: { x: bay3.x, z: bay3.z, inWorkshop: true, bay: 3 } });
  var heights = () => flNorthStack().map(o => +(o.position.y - flNorthY()).toFixed(3));`;

describe("the big hangar's own stack of empty pallets (BUG-180)", () => {
  let run;
  before(() => { run = loadReal().run; run(SETUP); });
  const J = async c => JSON.parse(await run(`(async () => { ${c} })()`));

  it('it comes with the forklift, once, and never while that place is in the picture; solid for whoever walks there', async () => {
    const r = await J(`fresh(); looked = true; const a = flNorthStackFirst(); looked = false; const b = flNorthStackFirst(), c = flNorthStackFirst(), T = flNorthStackAt(); return JSON.stringify({ a, b, c, h: heights(), solid: worldObstacles.filter(o => o.flStack && Math.hypot(o.x - S.x - T.x, o.z - S.z - T.z) < 0.01).length, gap: NORTH_HANGAR.z + NORTH_HANGAR.d / 2 - (S.z + T.z + FL_SIZE.loadHalf.x) });`);
    assert.deepEqual([r.a, r.b, r.c, r.solid], [false, true, false, 1]);
    r.h.forEach((y, i) => assert.ok(Math.abs(y - i * 0.22875) < 0.002)); assert.equal(r.h.length, 3);
    assert.ok(r.gap > 0.4, `${r.gap} to the back wall`);
  });

  it('off the top to parking 4, loaded there, to the build; used up it goes back on the stack: never one more or less', async () => {
    const r = await J(`fresh(); flNorthStackFirst(); counts.clear(); const p = build(); state.buildProjects = [p]; const out = { ok: await forkliftNorthCarry(p, { name: 'Engine' }), why: forkliftNorthCarry.why, h1: heights() };
      const o = flNorthOwn().find(q => !q.userData.rec.stack); out.rec = o && [o.userData.rec.what, o.userData.rec.build, o.children.length > 8]; out.early = flNorthUsed().length; p.bom.subs[0].stepsDone = 1; out.used = flNorthUsed().length;
      out.back = await flEmptyBack(); out.h2 = heights(); out.same = flNorthStack().includes(o); out.load = o.children.length; const T = flNorthStackAt(); out.off = Math.hypot(o.position.x - S.x - T.x, o.position.z - S.z - T.z); out.counts = [...counts]; out.recs = flOwnRecs().length; out.busy = state.isPracticing; return JSON.stringify(out);`);
    assert.equal(r.ok, true, JSON.stringify(r)); assert.equal(r.h1.length, 2); assert.deepEqual(r.rec, ['engine parts', 'b3', true]); assert.deepEqual([r.early, r.used], [0, 1]);
    assert.ok(r.back && r.same && !r.busy, JSON.stringify(r)); assert.equal(r.load, 8); assert.equal(r.h2.length, 3); assert.ok(Math.abs(r.h2[2] - 2 * 0.22875) < 0.002 && r.off < 0.03, `${r.h2} ${r.off}`);
    assert.deepEqual(r.counts, [3]); assert.equal(r.recs, 3);
  });

  it('the truck waits beside the pallet while he loads it, and is back at its charger at the end; also when it was held up between', async () => {
    const r = await J(`fresh(); flNorthStackFirst(); const at = () => +Math.hypot(M.position.x - C.x, M.position.z - C.z).toFixed(2), load0 = flNorthLoad, out = { h: [] }; let ok = true;
      flNorthLoad = async w => { const T = flNorthStage(); out.h.push([+Math.hypot(M.position.x - S.x - T.x, M.position.z - S.z - T.z).toFixed(2), Boolean(V.plugged), Math.hypot(V.waits.x + S.x - C.x, V.waits.z + S.z - C.z) < 0.3]); return ok ? load0(w) : false; };
      try { const p = build(); state.buildProjects = [p]; ok = false; out.no = await forkliftNorthCarry(p, { name: 'Engine' }); out.mid = [at(), Boolean(V.waits)]; ok = true; Object.assign(V, { waits: JSON.parse(JSON.stringify(V.waits)) }); out.yes = await forkliftNorthCarry(p, { name: 'Engine' }); out.end = [at(), V.waits === undefined, V.plugged]; } finally { flNorthLoad = load0; } return JSON.stringify(out);`);
    assert.deepEqual([r.no, r.yes], [false, true], JSON.stringify(r)); assert.ok(r.h.every(q => q[0] < 6 && !q[1] && q[2]), JSON.stringify(r)); assert.ok(r.mid[0] > 8 && r.mid[1], JSON.stringify(r));
    assert.ok(r.end[0] < 0.3 && r.end[1] && r.end[2], JSON.stringify(r));
  });

  it('one left by an earlier build is taken before the stack; after a reload all stand where they stood', async () => {
    const r = await J(`fresh(); flNorthStackFirst(); const p = build(); state.buildProjects = [p]; await forkliftNorthCarry(p, { name: 'Engine' }); p.bom.subs[0].stepsDone = 1; const o = flNorthUsed()[0]; const ok = await forkliftNorthCarry(p, { name: 'Wing' }), again = o.userData.rec.what;
      const pos = () => flOwnPallets().map(q => [q.position.x, q.position.y, q.position.z, q.userData.rec.what, q.userData.rec.stack || '']).sort().join('|'), a = pos(); const saved = JSON.parse(JSON.stringify(state.workshop.ownPallets)); all().forEach(q => scene.remove(q)); flOwnDrawn.clear(); state.workshop.ownPallets = saved; flOwnRestore(); const more = flNorthStackFirst(true);
      return JSON.stringify({ ok, again, stack: heights().length, a, b: pos(), more });`);
    assert.deepEqual([r.ok, r.again, r.stack, r.more], [true, 'wing parts', 2, false], JSON.stringify(r)); assert.equal(r.b, r.a);
  });

  it('none free and none left: he asks for more, and no pallet is made up', async () => {
    const r = await J(`fresh(); flNorthStackFirst(); flNorthStack().forEach(o => { scene.remove(o); flOwnDrawn.delete(o); }); state.workshop.ownPallets = []; const got = []; for (let i = 0; i < 4; i++) got.push(await forkliftNorthCarry(build(), { name: 'Engine' })); return JSON.stringify({ got, n: all().length, text: flFetchHolds('north') });`);
    assert.deepEqual(r.got, [false, false, false, false]); assert.equal(r.n, 0); assert.match(r.text, /there is none in the big hangar; tried 3 times/);
  });

  it("without a forklift there the Workshop's fetches one back down the haul road to parking bay 1", async () => {
    const r = await J(`fresh(); const F = FORKLIFT_CHARGER.park, m = forkliftModel(), v = { id: 'f1', name: 'An electric forklift', charge: 90 }; scene.add(m); vehicleMeshes.f1 = m; state.vehicles = [v]; m.position.set(F.x, wsGroup.position.y + WS_F1, F.z); m.rotation.y = F.rotY; m.updateMatrixWorld(true);
      const o = flOwnMake({ what: FL_EMPTY, x: bay3.x + 6, y: flNorthY(), z: bay3.z + 5, ry: Math.PI }); flOwnStands(o, FL_EMPTY); const reach = flOwnReach(o), plan = await flNorthBackPlan(workshopSite(), v, o), T = flBayStage(); state.vehicles = [v, V]; state.workshop.northStackAt = 1; const own = flOwnReach(o); scene.remove(m); delete vehicleMeshes.f1;
      return JSON.stringify({ reach, own, fail: plan.fail || null, legs: plan.legs && plan.legs.map(l => l.kind + (l.loaded ? '+' : '')), end: plan.legs && (l => { const e = l.poses[l.poses.length - 1], at = flLoadAt(e); return Math.hypot(at.x - T.x, at.z - T.z); })(plan.legs[7]) });`);
    assert.deepEqual([r.reach, r.own, r.fail], [true, false, null]); assert.ok(r.end < 0.01, `${r.end} off the bay`);
    assert.deepEqual(r.legs, ['drive', 'drive', 'drive', 'lift', 'back+', 'drive+', 'drive+', 'drive+', 'lower', 'back', 'drive']);
  });

  it('building goods for the forklift stand by the lane out of town, never put there in the picture; dropped apart and level (BUG-216)', async () => {
    const r = await J(`fresh(); megaPallet = null; looked = true; const seen = megaPalletPut('bags of concrete mix'); looked = false; const put = megaPalletPut('bags of concrete mix'), o = megaPallet.obj, again = megaPalletPut('bags of concrete mix') && megaPallet.obj === o, solid = worldObstacles.includes(megaPallet.box), other = megaPalletPut('concrete blocks', 90), goods = (g => { g.parent.rotation.set(0, Math.PI / 2, 0); g.parent.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(g), d = new THREE.Box3().setFromObject(g.parent); return [g.count, (b.max.y - b.min.y) / 1.6, (b.min.y - d.min.y) / 1.6, b.max.x - b.min.x <= FL_PALLET.w * FORKLIFT_SCALE + 0.08]; })(megaPallet.obj.children[8]), one = o.parent === null && megaPallet.obj.parent === scene;
      const box = megaPallet.box; megaPalletTaken(); const free = !worldObstacles.includes(box), P = MEGA_PALLET, line = P.z + FL_SIZE.load + FL_PAD_LINE_UP; const work = { x: 20, z: -70 }, spots = [], drop = []; let into = 0; const lies = d => ({ x: d.x, z: d.z, ux: Math.cos(d.ry), uz: -Math.sin(d.ry), hl: FL_SIZE.loadHalf.x, hw: FL_SIZE.loadHalf.z }); megaSetDown.length = 0; for (let i = 0; i < 12; i++) { const d = await megaPalletDrop(work, { x: 10, z: -35 }); if (!d) break; into += spots.filter(q => vsInto(lies(q), lies(d), 0.1) > 0).length; spots.push(d); drop.push([d.x, d.z]); const o = new THREE.Object3D(); o.userData.flPallet = true; o.position.set(d.x, 0, d.z); o.rotation.y = d.ry; o.updateMatrixWorld(true); o.parent = scene; megaSetDown.push(o); } megaSetDown.length = 0;
      return JSON.stringify({ goods, seen, put, again, solid, other, one, free, town: [inTownNoVehicles(P.x, P.z, 1), inTownNoVehicles(P.x, line, 1)], drop, work, into });`);
    assert.deepEqual([r.seen, r.put, r.again, r.solid, r.other, r.one, r.free], [false, true, true, true, true, true, true], JSON.stringify(r)); assert.deepEqual(r.town, [false, false]);
    assert.equal(r.goods[0], 90, 'every block of the load is there'); assert.ok(Math.abs(r.goods[1] - 6 * 0.19) < 0.01 && Math.abs(r.goods[2] - 0.143) < 0.01 && r.goods[3], String(r.goods));
    assert.equal(r.drop.length, 12, JSON.stringify(r.drop)); assert.equal(r.into, 0, 'no pallet nearer than 10 cm to another');
    r.drop.forEach((a, i) => { assert.ok(Math.hypot(a[0] - r.work.x, a[1] - r.work.z) > 3.5, 'off his work spot'); r.drop.slice(0, i).forEach(b => assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) >= 1.7, 'apart')); });
  });

  it('on a slope it lies along the ground, every foot on it, whichever way it is turned; the forks tilt with it (BUG-217)', async () => {
    const r = await J(`const real = pushGround; pushGround = (x, z) => 0.06 * x - 0.03 * z + 1; const out = []; for (const ry of [0, 0.7, Math.PI / 2, -2]) { const L = megaPalletLie(3, 5, ry), hx = FL_PALLET.l / 2 * FORKLIFT_SCALE, hz = FL_PALLET.w / 2 * FORKLIFT_SCALE;
      const gap = [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => { const c = new THREE.Vector3(a * hx, 0, b * hz).applyQuaternion(L.q).add(L.p); return c.y - pushGround(c.x, c.z); }), x = new THREE.Vector3(1, 0, 0).applyQuaternion(L.q); out.push([Math.max(...gap.map(Math.abs)), Math.hypot(x.x - Math.cos(ry), x.z + Math.sin(ry))]); }
      pushGround = (x, z) => 0.06 * (z - M.position.z); fresh(); M.position.set(0, 0, 0); M.rotation.set(0, -Math.PI / 2, 0); M.updateMatrixWorld(true); const o = new THREE.Group(), L = megaPalletLie(0, 3, -Math.PI / 2); o.position.copy(L.p); o.quaternion.copy(L.q); const tilt = flEntryTilt(V, o) - flLevelTilt(V); o.quaternion.identity(); const flat = flEntryTilt(V, o) - flLevelTilt(V); pushGround = real; return JSON.stringify({ out, tilt, flat });`);
    r.out.forEach(([gap, turn]) => { assert.ok(gap < 0.005, `a foot ${gap} u off the ground`); assert.ok(turn < 0.02, `turned ${turn}`); });
    assert.ok(Math.abs(r.tilt - Math.atan(0.06)) < 0.003, `forks ${r.tilt}`); assert.ok(Math.abs(r.flat) < 1e-9);
  });

  it('never set down across a kerb: the place is even as well as level (BUG-217)', async () => {
    const r = await J(`const real = pushGround, kerb = -70; pushGround = (x, z) => (z > kerb ? 0.12 : 0) + 0.02 * x; megaSetDown.length = 0; const out = []; for (let i = 0; i < 6; i++) { const d = await megaPalletDrop({ x: 20, z: kerb }, { x: 10, z: -35 }); if (!d) break; out.push(Math.abs(d.z - kerb) - Math.abs(Math.sin(d.ry)) * 0.96 - Math.abs(Math.cos(d.ry)) * 0.8); megaSetDown.push({ parent: scene, position: new THREE.Vector3(d.x, 0, d.z) }); } megaSetDown.length = 0; pushGround = real; return JSON.stringify(out);`);
    assert.equal(r.length, 6); r.forEach(d => assert.ok(d > 0, `the kerb runs under it (${d})`));
  });
});
