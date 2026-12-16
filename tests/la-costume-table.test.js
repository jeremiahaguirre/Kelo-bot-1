'use strict';
// Studio Costume & Make-up (js/lastudio.js): every costume piece the roles wear (not the make-up) is on the costume
// table at its own place, apart, within the table; he takes them off it and puts them on himself (laCostumeOn), never
// handed the whole costume at once, and lays them back after the shoot (laCostumeReturn).
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path');
const { createGameContext, loadScript, runInCtx } = require('./harness');

const src = fs.readFileSync(path.join(__dirname, '..', 'js/lastudio.js'), 'utf8');

function pieces() {
  const pre = ['LA_BUILDERS', 'LA_ACTIVITIES'];
  for (let i = 0; i < 40; i++) {
    const ctx = createGameContext([]);
    runInCtx(ctx, `var LA_U = 1.6, state = {}; function laOnReady() {} var deepStub = () => new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : k === 'push' ? () => 0 : deepStub(), apply: () => deepStub(), construct: () => deepStub() });` + pre.map(n => `var ${n} = /^LA_[A-Z_]+$/.test('${n}') ? [] : deepStub();`).join(''));
    try { loadScript(ctx, 'js/lastudio.js'); }
    catch (e) { const m = /^(\w+) is not defined/.exec(e.message); if (!m) throw e; pre.push(m[1]); continue; }
    return JSON.parse(runInCtx(ctx, `laWearableMesh = undefined; JSON.stringify({ T: LA_COSTUME_TABLE, P: laCostumePieces(null).map(p => ({ key: p.key, x: p.x, y: p.y, z: p.z })), want: [...new Set(LA_ROLES.flatMap(r => (r.costumes || []).flatMap(c => (c.wear || []).filter(w => LA_COSTUME_WORN.includes(w.kind)).map(laCostumeKey))))] })`));
  }
  throw new Error('could not load');
}

describe('the studio costume shelves', () => {
  const { T, P, want } = pieces();
  it('every costume piece the roles wear has its place on the shelves', () => {
    assert.ok(want.length >= 20, `${want.length} pieces`);
    assert.deepEqual(P.map(p => p.key).sort(), want.slice().sort());
  });
  it('they lie on the shelves, apart, in his reach', () => {
    P.forEach(p => { assert.ok(Math.abs(p.x - T.x) < 0.01 && T.levels.includes(p.y) && p.z <= T.z0 - 0.3 && p.z >= T.z1 + 0.3, `${p.key} on a shelf`); assert.ok(p.y <= 1.3 * 1.6 + 1e-9, 'in his reach'); });
    for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) assert.ok(Math.hypot(P[i].y - P[j].y, P[i].z - P[j].z) > 0.6, `${P[i].key} / ${P[j].key} apart`);
  });
  it('he puts each piece on himself and gives it back; the costume never just appears on him', () => {
    const mk = src.slice(src.indexOf('async function laMakeup'), src.indexOf('// Record a wrapped shoot'));
    assert.ok(/laCostumeOn\(W, costume\.wear\)/.test(mk), 'taken off the table and put on');
    assert.ok(!/laSetStageCostume\(costume\.wear\)/.test(mk), 'not the whole costume at once');
    assert.ok(/await laCostumeReturn\(W2\)/.test(src), 'given back after the shoot');
    const on = src.slice(src.indexOf('async function laCostumeOn'), src.indexOf('async function laCostumeReturn'));
    assert.ok(/from: p\.holder/.test(on) && /to: laCostumeHeadPoint\(p\)/.test(on), 'from the table to his head through his hands');
  });
});
