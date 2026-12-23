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
  it('a build is named with the right article', () => {
    const { run } = loadBundle();
    assert.equal(run(`aThing('okanagan island lighthouse') + ', ' + aThing('bridge')`), 'an okanagan island lighthouse, a bridge');
  });
});
