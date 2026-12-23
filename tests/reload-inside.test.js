'use strict';
// The game saved while he works inside the Workshop, the north building or the garage hall, and loaded again: he starts at
// the door he came in by, not in the walls (his next walk outdoors put him out through them, 3 m in one frame; seen live).
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

describe('a reload while he is inside', () => {
  const { run } = loadBundle(), get = code => JSON.parse(run(`JSON.stringify((() => { ${code} })() ?? null)`));
  it('saves him at the door of the building he works in', () => {
    const at = get(`Object.assign(indoorTrip, { active: true, door: null, site: { group: new THREE.Group(), outside: { x: 1, z: 7 } } });
      indoorTrip.site.group.position.set(20, 0, -30); state.riding = null; return indoorTripSaveSpot();`);
    assert.deepEqual(at, { x: 21, z: -23 });
  });
  it('keeps the old rule: the Storehouse door, nothing when he is outdoors, on the forklift where he is', () => {
    assert.deepEqual(get('indoorTrip.door = { x: 3, z: 4 }; return indoorTripSaveSpot();'), { x: 3, z: 4 });
    assert.equal(get('indoorTrip.door = null; state.riding = "forklift"; const r = indoorTripSaveSpot(); state.riding = null; return r;'), null);
    assert.equal(get('indoorTrip.active = false; indoorTrip.site = null; return indoorTripSaveSpot();'), null);
  });
  it('an older save from inside the shop, the wing or the hangar loads at the staff door, outside', () => {
    for (const [dx, dz, area] of [['0', '0', 'shop'], ['(wsWingBounds().x0 + wsWingBounds().x1) / 2', '(wsWingBounds().z0 + wsWingBounds().z1) / 2', 'wing'], ['(wsHangarLocal().x0 + wsHangarLocal().x1) / 2', '(wsHangarLocal().z0 + wsHangarLocal().z1) / 2', 'hangar']]) {
      const r = get(`state.riding = null; state.botPos = { x: WORKSHOP_SITE.x + ${dx}, z: WORKSHOP_SITE.z + ${dz} }; state.targetPos = { ...state.botPos };
        const was = workshopAreaAt(state.botPos.x, state.botPos.z), done = workshopAfterLoad();
        return { was, done, now: workshopAreaAt(state.botPos.x, state.botPos.z), still: state.targetPos.x === state.botPos.x && state.targetPos.z === state.botPos.z };`);
      assert.deepEqual(r, { was: area, done: true, now: null, still: true });
    }
  });
  it('and one from the north building or the garage hall at that building\'s door', () => {
    for (const [B, door] of [['NORTH_BUILDING', 'NORTH_BUILDING.doors.south.x'], ['GARAGE_HALL', 'GARAGE_HALL_BAYS[3].x']]) {
      const r = get(`state.riding = null; state.botPos = { x: ${B}.x + 2, z: ${B}.z - 3 }; const done = workshopAfterLoad();
        return { done, dx: state.botPos.x - ${B}.x - ${door}, out: state.botPos.z - ${B}.z - ${B}.d / 2 };`);
      assert.ok(r.done && Math.abs(r.dx) < 1e-6 && Math.abs(r.out - 1.6) < 1e-6, JSON.stringify(r));
    }
  });
  it('something parked at the door: he starts beside it, on free ground, also when he was saved at the door', () => {
    for (const from of ['{ x: WORKSHOP_SITE.x, z: WORKSHOP_SITE.z }', '{ ...workshopDoorsOutside()[0].out }']) {
      const r = get(`const d = workshopDoorsOutside()[0].out, keep = worldObstacles, cars = state.vehicles; worldObstacles = [...keep, { x: d.x, z: d.z, r: 1.2 }];
        state.vehicles = [{ id: 'probe', x: d.x + 2, z: d.z + 0.5 }]; state.riding = null; state.botPos = ${from}; const done = workshopAfterLoad(), p = state.botPos;
        const r = { done, free: workshopDoorSpotFree(p), inside: workshopAreaAt(p.x, p.z), far: Math.hypot(p.x - d.x, p.z - d.z) }; worldObstacles = keep; state.vehicles = cars; return r;`);
      assert.ok(r.done && r.free && r.inside === null && r.far < 6, JSON.stringify(r));
    }
  });
  it('leaves him alone outdoors and in a vehicle', () => {
    assert.deepEqual(get(`state.botPos = { x: 0, z: 8 }; const a = workshopAfterLoad(); state.botPos = { x: WORKSHOP_SITE.x, z: WORKSHOP_SITE.z }; state.riding = 'forklift';
      const b = workshopAfterLoad(), x = state.botPos.x === WORKSHOP_SITE.x; state.riding = null; return [a, b, x];`), [false, false, true]);
  });
});
