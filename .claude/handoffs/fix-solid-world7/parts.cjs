const getoff = async ({ step, wait, own }) => {
  for (const n of ['Pickup truck', 'Dump truck', 'Mountain bike', 'Farm tractor', 'Excavator', 'Stand-up electric scooter', 'Concrete mixer truck']) if (!state.vehicles.some(v => v.name === n)) { state.belongings.push({ name: n, category: 'vehicle' }); registerVehicle(n); }
  renderVehicles3D(); state.botPos = { x: 32.1, z: 3 }; state.targetPos = { ...state.botPos }; await wait(9000);
  const home = new Map(state.vehicles.map(v => [v.id, [v.x, v.z, v.rotY]]));
  for (const v of state.vehicles.filter(v => vehicleMeshes[v.id])) for (const r of [0, Math.PI]) {
    // stood so that the place beside its door is the bollard
    await step(v.name + ' ' + (r ? 'west' : 'east'), async () => {
      const h = home.get(v.id); v.rotY = r; v.x = 60; v.z = 30; const b = boardingSpot(v), dx = b.x - v.x, dz = b.z - v.z;
      v.x = 32.2 - dx + 0.1; v.z = -0.6 - dz - 0.1; const m = vehicleMeshes[v.id]; m.position.set(v.x, vehicleGroundY(v), v.z); m.rotation.y = r; v.pinnedMesh = true;
      state.riding = v.id; state.botPos = { x: v.x, z: v.z }; state.targetPos = { ...state.botPos }; state.botRotY = r + Math.PI / 2; await wait(1200);
      state.riding = null; state.ridingMode = null; await vehClimbOut(v); const p = { ...state.botPos }; await wait(1500);
      const out = [p.x, p.z, Math.hypot(p.x - 32.2, p.z + 0.6), Math.hypot(p.x - v.x, p.z - v.z), v.x, v.z].map(q => +q.toFixed(2)).join();
      [v.x, v.z, v.rotY] = h; m.position.set(v.x, vehicleGroundY(v), v.z); m.rotation.y = v.rotY || 0; await wait(800); return out; }, 60000);
  }
};
module.exports = { getoff: { play: getoff, game: 600 } };
const P0 = require('../../../scripts/solid-parts.cjs');
module.exports.shopb = { ...P0.shop23, play: P0.shop23.play };
const up23 = async ({ step, arg, wait }) => {
  wsChooseFloorRoute = () => 'stairs'; buildWorkshop3D();
  const all = Object.values(WORKSHOP_MACHINES).filter(d => d.at && (d.building || 'shop') === 'shop'), k2 = all.filter(d => d.floor === 2).map(d => d.key), k3 = all.filter(d => d.floor === 3).map(d => d.key)[0];
  const o = siteToWorld(workshopSite(), workshopSite().outside.x, workshopSite().outside.z, 0); state.botPos = { x: o.x, z: o.z }; state.targetPos = { ...state.botPos };
  const stops = []; k2.filter((k, i) => i % arg.of === arg.part).slice(0, 6).forEach(k => { for (const [key, floor] of [[k, 2], [k3, 3]]) stops.push({ key, floor, act: async () => { window.__solid.step = 'from ' + key; await wait(500 + stops.length * 7); return true; } }); });
  await step('up23', async () => { const r = await goIntoWorkshop({ title: 'x', stops }); return Array.isArray(r) ? r.filter(q => q === true).length + '/' + stops.length : String(r); }, 900000);
};
module.exports.up23a = { play: up23, arg: { of: 2, part: 0 }, game: 900 }; module.exports.up23b = { play: up23, arg: { of: 2, part: 1 }, game: 900 };
module.exports.sla1={...P0.jobs1,arg:{jobs:['sla']}};module.exports.laser1={...P0.jobs1,arg:{jobs:['laser']}};
