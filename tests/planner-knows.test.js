'use strict';
// scripts/planner-knows.cjs: what is solid to his feet and longer than he sees at once has to be in the list his walks are planned round (BUG-771). Here: what counts as one piece; that the
// farm's own fences and its shut gate stay in that list; the whole world is gone over by the script itself, in a browser (home FULL=1, home BARE=1, LA=1)
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { LONG, join, ALLOWED } = require('../scripts/planner-knows-lib.js');
test('a row of posts with a gap of one square is one piece, two short things apart are none, a long one counts by its corners', () => {
  const row = Array.from({ length: 15 }, (_, i) => [i * 2, 5]), g = join(row, LONG); assert.equal(g.length, 1); assert.deepEqual(g[0].box, [0, 28, 5, 5]); assert.equal(g[0].squares.length, 15);
  assert.equal(join([...Array.from({ length: 10 }, (_, i) => [i, 0]), ...Array.from({ length: 10 }, (_, i) => [i + 14, 0])], LONG).length, 0);
  assert.equal(join(Array.from({ length: 14 }, (_, i) => [i, i]), LONG).length, 1);
});
test('counted from no more than what he sees near him; nothing is let pass without its reason', () => {
  const solid = fs.readFileSync(path.join(__dirname, '..', 'js', 'solid.js'), 'utf8'), near = +solid.match(/SOLID_YARD = \{[^}]*NEAR: (\d+)/)[1]; assert.ok(LONG <= near, `${LONG} > ${near}`);
  for (const [re, why] of ALLOWED) { assert.ok(re instanceof RegExp); assert.ok(why && why.length > 15, String(re)); }
});
test('the plants\' row of barriers and their stockpile are told as they are built, the pastures\' rails with their gates open', () => {
  const { createGameContext, runInCtx } = require('./harness'), JS = f => fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8'), cut = (s, a, b) => s.slice(s.indexOf(a), s.indexOf(b, s.indexOf(a)));
  const site = JS('plantsite.js'), view = JS('farm2view.js'), ctx = createGameContext(['js/sitedata.js']);
  runInCtx(ctx, cut(site, 'const PLANT_BARRIERS', '// The Map tab') + '\nfunction plantSpot() { return { x: 196, z: -80 }; }');
  const row = JSON.parse(runInCtx(ctx, 'JSON.stringify([plantLongThings()[0], SITE.plants, PLANT_BARRIERS])')), [b, P, B] = row, xs = []; for (let x = P.minX + B.from; x < P.maxX - B.to; x += B.step) xs.push(x);
  assert.ok(Math.abs(b.x - b.hw - (xs[0] - B.long / 2)) < 1e-9 && Math.abs(b.x + b.hw - (xs[xs.length - 1] + B.long / 2)) < 1e-9, 'from the first to the last'); assert.ok(b.hw > 70); assert.match(site, /x < P\.maxX - PLANT_BARRIERS\.to; x \+= PLANT_BARRIERS\.step\) k\.box\(M\.concrete, PLANT_BARRIERS\.long/);
  runInCtx(ctx, `var aggregatePlantGroup = {}, meadowLife = { cells: [1], la: false }, MEADOW = { pastures: [{ id: 'a' }, { id: 'b' }] }; function meadowWayPieces(P) { return P.id === 'a' ? { runs: [[0, 0, 20, 0], [26, 0, 60, 0]] } : null; }\n` + cut(view, 'function farm2FenceBox(', '\n') + '\n' + cut(view, 'function farm2FenceElse()', 'function farm2FenceAll()'));
  const l = JSON.parse(runInCtx(ctx, 'JSON.stringify(farm2FenceElse())')); assert.equal(l.length, 2 + 6); assert.ok(l.every(o => o.farmFence)); assert.ok(!l.slice(0, 2).some(o => Math.abs(23 - o.x) < o.hw), 'the gate is a gap');
});
