'use strict';

// A heavy part made upstairs in the north building comes down by the forklift (js/machines.js wsHeavyMade,
// wsBringHeavyDown, runMachineJob; js/forklift.js forkliftNorthDownPlan, forkliftNorthPartDown): he puts it on
// the pallet at the machine's P/D, the forklift fetches it in the 20 t lift and sets it down in parking bay 1 in
// the hangar. A part that could not go waits at the P/D and goes with the next one. The forklift's lines say
// "is" for one thing and "are" for several (js/forklift.js flAre).
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

describe('north building: heavy finished parts come down by the forklift', () => {
  const { ctx, run } = loadBundle();
  ctx.setTimeout = setTimeout;

  it('the forklift says "is" for one load and "are" for several', () => {
    const r = JSON.parse(run(`JSON.stringify(['plywood sheet stock', 'heavy stock', 'glass batch', 'gearbox parts', 'machine parts', '2 finished parts', 'Avid-routed plywood sign'].map(flAre))`));
    assert.deepEqual(r, ['is', 'is', 'is', 'are', 'are', 'are', 'is']);
    const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'js', 'forklift.js'), 'utf8');
    assert.doesNotMatch(src, /\$\{what\} are /, 'no line says "<load> are" whatever the load');
  });

  it('a floor-4 router job on plywood makes a heavy part; a downstairs machine does not', () => {
    const r = JSON.parse(run(`JSON.stringify({ up: wsHeavyMade(WORKSHOP_MACHINES.avid4896, { make: 'a plywood sign' }), down: wsHeavyMade(WORKSHOP_MACHINES.haasvs1, {}), pd: (wsHeavyPD('avid4896') || {}).key })`));
    assert.deepEqual(r, { up: true, down: false, pd: 'R5' });
  });

  it('the part goes down from R5; one that could not go waits there and goes with the next', async () => {
    await run(`(async () => {
      const calls = [], keep = forkliftNorthPartDown;
      let answer = false;
      forkliftNorthPartDown = async (pd, what) => { calls.push({ pd, what }); return answer; };
      const def = WORKSHOP_MACHINES.avid4896, job = { make: 'a plywood sign' };
      const a = await wsBringHeavyDown('avid4896', def, job, 'An Avid-routed plywood sign');
      const waitA = workshopState().downWait.map(d => d.pd), sayA = state.speechBubble;
      answer = true;
      const b = await wsBringHeavyDown('avid4896', def, job, 'An Avid-routed plywood sign');
      const waitB = workshopState().downWait.length;
      const c = await wsBringHeavyDown('haasvs1', WORKSHOP_MACHINES.haasvs1, {}, 'A part');
      forkliftNorthPartDown = keep;
      globalThis.__down = JSON.stringify({ calls, a, waitA, sayA, b, waitB, c });
    })()`);
    const r = JSON.parse(ctx.__down);
    assert.deepEqual(r.calls, [{ pd: 'R5', what: 'Avid-routed plywood sign' }, { pd: 'R5', what: '2 finished parts' }]);
    assert.deepEqual([r.a, r.waitA, r.b, r.waitB, r.c], [false, ['R5'], true, 0, null]);
    assert.match(r.sayA, /waits on the pallet at P\/D R5 upstairs/);
  });

  it('runMachineJob puts the part on the pallet at the last stop and sends it down after the job', () => {
    const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'js', 'machines.js'), 'utf8');
    const i = src.indexOf('stops = wsPalletAtEnd(stops, heavyPD, plan.product);');
    assert.ok(i > 0 && i < src.indexOf('await goIntoWorkshop({ vehicle: job.vehicle', i), 'onto the pallet during the visit');
    const j = src.indexOf('if (ok && heavyPD) await wsBringHeavyDown(key, def, job, wsMadeSince(t0, plan.product));');
    assert.ok(j > src.indexOf('if (ok && plan.finish) plan.finish();'), 'down after the part is made');
  });
});
