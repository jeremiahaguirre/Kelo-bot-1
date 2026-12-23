'use strict';
// Nothing on a vehicle hangs in the air (LOOK-6, BUG-254): every shape in the files holds on to the next one, down to the ground (tests/machine-attach.js).
// DONE are the files that have been gone through; the others may not get worse than they were when this test was written.
const { it } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { read, shapes, loose } = require('./machine-attach.js'), DIR = path.join(__dirname, '../assets/models');
const DONE = ['vehicles/paver', 'vehicles/crusher', 'vehicles/screenplant', 'vehicles/canoe', 'vehicles/kayak', 'vehicles/balloon', 'vehicles/lowloader', 'vehicles/roller', 'vehicles/tandemroller', 'vehicles/helicopter', 'vehicles/pickup', 'vehicles/dumptruck', 'vehicles/graintruck', 'vehicles/mixer', 'vehicles/combine', 'vehicles/snowmobile', 'vehicles/bike', 'vehicles/dozer', 'vehicles/excavator', 'vehicles/grader', 'vehicles/rowboat', 'vehicles/tractor', 'vehicles/tractor4wd'];
const HELD = { 'vehicles/kayak': /^paddle/ };   // (in his hands; js/gearmodels.js lays it on the deck when the boat is tied up)
const YET = require('./vehicle-holds.json');
for (const d of ['vehicles', 'la-vehicles']) for (const f of fs.readdirSync(path.join(DIR, d)).filter(f => f.endsWith('.glb'))) {
  const n = d + '/' + f.slice(0, -4);
  it(`${n}: every part holds on to the next`, () => {
    const L = loose(shapes(read(path.join(DIR, d, f))), s => HELD[n] !== undefined && HELD[n].test(s.name)), say = L.map(l => `${l.name} x${l.n} at ${l.at} cm`).join('; ');
    if (DONE.includes(n)) assert.equal(L.length, 0, say); else { assert.ok(n in YET, n + ' is on no list'); assert.ok(L.length <= YET[n], `${L.length} loose, it was ${YET[n]}: ${say.slice(0, 600)}`); }
  });
}
