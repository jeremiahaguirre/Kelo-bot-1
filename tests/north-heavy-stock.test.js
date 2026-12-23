'use strict';

// Heavy stock for a machine upstairs in the north building goes up by the forklift and the 20 t lift before the
// job starts (js/machines.js wsHeavySupply, wsHeavyForJob, wsLiftHeavySupplies, runMachineJob; js/forklift.js
// forkliftSupplyDelivery). Light things stay in his hands; a failed delivery makes the job wait, and the stock
// is not counted upstairs until it has been taken there.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

describe('north building: heavy stock goes up by the forklift', () => {
  const { ctx, run } = loadBundle();
  ctx.setTimeout = setTimeout;
  run(`state.belongings.push({ name: 'A 4x8 sheet of Baltic birch plywood', category: 'item' }, { name: 'A 60 degree V-bit', category: 'item' });
    if (typeof invalidateOwnedCache === 'function') invalidateOwnedCache();`);

  it('sheet, plate, blanks, castings and powder bags are heavy; bits, filament, lens blanks and safety kit are not', () => {
    const r = JSON.parse(run(`JSON.stringify(['plywood', 'mdf', 'steelPlate', 'pa12', 'tiPowder', 'bigCasting', 'filament', 'vbit', 'opticalLens', 'respirator', 'safetyGlasses'].map(k => [k, wsHeavySupply(k)]))`));
    assert.deepEqual(r.filter(([, h]) => h).map(([k]) => k), ['plywood', 'mdf', 'steelPlate', 'pa12', 'tiPowder', 'bigCasting']);
  });

  it('a floor-4 router job needs its plywood taken up; a downstairs machine and stock already upstairs need nothing', () => {
    const r = JSON.parse(run(`(() => {
      const job = { make: 'a plywood sign' };
      const a = wsHeavyForJob(WORKSHOP_MACHINES.avid4896, job).map(h => h.name);
      const b = wsHeavyForJob(WORKSHOP_MACHINES.haasvs1, {}).length;
      wsUpstairs()['a 4x8 sheet of baltic birch plywood'] = 1;
      // (counted as upstairs but on no pallet and no bed: it has to come up, BUG-137)
      const lost = wsHeavyForJob(WORKSHOP_MACHINES.avid4896, job).length;
      const pd = wsHeavyPD('avid4896'), w = northBuildingToWorld(pd.x, pd.z), S = workshopState(), was = S.pallets;
      S.pallets = [{ what: 'plywood sheet stock', x: w.x, z: w.z, floor: pd.floor }];
      const c = wsHeavyForJob(WORKSHOP_MACHINES.avid4896, job).length;
      S.pallets = was;
      delete wsUpstairs()['a 4x8 sheet of baltic birch plywood'];
      return JSON.stringify({ a, b, lost, c });
    })()`));
    assert.deepEqual(r, { a: ['A 4x8 sheet of Baltic birch plywood'], b: 0, lost: 1, c: 0 });
  });

  it('the plywood is set down on the pallet and driven to R4; the bit stays in his hands; a failed run waits', async () => {
    await run(`(async () => {
      const calls = [];
      const keep = forkliftSupplyDelivery;
      const sheet = 'A 4x8 sheet of Baltic birch plywood', bit = 'A 60 degree V-bit';
      forkliftSupplyDelivery = async (pd, what, setDown) => { calls.push({ pd, what, keptBefore: keptInWorkshop(sheet) }); setDown(); return false; };
      const fail = await wsLiftHeavySupplies('avid4896', WORKSHOP_MACHINES.avid4896, { make: 'a plywood sign' }, [sheet, bit]);
      const afterFail = { up: wsUpstairs()[sheet.toLowerCase()] || 0, kept: keptInWorkshop(sheet) };
      forkliftSupplyDelivery = async (pd, what, setDown) => { calls.push({ pd, what, keptBefore: keptInWorkshop(sheet), setDown: !!setDown }); const q = wsHeavyPD('avid4896'), w = northBuildingToWorld(q.x, q.z); (workshopState().pallets = workshopState().pallets || []).unshift({ what, x: w.x, z: w.z, floor: q.floor }); return true; };   // (the real run leaves its pallet in the record: js/forklift.js, the 'lower' leg)
      const ok = await wsLiftHeavySupplies('avid4896', WORKSHOP_MACHINES.avid4896, { make: 'a plywood sign' }, [bit]);
      const afterOk = { up: wsUpstairs()[sheet.toLowerCase()] || 0 };
      const again = wsHeavyForJob(WORKSHOP_MACHINES.avid4896, { make: 'a plywood sign' }).length;
      forkliftSupplyDelivery = keep;
      globalThis.__heavy = JSON.stringify({ calls, fail, afterFail, ok, afterOk, again });
    })()`);
    const r = JSON.parse(ctx.__heavy);
    assert.deepEqual(r.calls.map(c => c.pd), ['R4', 'R4'], 'both tries go to the PRO4896\'s P/D');
    assert.equal(r.calls[0].what, 'plywood sheet stock');
    assert.equal(r.calls[0].keptBefore, 0, 'not in the Workshop until he sets it on the pallet');
    assert.deepEqual([r.fail.ok, r.fail.light], [false, ['A 60 degree V-bit']]);
    assert.deepEqual(r.afterFail, { up: 0, kept: 1 }, 'a failed run: the sheet waits in the hangar, not upstairs');
    assert.equal(r.calls[1].keptBefore, 1, 'the second try takes the sheet already in the hangar (nothing new fetched)');
    assert.equal(r.calls[1].setDown, false, 'and does not load it again');
    assert.deepEqual([r.ok.ok, r.ok.light, r.afterOk.up, r.again], [true, ['A 60 degree V-bit'], 1, 0]);
  });

  it('the job waits for the delivery: runMachineJob says so and does not start the visit', () => {
    const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'js', 'machines.js'), 'utf8');
    const i = src.indexOf('const lift = await wsLiftHeavySupplies(key, supDef, job, sup.fetched);');
    assert.ok(i > 0 && i < src.indexOf('await goIntoWorkshop({ vehicle: job.vehicle', i), 'the delivery comes before the visit');
    assert.match(src.slice(i, i + 600), /if \(!lift\.ok\) \{[\s\S]*return 'waiting';/);
  });

  // Coordinator (2026-12-15): the GM-2-5AX (key 'taurus', north building floor 1) gets its casting by the forklift
  // to its P/D A1, never in his hands: a ~0.8 t bronze casting is no hand-carry.
  it('the GM-2-5AX on floor 1: its casting goes on the pallet and the forklift takes it to P/D A1', async () => {
    await run(`(async () => {
      state.belongings.push({ name: 'A large bronze propeller casting', category: 'item' });
      if (typeof invalidateOwnedCache === 'function') invalidateOwnedCache();
      const calls = [], downs = [];
      const keepF = forkliftSupplyDelivery, keepS = wsSetDownSupplies;
      forkliftSupplyDelivery = async (pd, what, setDown) => { calls.push({ pd, what }); if (setDown) setDown(); return true; };
      wsSetDownSupplies = names => { downs.push(...names); const k = workshopState().kept; names.forEach(n => { k[n.toLowerCase()] = (Number(k[n.toLowerCase()]) || 0) + 1; }); };
      const job = { make: 'a ship propeller' }, def = WORKSHOP_MACHINES.taurus;
      const need = wsHeavyForJob(def, job).map(h => h.name);
      const r = await wsLiftHeavySupplies('taurus', def, job, ['A large bronze propeller casting', 'A face mill']);
      forkliftSupplyDelivery = keepF; wsSetDownSupplies = keepS;
      globalThis.__gm = JSON.stringify({ need, calls, downs, ok: r.ok, light: r.light });
    })()`);
    const r = JSON.parse(ctx.__gm);
    assert.deepEqual(r.need, ['A large bronze propeller casting'], 'the casting is heavy stock for it');
    assert.deepEqual(r.calls, [{ pd: 'A1', what: 'big casting for the gantry mill' }], 'by the forklift to P/D A1');
    assert.deepEqual(r.downs, ['A large bronze propeller casting'], 'set down on the pallet, out of his hands');
    assert.deepEqual({ ok: r.ok, light: r.light }, { ok: true, light: ['A face mill'] }, 'the face mill stays in his hands');
  });
});
