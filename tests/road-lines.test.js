'use strict';
// BUG-572: the paint on his own road lies on the asphalt as it is drawn, not on the ground under it (over a hollow the lines were gone)
const { it } = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), THREE = require('three');
const src = fs.readFileSync(path.join(__dirname, '../js/landscape.js'), 'utf8'), cut = n => { const a = src.indexOf(`function ${n}(`); return src.slice(a, src.indexOf('\n    }\n', a) + 7); };
it('every point of the painted lines lies just above the asphalt, over uneven ground, along any way', () => {
  const ctx = vm.createContext({ THREE, Math, Map, Array, getIslandGroundHeight: (x, z) => 0.12 * Math.sin(x * 4.1) * Math.cos(z * 3.7), offLimits: () => false });
  vm.runInContext(['roadRibbonCols', 'roadRibbonTop', 'roadRibbon'].map(cut).join('\n'), ctx);
  const r = JSON.parse(vm.runInContext(`(() => { const out = [];
    for (const e of [{ x: 80, z: -36, toX: 85, toZ: -10 }, { x: 0, z: -40, toX: -22, toZ: -59, grade: { a: 1 } }]) { const W = 7.4, step = 0.6, top = roadRibbonTop(e, W, step), bed = roadRibbon(e, W, () => 0, step).attributes.position; let off = 0;
      for (let i = 0; i < bed.count; i++) off = Math.max(off, Math.abs(top(bed.getX(i), bed.getZ(i)) - bed.getY(i)));
      const line = roadRibbon(e, 0.16, () => 0.012, 0.3, null, top).attributes.position; let near = 9, raw = 9; for (let i = 0; i < line.count; i++) { const x = line.getX(i), z = line.getZ(i); near = Math.min(near, line.getY(i) - top(x, z)); raw = Math.min(raw, getIslandGroundHeight(x, z) + 0.012 - top(x, z)); }
      out.push([off, near, raw]); } return JSON.stringify(out); })()`, ctx));
  for (const [off, near, raw] of r) { assert.ok(off < 1e-3, 'the strip as drawn ' + off); assert.ok(near > 0.011, 'line over asphalt ' + near); assert.ok(raw < 0, 'the ground alone would hide it: ' + raw); }
});
