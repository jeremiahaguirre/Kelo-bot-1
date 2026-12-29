'use strict';
// BUG-689: "Eating Heritage Tomatoes" with nothing to be seen in his hands. Every card that names work with a thing says on a list what he holds.
const { describe, it } = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const { loadBundle } = require('./bundle-sandbox'), { cards, list } = require('../scripts/hands-cards.cjs');
const js = f => fs.readFileSync(path.join(__dirname, '../js', f), 'utf8');
const glb = f => { const b = fs.readFileSync(path.join(__dirname, '../assets/models', f)); return JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString()); };
describe('what he holds under his card', () => {
  it('every card that names such work is on the list (scripts/hands-cards.json)', () => {
    const L = list(), no = cards().filter(k => !L[k]);
    assert.deepEqual(no, [], 'say what he holds under it, and look: scripts/hands-cards.cjs');
    assert.deepEqual(Object.keys(L).filter(k => L[k].startsWith('EMPTY')), [], 'and none with empty hands');
  });
  it('what grows in his garden is there as a real piece, whole and after every bite, at its real size', () => {
    const { run } = loadBundle(), F = JSON.parse(run('JSON.stringify(BITE_FOODS)')), plots = JSON.parse(run('JSON.stringify(state.gardenPlots.map(p => p.name))'));
    for (const p of plots) {
      assert.ok(F[p], p); const J = glb(F[p].file), names = J.nodes.map(n => n.name);
      for (let i = 0; i < F[p].states; i++) assert.ok(names.includes('bite' + i), p + ' bite' + i);
      assert.ok(F[p].metres > 0.06 && F[p].metres < 0.3, p + ' ' + F[p].metres);
      assert.ok(F[p].states * F[p].s <= 60, p + ': a minute at the most for one');
    }
  });
  it('eaten on his feet it is in one fist, whatever its size', () => {
    const { run } = loadBundle(); for (const a of ['eatStand', 'eatLong', 'eatPalm']) assert.equal(run(`KELO_ACTS.${a}.fist`), 1, a);
    assert.match(js('animations.js'), /keloClip\.cur\.A\.fist\) u\.inFist = true/);
  });
  it('a job that asks for a shovel does not get the snow shovel', () => {
    const { run } = loadBundle();
    assert.equal(run(`(state.toolInventory = ['A snow shovel'], jobToolName(/shovel|spade/i))`), null);
    assert.equal(run(`(state.toolInventory = ['A snow shovel', 'A sturdy shovel'], jobToolName(/shovel|spade/i))`), 'A sturdy shovel');
    assert.equal(run(`(state.toolInventory = ['A snow shovel'], jobToolName(/\\bsnow ?shovel\\b/i))`), 'A snow shovel');
  });
});
describe('his mind and his cards (BUG-690)', () => {
  it('no place he goes to look round, think or paint lies on a road', () => {
    const { run } = loadBundle();
    const bad = run(`(() => { const out = [], ask = (n, p) => { const r = p && keloRoadAt(p.x, p.z, 0.5); if (r && r.kind !== 'path' && !r.walkOnly) out.push(n + ' on ' + r.name); };
      GOAL_SPOTS.forEach(s => ask(s.place, s)); readyThinkAt().forEach(s => ask('thinking', s)); READY_DEEDS.filter(d => d.spot && !d.visit).forEach(d => { ask(d.key, d.spot()); (d.stops ? d.stops() : []).forEach(s => ask(d.key, s)); });
      for (const k in PAINT_SUBJECTS) (PAINT_SUBJECTS[k].spots || [PAINT_SUBJECTS[k].spot]).forEach(s => ask('painting ' + k, s)); return out.join('; '); })()`);
    assert.equal(bad, '');
  });
  it('before a door he does not stand and think: he goes to a quiet spot', () => {
    const { run } = loadBundle();
    const r = JSON.parse(run(`(state.botPos = { x: TOWN_LOCATIONS.cyber.x, z: TOWN_LOCATIONS.cyber.z }, state.targetPos = { ...state.botPos }, JSON.stringify(readyThinkSpot()))`));
    assert.ok(r); assert.equal(run(`standsInTheWay(${r.x}, ${r.z})`), false);
    assert.equal(run(`(state.botPos = { x: ${r.x}, z: ${r.z} }, state.targetPos = { ...state.botPos }, readyThinkSpot())`), null);
  });
  it('without a shovel he writes for one once, and it is no card over what he does', async () => {
    const { run } = loadBundle();
    const r = JSON.parse(await run(`(async () => { renderAllUI = () => {}; state.toolInventory = []; state.toys = []; state.belongings = []; state.requestsToUser = []; state.mailbox = []; state.knowsDigging = true; state.isBusy = state.isBuilding = state.isPracticing = false;
      state.moodTitle = 'Going to Alpine Gold Vein Ridge'; const c0 = diggingChance(), s = chooseDigSpot(), a = await digAt(s.x, s.z), t1 = state.moodTitle, n1 = state.requestsToUser.length, b = await digAt(s.x, s.z);
      return JSON.stringify({ c0, a, b, t1, n1, n2: state.requestsToUser.length, c1: diggingChance() }); })()`));
    assert.equal(r.a, 'needs-dig'); assert.equal(r.t1, 'Going to Alpine Gold Vein Ridge'); assert.equal(r.n1, 1); assert.equal(r.n2, 1); assert.ok(r.c0 > 0); assert.equal(r.c1, 0);
  });
});
it('the promenade by the cafe and NetNode lies over the lake (BUG-691)', () => {
  const { run } = loadBundle(); assert.ok(run(`Math.min(...[-24, -20, -18, -16, -12, -8].flatMap(x => [6, 6.5, 7, 7.3].map(z => getAnalyticalGroundHeight(x, z))))`) > run('SITE.lake.waterY') + 0.05);
});
