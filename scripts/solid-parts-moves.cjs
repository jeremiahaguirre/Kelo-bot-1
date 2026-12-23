// Moves a script plays (js/scriptmoves.js), for scripts/solid-check.cjs: the dozer at trees, his airplane pushed and swung round,
// a boat tied up beside another. m1 to m3; the trailer's hitch is v9 and the garage hall v10 of the vehicles' parts.
const play = async ({ step, arg, wait, free }) => {
  readyToOperate = () => true; if (typeof lakeFrozen === 'function') lakeFrozen = () => false; getStuckInSnow = async () => {}; checkSnowStuck = () => {}; scheduleReturnHome = () => {};
  const REG = async n => { let v = state.vehicles.find(o => o.name === n); if (!v) { state.toolInventory.push(n); v = registerVehicle(n); } if (!v) return null; renderVehicles3D(); for (let i = 0; i < 100 && !vehicleMeshes[v.id]; i++) await wait(100); v.fuel = 100; return v; };
  const put = (v, x, z, r) => { Object.assign(v, { x, z, rotY: r }); renderVehicles3D(); const m = vehicleMeshes[v.id]; m.position.x = x; m.position.z = z; m.rotation.y = r; };
  const at = v => { state.botPos = { ...boardingSpot(v) }; state.targetPos = { ...state.botPos }; };
  const pose = v => `${v.x.toFixed(1)}, ${v.z.toFixed(1)}, ${(v.rotY || 0).toFixed(2)}`;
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
      put(v, bay.x - Math.cos(bay.rotY) * -5, bay.z + Math.sin(bay.rotY) * -5 + 3, bay.rotY + 2); state.botPos = { x: v.x, z: v.z }; state.targetPos = { ...state.botPos }; state.riding = v.id; state.ridingMode = 'water'; state.botRotY = v.rotY + Math.PI / 2; await wait(600);
      await step('tied up' + (other ? ', another boat in its berth' : ''), async () => { await boatTieUp(v, bay); return pose(v) + ' berth ' + pose(bay); }, 120000); }
  }
};
// (m1: five trees one after the other; m11 to m15 each alone, to run side by side)
const TREES = Object.fromEntries([1, 2, 3, 4, 5].map(only => ['m1' + only, { play, arg: { job: 'trees', only, fleet: ['A crawler bulldozer with a six-way blade'] }, extra: true, max: 300 }]));
module.exports = { ...TREES, m1: { play, arg: { job: 'trees', fleet: ['A crawler bulldozer with a six-way blade'] }, extra: true, max: 900 }, m2: { play, arg: { job: 'plane', fleet: ['An ultralight airplane'] }, extra: true, max: 900 }, m3: { play, arg: { job: 'boat', fleet: ['A rowboat', 'A canoe'] }, extra: true, max: 900 } };
