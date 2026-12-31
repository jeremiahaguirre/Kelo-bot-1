'use strict';
// js/findaway.js wayOnFloor: a walk inside a building that is sent to a place not on that floor is told so at once, and he stays where he is. Sent to
// 0,0 of the map he walked out of the Workshop by the hangar's door, 56 u across the valley, and stood shut in at the computer shop all morning (BUG-734)
const { it } = require('node:test'), assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');
it('every place of work is on its floor, 0,0 of the map and the ground outside are not', async () => {
  const { run } = loadBundle(), r = JSON.parse(run(`(() => {
    const at = (x, z) => ({ position: { x, y: 0, z }, scale: { x: 1, y: 1, z: 1 }, userData: {} }), off = [], on = [];
    wsGroup = at(WORKSHOP_SITE.x, WORKSHOP_SITE.z); wnBuilt.north = at(NORTH_BUILDING.x, NORTH_BUILDING.z); wnBuilt.hall = at(GARAGE_HALL.x, GARAGE_HALL.z);
    const look = (site, name, p, want) => { (wayOnFloor(site, p) === want ? on : off).push(name); };
    for (const f of [1, 2, 3]) { workshopTrip.floor = f; const s = workshopSite(); workshopMachinesOn(f).forEach(d => look(s, 'ws' + f + ' ' + d.key, machineStand(d), true));
      look(s, 'ws' + f + ' 0,0', { x: -WORKSHOP_SITE.x, z: -WORKSHOP_SITE.z }, false); look(s, 'ws' + f + ' before the front', { x: 0, z: WORKSHOP_SITE.d / 2 + 1.5 }, false); }
    workshopTrip.floor = 1; const s = workshopSite(); WORKSHOP_HANGAR_BAYS.forEach(b => look(s, 'hangar ' + b.key, { x: WORKSHOP_HANGAR.x + b.x - WORKSHOP_SITE.x, z: WORKSHOP_HANGAR.z + b.z - WORKSHOP_SITE.z }, true));
    for (let f = 1; f <= NORTH_BUILDING.floors.length; f++) { wnJobTrip.floor = f; const n = northBuildingSite(); northMachinesOn(f).forEach(d => look(n, 'north' + f + ' ' + d.key, machineStand(d), true)); look(n, 'north' + f + ' 0,0', { x: -NORTH_BUILDING.x, z: -NORTH_BUILDING.z }, false); }
    const h = garageHallSite(); garageHallMachineKeys().forEach(d => look(h, 'hall ' + d.key, machineStand(d), true)); look(h, 'hall 0,0', { x: -GARAGE_HALL.x, z: -GARAGE_HALL.z }, false);
    // (the spot inside each building's own door: refused in the garage hall, he never walked out of it while a machine ran)
    for (const q of [s, h, northBuildingSite()]) if (q.walkIn) { const d = q.walkIn[q.walkIn.length - 1]; look(q, q.key + ' inside its door', { x: d.x, z: d.z }, true); look(q, q.key + ' far before its door', { x: d.x, z: d.z + 3 }, false); }
    return JSON.stringify({ off, on: on.length }); })()`));
  assert.deepEqual(r.off, []); assert.ok(r.on > 40, r.on + ' places asked');
  const e = await run(`wsWalkTo(workshopSite(), { x: 0, z: 0 }, { x: -WORKSHOP_SITE.x, z: -WORKSHOP_SITE.z }).then(() => 'walked', e => String(e.solid) + ' ' + e.message)`);
  assert.equal(e, 'true not a place on this floor');
  assert.equal(await run(`wsRouteInside(workshopSite(), { x: 0, z: 0 }, { x: -WORKSHOP_SITE.x, z: -WORKSHOP_SITE.z })`), null);
});
