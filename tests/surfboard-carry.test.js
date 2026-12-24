'use strict';
// He carries a surfboard upright outdoors in LA, nose first only under a roof (BUG-331; js/longtools.js)
const { it } = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), THREE = require('three');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
it('a surfboard stands upright in his hands on the streets and the beach of LA, and goes nose first only in a shop', () => {
  const s = read('js/longtools.js'), at = s.indexOf('function keloLongIndoors()'), roof = (trip, la) => new Function('indoorTrip', 'laTrip', s.slice(at, s.indexOf('// Where the tool goes this frame')) + 'return keloLongUnderRoof();')(trip, la);
  assert.equal(roof({ active: true }, { phase: 'la', room: null }), false); assert.equal(roof({ active: true }, { phase: 'la', room: { id: 'pacificSurf' } }), true);
  assert.equal(roof({ active: true }, { phase: 'home', room: null }), true); assert.equal(roof({ active: false }, { phase: 'home' }), false);
  assert.match(s, /if \(board\) G\.inside = dampTo\([^;]*keloLongUnderRoof\(\)/);
});
