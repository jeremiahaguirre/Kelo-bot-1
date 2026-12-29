'use strict';
// What the checker (scripts/solid-page.js) may never be blind to: a word inside another word, and what is not drawn only because the camera is far off.
// The names of the whole game against js/solid.js: tests/unlisted-things.test.js; the world as it stands: CHECKER=1 node scripts/unlisted.cjs <site>
const { it } = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), THREE = require('three');
const src = fs.readFileSync(path.join(__dirname, '../scripts/solid-page.js'), 'utf8');

it('names are read in whole words', () => {
  const at = src.indexOf('  const words = n =>'), end = src.indexOf('  ];', src.indexOf('  const PASS = ['));
  const C = new Function(src.slice(at, end + 4) + '; return n => AIR.test(words(n)) || PASS.some(p => p[0].test(words(n)));')();
  for (const n of ['meadowFences', 'meadowRocks', 'screed_paint_yellow < A paver', 'body_seat', 'body_water_tank', 'fit__drain_steel.dark', 'gantry__smoked', 'body < A row-crop tractor, 180 hp (MFWD)']) assert.equal(C(n), false, n);
  for (const n of ['meadowShrubs', 'farmCropStand:f1', 'outerLands < outerLands', 'roadSurfaces', 'reeds_leaves', 'farm2Plants', 'cloudPuffs']) assert.equal(C(n), true, n);
});
it('hidden only for the camera is there; hidden for good, or a second copy never drawn, is not', () => {
  const there = new Function(src.match(/  const there = o => .*;/)[0] + ' return there;')(), o = (visible, userData = {}) => ({ visible, userData });
  assert.deepEqual([o(true), o(false), o(false, { solidKept: true }), o(false, { solidKept: false }), o(false, { solidKept: true, keloStandIn: true })].map(there), [true, false, true, false, false]);
  const used = src.split('\n').filter(l => /!o\.visible|!q\.visible|!g\.visible/.test(l)); assert.deepEqual(used, [], 'asks what is drawn instead of what is there');
});
it('everything left out as air has a reason that can be listed', () => {
  const def = src.match(/  const airOf = .*;/)[0], air = new Function('THREE', 'AIR', 'words', 'ownMat', def + ' return airOf;')(THREE, /\bsmoke\b/, String, o => o.material);
  const m = (o = {}) => new THREE.MeshStandardMaterial(o), mesh = (n, mt) => { const q = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1)); q.name = n; q.material = mt; return q; };
  assert.equal(air(mesh('', m())), ''); assert.equal(air(mesh('', m({ transparent: true, opacity: 0.3 }))), '', 'glass is a body');
  assert.ok(air(mesh('smoke', m()))); assert.ok(air(mesh('', m({ opacity: 0.01, transparent: true })))); assert.ok(air(mesh('', null)));
});
