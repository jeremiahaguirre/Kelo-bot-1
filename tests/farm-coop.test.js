'use strict';
// The chicken coop (assets/models/farm/coop.glb, js/farmcoop.js): its size, that he fits in and to his work, that nothing hangs in the air, that eggs lie in their nests
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const src = fs.readFileSync(path.join(__dirname, '../js/farmcoop.js'), 'utf8'), C = new Function(src.slice(src.indexOf('const FARM_COOP ='), src.indexOf('const farmCoop =')) + 'return FARM_COOP;')(), R = 0.55 / 1.6;
const f = fs.readFileSync(path.join(__dirname, '../assets/models/farm/coop.glb')), J = JSON.parse(f.slice(20, 20 + f.readUInt32LE(12)).toString()), solids = J.scenes[0].extras.solids;
const box = re => { const b = [[9, 9, 9], [-9, -9, -9]]; for (const n of J.nodes) { if (!re.test(n.name) || !n.children) continue; for (const k of n.children) { const q = J.nodes[k]; if (q.mesh === undefined) continue; const s = (q.scale || [1])[0], t = q.translation || [0, 0, 0]; for (const p of J.meshes[q.mesh].primitives) { const a = J.accessors[p.attributes.POSITION]; for (let i = 0; i < 3; i++) { b[0][i] = Math.min(b[0][i], a.min[i] / 32767 * s + t[i]); b[1][i] = Math.max(b[1][i], a.max[i] / 32767 * s + t[i]); } } } } return b; };
const gap = (x, z) => Math.min(...solids.map(([a, b, w, d]) => Math.hypot(Math.max(0, Math.abs(x - a) - w), Math.max(0, Math.abs(z - b) - d))));
test('real size: 6 by 4 m, over 2 m high inside, on the ground', () => {
  const w = box(/^walls__c_/), a = box(/^(frame|walls|roof)__/); assert.ok(Math.abs(w[1][0] - w[0][0] - 6) < 0.12 && Math.abs(w[1][2] - w[0][2] - 4) < 0.12, JSON.stringify(w)); assert.ok(Math.abs(a[0][1]) < 0.02, 'on the ground'); assert.ok(a[1][1] > 2.6 && a[1][1] < 3.1, 'its top ' + a[1][1]);
});
test('every place he stands in there is clear of what stands in it, and so is his way in', () => {
  const N = C.nest, bad = [], see = (n, x, z) => { const g = gap(x, z); if (g < R - 0.005) bad.push(`${n} ${g.toFixed(3)}`); };
  N.at.forEach(z => see('nests ' + z, N.stand, z)); C.board.at.forEach(x => see('board ' + x, x, C.board.stand)); see('feeder', C.feeder.stand, C.feeder.z); see('mid', C.mid.x, C.mid.z); see('sill', C.sill.x, C.sill.z); see('doorway', -1.5, 2);
  for (const [n, x, z] of [...N.at.map(z => ['nests', N.stand, z]), ...C.board.at.map(x => ['board', x, C.board.stand]), ['feeder', C.feeder.stand, C.feeder.z]]) for (let k = 0.1; k < 1; k += 0.1) see('way to ' + n, C.mid.x + (x - C.mid.x) * k, C.mid.z + (z - C.mid.z) * k);
  assert.deepEqual(bad, []);
});
test('eggs lie in the nests, the nests stand on legs, the feeder and drinker hang from the rafters', () => {
  const n = box(/^fit__nests$/), N = C.nest, up = 0.25 / 1.6; for (const y of N.y) assert.ok(y + up > n[0][1] && y + up < n[1][1]); for (let k = 0; k < 5; k++) { const z = N.z + (k + 0.5) * N.w; assert.ok(z > n[0][2] && z < n[1][2]); }
  assert.ok(Math.abs(n[0][1] - up) < 0.01, 'legs to the floor'); const c = box(/^fit__chains$/), r = box(/^roof__rafters$/); assert.ok(c[1][1] > r[0][1], 'chains up to the rafters'); assert.ok(c[0][1] < box(/^fit__feeder$/)[1][1] + 0.03, 'and down to the feeder');
});
