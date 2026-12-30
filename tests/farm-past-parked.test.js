'use strict';
// From the south field straight on to the north one with the 9 m drill on: its end caught the parked combine by 0.1 u, he backed off and tried the same line
// again for fifty minutes, and began seeding the north field seven times in an evening. Measured in the game: combine at 427, -176, the line x 443 to 439
const { it } = require('node:test'), assert = require('node:assert/strict'), { loadBundle } = require('./bundle-sandbox');
const B = loadBundle();
const past = (from, to, boxes, clear = '() => true') => JSON.parse(B.run(`JSON.stringify(farmPastParked(${JSON.stringify(from)}, ${JSON.stringify(to)}, { len: 17.63, half: 7.28, cx: -4.62 }, ${JSON.stringify([{ boxes }])}, ${clear}))`));
const combine = { x: 427, z: -176, ux: 1, uz: 0, hl: 8, hw: 4 }, from = { x: 443, z: -130 }, to = { x: 439, z: -246 };
const gap = (q, b) => Math.abs(q.x - b.x) - b.hl - 7.28;
it('he swings out past the combine, far enough and no further, and is back on his way behind it', () => {
  const W = past(from, to, [combine]);
  assert.equal(W.length, 2);
  for (const q of W) assert.ok(gap(q, combine) > 0.3 && gap(q, combine) < 3.5, JSON.stringify(q));
  assert.ok(W[0].z > -176 + 4 + 4 && W[1].z < -176 - 4 - 13, JSON.stringify(W));
});
it('a free line stays as it is, the other side is taken where the near one is shut, and with both shut nothing is made up', () => {
  assert.deepEqual(past(from, to, [{ ...combine, x: 415 }]), []);
  const other = past(from, to, [combine], '(x) => x < 427');
  assert.ok(other.length === 2 && other.every(q => gap(q, combine) > 0.3 && q.x < 427), JSON.stringify(other));
  assert.deepEqual(past(from, to, [combine], '() => false'), []);
});
