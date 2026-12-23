// Butterflies and fireflies were bare squares, and a good part of them flew inside the NetNode and the shops, through the
// walls (Play check #2, live: pink squares on the NetNode's floor by day, yellow ones at dusk).
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const { loadBundle } = require('./bundle-sandbox');

// (the town's buildings with their roofs, measured in the game from above, a ray each unit: cafe, NetNode, post office, his house,
// the storehouse)
const HOUSES = [[-26.5, -3.5, -13.5, 6.5], [-7.5, -2.5, 3.5, 7.5], [5.5, -3.5, 16.5, 6.5], [-14.5, -18.5, -4.5, -11.5], [4.5, -18.5, 14.5, -11.5]];
const inHouse = (x, z, r) => HOUSES.some(([x0, z0, x1, z1]) => x > x0 - r && x < x1 + r && z > z0 - r && z < z1 + r);

test('no butterfly gets into a house: each keeps within 1.2 of its place', () => {
  const homes = JSON.parse(loadBundle().run('JSON.stringify(BUTTERFLY_HOMES)'));
  assert.ok(homes.length >= 10);
  for (const [x, z] of homes) assert.ok(!inHouse(x, z, 1.2 - 1e-9) , `(${x}, ${z})`);
});
test('no firefly either: each keeps within 0.8 of its place', () => {
  const at = JSON.parse(loadBundle().run('JSON.stringify(Array.from({ length: 28 }, (_, i) => fireflyPlace(i)))'));
  for (const [x, z] of at) assert.ok(!inHouse(x, z, 0.8), `(${x}, ${z})`);
});
test('both have a picture of their own, no bare squares', () => {
  assert.match(read('js/nextgen-world.js'), /butterflies = [^\n]*map: butterflyPicture\(\)/);
  assert.match(read('js/realism.js'), /const ffMat = [^\n]*map: fireflyPicture\(\)/);
});
