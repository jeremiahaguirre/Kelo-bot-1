'use strict';
// The hay shed (assets/models/farm/hayshed.glb, js/farmhay.js): real size, every bale held up, clear of the building and within his reach, his places clear
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const src = fs.readFileSync(path.join(__dirname, '../js/farmhay.js'), 'utf8'), cut = (a, b) => src.slice(src.indexOf(a), src.indexOf(b)), R = 0.55 / 1.6, UP = 0.25 / 1.6;
const { S, slots, rows, probes } = new Function(cut('const FARM_HAY =', 'const farmHay =') + 'const farmHay = { n: 0 };' + cut('const farmHaySlots =', 'function farmHaySolids') + cut('function farmHayProbes', 'async function farmHayProbe(') + 'return { S: FARM_HAY, slots: farmHaySlots, rows: farmHayRows, probes: n => { farmHay.n = n; return farmHayProbes(); } };')();
const F = fs.readFileSync(path.join(__dirname, '../assets/models/farm/hayshed.glb')), J = JSON.parse(F.slice(20, 20 + F.readUInt32LE(12)).toString()), fixed = J.scenes[0].extras.solids;
const box = re => { const b = [[99, 99, 99], [-99, -99, -99]]; for (const o of J.nodes) { if (!re.test(o.name) || !o.children) continue; for (const k of o.children) { const c = J.nodes[k]; if (c.mesh === undefined) continue; const s = c.scale || [1, 1, 1], t = c.translation || [0, 0, 0]; for (const p of J.meshes[c.mesh].primitives) { const a = J.accessors[p.attributes.POSITION], q = a.normalized ? 32767 : 1; for (let i = 0; i < 3; i++) { b[0][i] = Math.min(b[0][i], a.min[i] / q * s[i] + t[i]); b[1][i] = Math.max(b[1][i], a.max[i] / q * s[i] + t[i]); } } } } return b; };
const solids = n => [...fixed, ...S.solid, ...rows(n).map((k, r) => [S.x0 - 0.75 + k * 0.75, S.z0 + r * S.step, k * 0.75, S.bale.w / 2 + 0.02])], gap = (x, z, n) => Math.min(...solids(n).map(([a, b, w, d]) => Math.hypot(Math.max(0, Math.abs(x - a) - w), Math.max(0, Math.abs(z - b) - d))));
test('16 by 8 m on its poles, trusses 5.2 m up, a bale 1.5 m across and 1.2 m wide', () => {
  const p = box(/^frame__pole/), t = box(/^frame__truss/), b = box(/^tool__round$/); assert.ok(Math.abs(p[1][0] - p[0][0] - 16) < 0.15 && Math.abs(p[1][2] - p[0][2] - 8) < 0.15, JSON.stringify(p)); assert.ok(t[0][1] - UP > 5.15 && t[0][1] - UP < 5.4, String(t[0][1]));
  assert.ok(Math.abs(b[1][0] - b[0][0] - 1.5) < 0.05 && Math.abs(b[1][2] - b[0][2] - 1.2) < 0.06, JSON.stringify(b));
});
test('every bale lies on the ground or on two that are there before it, none in another, all under the trusses and off the poles', () => {
  slots.forEach(([x, y, z, r, c, l], i) => { if (l) { const under = slots.slice(0, i).filter(q => q[3] === r && q[5] === l - 1 && Math.abs(Math.abs(q[0] - x) - 0.75) < 0.01); assert.equal(under.length, 2, 'bale ' + i); } else assert.ok(Math.abs(y - S.bale.r) < 1e-6); assert.ok(y + S.bale.r < 5.1); assert.ok(Math.abs(z) + S.bale.w / 2 < 3.86); });
  for (let i = 0; i < slots.length; i++) for (let j = 0; j < i; j++) if (slots[i][3] === slots[j][3]) assert.ok(Math.hypot(slots[i][0] - slots[j][0], slots[i][1] - slots[j][1]) > 1.485, i + ' ' + j);
  assert.ok(slots.length >= 54, String(slots.length)); assert.ok(S.x0 + (S.cols - 1) * 1.5 + S.bale.r < S.open[0] - 0.62);
});
test('where he stands is clear, however many bales there are', () => {
  for (let n = 0; n <= slots.length; n++) { const at = { probe: S.probe.at, fork: S.fork.at, work: S.fork.work, board: S.board.at }; probes(n).forEach(([x, z], i) => { at['bale' + i] = [x, z + S.probe.stand]; }); assert.deepEqual(Object.entries(at).filter(([, q]) => gap(...q, n) < R - 0.005).map(([k, q]) => `${n} ${k} ${gap(...q, n).toFixed(3)}`), []); }
});
test('he moves no bale by hand: 450 kg', () => { assert.ok(S.bale.kg > 25); assert.ok(!/setCarriedObject|farmHayPiece\('round'\)/.test(src)); });
test('the roof throws a shadow: of its two thin sheets the under side does, whose back is to the sun, and the small things and the upper sheet do not', () => {
  const m = src.match(/\/\^\(frame__\(foot\|pad\)[^/]*\//); assert.ok(m, 'the list of what throws none'); const none = new RegExp(m[0].slice(1, -1));
  assert.ok(!none.test('roof__under') && !none.test('walls__gablein') && none.test('roof__steel') && none.test('walls__gable'));
  for (const n of ['packshed', 'milkhouse']) assert.match(fs.readFileSync(path.join(__dirname, `../tools/blender/farm/${n}.py`), 'utf8'), /^\s*for x in \(-\(W - \.07\), \(W - \.07\)\): .*'fit__shade'/m, n + ': no shade in its gables');
});
test('the heap he forks: every forkful of it lies on the floor or on another, and one is a loose mound, wider than high', () => {
  const src = fs.readFileSync(path.join(__dirname, '../js/farmhay.js'), 'utf8'), from = src.indexOf('const FARM_HAY_LUMPS'), L = new Function(src.slice(from, src.indexOf('};', from) + 2) + 'return FARM_HAY_LUMPS;')();
  const b = box(/^tool__heap/), R = b[1][0], H = b[1][1]; assert.ok(b[0][1] > -0.03 && b[0][1] < 0.005 && R > 0.3 && R < 0.6 && H > 0.15 && H < 0.4, JSON.stringify(b));
  for (const name in L) L[name].forEach(([x, z, y, w], i) => { if (y > 0) assert.ok(L[name].slice(0, i).some(([a, b, c, v]) => c < y && Math.hypot(a - x, b - z) < 0.3 && c + 0.2 * v >= y), `${name} ${i} hangs in the air`); });
});
