'use strict';

// Joined shapes (js/shadowbatch.js, js/picturebatch.js) hold what is hidden just now as well, its triangles empty. Since
// fix/play-freeze5 those empty ones still went to the graphics card: 80,000 a frame in town. Only the stretch from the first part
// that is on to the last one is drawn (batchRange); nothing that is on may ever fall outside it.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const read = f => fs.readFileSync(path.join(__dirname, '../js', f), 'utf8');
const cut = (src, name) => { const i = src.indexOf(`function ${name}(`), j = src.indexOf('\n    }\n', i); assert.ok(i >= 0 && j > i, name); return src.slice(i, j + 6); };

for (const [file, show, global] of [['shadowbatch.js', 'shadowBatchShow', 'shadowBatch'], ['picturebatch.js', 'pictureBatchShow', 'pictureBatch']]) {
  describe(`the drawn stretch of a joined shape, js/${file}`, () => {
    const ctx = vm.createContext({ performance: { now: () => 0 }, shadowBatch: { drops: 0 }, pictureBatch: { drops: 0 } });
    vm.runInContext(cut(read('shadowbatch.js'), 'batchRange') + cut(read('shadowbatch.js'), 'batchRangeAfter') + cut(read(file), show), ctx);
    const make = (sizes, on) => {
      let start = 0; const n = sizes.reduce((a, b) => a + b, 0), indices = Uint32Array.from({ length: n }, (_, i) => i + 1), range = { start: 0, count: Infinity }, array = indices.slice();
      const b = { indices, shown: on.filter(Boolean).length, parts: [], mesh: { geometry: { index: { array, addUpdateRange() {} }, range, setDrawRange(s, c) { range.start = s; range.count = c; } } } };
      sizes.forEach((count, at) => { b.parts.push({ mesh: { layers: {} }, batch: b, at, start, count, on: on[at] }); if (!on[at]) array.fill(0, start, start + count); start += count; });
      ctx.batchRange(b); return b;
    };
    const right = b => {
      const R = b.mesh.geometry.range, on = b.parts.filter(p => p.on);
      if (!on.length) return;
      assert.deepEqual([R.start, R.start + R.count], [on[0].start, on[on.length - 1].start + on[on.length - 1].count]);
    };
    it('ends after the last part that is on', () => {
      const b = make([3, 6, 9, 300], [true, false, true, false]);
      assert.deepEqual(b.mesh.geometry.range, { start: 0, count: 18 });
    });
    it('follows every switch, also all off and on again', () => {
      let s = 5; const rnd = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
      const b = make(Array.from({ length: 12 }, () => 3 * (1 + Math.floor(rnd() * 5))), Array.from({ length: 12 }, () => rnd() < 0.5));
      right(b);
      for (let k = 0; k < 2000; k++) { const r = b.parts[Math.floor(rnd() * 12)]; ctx[show](r, rnd() < (k % 400 < 200 ? 0.15 : 0.8)); right(b); }
      b.parts.forEach(r => ctx[show](r, false)); ctx[show](b.parts[7], true); right(b);
      assert.equal(b.shown, 1);
      assert.ok(ctx[global].drops > 0);
    });
  });
}
