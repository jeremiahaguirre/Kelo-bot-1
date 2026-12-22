'use strict';
// A thing much narrower at his palms' height than over all is gripped there: a plant by its pot, not by the reach
// of its leaves (BUG-126). Held as wide as its leaves, his palms were 21 cm off the pot.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const THREE = require('../node_modules/three');

const src = fs.readFileSync(path.join(__dirname, '../js/animations.js'), 'utf8');
const fn = n => { const a = src.indexOf(`function ${n}(`); return src.slice(a, src.indexOf('\n    }\n', a) + 7); };
const band = new Function('THREE', `const _keloBandA = new THREE.Vector3(), _keloBandB = new THREE.Vector3(), _keloCarryBox = new THREE.Box3(), _keloCarryRot = new THREE.Euler(), keloGroup = new THREE.Group();
  ${src.match(/^const KELO_HANDLES = .*$/m)[0]}
  ${['keloHandlesOf', 'keloCarryGripLow', 'keloCarryGripY', 'keloCarryBand', 'keloCarrySize', 'keloCarryCentre'].map(fn).join('\n')}; return keloCarryBand;`)(THREE);
const box = (w, h, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d)); m.position.set(x, y, z); return m; };

test('a plant is as wide as its pot where his palms go, and the pot is what sits between them', () => {
  const g = new THREE.Group();
  g.add(box(0.6, 0.5, 0.6, 0.05, 0.25, 0), box(1.0, 0.7, 0.9, 0, 0.85, 0));   // (pot, leaves; units)
  const b = band(g);
  assert.ok(Math.abs(b.w - 0.6) < 0.01 && Math.abs(b.x - 0.05) < 0.01, JSON.stringify(b));
});
test('a plain box is held at its whole width', () => {
  const g = new THREE.Group();
  g.add(box(0.8, 0.8, 0.6, 0, 0.4, 0));
  assert.ok(Math.abs(band(g).w - 0.8) < 0.01);
});
test('a post driver is held by its two handles, not at its tube', () => {
  const g = new THREE.Group();
  g.add(box(0.1, 0.749, 0.1, 0, 0.3745, 0)); g.scale.setScalar(1.6);
  Object.assign(g.userData, { itemName: 'A gas-powered fence post driver', realSize: true });
  assert.ok(Math.abs(band(g).w - 0.426 * 1.6) < 1e-6);
});
