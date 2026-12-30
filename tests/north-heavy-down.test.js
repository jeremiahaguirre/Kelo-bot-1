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

  // (round 11: the GM-2-5AX's A1 run to parking bay 1 never planned live: forkliftNorthDownPlan handed the
  // floor-1 planner a const declared a line later, so it threw before a single pose was tried)
  it('a floor-1 P/D (A1) is planned by flNorthDownFloor1 with the world obstacles, without throwing', async () => {
    const r = JSON.parse(await run(`(async () => {
      wsGroup = wsGroup || { position: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 }, userData: {} };
      const keep = flNorthDownFloor1, v = { id: 'fl-test', name: 'An electric forklift' };
      vehicleMeshes[v.id] = { position: { x: WORKSHOP_SITE.x - 2.7, y: 0, z: WORKSHOP_SITE.z - 10.75 }, rotation: { y: Math.PI } };
      let got = null, err = null;
      flNorthDownFloor1 = async (site, veh, pd, what, c) => { got = { pd: pd.key, floor: pd.floor || 1, world1: Boolean(c.world1 && typeof c.world1.near === 'function'), base: Array.isArray(c.base) }; return { fail: 'stub' }; };
      try { await forkliftNorthDownPlan(null, v, 'A1', 'machined part'); } catch (e) { err = String(e); }
      flNorthDownFloor1 = keep; delete vehicleMeshes[v.id];
      return JSON.stringify({ got, err });
    })()`));
    assert.equal(r.err, null);
    assert.deepEqual(r.got, { pd: 'A1', floor: 1, world1: true, base: true });
  });

  it('a floor-4 router job on plywood makes a heavy part; a downstairs machine does not', () => {
    const r = JSON.parse(run(`JSON.stringify({ up: wsHeavyMade(WORKSHOP_MACHINES.avid4896, { make: 'a plywood sign' }), down: wsHeavyMade(WORKSHOP_MACHINES.haasvs1, {}), pd: (wsHeavyPD('avid4896') || {}).key })`));
    assert.deepEqual(r, { up: true, down: false, pd: 'R4' });
  });

  it('the part goes down from R4; one that could not go waits there and goes with the next', async () => {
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
    assert.deepEqual(r.calls, [{ pd: 'R4', what: 'Avid-routed plywood sign' }, { pd: 'R4', what: '2 finished parts' }]);
    assert.deepEqual([r.a, r.waitA, r.b, r.waitB, r.c], [false, ['R4'], true, 0, null]);
    assert.match(r.sayA, /waits on the pallet at P\/D R4 upstairs/);
  });

  it('runMachineJob puts the part on the pallet at the last stop and sends it down after the job', () => {
    const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'js', 'machines.js'), 'utf8');
    const i = src.indexOf('stops = placeTakeAlong(wsPalletAtEnd(stops, heavyPD, plan.product), plan.product, Boolean(heavyPD)');
    assert.ok(i > 0 && i < src.indexOf('await goIntoWorkshop({ vehicle: job.vehicle', i), 'onto the pallet during the visit');
    const j = src.indexOf('if (ok && heavyPD) await wsBringHeavyDown(key, def, job, wsMadeSince(t0, plan.product));');
    const made = src.indexOf('if (ok && plan.finish) {');
    assert.ok(made > 0 && j > made, 'down after the part is made');
    // (collected: the "it went wrong, do it again" way only when it went wrong, not for every heavy part)
    assert.match(src, /if \(ok\) wsFinishAs\(plan, rec\.product\);\s*else \{ if \(plan\.failed\) plan\.failed\(\);[^\n]*wsQueueAgain\(rec\)/);
  });

  it('a print he carries down to the Workshop bench himself is not fetched again by the forklift; one that stays upstairs is', () => {
    const { run } = loadBundle();
    const r = JSON.parse(run(`JSON.stringify(['mjf', 'dmls', 'binder', 'ebm', 'sls', 'avid4896', 'altmill', 'edm', 'taurus'].map(k => [k, wsHeavyMade(WORKSHOP_MACHINES[k], {}), wsStopBuilding(WORKSHOP_MACHINES[k].plan({}).stops.slice(-1)[0])]))`));
    // (sls: made of heavy powder upstairs, but a nylon part is light: in his hands, js/additive.js heavyMade)
    r.forEach(([k2, heavy, last]) => assert.equal(heavy, last === 'north' && k2 !== 'sls', `${k2}: ends ${last || 'in the Workshop'}`));
    assert.ok(r.some(q => q[1]) && r.some(q => !q[1]));
  });
});
