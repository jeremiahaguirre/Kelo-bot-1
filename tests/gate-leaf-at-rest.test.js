'use strict';
// js/farmland.js farmGateRest: the farm gate's leaf, just swung open, is on the map before the way through is planned. It counted as moving for 8 s more, was left off, and
// the tractor with the cart drove through it whenever he was back in the seat a blink sooner.
const { it } = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const { loadBundle } = require('./bundle-sandbox');
const get = code => JSON.parse(loadBundle().run(`(() => { const bar = {}, post = {}; const leaf = { rotation: { y: 0 }, updateWorldMatrix() {}, traverse(f) { f(bar); f(post); } }; farmGateLeaf = () => leaf;
  solid.frames = 5000; const looked = []; solidLookAll = o => { looked.push(o === bar); solid.recs.set(o, { moved: 4990, list: [{ moved: 4990, b: [0, 0, 0, 3, 2, 0.2] }] }); }; solid.recs.set(bar, { moved: 10, list: [] });
  const still = () => vsStill(solid.recs.get(bar).list[0]); ${code} })()`));
it('open and at rest it is a thing that stands still, looked at where it hangs now', () => {
  assert.deepEqual(get(`farmGateRt.k = 1; farmGateRest(); return JSON.stringify([looked, still()]);`), [[true], true]);
  assert.deepEqual(get(`farmGateRt.k = 0; farmGateRest(); return JSON.stringify([looked, still()]);`), [[true], true]);
});
it('half way it still moves', () => assert.deepEqual(get(`farmGateRt.k = 0.5; farmGateRest(); return JSON.stringify(looked);`), []));
it('it is done before the ground at the gate is looked over and the way is planned', () => {
  const s = fs.readFileSync(path.join(__dirname, '../js/farmland.js'), 'utf8'), at = s.indexOf('async function farmGateThrough('), p = s.slice(at, at + 900);
  assert.ok(p.indexOf('farmGateRest()') > 0 && p.indexOf('farmGateRest()') < p.indexOf('vsLandAgain(') && p.indexOf('vsLandAgain(') < p.indexOf('farmGateWay('));
});
