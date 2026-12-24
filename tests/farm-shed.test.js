'use strict';
// The machine shed, its workshop corner and mills (assets/models/farm/shed.glb, shed_in.glb, workshop.glb, mill.glb; js/farmsheds.js): real size, the machines' doorways free, he fits in and to his work
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const src = fs.readFileSync(path.join(__dirname, '../js/farmsheds.js'), 'utf8'), S = new Function(src.slice(src.indexOf('const FARM_SHED ='), src.indexOf('const farmShed =')) + 'return FARM_SHED;')(), R = 0.55 / 1.6;
const read = n => { const f = fs.readFileSync(path.join(__dirname, '../assets/models/farm/' + n + '.glb')); return JSON.parse(f.slice(20, 20 + f.readUInt32LE(12)).toString()); }, J = Object.fromEntries(['shed', 'shed_in', 'workshop', 'mill'].map(n => [n, read(n)]));
const box = (n, re) => { const b = [[99, 99, 99], [-99, -99, -99]], q = J[n]; for (const o of q.nodes) { if (!re.test(o.name) || !o.children) continue; for (const k of o.children) { const c = q.nodes[k]; if (c.mesh === undefined) continue; const s = (c.scale || [1])[0], t = c.translation || [0, 0, 0]; for (const p of q.meshes[c.mesh].primitives) { const a = q.accessors[p.attributes.POSITION], d = a.normalized ? 32767 : 1; for (let i = 0; i < 3; i++) { b[0][i] = Math.min(b[0][i], a.min[i] / d * s + t[i]); b[1][i] = Math.max(b[1][i], a.max[i] / d * s + t[i]); } } } } return b; };
const solids = [...['shed', 'shed_in', 'workshop'].flatMap(n => J[n].scenes[0].extras.solids), ...Object.values(S.mills).flat(), ...S.doors.map(d => [d, S.hd - 0.1, S.half, 0.12])], gap = (x, z) => Math.min(...solids.map(([a, b, w, d]) => Math.hypot(Math.max(0, Math.abs(x - a) - w), Math.max(0, Math.abs(z - b) - d)))), up = S.floor / 1.6;
test('30 by 16 m, 6 m at the eaves, two doors 6 by 5 m', () => {
  const w = box('shed', /^walls__c_(back|front|east|west)/), d = box('shed', /^door__w\d/); assert.ok(Math.abs(w[1][0] - w[0][0] - 30) < 0.15 && Math.abs(w[1][2] - w[0][2] - 16) < 0.15, JSON.stringify(w)); assert.ok(Math.abs(w[1][1] - up - 6) < 0.05); assert.ok(d[1][1] - up > 4.95 && d[1][0] - d[0][0] > 5.95, JSON.stringify(d));
});
test('no post stands in a doorway, and nothing in the bays behind them', () => {
  for (const c of S.doors) for (const [x, z, hw, hd] of J.shed.scenes[0].extras.solids.concat(J.shed_in.scenes[0].extras.solids, J.workshop.scenes[0].extras.solids, S.mills.flour, S.mills.roller)) assert.ok(Math.abs(x - c) - hw > S.half - 0.06 || z + hd < -5.2, `${x} ${z} ${hw} ${hd}`);
});
test('where he stands and goes is clear of what stands there', () => {
  const at = { ...Object.fromEntries(S.ways.map((q, i) => ['way ' + i, q])), flour: S.flour.stand, grinder: S.grind.at, gun: S.gun.at, broom: S.broom.at, ...Object.fromEntries(S.sweep.map((q, i) => ['sweep ' + i, q])), door: [2.1, 7.95] };
  assert.deepEqual(Object.entries(at).filter(([, q]) => gap(...q) < R - 0.005).map(([k, q]) => k + ' ' + gap(...q).toFixed(3)), []);
});
test('everything rests on the floor or hangs from something', () => {
  for (const [n, re] of [['workshop', /^fit__(bench|grinder|chest|compressor|drillpress|welder|weldtable|shelves|waste|jack)$/], ['shed_in', /^fit__(oil_a|tyres|rack|bags)$/], ['mill', /^stock__(flour|roller)$/]]) for (const o of J[n].nodes.filter(q => re.test(q.name))) { const b = box(n, new RegExp('^' + o.name + '$')); assert.ok(Math.abs(b[0][1] - up) < 0.013, o.name + ' ' + (b[0][1] - up)); }
  const l = box('shed_in', /^fit__lamps$/); assert.ok(l[1][1] - up > 6, 'lamps on wires up to the purlins ' + l[1][1]);
});
