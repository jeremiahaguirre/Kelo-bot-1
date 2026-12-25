'use strict';
// The machine shed, its workshop corner and mills (assets/models/farm/shed.glb, shed_in.glb, workshop.glb, mill.glb; js/farmsheds.js): real size, the machines' doorways free, he fits in and to his work
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const src = fs.readFileSync(path.join(__dirname, '../js/farmsheds.js'), 'utf8'), S = new Function(src.slice(src.indexOf('const FARM_SHED ='), src.indexOf('const farmShed =')) + 'return FARM_SHED;')(), R = 0.55 / 1.6;
const read = n => { const f = fs.readFileSync(path.join(__dirname, '../assets/models/farm/' + n + '.glb')); return JSON.parse(f.slice(20, 20 + f.readUInt32LE(12)).toString()); }, J = Object.fromEntries(['shed', 'shed_in', 'workshop', 'mill'].map(n => [n, read(n)]));
const box = (n, re) => { const b = [[99, 99, 99], [-99, -99, -99]], q = J[n]; for (const o of q.nodes) { if (!re.test(o.name) || !o.children) continue; for (const k of o.children) { const c = q.nodes[k]; if (c.mesh === undefined) continue; const s = (c.scale || [1])[0], t = c.translation || [0, 0, 0]; for (const p of q.meshes[c.mesh].primitives) { const a = q.accessors[p.attributes.POSITION], d = a.normalized ? 32767 : 1; for (let i = 0; i < 3; i++) { b[0][i] = Math.min(b[0][i], a.min[i] / d * s + t[i]); b[1][i] = Math.max(b[1][i], a.max[i] / d * s + t[i]); } } } } return b; };
const solids = [...['shed', 'shed_in', 'workshop'].flatMap(n => J[n].scenes[0].extras.solids), ...Object.values(S.mills).flat(), ...S.doors.map(d => [d, S.hd - 0.1, S.half, 0.12]), ...S.beside], gap = (x, z) => Math.min(...solids.map(([a, b, w, d]) => Math.hypot(Math.max(0, Math.abs(x - a) - w), Math.max(0, Math.abs(z - b) - d)))), up = S.floor / 1.6;
test('30 by 16 m, 6 m at the eaves, two doors 6 by 5 m', () => {
  const w = box('shed', /^walls__c_(back|front|east|west)/), d = box('shed', /^door__w\d/); assert.ok(Math.abs(w[1][0] - w[0][0] - 30) < 0.15 && Math.abs(w[1][2] - w[0][2] - 16) < 0.15, JSON.stringify(w)); assert.ok(Math.abs(w[1][1] - up - 6) < 0.05); assert.ok(d[1][1] - up > 4.95 && d[1][0] - d[0][0] > 5.95, JSON.stringify(d));
});
test('no post stands in a doorway, and nothing in the bays behind them', () => {
  for (const c of S.doors) for (const [x, z, hw, hd] of J.shed.scenes[0].extras.solids.concat(J.shed_in.scenes[0].extras.solids, J.workshop.scenes[0].extras.solids, S.mills.flour, S.mills.roller)) assert.ok(Math.abs(x - c) - hw > S.half - 0.06 || z + hd < -5.2, `${x} ${z} ${hw} ${hd}`);
});
test('where he stands and goes is clear of what stands there', () => {
  const at = { button: S.bay.at, roller: S.roller.stand, hopper: S.flour.up, flourbin: S.flour.bin.at, sacks: [S.flour.sacks.cols[2], S.flour.sacks.at], crate: [S.flour.sacks.crate[0], S.flour.sacks.at], ...Object.fromEntries(S.ways.map((q, i) => ['way ' + i, q])), flour: S.flour.stand, grinder: S.grind.at, gun: S.gun.at, broom: S.broom.at, ...Object.fromEntries(S.sweep.map((q, i) => ['sweep ' + i, q])), door: [2.1, 7.95] };
  assert.deepEqual(Object.entries(at).filter(([, q]) => gap(...q) < R - 0.005).map(([k, q]) => k + ' ' + gap(...q).toFixed(3)), []);
});
test('everything rests on the floor or hangs from something', () => {
  for (const [n, re] of [['workshop', /^fit__(bench|grinder|chest|compressor|drillpress|welder|weldtable|shelves|waste|jack)$/], ['shed_in', /^fit__(oil_a|tyres|rack|bags)$/], ['mill', /^stock__(flour|roller)$/]]) for (const o of J[n].nodes.filter(q => re.test(q.name))) { const b = box(n, new RegExp('^' + o.name + '$')); assert.ok(Math.abs(b[0][1] - up) < 0.013, o.name + ' ' + (b[0][1] - up)); }
  const l = box('shed_in', /^fit__lamps$/); assert.ok(l[1][1] - up > 6, 'lamps on wires up to the purlins ' + l[1][1]);
});
test('what his hands do lies within his arms: 46 cm from shoulders 1.04 m up', () => {
  // (his shoulders 21 cm either side of him; `d` the way he looks; `up` what he stands on)
  const F = S.flour, reach = (at, d, up, pts) => pts.map(p => Math.min(...[-1, 1].map(s => Math.hypot(at[0] + d[1] * s * 0.206 - p[0], up + 1.0375 - p[1], at[1] - d[0] * s * 0.206 - p[2])))), all = {
    hopper: reach(F.up, [0, -1], F.steps[1][2], [[F.x - 0.14, F.lip + 0.19, F.z + 0.31], [F.x + 0.14, F.lip + 0.09, F.z + 0.44]]), table: reach([F.sacks.cols[0], F.sacks.at], [0, 1], 0, F.sacks.y.map(y => [F.sacks.cols[0] - 0.14, y, F.sacks.z - 0.2])),
    roller: reach(S.roller.stand, [1, 0], 0, [S.roller.wheel, S.roller.rest]), flour: reach(F.bin.at, [1, 0], 0, [F.bin.dig, F.bin.bag, F.bin.hold]), grinder: reach(S.grind.at, [0, -1], 0, [-0.335, -0.095].map(x => [S.grind.wheel[0] + x, S.grind.wheel[1], S.grind.wheel[2] + 0.078])), broom: reach(S.broom.at, [0, 1], 0, [[S.broom.rail[0], S.broom.rail[1] + 0.6, S.broom.rail[2] - 0.02]]) };
  for (const k in all) for (const r of all[k]) assert.ok(r < 0.46, k + ' ' + r.toFixed(3));
  const b = box('mill', /^stock__flour/); assert.ok(Math.abs(b[0][1] - up) < 0.013); for (const [i, q] of F.steps.entries()) assert.ok(q[2] - (i ? F.steps[i - 1][2] : 0) < 0.225, 'a step he can take');
});
test('his ways in there join up, with the tractor in its bay too', () => {
  const all = [...solids, [S.bay.in[0], S.bay.in[1], 1.1, 2.3]], free = (a, b) => { for (let k = 0; k <= 60; k++) { const x = a[0] + (b[0] - a[0]) * k / 60, z = a[1] + (b[1] - a[1]) * k / 60; if (all.some(([p, q, w, d]) => Math.hypot(Math.max(0, Math.abs(x - p) - w), Math.max(0, Math.abs(z - q) - d)) < R - 0.005)) return false; } return true; };
  const P = [[S.sill.x, S.sill.z], ...S.ways], to = { grinder: S.grind.at, gun: S.gun.at, broom: S.broom.at, button: S.bay.at, mill: S.flour.stand, bin: S.flour.bin.at, sacks: [S.flour.sacks.cols[0], S.flour.sacks.at], west: [S.bay.in[0] - 1.9, S.bay.in[1]], east: [S.bay.in[0] + 1.9, S.bay.in[1]] };
  const seen = new Set([0]), go = [0]; while (go.length) { const i = go.pop(); P.forEach((q, k) => { if (!seen.has(k) && free(P[i], q)) { seen.add(k); go.push(k); } }); }
  assert.deepEqual(Object.keys(to).filter(k => ![...seen].some(i => free(P[i], to[k]))), []);
});
