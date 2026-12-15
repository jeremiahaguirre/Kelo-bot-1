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
      const c = wsHeavyForJob(WORKSHOP_MACHINES.avid4896, job).length;
      delete wsUpstairs()['a 4x8 sheet of baltic birch plywood'];
      return JSON.stringify({ a, b, c });
    })()`));
    assert.deepEqual(r, { a: ['A 4x8 sheet of Baltic birch plywood'], b: 0, c: 0 });
  });

  it('the plywood is set down on the pallet and driven to R5; the bit stays in his hands; a failed run waits', async () => {
    await run(`(async () => {
      const calls = [];
      const keep = forkliftSupplyDelivery;
      const sheet = 'A 4x8 sheet of Baltic birch plywood', bit = 'A 60 degree V-bit';
      forkliftSupplyDelivery = async (pd, what, setDown) => { calls.push({ pd, what, keptBefore: keptInWorkshop(sheet) }); setDown(); return false; };
      const fail = await wsLiftHeavySupplies('avid4896', WORKSHOP_MACHINES.avid4896, { make: 'a plywood sign' }, [sheet, bit]);
      const afterFail = { up: wsUpstairs()[sheet.toLowerCase()] || 0, kept: keptInWorkshop(sheet) };
      forkliftSupplyDelivery = async (pd, what, setDown) => { calls.push({ pd, what, keptBefore: keptInWorkshop(sheet), setDown: !!setDown }); return true; };
      const ok = await wsLiftHeavySupplies('avid4896', WORKSHOP_MACHINES.avid4896, { make: 'a plywood sign' }, [bit]);
      const afterOk = { up: wsUpstairs()[sheet.toLowerCase()] || 0 };
      const again = wsHeavyForJob(WORKSHOP_MACHINES.avid4896, { make: 'a plywood sign' }).length;
      forkliftSupplyDelivery = keep;
      globalThis.__heavy = JSON.stringify({ calls, fail, afterFail, ok, afterOk, again });
    })()`);
    const r = JSON.parse(ctx.__heavy);
    assert.deepEqual(r.calls.map(c => c.pd), ['R5', 'R5'], 'both tries go to the PRO4896\'s P/D');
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
    const i = src.indexOf('const lift = await wsLiftHeavySupplies(key, def, job, sup.fetched);');
    assert.ok(i > 0 && i < src.indexOf('await goIntoWorkshop({ vehicle: job.vehicle', i), 'the delivery comes before the visit');
    assert.match(src.slice(i, i + 600), /if \(!lift\.ok\) \{[\s\S]*return 'waiting';/);
  });
});
