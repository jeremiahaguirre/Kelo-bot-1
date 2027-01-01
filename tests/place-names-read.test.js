'use strict';
// The card says "At <place>" (js/readydeeds.js), so a place has a name of its own: it read "At beside his Storehouse" after every pallet he had wheeled home
const { it } = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), dir = path.join(__dirname, '..', 'js');
it('no place he sets by hand begins with where it is: beside, out on, behind...', () => {
  const bad = []; for (const f of fs.readdirSync(dir)) if (f.endsWith('.js')) for (const m of fs.readFileSync(path.join(dir, f), 'utf8').matchAll(/customPlaceName = ['"`](beside|behind|under|near|by|on|in|out|outside|inside|along|over|at) [^'"`]*/g)) bad.push(f + ': ' + m[0]);
  // (on the way to somewhere: the card says "Out and about" then)
  assert.deepEqual(bad.filter(b => !/`on the way /.test(b)), []); assert.match(fs.readFileSync(path.join(dir, 'readydeeds.js'), 'utf8'), /\^on the way\/i\.test\(currentPlaceLabel\(\)\) \? 'Out and about'/);
});
