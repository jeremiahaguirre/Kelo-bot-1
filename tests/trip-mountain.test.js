'use strict';
// js/vehicles.js, js/scene.js, js/solid.js: the way from the beach onto the dock, and where he rows.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

const { run } = loadBundle();
describe('the trips\' mountain is the real one (BUG-356)', () => {
  const plan = (name, snow, extra = '') => JSON.parse(run(`(() => { const sl = snowLies, sw = snowWorn; const cs = currentSeason; currentSeason = () => ${snow} ? 'Winter' : 'Summer'; snowLies = () => ${snow}; snowWorn = () => false; ${extra} state.knowHow = state.knowHow || {};
    const p = planTrip({ id: 'v', name: ${JSON.stringify(name)}, x: 27, z: 0, rotY: 0, charge: 100, fuel: 100 }, 'mountain'); snowLies = sl; snowWorn = sw; currentSeason = cs;
    return JSON.stringify({ ok: p.ok, mode: p.mode, why: p.why, label: p.dest.label, to: p.route && p.route[p.route.length - 1], walk: p.walkTo || null, land: p.landing || null }); })()`));
  it('it lies on the north slopes, in no building and off the runway field and the quarry', () => {
    const m = JSON.parse(run(`JSON.stringify([TRIP_PLACES.mountain.z < SITE.terrain.northFoot, siteNaturalHeight(TRIP_PLACES.mountain.x, TRIP_PLACES.mountain.z) > 5, tripIndoors(TRIP_PLACES.mountain.x, TRIP_PLACES.mountain.z), onRunwayField(TRIP_PLACES.mountain.x, TRIP_PLACES.mountain.z, 2), siteInBox(SITE.quarry, TRIP_PLACES.mountain.x, TRIP_PLACES.mountain.z, 4)])`));
    assert.deepEqual(m, [true, true, false, false, false]);
  });
  it('wheels stop on the road where it ends nearest, and he walks up from there', () => {
    for (const name of ['A mountain bike', 'Stand-up electric scooter', 'A pickup truck', 'A dump truck']) {
      const p = plan(name, false);
      assert.ok(p.ok, name + ': ' + p.why);
      assert.equal(run(`onKeloRoad(${p.to.x}, ${p.to.z}, 0)`), true, name);
      assert.deepEqual(p.walk, JSON.parse(run('JSON.stringify({ x: SITE.overlook.x, z: SITE.overlook.z })')), name);
    }
  });
  it('in snow the bike stays home, and a truck with chains is only said to go to the foot of it', () => {
    assert.equal(plan('A mountain bike', true).ok, false);
    assert.equal(plan('A pickup truck', true).ok, false);
    const p = plan('A pickup truck', true, "state.toolInventory = [...(state.toolInventory || []), 'A set of tire chains'];");
    assert.ok(p.ok, p.why); assert.equal(p.walk, null); assert.equal(p.label, 'to the foot of the mountain');
  });
  it('the snowmobile goes up the slope itself; the excavator is not offered the trip; the helicopter lands there', () => {
    const s = plan('A snowmobile', true), up = JSON.parse(run('JSON.stringify(SITE.overlook)'));
    assert.ok(s.ok && s.mode === 'direct' && s.to.x === up.x && s.to.z === up.z, s.why);
    const beach = plan('A snowmobile', 'false', "currentSeason = () => 'Winter'; snowLies = p => p.z < -6 && !snowOffHomeMap(p);");
    assert.ok(beach.ok && beach.mode === 'direct', 'a few steps from the snow: ' + beach.why);
    assert.notEqual(plan('A snowmobile', false).label, 'up the mountain', 'no snow, and it is not called the mountain');
    assert.equal(plan('A KX308 excavator', false).ok, false);
    const h = plan('A helicopter', false, 'safeToFly = () => true;');
    assert.ok(h.ok && Math.hypot(h.land.x - up.x, h.land.z - up.z) < 14, h.why);
  });
  it('stopped on the way, the trip does not count as one', async () => {
    const r = await run(`(async () => { const dv = driveVehicle, ts = tripStop, rl = renderAllUI, calls = []; renderAllUI = () => {}; tripStop = async w => { calls.push(w); return false; };
      const v = { id: 'v', name: 'A snowmobile', x: 24, z: -5, rotY: 0 }; driveVehicle = async (q, to, label) => { calls.push(label); if (/up the/.test(label)) { q.x = 14; q.z = -10; return false; } return true; };
      const ok = await runDirectTrip({ vehicle: v, key: 'snowmobile', dest: { ...TRIP_PLACES.mountain }, route: [{ x: SITE.overlook.x, z: SITE.overlook.z }], onTheMountain: true });
      driveVehicle = dv; tripStop = ts; renderAllUI = rl; return JSON.stringify([ok, calls]); })()`);
    const [ok, calls] = JSON.parse(r);
    assert.equal(ok, false); assert.equal(calls.length, 3); assert.match(calls[2], /stuck on the way/);
  });
});
