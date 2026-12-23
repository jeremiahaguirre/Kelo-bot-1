'use strict';
// Every part of these machines holds on to the next one (Jeremiah: "make sure nothing is floating"): the two plants (bins on short legs, belts with one side beam,
// drum rollers and stair rails in the air), the plasma table, the glove stands, the table saw's push stick, the hand plane, the fuel tanks, the bowser (its tow bar) and the hand machines (tests/machine-attach.js).
const test = require('node:test'), assert = require('node:assert'), path = require('node:path'), A = require('./machine-attach.js');
const dir = path.join(__dirname, '..', 'assets', 'models');
const loose = f => A.loose(A.shapes(A.read(path.join(dir, f + '.glb')))).filter(l => !/^gate_chute/.test(l.name)).map(l => `${l.name} @${l.at}`);   // (the mixer's gate slides 5 mm under its hopper)
for (const f of ['plant/batch', 'plant/asphalt', 'workshop/plasma-table', 'workshop/glove-stand', 'workshop/glove-stand-hot', 'workshop/glove-stand-sharp', 'workshop/wood-board', 'workshop/wood-hand-tools',
  'buildings/fuel-depot', 'buildings/fuel-bowser', 'buildings/chore-mower', 'buildings/chore-snowblower', 'buildings/push-sprayer', 'buildings/push-striper', 'buildings/push-roller'])
  test(f + ': nothing floats', () => assert.deepEqual(loose(f), []));
test('a belt has a side beam on both sides', () => {
  const S = A.shapes(A.read(path.join(dir, 'plant/batch.glb'))).filter(s => /belt_weigh.*plant_blue/.test(s.name) && !/detail/.test(s.name) && s.hi[2] - s.lo[2] > 10);
  assert.deepEqual(S.map(s => Math.sign(s.lo[0] + s.hi[0])).sort(), [-1, 1]);
});
