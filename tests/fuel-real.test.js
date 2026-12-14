'use strict';

// Real fuel per machine (js/knowhow.js FUEL_SPECS): tank sizes, litres an hour or per 100 km, the right fuel
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx } = require('./harness');

function ctx() {
  const c = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/vehicles.js', 'js/knowhow.js']);
  runInCtx(c, `state.speechBubble = ''; state.requestsToUser = []; state.mailbox = []; function showToast() {} function renderAllUI() {}`);
  return c;
}
const run = (c, code) => JSON.parse(runInCtx(c, `JSON.stringify((() => { ${code} })())`));

describe('fuel-real: per-machine litres', () => {
  it('the excavator tracks ~57 km on a 115 L tank (not 69 m): 170 u uses well under 1 %', () => {
    const r = run(ctx(), `const ex = { name: 'Excavator', fuel: 100 }; burnFuel(ex, 170); return { pct: ex.fuel, litres: fuelLitres(ex), tankKm: 100 / fuelPctPerUnit(ex) / 1600 };`);
    assert.ok(r.pct > 99.5, 'pct ' + r.pct);
    assert.ok(Math.abs(r.tankKm - 57.5) < 0.5, 'range ' + r.tankKm);
    assert.ok(r.litres > 114 && r.litres <= 115);
  });
  it('a dump truck burns by distance: 1,600 u (1 km) takes 0.35 L of 300 L', () => {
    const r = run(ctx(), `const t = { name: 'Dump truck', fuel: 100 }; burnFuel(t, 1600); return { litres: fuelLitres(t) };`);
    assert.ok(Math.abs(r.litres - (300 - 0.35)) < 0.05, 'litres ' + r.litres);
  });
  it('an old save keeps its fuel: 40 % of a dump truck is 120 L, nothing converted away', () => {
    const r = run(ctx(), `const t = { name: 'Dump truck', fuel: 40 }; return { pct: fuelLeft(t), litres: fuelLitres(t) };`);
    assert.deepEqual(r, { pct: 40, litres: 120 });
  });
  it('the R22 runs on avgas, not jet fuel or car gasoline; a drum of 100LL is avgas', () => {
    const r = run(ctx(), `return { heli: fuelNeededBy({ name: 'Robinson R22 helicopter' }), drum: fuelTypeOf('A drum of 100LL avgas'), gas: fuelTypeOf('A can of gasoline') };`);
    assert.deepEqual(r, { heli: 'avgas', drum: 'avgas', gas: 'gasoline' });
  });
  it('a machine with no spec (the balloon) keeps the old rate; the trip planner uses the real one', () => {
    const r = run(ctx(), `return { balloon: fuelPctPerUnit({ name: 'Hot-air balloon' }), truck: fuelPctPerUnit({ name: 'Dump truck' }) };`);
    assert.equal(r.balloon, 0.9);
    assert.ok(r.truck < 0.001);
  });
});
