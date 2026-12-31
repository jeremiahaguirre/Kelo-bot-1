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
    return JSON.parse(runInCtx(ctx, `laWearableMesh = undefined; const K = laMakeupKit(null); JSON.stringify({ T: LA_COSTUME_TABLE, P: laCostumePieces(null).map(p => ({ key: p.key, x: p.x, y: p.y, z: p.z })), want: [...new Set(LA_ROLES.flatMap(r => (r.costumes || []).flatMap(c => (c.wear || []).filter(w => LA_COSTUME_WORN.includes(w.kind)).map(laCostumeKey))))],
      C: LA_MAKEUP_COUNTER, SZ: LA_MAKEUP_SIZE, kinds: LA_MAKEUP_KINDS, worn: LA_COSTUME_WORN, allKinds: [...new Set(LA_ROLES.flatMap(r => (r.costumes || []).flatMap(c => (c.wear || []).map(w => w.kind))))],
      kit: { tools: Object.fromEntries(Object.entries(K.tools).map(([k, t]) => [k, { x: t.x, y: t.y, z: t.z }])), on: K.stars.concat(K.props).map(p => ({ key: p.key, kind: p.w.kind, x: p.x, y: p.y, z: p.z })) },
      wantMakeup: [...new Set(LA_ROLES.flatMap(r => (r.costumes || []).flatMap(c => (c.wear || []).filter(w => LA_MAKEUP_KINDS.includes(w.kind) && w.kind !== 'blush').map(laCostumeKey))))] })`));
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
    assert.ok(/laTake\(copy, p\.holder\.getWorldPosition/.test(on) && /p\.holder\.visible = false/.test(on) && /to: laCostumeHeadPoint\(p\)/.test(on), 'from the table to his head through his hands');
  });
});

// a model file's size (metres, x y z)
function glbSize(file) {
  const b = fs.readFileSync(path.join(__dirname, '..', 'assets/models/items', file)), len = b.readUInt32LE(12), j = JSON.parse(b.slice(20, 20 + len).toString());
  const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
  j.meshes.forEach(m => m.primitives.forEach(p => { const a = j.accessors[p.attributes.POSITION]; a.min.forEach((v, i) => { mn[i] = Math.min(mn[i], v); }); a.max.forEach((v, i) => { mx[i] = Math.max(mx[i], v); }); }));
  return { min: mn, size: mx.map((v, i) => v - mn[i]) };
}

describe('the make-up counter: he does his own make-up', () => {
  const { C, SZ, kinds, worn, allKinds, kit, wantMakeup } = pieces();
  it('every part of every costume is either a costume piece on the shelves or make-up on the counter', () => {
    allKinds.forEach(k => assert.ok(worn.includes(k) || kinds.includes(k), k));
    assert.deepEqual(kit.on.map(p => p.key).sort(), wantMakeup.slice().sort(), 'every star, badge and visor the roles wear is on the counter');
    ['brush', 'palette', 'sheet', 'wipes'].forEach(t => assert.ok(kit.tools[t], `the ${t}`));
  });
  it('the brush, palette, sticker sheet and wipes are real size (Blender models), the stand-ins the same size', () => {
    const files = { brush: 'makeup-brush.glb', palette: 'blush-palette.glb', sheet: 'star-sticker-sheet.glb', wipes: 'makeup-wipes.glb', wipe: 'makeup-wipe.glb' };
    const spec = { brush: [0.17, 0.03, 0.03], palette: [0.11, 0.013, 0.045], sheet: [0.105, 0.001, 0.074], wipes: [0.191, 0.038, 0.12], wipe: [0.1, 0.003, 0.1] };
    Object.entries(files).forEach(([k, f]) => { const g = glbSize(f);
      g.size.forEach((v, i) => assert.ok(Math.abs(v - spec[k][i]) < 0.004, `${f} ${['x', 'y', 'z'][i]} ${v.toFixed(3)} m`));
      assert.ok(Math.abs(g.min[1]) < 0.001, `${f} rests on its bottom`);
      SZ[k].forEach((v, i) => assert.ok(Math.abs(v - g.size[i]) < 0.004, `${k} stand-in size`)); });
  });
  it('they lie on the counter top, within it and apart, where he reaches from the two places he stands', () => {
    const things = Object.entries(kit.tools).map(([k, t]) => ({ k, ...t, w: SZ[k][0] * 1.6, d: SZ[k][2] * 1.6 })).concat(kit.on.map(p => ({ k: p.key, ...p, w: p.kind === 'visor' ? 0.38 : 0.06, d: 0.06 })));
    things.forEach(t => {
      assert.ok(t.y >= C.top - 1e-9 && t.y < C.top + 0.01, `${t.k} on the top`);
      assert.ok(t.x - t.w / 2 >= C.x0 && t.x + t.w / 2 <= C.x1 && t.z - t.d / 2 >= C.z0 && t.z + t.d / 2 <= C.z1, `${t.k} within the counter`);
      const stand = t.x > -4 ? C.right : C.left;
      assert.ok(Math.hypot(t.x - stand, t.z - C.standZ) < 1.3, `${t.k} in reach`);
    });
    const flat = things.filter(t => !kit.on.some(p => p.key === t.k && p.kind === 'star'));
    for (let i = 0; i < flat.length; i++) for (let j = i + 1; j < flat.length; j++) {
      const a = flat[i], b = flat[j];
      assert.ok(Math.abs(a.x - b.x) >= (a.w + b.w) / 2 - 1e-6 || Math.abs(a.z - b.z) >= (a.d + b.d) / 2 - 1e-6, `${a.k} / ${b.k} apart`);
    }
  });
  it('the make-up never just appears on him: each thing goes from the counter through his hands', () => {
    const mk = src.slice(src.indexOf('async function laMakeup(W, role)'), src.indexOf('// Record a wrapped shoot'));
    assert.ok(!/laSetStageCostume\(worn\.concat/.test(mk), 'not set on him at once');
    assert.ok(/await laMakeupOn\(W, makeupOnly, worn\)/.test(mk), 'he puts it on himself');
    const on = src.slice(src.indexOf('async function laMakeupOn'), src.indexOf('async function laMakeupOff'));
    assert.ok(/laMakeupTake\(B\.holder, null, laMakeupFist\('brush'\)\)/.test(on) && /brushDip/.test(on) && /brushCheeks/.test(on), 'the brush taken in his fist, dipped and brushed on');
    assert.ok(/B\.holder\.visible = true/.test(on), 'the brush put back');
    assert.ok(/laMakeupTake\(p\.holder\)/.test(on) && /laMakeupPut\(laMakeupHeadPoint\(p\.local\)/.test(on), 'stars, badges, visors from the counter onto him');
    const off = src.slice(src.indexOf('async function laMakeupOff'), src.indexOf('function laMakeupReset'));
    assert.ok(/laMakeupThing\('wipe'\)/.test(off) && /p\.holder\.visible = true/.test(off), 'wiped off; the rest laid back');
    assert.ok(/if \(made\) await laMakeupOff\(W\)/.test(src), 'taken off after the shoot');
  });
});
