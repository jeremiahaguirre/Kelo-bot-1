'use strict';
// Hands and mind #15: what stood wrong and is told by the code alone
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path'), THREE = require('three');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), cut = (s, h) => { const i = s.indexOf(h); assert.ok(i >= 0, h); return s.slice(i, s.indexOf('\n    }', i) + 6); };
test('his lean stops before his head is in what he bends to', () => {
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.86, 0.86)), g = new THREE.Group(); head.position.y = 2.1; g.add(head); g.updateMatrixWorld(true);
  const f = new Function('THREE', 'keloHead', 'keloGroup', 'KELO_HIP_Y', cut(read('js/garage.js'), 'function garageLeanMost(') + 'return garageLeanMost;')(THREE, head, g, 1.06), B = (y, z) => new THREE.Box3(new THREE.Vector3(-0.4, 0, z), new THREE.Vector3(0.4, y, z + 0.8));
  const tall = f(B(1.55, 0.4))(), low = f(B(0.4, 0.4))(); assert.ok(tall < 0.7 && low > tall + 0.2, `${tall} ${low}`);
  const L = 1.04; assert.ok(1.06 + L * Math.cos(tall) - 0.43 > 1.55, 'over the table\'s top'); assert.equal(f(new THREE.Box3()), null);
});
test('a shovel or an axe comes to the belt\'s edge, a box and boards stay in the middle', () => {
  const s = read('js/basements.js'), f = new Function(/function asrsSlim\(.*\n/.exec(s)[0] + 'return asrsSlim;')(), b = h => new THREE.Box3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.2, h, 0.2));
  assert.ok(f(b(2), 'shovel') && f(b(1.3), 'axe') && !f(b(2), 'pine planks') && !f(b(0.5), 'shovel')); const edge = +/const ASRS_EDGE = ([\d.]+)/.exec(s)[1], C = +/intakeZ: ([\d.]+)/.exec(read('js/storehouse.js'))[1]; assert.ok(C + edge < C + 0.16 - 0.05, 'on the belt');
});
test('the hens\' can keeps its own hands: not turned into one fist, its spout over the pan', () => {
  assert.match(read('js/plantcare.js'), /if \(u\.fist \|\| u\.ownHands/); assert.match(read('js/farm2year.js'), /jobTool: true, ownHands: true/); assert.match(read('js/farmcoop.js'), /can\.item\.rotation\.y = -Math\.PI \/ 2/);
});
