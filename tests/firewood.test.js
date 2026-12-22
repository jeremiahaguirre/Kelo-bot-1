'use strict';
// A felled tree gives firewood matching its real wood volume (js/landscape.js treeWood), carried load by load.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const SRC = fs.readFileSync(path.join(__dirname, '..', 'js', 'landscape.js'), 'utf8');
const ctx = { Math };
vm.createContext(ctx);
vm.runInContext(SRC.match(/const FIREWOOD_LOAD_M3[^\n]*\n/)[0] + SRC.match(/function treeWood\(heightM\) \{[\s\S]*?\n    \}/)[0] + ';this.treeWood = treeWood; this.LOAD = FIREWOOD_LOAD_M3;', ctx);

const ctxT = { Math, WORLD_DAY_MS: 12 * 60 * 60 * 1000 };
vm.createContext(ctxT);
vm.runInContext(SRC.match(/const CHOP_FELL_REAL_MIN[^\n]*\n/)[0] + SRC.match(/function chopWorldMinuteMs\(\) \{[^\n]*\n/)[0] + SRC.match(/function chopWorkMs\(realMinutes\) \{[^\n]*\n/)[0] +
  ';this.ms = chopWorkMs; this.F = CHOP_FELL_REAL_MIN; this.S = CHOP_SPLIT_REAL_MIN_PER_LOAD;', ctxT);

describe('firewood from a felled tree', () => {
  it('the work takes a tenth of its real time on the world clock (a world minute is 30 real seconds)', () => {
    assert.equal(ctxT.ms(60), 6 * 30000, 'an hour of real hand work is 6 world minutes');
    assert.equal(ctxT.ms(ctxT.F), 2 * 30000, 'felling (20 real minutes) is 2 world minutes');
    assert.equal(ctxT.ms(ctxT.S), 2.5 * 30000, 'splitting a load (25 real minutes) is 2.5 world minutes');
    assert.equal(ctxT.ms(-5), 0);
    const chop = SRC.match(/async function chopTree[\s\S]*?\n    \}\n/)[0];
    assert.match(chop, /chopWorkFor\(chopWorkMs\(CHOP_FELL_REAL_MIN\), 'digging'/, 'he swings the axe for the whole felling time');
    assert.match(SRC, /await chopWorkFor\(chopWorkMs\(CHOP_SPLIT_REAL_MIN_PER_LOAD\), 'digging'[,)]/, 'and waits out each load\'s splitting time');
    assert.ok(!/setTimeout\(r, 700\)\);\n        \}\n        state\.microPose = 'normal';/.test(chop), 'no fixed 3.5 s chop any more');
  });

  it('an 8 m valley broadleaf (0.35 m across) gives about 0.58 m³ stacked: 6 loads', () => {
    const w = ctx.treeWood(8);
    assert.ok(Math.abs(w.dbhM - 0.35) < 1e-9);
    assert.ok(w.solidM3 > 0.35 && w.solidM3 < 0.45, `solid ${w.solidM3.toFixed(3)} m³`);
    assert.ok(w.stackedM3 > 0.5 && w.stackedM3 < 0.65, `stacked ${w.stackedM3.toFixed(3)} m³`);
    assert.equal(w.loads, 6);
  });
  it('wood grows with the tree (smaller trees by buildings give less), never less than one load', () => {
    assert.equal(ctx.treeWood(4).loads, 1);
    assert.ok(ctx.treeWood(6.4).loads < ctx.treeWood(8).loads);
    assert.ok(ctx.treeWood(9.8).loads > ctx.treeWood(8).loads);
    assert.ok(ctx.treeWood(9.8).loads <= 12, 'a 9.8 m tree is not a whole cord');
  });
  it('must not: no tree, no wood', () => {
    assert.equal(ctx.treeWood(0).loads, 0);
    assert.equal(ctx.treeWood(undefined).loads, 0);
  });
  // The woodpile job, run for real in a sandbox: he walks (a stub world moves him or not), splits, carries
  function pileWorld({ arrive = () => true, storehouse = { x: 10, z: -10 } } = {}) {
    const job = SRC.match(/const FIREWOOD_LOAD_NAME[\s\S]*?\n\/\/ A pile of split and unsplit wood/)[0].replace(/\n\/\/ A pile of split and unsplit wood$/, '');
    const box = {
      Math, Set, Promise, console,
      state: { botPos: { x: 0, z: 0 }, targetPos: { x: 0, z: 0 }, belongings: [], unstoredItems: [], firewoodPiles: [] },
      TOWN_LOCATIONS: storehouse ? { storehouse } : {},
      saves: 0, carriedNow: null, walks: [],
      savePersistentBrainState() { box.saves++; },
      renderAllUI() {}, renderFirewoodPiles() {},
      setCarriedObject(o) { box.carriedNow = o; },
      buildItemModel3D(name) { return { name }; },
      CHOP_SPLIT_REAL_MIN_PER_LOAD: 25, chopWorkMs: () => 0, chopWorkFor: async () => { box.splits = (box.splits || 0) + 1; },
      waitForArrival: async () => { const t = box.state.targetPos; box.walks.push({ x: t.x, z: t.z }); if (arrive(t, box.walks.length)) { box.state.botPos = { x: t.x, z: t.z }; } }
    };
    vm.createContext(box);
    vm.runInContext(job + ';this.work = workFirewoodPile; this.arrivedAt = arrivedAt;', box);
    return box;
  }
  it('every load is split, then carried to the Storehouse door one trip each, and counts only there', async () => {
    const w = pileWorld();
    const pile = { id: 'p', x: 30, z: 0, unsplit: 3, split: 0, carried: 0 };
    w.state.firewoodPiles.push(pile);
    const n = await w.work(pile);
    assert.equal(n, 3);
    assert.equal(w.splits, 3, 'split load by load, waiting out each one\'s work time');
    assert.deepEqual(w.state.unstoredItems, ['Split firewood', 'Split firewood', 'Split firewood']);
    assert.equal(w.walks.filter(p => p.x === 10 && p.z === -10).length, 3, 'one walk to the Storehouse per load');
    assert.equal(w.state.firewoodPiles.length, 0, 'the pile is gone when it is all in');
    assert.ok(w.saves >= 6, 'saved after every load split and every load carried');
  });
  it('must not: two workers on one pile split a load twice (one worker per pile; unsplit never below 0)', async () => {
    const w = pileWorld();
    const pile = { id: 'p', x: 30, z: 0, unsplit: 3, split: 0, carried: 0 };
    w.state.firewoodPiles.push(pile);
    const [a, b] = await Promise.all([w.work(pile), w.work(pile)]);
    assert.equal(a + b, 3, 'three loads in, however many callers');
    assert.equal(w.splits, 3, 'each load split exactly once');
    assert.ok(pile.unsplit >= 0 && pile.split >= 0);
    assert.equal(w.state.unstoredItems.length, 3);
    assert.equal(w.state.firewoodPiles.length, 0);
    const again = await w.work({ id: 'p', x: 30, z: 0, unsplit: 1, split: 0, carried: 0 });
    assert.equal(again, 1, 'the guard is released afterwards');
  });
  it('must not: a load is not counted when he never reaches the Storehouse (timeout or turned away)', async () => {
    const w = pileWorld({ arrive: t => !(t.x === 10 && t.z === -10) });
    const pile = { id: 'p', x: 30, z: 0, unsplit: 2, split: 0, carried: 0 };
    w.state.firewoodPiles.push(pile);
    assert.equal(await w.work(pile), 0);
    assert.equal(w.state.unstoredItems.length, 0);
    assert.equal(pile.split, 2, 'both loads still on the pile (saved), for later');
    assert.equal(w.state.firewoodPiles.length, 1);
    assert.equal(w.carriedNow, null, 'not left floating in his hands');
  });
  it('must not: with no Storehouse spot the wood stays split on the pile, never counted at the woodpile', async () => {
    const w = pileWorld({ storehouse: null });
    const pile = { id: 'p', x: 30, z: 0, unsplit: 2, split: 0, carried: 0 };
    w.state.firewoodPiles.push(pile);
    assert.equal(await w.work(pile), 0);
    assert.equal(w.state.unstoredItems.length, 0);
    assert.equal(pile.split, 2);
  });
  it('a reload mid-job keeps the wood: the pile is saved state, resumed when he is free; chopTree keeps nothing for itself', () => {
    const chop = SRC.match(/async function chopTree[\s\S]*?\n    \}\n/)[0];
    assert.ok(chop.indexOf('firewoodPiles().push(pile)') < chop.indexOf('workFirewoodPile(pile)'), 'the pile is saved before any splitting or carrying');
    assert.match(chop, /saveFirewoodPiles\(\);[\s\S]*await workFirewoodPile\(pile\)/);
    assert.ok(!/state\.unstoredItems\.push/.test(chop), 'chopTree itself adds nothing: only loads carried to the door');
    assert.match(SRC, /async function resumeFirewoodPiles\(\)[\s\S]*startJob\(pile\.x, pile\.z\)[\s\S]*workFirewoodPile\(pile\)/);
    assert.equal(ctx.LOAD, 0.1);
    // (a save only restores fields its state has: the piles must be one, and a reset empties them)
    const AGENT = fs.readFileSync(path.join(__dirname, '..', 'js', 'agent.js'), 'utf8');
    assert.match(AGENT, /\n  "firewoodPiles": \[\],/);
    assert.match(AGENT, /fresh\('firewoodPiles', \[\]\);/);
  });
  it('the stump is as wide as the felled trunk; older saves keep their stump', () => {
    const box = { Math, Number };
    vm.createContext(box);
    vm.runInContext(SRC.match(/function stumpRadii\(e\) \{[\s\S]*?\n    \}/)[0] + ';this.r = stumpRadii;', box);
    const [top, foot] = box.r({ stumpS: 4.2 });
    assert.ok(top > 0.33 && top < 0.36 && foot > 0.47 && foot < 0.5, `stump ${top.toFixed(2)}/${foot.toFixed(2)} for a 4.2x tree (trunk 0.34, flare 0.48)`);
    assert.deepEqual([...box.r({})], [0.2, 0.26]);
  });
  it('it falls away from him and from buildings, never toward him', () => {
    const box = { Math, state: { botPos: { x: -1.2, z: 0 } }, natureBuildingFootprints: () => [{ x: 8, z: 0, w: 6, d: 30 }] };
    vm.createContext(box);
    vm.runInContext(SRC.match(/function fellDirection\(tree, lengthU\) \{[\s\S]*?\n    \}/)[0] + ';this.f = fellDirection;', box);
    const a = box.f({ x: 0, z: 0 }, 13);
    const dx = Math.cos(a), dz = Math.sin(a);
    assert.ok(dx < 0.75, 'not into the building to the east');
    assert.ok(dx * -1.2 <= 0.001 || dx >= 0, 'not toward him (west)');
    assert.ok(Math.abs(dz) > 0.6, `sideways, clear of both (${dx.toFixed(2)}, ${dz.toFixed(2)})`);
  });
});
