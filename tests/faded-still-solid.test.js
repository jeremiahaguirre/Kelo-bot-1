'use strict';
// js/vehiclesolid.js vsMeasure: what the follow camera has faded is as solid as before; what is made see-through is still no body
const { it } = require('node:test'), assert = require('node:assert/strict');
const fs = require('fs'), path = require('path'), vm = require('vm'), THREE = require('three');

it('a deck faded by the camera is measured with its deck, a spray cloud is not', () => {
  const ctx = vm.createContext({ THREE, Math, Map, Set, console, performance: { now: () => 0 }, window: { KELO_SOLID_OFF: true }, state: { vehicles: [], riding: null }, vehicleMeshes: {} });
  vm.runInContext(`var fcamFades = new Map();\n${fs.readFileSync(path.join(__dirname, '../js/vehiclesolid.js'), 'utf8')}\nthis.vsBoxes = vsBoxes; this.fades = fcamFades;`, ctx);
  const wagon = () => { const g = new THREE.Group(), box = (w, h, d, y, op) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ transparent: op < 1, opacity: op })); m.position.y = y; g.add(m); return m; }; box(1, 1, 1, 0.6, 1); const deck = box(9, 0.3, 3, 2, 1), mist = box(20, 1, 12, 2, 0.18); return { g, deck, mist }; };
  const fade = o => { const own = o.material, copy = own.clone(); copy.transparent = true; copy.opacity = 0.08; o.material = copy; ctx.fades.set(o, { own, copy }); };
  const reach = b => Math.max(...b.out.map(q => Math.abs(q.x) + q.hl));
  const plain = wagon(), faded = wagon(); fade(faded.deck); fade(faded.mist);
  const a = ctx.vsBoxes('a', plain.g), b = ctx.vsBoxes('b', faded.g);
  assert.ok(Math.abs(reach(a) - 4.5) < 0.01, 'the deck, not the mist: ' + reach(a));
  assert.equal(b.out.length, a.out.length); assert.equal(reach(b), reach(a));
});
