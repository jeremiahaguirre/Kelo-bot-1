'use strict';
// js/needs.js eatSomething: in his garden he picked nothing and bit nothing, he stood with a whole basket in his arms for minutes.
// Now he stands at the food's own bed, takes one at a time off it and eats it smaller.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');
describe('a meal in the garden', () => {
  it('each food has its bed, and he stands beside it, his face to it', () => {
    const { run } = loadBundle();
    const r = JSON.parse(run(`JSON.stringify(state.gardenPlots.map((p, i) => ({ name: p.name, bite: Boolean(GARDEN_BITES[p.name]), b: gardenBedOf(p.name), bed: PC_BEDS[i] })))`));
    assert.equal(r.length, 4);
    for (const p of r) {
      assert.ok(p.bite, p.name);
      const dz = p.bed.z - p.b.stand.z;
      assert.equal(p.b.stand.x, p.bed.x); assert.ok(Math.abs(Math.abs(dz) - 1.2) < 1e-9);
      assert.ok(Math.cos(p.b.yaw) * dz > 0, p.name + ': he faces the bed');
    }
  });
  it('he picks one, eats it smaller bite by bite, and takes another', async () => {
    const { run } = loadBundle();
    const r = JSON.parse(await run(`(async () => { const log = []; let held = null;
      keloStay = async () => { log.push(held && [held.id, held.scale.x, state.proceduralMotion && state.proceduralMotion.clip]); return true; };
      gardenBite = () => ({ id: (gardenBite.n = (gardenBite.n || 0) + 1), scale: { x: 1, setScalar(v) { this.x = v; } } });
      setCarriedObject = o => { held = o; };
      const ok = await eatFromTheBed('Carrots', { at: {} }, 72000);
      return JSON.stringify({ ok, log, held, pose: state.microPose }); })()`));
    assert.equal(r.ok, true); assert.equal(r.held, null); assert.equal(r.pose, 'normal');
    assert.deepEqual([...new Set(r.log.map(l => l[0]))], [1, 2]);
    const one = r.log.filter(l => l[0] === 1);
    assert.equal(one[0][2], null, 'picked first'); assert.equal(one[1][2], 'eatStand');
    for (let i = 2; i < one.length; i++) assert.ok(one[i][1] < one[i - 1][1], 'smaller');
  });
  it('in the cafe he orders the food, not what stood on the card', async () => {
    const { run } = loadBundle();
    const r = JSON.parse(await run(`(async () => { const out = []; state.gardenPlots.forEach(p => { p.growth = 0; }); storedFoodName = () => null; needsRetryAt.food = 0;
      state.isBusy = state.isBuilding = state.isPracticing = state.isSleeping = false; renderAllUI = () => {}; walkThere = async () => { out.push(mealWanted, state.moodTitle); return false; };
      await eatSomething('Hungry'); out.push(mealWanted); return JSON.stringify(out); })()`));
    assert.match(r[0], /croissant|soup|bagel|pie/); assert.match(r[1], /^Off to the cafe/); assert.equal(r[2], '');
  });
  it('a build is named with the right article', () => {
    const { run } = loadBundle();
    assert.equal(run(`aThing('okanagan island lighthouse') + ', ' + aThing('bridge')`), 'an okanagan island lighthouse, a bridge');
  });
});
it('in winter the frost takes what stands in his beds, and he does not go out to pick it', async () => {
  const { run } = loadBundle(); const r = JSON.parse(await run(`(async () => { renderAllUI = () => {}; const w0 = worldNow, p = state.gardenPlots[0], out = {}; p.growth = 90; p.care = { m: 0.6, n: 0.5, h: 1, t: pcStepFloor(Date.now()) - 24 * 6 * PC_STEP_MS };
    pcWeatherCache.clear(); worldNow = (...a) => ({ ...w0(...a), season: 'Winter' }); pcSyncAll(); out.left = p.growth;
    p.growth = 90; storedFoodName = () => null; walkThere = async (l) => { out.to = mealWanted; return false; }; state.isBusy = state.isBuilding = state.isPracticing = state.isSleeping = false; needsRetryAt.food = 0; await eatSomething('Hungry'); out.card = state.moodTitle;
    pcWeatherCache.clear(); worldNow = (...a) => ({ ...w0(...a), season: 'Summer' }); p.growth = 40; p.care.t = pcStepFloor(Date.now()) - 6 * PC_STEP_MS; pcSyncAll(); out.summer = p.growth; worldNow = w0; pcWeatherCache.clear(); return JSON.stringify(out); })()`));
  assert.equal(r.left, 5); assert.match(r.card, /cafe/); assert.ok(r.summer >= 40);
});
