'use strict';

// Worked crop fields and vegetable beds are bare soil: no grass tufts or meadow flowers there (js/realism.js
// grassBlockedAt, used by the grass ring and js/scatter.js). Sod, the orchard and trees keep grass; stubble does not (BUG-285: wild flowers stood in the harvested field).
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const { createGameContext, runInCtx } = require('./harness');

// The real code, cut from the files: the bare-soil block and grassBlockedAt (realism.js), farmStripLook and
// farmStripPartDone (farm.js), on top of the real farm data (farmdata.js)
function cut(file, from, to) {
  const s = fs.readFileSync(path.join(__dirname, '..', 'js', file), 'utf8');
  const a = s.indexOf(from), b = s.indexOf(to, a);
  assert.ok(a >= 0 && b > a, `${file}: ${from}`);
  return s.slice(a, b);
}
function ctx() {
  const c = createGameContext(['js/sitedata.js', 'js/farmdata.js']);
  runInCtx(c, 'var state = {}; var farmDayNow = () => 100; var grassState = { floors: [], near: [] }; var PC_BEDS = [{ x: -10.7, z: 1.6 }];');
  runInCtx(c, cut('farm.js', 'function farmStripLook(', '// The crop clumps') .replace(/\/\/ The crop clumps[\s\S]*$/, ''));
  runInCtx(c, cut('realism.js', '// --- Bare soil:', 'function updateGrassTufts('));
  runInCtx(c, `state.farm = farmDefaultState();
    const f = (id, x0, x1, soil) => { const q = farmNewField(id, id, { x0, x1, z0: 0, z1: 50 }); q.soil = soil; return q; };
    state.farm.fields = [f('seeded', 0, 50, 'seeded'), f('ploughed', 100, 150, 'ploughed'), f('sod', 200, 250, 'sod'), f('stubble', 300, 350, 'stubble')];
    state.farm.mixed = { plots: [Object.assign(f('plot', 400, 420, 'seeded'), { use: 'vegetable', crop: 'potato' })] };
    state.projects = [{ key: 'raisedbed', status: 'built', x: 30, z: -30 }];`);
  return c;
}

describe('bare soil under crops, grass elsewhere', () => {
  it('blocks grass inside worked fields and vegetable plots, both sites', () => {
    const c = ctx();
    assert.equal(runInCtx(c, 'grassBlockedAt(25, 25)'), true, 'seeded grain field');
    assert.equal(runInCtx(c, 'grassBlockedAt(125, 25)'), true, 'ploughed field');
    assert.equal(runInCtx(c, 'grassBlockedAt(410, 25)'), true, 'vegetable plot (mixed farm)');
  });
  it('leaves grass on sod and outside the fields, none in stubble (orchard soil stays sod)', () => {
    const c = ctx();
    assert.equal(runInCtx(c, 'grassBlockedAt(225, 25)'), false, 'sod');
    assert.equal(runInCtx(c, 'grassBlockedAt(325, 25)'), true, 'stubble');
    assert.equal(runInCtx(c, 'grassBlockedAt(75, 25)'), false, 'between fields');
    runInCtx(c, "state.farm.mixed.plots.push(Object.assign(farmNewField('orch', 'Orchard', { x0: 500, x1: 560, z0: 0, z1: 50 }), { use: 'orchard', soil: 'sod' }));");
    assert.equal(runInCtx(c, 'grassBlockedAt(530, 25)'), false, 'orchard under the trees');
  });
  it('turns bare strip by strip while ploughing a sod field', () => {
    const c = ctx();
    // plough under way on the sod field: 5 strips from the north edge (z1), the first two done
    runInCtx(c, "state.farm.fields[2].op = { key: 'plough', n: 5, done: [true, true, false, false, false], cur: 2, dir: 1, prog: 0 };");
    assert.equal(runInCtx(c, 'grassBlockedAt(225, 45)'), true, 'a ploughed strip');
    assert.equal(runInCtx(c, 'grassBlockedAt(225, 5)'), false, 'a strip not reached yet');
  });
  it('blocks grass on the kitchen garden beds and a raised bed he built', () => {
    const c = ctx();
    assert.equal(runInCtx(c, 'grassBlockedAt(-10.7, 1.6)'), true, 'garden bed');
    assert.equal(runInCtx(c, 'grassBlockedAt(30, -30)'), true, 'raised bed');
    assert.equal(runInCtx(c, 'grassBlockedAt(-14, 1.6)'), false, 'lawn beside the beds');
  });
  it('changes its signature when a field is worked, and not otherwise', () => {
    const c = ctx();
    const a = runInCtx(c, 'bareSoilSignature()'), b = runInCtx(c, 'bareSoilSignature()');
    assert.equal(a, b);
    runInCtx(c, "state.farm.fields[2].soil = 'ploughed';");
    assert.notEqual(runInCtx(c, 'bareSoilSignature()'), a);
  });
});
