'use strict';
// For tests/north-router-delivery*.test.js (split so they run side by side: each delivery takes over a minute to plan):
// the forklift's plan with a full 2440 x 1220 sheet across the forks, from the hangar up the 20 t lift to the given
// routers' P/Ds. Returns [{ key, machine, fail }] and every router's machine in the building.
const { loadBundle } = require('./bundle-sandbox');
module.exports = async function routerDeliveries(machines) {
  const { ctx, run } = loadBundle();
  ctx.setTimeout = setTimeout;
  await run(`(async () => {
      wsGroup = wsGroup || { position: { x: WORKSHOP_SITE.x, y: 0, z: WORKSHOP_SITE.z }, scale: { x: 1, y: 1, z: 1 }, userData: {} };
      workshopTrip.floor = 1;
      const park = FORKLIFT_CHARGER.park;
      vehicleMeshes.fl = { position: { x: park.x, y: 0, z: park.z }, rotation: { y: park.rotY }, userData: {} };
      const v = { id: 'fl', name: 'A forklift', x: park.x, z: park.z, rotY: park.rotY }, out = [];
      const all = northBuildingPD().filter(q => /^[RW]/.test(q.key));
      for (const pd of all.filter(q => ${JSON.stringify(machines)}.includes(q.machine))) {
        const un = flUseSheet(flSheetSpec({ across: true }));
        try { const plan = await forkliftNorthBuildingPlan(null, v, pd.key, 'plywood sheet stock'); out.push({ key: pd.key, machine: pd.machine, fail: plan.fail || null }); }
        finally { un(); }
      }
      globalThis.__deliv = JSON.stringify({ out, all: all.map(q => q.machine) });
    })()`);
  return JSON.parse(ctx.__deliv);
};
