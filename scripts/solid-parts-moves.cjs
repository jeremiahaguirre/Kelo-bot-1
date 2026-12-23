// Moves a script plays (js/scriptmoves.js), for scripts/solid-check.cjs: the dozer at trees, his airplane pushed and swung round,
// a boat tied up beside another, the garage hall, the fuel trailer's hitch, the e-scooter's dock. m1 to m6.
const play = async ({ step, arg, wait, free, own }) => {
  readyToOperate = () => true; if (typeof lakeFrozen === 'function') lakeFrozen = () => false; getStuckInSnow = async () => {}; checkSnowStuck = () => {}; scheduleReturnHome = () => {};
  // (he can drive them all and has seen the places on the way: he does not stop to learn or to look)
  state.placesNoticed = Object.assign(state.placesNoticed || {}, { workshop: Date.now(), plant: Date.now() });
  const REG = async n => { let v = state.vehicles.find(o => o.name === n); if (!v) { state.toolInventory.push(n); v = registerVehicle(n); } if (!v) return null; const rule = typeof knowHowRule === 'function' && knowHowRule(n); if (rule) (state.knowHow = state.knowHow || {})[rule.key] = { at: 1 }; renderVehicles3D(); for (let i = 0; i < 100 && !vehicleMeshes[v.id]; i++) await wait(100); v.fuel = 100; return v; };
  const put = (v, x, z, r) => { Object.assign(v, { x, z, rotY: r }); renderVehicles3D(); const m = vehicleMeshes[v.id]; m.position.x = x; m.position.z = z; m.rotation.y = r; };
  const at = v => { state.botPos = { ...boardingSpot(v) }; state.targetPos = { ...state.botPos }; };
  const pose = v => `${v.x.toFixed(1)}, ${v.z.toFixed(1)}, ${(v.rotY || 0).toFixed(2)}`;
  // (nothing of his own goes on any more: free for a while on end)
  const quiet = async (v, ...to) => { await free(); put(v, ...to); at(v); await wait(300); };
  const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  await free();
  for (const n of arg.fleet) await REG(n);
  await wait(20000); await free();
  if (arg.job === 'trees') {
    const d = await REG(arg.fleet[0]), b = parkBody(d, vehicleMeshes[d.id]), back = b.len / 2 + b.cx + 0.9;
    const list = valleyTrees.filter(t => !t.removed && !t.hosting && Math.abs(getIslandGroundHeight(t.x - 8, t.z) - getIslandGroundHeight(t.x + 3, t.z)) < 1.5).map(t => ({ t, n: valleyTrees.filter(o => o !== t && !o.removed && Math.hypot(o.x - t.x, o.z - t.z) < 9).length })).sort((p, q) => q.n - p.n);
    // (from a side where the dozer itself stands clear of the other trees and of all else (it was set down on a parked trolley),
    // and on dry, level land, where it could have driven to)
    const clear = (t, x, z) => [[0, 0], [4, 0], [-4, 0], [0, 4], [0, -4]].every(([p, q]) => getIslandGroundHeight(x + p, z + q) > WATER_LEVEL + 0.1 && Math.abs(getIslandGroundHeight(x + p, z + q) - getIslandGroundHeight(t.x, t.z)) < 1) && worldObstacles.every(o => o === t.obstacle || obstacleProbe(o, x, z).d > 3.6) && valleyTrees.every(o => o === t || o.removed || Math.hypot(o.x - x, o.z - z) > 6);
    let n = 0;
    for (const { t, n: near } of list) { if (n >= 5) break; if (t.removed) continue; const a = [0, 1, 2, 3, 4, 5, 6, 7].map(k => k * Math.PI / 4).find(q => clear(t, t.x - Math.cos(q) * back, t.z - Math.sin(q) * back)); if (a === undefined) continue; n++; if (arg.only !== undefined && arg.only !== n) continue;
      const dx = Math.cos(a), dz = Math.sin(a); put(d, t.x - dx * back, t.z - dz * back, Math.atan2(-dz, dx) + 0.1); at(d); await wait(1500);
      await step(`tree at ${t.x.toFixed(0)}, ${t.z.toFixed(0)}, ${near} close by`, async () => { let why = ''; const dn = drvNote; drvNote = function (w, e) { if (w === 'tree-held') why = JSON.stringify(e); return dn.apply(this, arguments); }; const r = await blastFellTree(t, d, dx, dz, dz, -dx, 3); if (r !== 'held') removeValleyTree(t.id, t.x, t.z); drvNote = dn; if (r === false) { const q = boardingSpot(d), k = state.botPos; why = `he at ${k.x.toFixed(2)}, ${k.z.toFixed(2)}, the cab's side ${q.x.toFixed(2)}, ${q.z.toFixed(2)}${boardingSpotInside(q) ? ' (inside something)' : ''}`; } return `${r === undefined ? 'pushed over' : r} ${pose(d)} ${why}`; }, 120000); }
  }
  if (arg.job === 'plane') {
    const v = await REG(arg.fleet[0]), a = { x: 28, z: 14 };
    for (const [x, z, ry, near] of [[a.x, a.z, 0, null], [a.x, a.z, 0, 'A pickup truck']]) { put(v, x, z, ry); if (near) { const w = await REG(near); put(w, x + 1, z + 7.5, 0); } at(v); await wait(1200);
      const to = { x: x + 6, z };
      await step('swung round' + (near ? ', a truck beside it' : ''), async () => { const w = walkToPlaneTail, t0 = performance.now(); let t1 = 0; walkToPlaneTail = async q => { const r = await w(q); t1 = performance.now(); return r; }; const r = await turnPlaneTo(v, 1.9, 'Turning'); walkToPlaneTail = w; return `${r} ${pose(v)} (walk ${((t1 - t0) / 1000).toFixed(0)} s, turn ${((performance.now() - t1) / 1000).toFixed(0)} s)`; }, 300000);
      await step('pushed on' + (near ? ', a truck beside it' : ''), async () => `${await pushPlane(v, to, 'Pushing his airplane back')} ${pose(v)}`, 120000); }
  }
  if (arg.job === 'boat') {
    const v = await REG('A rowboat'), w = await REG('A canoe'), bay = homeBayFor(v);
    for (const other of [false, true]) { if (other && w) put(w, bay.x + 1.5, bay.z + 1.2, bay.rotY); else if (w) put(w, bay.x + 30, bay.z, 0);
      await quiet(v, bay.x - Math.cos(bay.rotY) * -5, bay.z + Math.sin(bay.rotY) * -5 + 3, bay.rotY + 2); state.botPos = { x: v.x, z: v.z }; state.targetPos = { ...state.botPos }; state.riding = v.id; state.ridingMode = 'water'; state.botRotY = v.rotY + Math.PI / 2; await wait(600);
      await step('tied up' + (other ? ', another boat in its berth' : ''), async () => { await boatTieUp(v, bay); return `${far(v, bay) < 0.3 ? 'in its berth' : other && far(v, bay) < 8 ? 'waits beside the other' : 'false: not there'} ${pose(v)} berth ${pose(bay)}`; }, 120000); }
  }
  // Each of these answers "false: ..." when the thing itself has not been done, however little touched on the way
  const NOTES = []; { const dn = drvNote; drvNote = function (w, e) { if (/held|gave|fail|stuck|block/.test(w)) NOTES.push(w + ' ' + JSON.stringify(e || {}).replace(/"/g, '').slice(0, 110)); return dn.apply(this, arguments); }; }
  const why = () => ` << ${String(state.speechBubble).slice(0, 90)} | ${NOTES.splice(0).slice(-5).join(' ')} >>`;
  if (arg.job === 'hall') {
    // from the street in front of the hall: into the bay, onto its lift's place, a moment's work there, out again and back to where it stood
    const v = await REG(arg.fleet[0]); buildGarageHall3D(); if (typeof hallMachinesBuild === 'function') hallMachinesBuild(); await wait(3000);
    if (arg.through) {
      const bay = garageHallBays().find(b => b.key === 'g1'); await quiet(v, bay.front.x - 14, -106, 0);
      let door = false, t; const f = { fn: () => { const m = vehicleMeshes[v.id].position; if (Math.abs(m.x - bay.x) < 1 && Math.abs(m.z - GARAGE_HALL.z) < 2) door = true; if (far(m, bay.back) < 1.5) t = true; } }; keloFrameHooks.push(f);
      await step(`${v.name} through the hall${arg.trailer ? ' with its trailer' : ''}`, async () => { const r = await garageHallVisit(v, null, bay, { through: true, trailer: Boolean(arg.trailer) }); return `${door && t && !state.riding ? 'driven through' : 'false: '} ${JSON.stringify(r)} in the bay ${door}, out at the back ${Boolean(t)}, now ${pose(v)}${why()}`; }, 400000);
      return;
    }
    const lift = garageLiftFor(v, arg.service), spot = hallLiftSpot(lift), to = hallToWorld(spot.x, spot.z), bay = garageHallBays().find(b => b.key === (lift === 'columns' ? 'g3' : lift === 'floor' ? 'g2' : 'g4'));
    const from = { x: bay.front.x - 14, z: -106 }; await quiet(v, from.x, from.z, 0);
    await step(`${v.name} onto the ${lift}`, async () => {
      let stood = 99; wsCycleRun = { key: 'garage', job: { vehicle: v.id, service: arg.service } };
      const r = await runGarageHallVisit({ vehicle: v, stops: [{ act: async ctx => { stood = far(vehicleMeshes[v.id].position, to); if (lift === 'columns' && typeof hallColumnsRoll === 'function') await ctx.animate(2200, k => hallColumnsRoll(k)); await ctx.wait(2000); if (lift === 'columns' && typeof hallColumnsRoll === 'function') await ctx.animate(1800, k => hallColumnsRoll(1 - k)); return true; } }] });
      wsCycleRun = null; const out = v.z - (GARAGE_HALL.z + GARAGE_HALL.d / 2) > 2, back = far(v, from) < 5;
      return `${stood < 0.6 && out && back && !state.riding ? 'in, out and back' : 'false:'} ${JSON.stringify(r)} it stood ${stood.toFixed(2)} off its place, out ${out}, back to ${far(v, from).toFixed(1)}, now ${pose(v)}${why()}`; }, 500000);
  }
  if (arg.job === 'washer') {
    // the engine rebuild's stop at the parts washer, by itself, the hall empty; its door's handle against his nearer palm in every frame the door moves while he has hold of it
    buildGarageHall3D(); hallMachinesBuild(); await wait(3000); useWorkshopSupply = () => true;
    const v = { id: 'x', kind: 'truck', name: 'A pickup truck' }, act = WORKSHOP_MACHINES.garage.plan({ vehicle: v, service: 'engine' }).stops.find(q => q.key === 'partswasher').act, L = hallToWorld(GARAGE_HALL_BAYS[3].x, GARAGE_HALL.d / 2 + 4);
    state.botPos = { x: L.x, z: L.z }; state.targetPos = { ...state.botPos }; await wait(500);
    const cm = [], P = new THREE.Vector3(), H = new THREE.Vector3(), u = hallMachineModel('partswasher').userData, turned = () => (u.doorTurn ? u.doorTurn.userData.at || 0 : u.door ? u.door.rotation.y : 0); let last = turned(), most = 0, far0 = 0, moved = 0;
    keloFrameHooks.push({ fn: () => { const a = turned(); most = Math.min(most, a); if (Math.abs(a - last) < 1e-4) return; last = a; moved++; if (!u.doorGrip) return; u.doorLeaf.updateWorldMatrix(true, false); keloGroup.updateMatrixWorld(true); u.doorLeaf.localToWorld(H.set(u.doorGrip.x, u.doorGrip.y, u.doorGrip.z));
      const r = keloReach.fn && keloReach.fn(), on = r && [r.l, r.r].some(q => q && q.distanceTo(H) < 0.05); if (!on) { far0++; return; } cm.push(Math.round(Math.min(...[keloLeftHand, keloRightHand].map(h => keloGroup.localToWorld(keloPalmLocal(h, P)).distanceTo(H))) / 1.6 * 100)); } });
    await step('parts washed', async () => { const r = await own(() => runGarageHallVisit({ stops: [{ key: 'partswasher', act }] })); cm.sort((a, b) => a - b); return `${r && r[0] === true && Math.abs(last) < 0.01 ? 'washed, door shut' : 'false:'} ${JSON.stringify(r)} door opened ${most.toFixed(2)} rad, moved in ${moved} frames, ${cm.length} in his hand (${cm[cm.length >> 1]} cm median, ${cm.at(-1)} worst), ${far0} by itself${why()}`; }, 200000);
  }
  if (arg.job === 'hitch') {
    const tow = await REG(arg.fleet[0]), b = fuelDepotBowser, P = FUEL_DEPOT.bowserPark, r = b.rotation.y;
    await quiet(tow, P.x + Math.cos(r) * 14 + (arg.side || 0) * 0.5, P.z - Math.sin(r) * 14 + (arg.side || 0), r + (arg.turn || 0));
    await step('the fuel trailer onto the hitch', async () => { const ok = await fuelHitchUp(tow), m = vehicleMeshes[tow.id], [hx, hz] = fuelTowHitch(tow, m), [cx, cz] = fuelBowserCoupling(), d = Math.hypot(hx - cx, hz - cz); return `${ok && fuelBowserTow === tow.id && d < 0.15 ? 'hitched' : 'false:'} ${ok}, coupling ${d.toFixed(2)} off the hitch, ${pose(tow)}${why()}`; }, 300000);
    await step('towed off', async () => { const p = { x: b.position.x, z: b.position.z }, q = { x: tow.x, z: tow.z }; const ok = await fuelDriveTo(tow, { x: tow.x + Math.cos(r) * 20, z: tow.z - Math.sin(r) * 20 }, 'Towing the fuel trailer'); const went = far(p, b.position); fuelBowserTow = null; return `${went > 12 ? 'towed' : 'false:'} ${ok}, trailer moved ${went.toFixed(1)}, truck ${far(q, tow).toFixed(1)}${why()}`; }, 300000);
  }
  if (arg.job === 'dock') {
    scooterPushTriedAt = Date.now() + 1e9;   // (nor by itself: the part does it)
    const sc = findScooter(), D = SCOOTER_DOCK, there = () => far(sc, D) < 0.1 && Math.abs(Math.sin((sc.rotY || 0) - D.rotY)) < 0.05 && sc.plugged;
    const [x, z] = arg.from; Object.assign(sc, { plugged: false, charge: 0 }); 
    await quiet(sc, D.x + x, D.z + z, 0.6); Object.assign(sc, { plugged: false, charge: 0 });
    await step(`the flat e-scooter pushed home from ${x}, ${z}`, async () => { const ok = await own(() => scooterPushHome(sc)); return `${ok && there() ? 'on its dock' : 'false:'} ${ok}, ${pose(sc)}, he ${far(state.botPos, sc).toFixed(2)} from it${why()}`; }, 240000);
    await free(); Object.assign(sc, { plugged: false, charge: 100 }); scooterPushTriedAt = Date.now() + 1e9; await quiet(sc, arg.ride[0], arg.ride[1], 0.6); Object.assign(sc, { plugged: false, charge: 100 });
    await step(`ridden home from ${arg.ride}`, async () => { const ok = await own(() => scooterToDock(sc)); return `${ok && there() ? 'on its dock' : 'false:'} ${ok}, ${pose(sc)}${why()}`; }, 240000);
  }
  if (/^rig/.test(arg.job)) {
    // the farm on the east site, fenced, its buildings up; the livestock hauler comes with two heifers
    const F = farmState(); { F.site = null; const c = FARM_SITE_CANDIDATES.find(c => c.id === arg.site); F.site = Object.assign({}, c, { y: farmSurveySite(c).y }); }   // (at the level his own survey gives it: without one it lay at 0.3, under a hillside)
    F.land = { cleared: 1, graded: 1, drained: 1, fenced: 1, lane: 1, stones: 1 };
    for (const k of Object.keys(F.buildings)) F.buildings[k] = { stage: 'done', prog: 1 };
    farmBuildLand3D(); try { farmRenderBuildings(); } catch (e) {} farm2Ensure3D(); farmHaulEnsure3D();
    const g = farmGatePoint(), v = await REG(arg.fleet[0]), W = farmWorld(arg.at[0], arg.at[1]), here = () => { state.botPos = { x: W.x - 9, z: W.z + 7 }; state.targetPos = { ...state.botPos }; };
    await quiet(v, ...(arg.job === 'rig' ? [W.x, W.z] : arg.road), arg.rotY || 0); if (arg.job === 'rig') here(); await wait(9000);
    if (arg.job === 'rig') await step(`the hauler brings two heifers, his ${plainItem(v.name).toLowerCase()} in its way`, async () => { farm2State().incoming.push({ kind: arg.kind, qty: 2 }); here(); await wait(500);
      const r = await farmHaulVisit({ unload: [{ kind: arg.kind, qty: 2 }] }), n = r && r.cattle ? r.cattle.length : 0; for (let i = 0; i < 600 && farmHaulBusy; i++) await wait(500); 
      return `${n === 2 && !farmHaulBusy ? 'delivered and away' : 'false:'} ${n} in the pen, gone ${!farmHaulBusy}, his ${pose(v)}${why()}`; }, 900000);
    else await step('he drives to the farm as the hauler leaves it', async () => { farmHaulV.trailer.userData.parked = false; if (typeof farmGateSwing === 'function') farmGateSwing(true); const legs = farmHaulLegs(), P = farmHaulOutPath(legs); let out = null; const L = farmHaulDrive(P, false, 4.2).then(r => { out = r; });
      const ok = await driveVehicle(v, W, 'Driving to the farm'); for (let i = 0; i < 600 && out === null; i++) await wait(500); void L; return `${ok !== false && far(v, W) < 6 && out ? 'both got there' : 'false:'} he ${ok} ${far(v, W).toFixed(1)} off, hauler ${out} ${pose(v)}${why()}`; }, 900000);
  }
};
// (m1: five trees one after the other; m11 to m15 each alone, to run side by side)
const TREES = Object.fromEntries([1, 2, 3, 4, 5].map(only => ['m1' + only, { play, arg: { job: 'trees', only, fleet: ['A crawler bulldozer with a six-way blade'] }, extra: true, max: 300 }]));
// m4: the garage hall (a two-post, b four-post, c columns, d floor, e and f through); m5: the fuel trailer's hitch; m6: the e-scooter's dock
const one = (job, a) => ({ play, arg: { job, ...a }, extra: true, max: 900, game: 1500 }), HALL = {
  m4a: one('hall', { fleet: ['A pickup truck'], service: 'tires' }), m4b: one('hall', { fleet: ['A pickup truck'], service: 'oil' }), m4c: one('hall', { fleet: ['A dump truck'], service: 'brakes' }), m4d: one('hall', { fleet: ['A KX308 excavator'], service: 'hydraulics' }),
  m4g: one('hall', { fleet: ['A concrete mixer truck'], service: 'brakes' }), m4h: one('hall', { fleet: ['A motor grader with a 14 ft moldboard'], service: 'brakes' }), m4i: one('hall', { fleet: ['A heavy wrecker tow truck'], service: 'brakes' }), m4j: one('hall', { fleet: ['A combine harvester'], service: 'brakes' }),
  m4e: one('hall', { fleet: ['A dump truck'], through: true }), m4f: one('hall', { fleet: ['A pickup truck'], through: true, trailer: true }),
  m5a: one('hitch', { fleet: ['A pickup truck'] }), m5b: one('hitch', { fleet: ['A pickup truck'], side: -3, turn: -0.4 }),
  m6a: one('dock', { fleet: [], from: [5, 6], ride: [30, -4] }), m6b: one('dock', { fleet: [], from: [-3, 8], ride: [24, 10] }) };
// m7: the livestock hauler, his vehicle left in its way (a in the yard, b on the lane), c both on the road, head on
const RIG = { m7a: one('rig', { fleet: ['A pickup truck'], site: 'east', at: [48, 18], kind: 'beef' }), m7b: one('rig', { fleet: ['A pickup truck'], site: 'west', at: [66, 14], kind: 'beef' }), m7c: one('rigroad', { fleet: ['A pickup truck'], site: 'east', at: [30, 8], road: [200, -57.45], kind: 'beef' }) };
for (const k in RIG) RIG[k].game = 1500;
module.exports = { ...TREES, ...HALL, ...RIG, m8: one('washer', { fleet: [] }), m1: { play, arg: { job: 'trees', fleet: ['A crawler bulldozer with a six-way blade'] }, extra: true, max: 900 }, m2: { play, arg: { job: 'plane', fleet: ['An ultralight airplane'] }, extra: true, max: 900 }, m3: { play, arg: { job: 'boat', fleet: ['A rowboat', 'A canoe'] }, extra: true, max: 900 } };
