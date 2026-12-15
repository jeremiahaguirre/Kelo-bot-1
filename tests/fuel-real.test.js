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

// Old saves: the R22 used to ask for "A drum of jet fuel"; it runs on 100LL avgas now
describe('fuel-real: jet-fuel drums in old saves become avgas, litre for litre', () => {
  function oldSave(extra) {
    const c = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/vehicles.js', 'js/knowhow.js', 'js/itemuse.js']);
    runInCtx(c, `state.speechBubble = ''; state.mailbox = []; function showToast() {} function renderAllUI() {}
      state.belongings = [{ name: 'A drum of jet fuel', category: 'fuel' }];
      state.toolInventory = []; state.toys = [];
      state.mailbox = [{ name: 'A drum of jet fuel' }];
      state.requestsToUser = [{ requestedGear: 'A drum of jet fuel', fulfilled: false }, { requestedGear: 'A drum of jet fuel', fulfilled: true }];
      state.storeCopies = [{ id: 's1', name: 'A drum of jet fuel', slot: 3, out: false }];
      state.supplies = { 'a drum of jet fuel': { cur: 40, per: 100 } };
      ${extra || ''}`);
    return c;
  }
  it('renames what he owns, the mailbox, the shelf record and the open request; keeps the 40 % left in the drum', () => {
    const c = oldSave();
    const before = run(c, `return { can: fuelCanFor('avgas') };`);
    const r = run(c, `const n = fuelMigrateJetFuel(); return { n, again: fuelMigrateJetFuel(), b: state.belongings.map(x => x.name), mail: state.mailbox.map(x => x.name),
      req: state.requestsToUser.map(x => x.requestedGear), shelf: state.storeCopies.map(x => [x.name, x.slot]), sup: state.supplies, can: fuelCanFor('avgas'),
      fuel: fuelTypeOf(state.belongings[0].name), heli: fuelNeededBy({ name: 'Robinson R22 helicopter' }) };`);
    assert.equal(before.can, null, 'before: the old drum cannot fill the R22');
    assert.ok(r.n > 0); assert.equal(r.again, 0, 'runs once');
    assert.deepEqual(r.b, ['A drum of 100LL avgas']);
    assert.deepEqual(r.mail, ['A drum of 100LL avgas']);
    assert.deepEqual(r.req, ['A drum of 100LL avgas', 'A drum of jet fuel'], 'only the open request changes; history stays');
    assert.deepEqual(r.shelf, [['A drum of 100LL avgas', 3]], 'same shelf slot');
    assert.deepEqual(r.sup, { 'a drum of 100ll avgas': { cur: 40, per: 100 } }, 'litre for litre');
    assert.equal(r.can, 'A drum of 100LL avgas', 'and it fills the R22 now');
    assert.equal(r.fuel, 'avgas'); assert.equal(r.heli, 'avgas');
  });
  it('a part-used avgas drum and a part-used jet-fuel drum are poured together: total litres kept', () => {
    // 60 + 70 = 130 % of a drum: one full drum and one at 30
    let c = oldSave(`state.belongings.push({ name: 'A drum of 100LL avgas', category: 'fuel' }); state.supplies['a drum of 100ll avgas'] = { cur: 60, per: 100 }; state.supplies['a drum of jet fuel'].cur = 70;`);
    let r = run(c, `fuelMigrateJetFuel(); return { sup: state.supplies['a drum of 100ll avgas'], copies: copiesOwned('A drum of 100LL avgas'), jet: state.supplies['a drum of jet fuel'] || null };`);
    assert.deepEqual(r, { sup: { cur: 30, per: 100 }, copies: 2, jet: null });
    // 60 + 30 = 90 %: one drum at 90, the emptied one gone
    c = oldSave(`state.belongings.push({ name: 'A drum of 100LL avgas', category: 'fuel' }); state.supplies['a drum of 100ll avgas'] = { cur: 60, per: 100 }; state.supplies['a drum of jet fuel'].cur = 30;`);
    r = run(c, `fuelMigrateJetFuel(); return { sup: state.supplies['a drum of 100ll avgas'], copies: copiesOwned('A drum of 100LL avgas') };`);
    assert.deepEqual(r, { sup: { cur: 90, per: 100 }, copies: 1 });
  });
});
