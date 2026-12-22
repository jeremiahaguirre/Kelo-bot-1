'use strict';
// BUG-117: he finds a spot for a concrete path himself in today's town (every spot of before lay under a newer building),
// clear of roads, walks, loading bays and what he poured already; the mixer truck stands at a road's side, never in town and with its nose not toward it (it has to drive off again).
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

test('spots for every path and pad, and a place for the truck by each', () => {
  const { ctx, run } = loadBundle();
  run(`{
    const out = [], d = { len: 15.2, half: 2, cx: -1.94 };
    state.concretePours = [];
    for (const kind of ['path', 'pad']) for (let i = 0; i < 8; i++) {
      const s = pickConcretePathSpot(kind); if (!s) break;
      const p = { ...s, w: kind === 'pad' ? 3.6 : 1.2 }, at = plantRoadsideStop(d, p);
      const L = Math.hypot(s.toX - s.x, s.toZ - s.z), on = [];
      for (let q = 0; q <= L; q += 0.3) { const x = s.x + (s.toX - s.x) * q / L, z = s.z + (s.toZ - s.z) * q / L; if (keloRoadAt(x, z, 0) || townBuildingAt(x, z, 0) || inTown(x, z) || onLoadingBaySlab(x, z)) on.push([x, z]); }
      const body = at && [-0.5, 0, 0.5].map(k => { const f = (d.cx + d.len * k); return [at.x + Math.cos(at.rotY) * f, at.z - Math.sin(at.rotY) * f]; });
      out.push({ kind, L, on: on.length, truck: Boolean(at), inTown: body ? body.some(b => inTownNoVehicles(b[0], b[1], d.half)) : null, ahead: at ? (f => inTownNoVehicles(at.x + Math.cos(at.rotY) * f, at.z - Math.sin(at.rotY) * f, d.half))(d.cx + d.len / 2 + 12) : null, offRoad: body ? body.some(b => !keloRoadAt(b[0], b[1], 0)) : null });
      state.concretePours.push(p);
    }
    globalThis.__o = JSON.stringify(out);
  }`);
  const out = JSON.parse(ctx.__o), paths = out.filter(o => o.kind === 'path'), pads = out.filter(o => o.kind === 'pad');
  assert.ok(paths.length >= 3, `${paths.length} paths`); assert.ok(pads.length >= 1, `${pads.length} pads`);
  assert.ok(paths[0].L > 8 && paths.every(p => p.L <= 12.5), 'a real path, and no more than one 2 m3 load pours');
  for (const o of out) assert.deepEqual([o.on, o.truck, o.inTown, o.offRoad, o.ahead], [0, true, false, false, false], JSON.stringify(o));
});
