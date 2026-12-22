'use strict';
// Reading at home (js/reading.js; Jeremiah, 2026-12-21): a real-size book off his own shelf, read on the couch.
// Measured from the shipped model and the whole game bundle.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { loadBundle } = require('./bundle-sandbox.js');

const ROOT = path.resolve(__dirname, '..');
const U = 1.6;
const { run } = loadBundle();

function glb(file) {
  const buf = fs.readFileSync(path.join(ROOT, 'assets/models/buildings', file));
  const json = JSON.parse(buf.slice(20, 20 + buf.readUInt32LE(12)).toString('utf8'));
  const bounds = nodes => {
    const min = [9e9, 9e9, 9e9], max = [-9e9, -9e9, -9e9];
    const walk = i => {
      const n = json.nodes[i];
      if (n.mesh !== undefined) json.meshes[n.mesh].primitives.forEach(p => {
        const a = json.accessors[p.attributes.POSITION], t = n.translation || [0, 0, 0];
        for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], a.min[k] + t[k]); max[k] = Math.max(max[k], a.max[k] + t[k]); }
      });
      (n.children || []).forEach(walk);
    };
    nodes.forEach(walk);
    return { min, max, size: [0, 1, 2].map(k => max[k] - min[k]) };
  };
  const part = name => bounds([json.nodes.findIndex(n => n.name === name)]);
  return { all: bounds(json.scenes[0].nodes), part };
}
const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, `${what}: ${a.toFixed(3)} against ${b}`);

test('the book is a real trade hardback: 5.5 x 8.5 in pages, hinged halves, a leaf that turns', () => {
  const g = glb('chore-book.glb');
  near(g.part('leaf').size[1], 0.216, 0.004, 'page height');
  near(g.part('leaf').size[0], 0.140, 0.004, 'page width');
  near(g.all.size[1], 0.224, 0.002, 'board height');
  for (const n of ['half_l', 'half_r', 'spine']) assert.ok(g.part(n).size[0] > 0, n);
  assert.ok(g.part('half_l').max[0] <= 0.0011 && g.part('half_r').min[0] >= -0.0011, 'both halves hinge at x = 0');
});

test('the book stands in the gap of the shelf, clear of the books drawn beside it', () => {
  const g = glb('chore-book.glb'), half = (g.part('spine').size[0] / 2) * U;
  const x = run('READ_SHELF.x');
  // the drawn books of that shelf (js/house.js): the gap runs from 0.22 to 0.34
  let bx = 0.35 - 0.8 + 0.12, k = 6, gap = null;
  while (bx < 0.35 + 0.8 - 0.2) { const w = 0.07 + ((k * 7) % 5) * 0.015; if ((k + 2) % 9 === 4) { gap = gap || [bx - 0.01, bx + 0.12]; bx += 0.12; k++; continue; } bx += w + 0.01; k++; }
  assert.ok(x - half > gap[0] && x + half < gap[1], `${x} +- ${half} in ${gap}`);
});

test('he can stand at the shelf within arm\'s reach of the book, clear of every obstacle', () => {
  const r = JSON.parse(run(`(() => {
    const s = READ_SHELF.stand, sh = [s.x - KELO_SHOULDER.x, KELO_SHOULDER.y, s.z];
    const d = Math.hypot(sh[0] - READ_SHELF.x, sh[1] - READ_SHELF.y - READ_HALF_H, sh[2] - READ_SHELF.z);
    return JSON.stringify({ d, arm: KELO_UPPER_ARM + KELO_FOREARM, clear: HOUSE.obstacles ? Math.min(...HOUSE.obstacles.map(o => Math.hypot(o.x - HOUSE.x - s.x, o.z - HOUSE.z - s.z) - o.r)) : null, body: KELO_RADIUS });
  })()`));
  assert.ok(r.d <= r.arm + 0.02, JSON.stringify(r));
  if (r.clear !== null) assert.ok(r.clear >= r.body - 0.001, JSON.stringify(r));
});

test('his place in the book is saved, and a broken save heals', () => {
  const r = JSON.parse(run(`(() => { choreState().reading = { book: 99, page: 'x', finished: -4, at: { x: 'a' } }; return JSON.stringify(readingState()); })()`));
  assert.deepEqual(r, { book: 3, page: 1, finished: 0, at: null });
  assert.equal(JSON.parse(run(`(() => { choreState().reading = { book: 1, page: 41, finished: 2, at: null }; return JSON.stringify(readingState()); })()`)).page, 41);
});
