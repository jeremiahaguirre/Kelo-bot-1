'use strict';

// (ii) 2026-12-14: a machine can stand in the north building (building: 'north', js/workshopnorth.js).
// It is not on the Workshop's floors (its obstacles, models, visitor tour), and a job with stops in both
// buildings is cut into runs, one building each, each stop keeping its place in the whole job (origIdx,
// which the unattended cycles go by).
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

describe('machines in the north building', () => {
  it('the SLS printer is in the north building, not on the Workshop floor 1, at its real size', () => {
    const { run } = loadBundle();
    const r = JSON.parse(run(`JSON.stringify({
      def: { building: WORKSHOP_MACHINES.sls.building, floor: WORKSHOP_MACHINES.sls.floor, size: WORKSHOP_MACHINES.sls.size },
      onWorkshop1: workshopMachinesOn(1).some(d => d.key === 'sls'),
      onNorth1: northMachinesOn(1).map(d => d.key),
      furnaceOnWorkshop1: workshopMachinesOn(1).some(d => d.key === 'furnace')
    })`));
    assert.equal(r.def.building, 'north');
    assert.equal(r.def.floor, 4, 'moved up to floor 4 (the GM-2-5AX has its floor-1 spot)');
    // EOS Formiga P 110: 1.32 x 1.067 x 2.204 m at 1.6 units to the metre
    assert.deepEqual(r.def.size, { w: 2.11, h: 3.53, d: 1.71 });
    assert.equal(r.onWorkshop1, false);
    assert.ok(!r.onNorth1.includes('sls') && r.onNorth1.includes('taurus'), 'floor 1 holds the GM-2-5AX, not the SLS');
    assert.equal(r.furnaceOnWorkshop1, true, 'machines not moved yet stay on the Workshop floor');
  });

  it("a job across both buildings is cut into runs, keeping each stop's place in the job", () => {
    const { run } = loadBundle();
    const r = JSON.parse(run(`(() => {
      const plan = WORKSHOP_MACHINES.sls.plan({});
      const segs = wsStopSegments(plan.stops);
      const mixed = wsStopSegments([{ key: 'binder' }, { key: 'furnace' }, { key: 'waterjet' }]);
      const workshopOnly = wsStopSegments([{ key: 'furnace' }, { key: 'waterjet' }]);
      return JSON.stringify({
        segs: segs.map(s => ({ b: s.building, stops: s.stops.map(st => st.key + '#' + st.origIdx) })),
        mixed: mixed.map(s => ({ b: s.building, stops: s.stops.map(st => st.key + '#' + st.origIdx) })),
        workshopOnly: workshopOnly.map(s => s.building)
      });
    })()`));
    // (the SLS job's printer, depowder station and bead blaster are all on the north building's floor 4: one run)
    assert.deepEqual(r.segs, [{ b: 'north', stops: ['sls#0', 'depowder#1', 'beadblast#2'] }]);
    assert.deepEqual(r.mixed, [
      { b: 'north', stops: ['binder#0'] },
      { b: null, stops: ['furnace#1', 'waterjet#2'] }
    ]);
    assert.deepEqual(r.workshopOnly, [null], 'a job all in the Workshop is one run there (goIntoWorkshop as before)');
  });

  it("a collection keeps the cycle's place (origIdx given) when cut into runs", () => {
    const { run } = loadBundle();
    const r = JSON.parse(run(`JSON.stringify(wsStopSegments([{ key: 'sls', origIdx: 0 }, { key: 'furnace', origIdx: 1 }]).map(s => s.stops.map(st => st.origIdx)))`));
    assert.deepEqual(r, [[0], [1]]);
  });
});
