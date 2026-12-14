'use strict';

// runA4 (2026-12-14): with his woodshop and his 3D printer both learned and stocked, he never once chose the
// printer or the Haas. pickWorkshopActivity ranks the ready machines by wsMachineInventoryScore, which added 6
// points per supply he owned: a machine that uses six kinds of supply (the table saw: glue, sandpaper, finish,
// push sticks, ear defenders, glasses) beat a fully stocked printer that uses one (filament) every time. Among
// machines that are all fully stocked, what they use must not decide it: the least practised comes first.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

describe('workshop: his own choice of machine', () => {
  it('fully stocked machines score alike however many kinds of supply they use; the less practised one scores higher', () => {
    const { run } = loadBundle();
    const r = JSON.parse(run(`(() => {
      supplyOwned = () => true;
      let level = {};
      machineLevel = k => level[k] || 0;
      const fdm = WORKSHOP_MACHINES.fdm, many = Object.values(WORKSHOP_MACHINES).filter(d => d.plan && !d.noSolo).sort((a, b) => jobNeeds(b).length - jobNeeds(a).length)[0];
      const same = [wsMachineInventoryScore(fdm), wsMachineInventoryScore(many)];
      level[many.key] = 3;
      const practised = [wsMachineInventoryScore(fdm), wsMachineInventoryScore(many)];
      return JSON.stringify({ needs: [jobNeeds(fdm).length, jobNeeds(many).length, many.key], same, practised });
    })()`));
    assert.ok(r.needs[1] > r.needs[0], `the other machine uses more kinds of supply (${r.needs})`);
    assert.equal(r.same[0], r.same[1], `both fully stocked and unpractised: the same score (${r.same})`);
    assert.ok(r.practised[0] > r.practised[1], 'the less practised machine comes first');
  });

  it('among equally good ready machines he does not always take the same one', () => {
    const { run } = loadBundle();
    const r = JSON.parse(run(`(() => {
      supplyOwned = () => true; machineLevel = () => 0; machineKnown = () => true;
      state.workshop = state.workshop || {};
      const w = workshopState(); w.queue = []; w.log = [];
      garageServiceDue = () => null;
      const seen = {};
      for (let i = 0; i < 400; i++) { const p = pickWorkshopActivity(); if (p) seen[p.key] = (seen[p.key] || 0) + 1; }
      return JSON.stringify({ kinds: Object.keys(seen).length, fdm: seen.fdm || 0, haas: seen.haasvs1 || 0 });
    })()`));
    assert.ok(r.kinds > 3, `several machines chosen (${r.kinds})`);
    assert.ok(r.fdm > 0 && r.haas > 0, `the printer (${r.fdm}) and the Haas (${r.haas}) are chosen too`);
  });
});
