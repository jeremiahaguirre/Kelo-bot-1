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
    assert.match(chop, /chopWorkFor\(chopWorkMs\(CHOP_SPLIT_REAL_MIN_PER_LOAD\), 'digging'\)/, 'and splits for each load\'s time');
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
  it('every load is carried (one trip each, no teleport), and old "Firewood logs" stay one load', () => {
    const carry = SRC.match(/async function carryFirewood\(tree, loads\) \{[\s\S]*?\n    \}/)[0];
    assert.match(carry, /for \(let i = 0; i < loads; i\+\+\)/);
    assert.match(carry, /state\.targetPos = \{ x: S\.x, z: S\.z \}; await waitForArrival/, 'walks to the Storehouse with each load');
    assert.match(carry, /setCarriedObject\(buildItemModel3D\('Firewood logs'/, 'in his hands while he walks');
    assert.ok(carry.indexOf("state.unstoredItems.push('Firewood logs')") > carry.indexOf('await waitForArrival'), 'the load reaches the door before it counts');
    assert.equal(ctx.LOAD, 0.1);
    const chop = SRC.match(/async function chopTree[\s\S]*?\n    \}\n/)[0];
    assert.ok(!/state\.unstoredItems\.push/.test(chop), 'chopTree itself adds nothing: only the carried loads');
  });
});
