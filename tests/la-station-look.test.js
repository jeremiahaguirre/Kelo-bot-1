'use strict';
// LA Station after the owner's drawing: the game's numbers are the models' (tools/blender/la-station/plan.json), the models have
// the drawing's sizes, and every way on foot meets the platforms, the stairs and the hall
const { it, describe } = require('node:test'); const assert = require('node:assert/strict'); const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..'), rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const plan = JSON.parse(rd('tools/blender/la-station/plan.json')), src = rd('js/lastation.js');
const H = vm.runInNewContext('(' + src.match(/const LA_HALL = (\{[\s\S]*?\n\});/)[1] + ')');
const glb = n => { const b = fs.readFileSync(path.join(ROOT, `assets/models/la-station/${n}.glb`)), j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString()); const box = {};
  j.meshes.forEach(m => m.primitives.forEach(p => { const a = j.accessors[p.attributes.POSITION], k = m.name; const q = box[k] = box[k] || { lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9] }; for (let i = 0; i < 3; i++) { q.lo[i] = Math.min(q.lo[i], a.min[i] * 1.6); q.hi[i] = Math.max(q.hi[i], a.max[i] * 1.6); } })); return box; };
const near = (a, b, d, m) => assert.ok(Math.abs(a - b) <= d, `${m}: ${a} and not ${b}`);
describe('LA Station', () => {
  it('the game and the models share their numbers', () => {
    const L = plan.line, same = (a, b, at) => { for (const k of Object.keys(a)) { const p = b[k]; if (p === undefined) continue; if (typeof a[k] === 'object') same(a[k], p, at + k + '.'); else assert.equal(a[k], p, at + k); } };
    same(H, plan, ''); same(H, L, 'line.');
    const m = rd('js/lamap.js'); assert.equal(+m.match(/LA_RAIL_Y = ([\d.]+)/)[1], L.rail); assert.equal(+m.match(/LA_RAIL_FALL = \{ z: [\d.]+, k: ([\d.]+)/)[1], L.fall);
  });
  it('the hall: low in the north, 13.6 m at its peak, the letters 1.6 m high and one behind the other', () => {
    const b = glb('hall'), top = Math.max(...Object.values(b).map(q => q.hi[1])); near(top / 1.6, 13.6, 0.2, 'peak (m)');
    const l = b.letters__st_letters; near((l.hi[1] - l.lo[1]) / 1.6, 1.625, 0.06, 'letters (m)'); assert.ok(l.lo[2] < -13 && l.hi[2] > 5);
    assert.ok(b.trellis__st_steel.hi[0] > 40 && b.trellis__st_steel.hi[2] > 35, 'the overhang'); near(b.columns__st_steel.lo[1], 0, 0.05, 'the columns stand on the ground');
  });
  it('the line: platforms level with the train floor, 2.7 m clear under the girders, the stairs 32 even risers', () => {
    const b = glb('line'); near(b.platform__st_platform.hi[1], 9, 0.01, 'platform'); assert.ok(b.girders__st_girder.lo[1] <= 0.01, 'the front stair post stands on the ground'); near(b.piers__st_concrete.lo[1], 0, 0.01, 'piers');
    const under = plan.line.rail - 0.5 - 2.35; assert.ok(under / 1.6 >= 2.7, `clear under the girders ${under / 1.6} m`);
    const r = (9 - H.ground) / H.risers / 1.6; assert.ok(r > 0.15 && r < 0.18, `riser ${r}`); near(H.tread / 1.6, 0.28, 1e-9, 'tread');
    const c = { LA_HALL: H, LA_PLATFORM_Y: 9 }; vm.runInNewContext(src.match(/function laStationStairPoints[\s\S]*?\n    \}/)[0] + ';this.f = laStationStairPoints;', c);
    const p = c.f(0, 0, 1); assert.equal(p.length, 33); near(p[0].y, 9, 1e-9, 'top'); near(p[p.length - 1].y, 0.15, 1e-9, 'foot');
    for (let i = 1; i < p.length; i++) assert.ok(p[i - 1].y - p[i].y < 0.30 && p[i - 1].y >= p[i].y - 1e-9, `step ${i}`);
  });
});
