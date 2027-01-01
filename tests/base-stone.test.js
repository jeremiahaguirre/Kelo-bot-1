'use strict';
// BUG-820: the crushed base for a road is the same stone in the truck's box, as the heap and spread; the grader takes the heap down to the very ground there was. BUG-821: the paver on the deck
const { it } = require('node:test'), assert = require('node:assert/strict'), { loadBundle } = require('./bundle-sandbox');
const { run } = loadBundle(), J = async s => JSON.parse(await run(`(async () => { ${s} })()`));
it('the box holds stone while it carries base, and earth again after it', async () => {
  const r = await J(`const earth = { color: new THREE.Color(), is: 'earth' }, lm = { material: earth, userData: {} }, o = []; rwStoneLoad(lm, 'stone'); o.push(lm.material === earth); rwStoneLoad(lm, 'stone'); rwStoneLoad(lm, 'hot'); rwStoneLoad(lm, null); o.push(lm.material === earth);
    const t = { rock: true }; rwStoneIn(t); o.push([t.load, t.stone, t.rock === undefined]); rwStoneOut(t); o.push([t.load, t.stone === undefined]); return JSON.stringify(o);`);
  assert.deepEqual(r, [false, true, [1, true, true], [0, true]]);
});
it('the heap is kept with the road, goes down as the grader comes by, and leaves the ground as it was', async () => {
  const r = await J(`state.worldEdits = []; rwRender = () => {}; earthFlush = () => {}; const e = { type: 'road', x: 0, z: -20, toX: 20, toZ: -20 }, o = {}; earthAdd(9, -20, 1, 0.1); const cells = () => { const c = []; for (let i = -12; i < 12; i++) for (let j = -12; j < 12; j++) c.push(Math.round(earthCell(20 + i, -40 + j) * 100)); return c; }, was = cells();
    for (let i = 0; i < 4; i++) rwHeapAdd(e, { x: 10, z: -20 }, 2.2, 0.4); o.heaps = e.heaps.length; o.high = earthDeltaAt(10, -20); rwHeapsSpread(e, 0.2); o.before = earthDeltaAt(10, -20); rwHeapsSpread(e, 0.5); o.half = earthDeltaAt(10, -20);
    rwHeapsSpread(e, 1, true); o.left = e.heaps === undefined; o.same = JSON.stringify(cells()) === JSON.stringify(was); return JSON.stringify(o);`);
  assert.equal(r.heaps, 1); assert.ok(r.high > 0.28, 'high ' + r.high); assert.equal(r.before, r.high); assert.ok(r.half < r.high * 0.75 && r.half > 0.05, 'half ' + r.half); assert.ok(r.left); assert.ok(r.same);
});
