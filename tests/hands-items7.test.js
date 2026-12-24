'use strict';
// Hands and items #7: Coastal Beach Gear's real goods, one maple board at its size, the surfboard held at its own body (BUG-331, BUG-359)
const { it } = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), THREE = require('three');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
// (Coastal Beach Gear's goods: the looks' set was kept, tests/la-shop-stock.test.js)
it('one maple board is the board of his wood shop, 36 x 6 x 1 in, and a cutting board stays one', () => {
  const s = read('js/itemmodels.js'), at = s.indexOf('function imHardwoodBoardModel('), b = new Function('imKit', 'IM', s.slice(at, s.indexOf('function imLumberModel(')) + 'return imHardwoodBoardModel;')(() => ({ box: (l, t, w) => [l, t, w], done: x => x }), {})('a maple board');
  assert.deepEqual(b.map(q => +(q / 0.0254).toFixed(3)), [36, 1, 6]);
  const rules = s.split('\n').filter(l => /^ {2}\[\/.*board/.test(l)), first = n => rules.find(l => new RegExp(l.slice(l.indexOf('[/') + 2, l.lastIndexOf('/, '))).test(n)) || '';
  assert.ok(first('a maple board').includes('imHardwoodBoardModel')); assert.ok(first('a maple cutting board').includes('imCuttingBoardModel')); assert.ok(!first('a skateboard').includes('Hardwood'));
});
it('a surfboard is held at its own body: not as thick as its fin, nor as wide by its tail as at its middle', () => {
  const s = read('js/longtools.js'); assert.ok(/mids\.length >> 1/.test(s) && s.includes('S.wideAt(')); assert.match(read('js/lahollywood.js'), /kind === 'surfboard'\) Object\.assign\(g\.userData, \{ [^}]*longKind: 'bar'/);
});
it('at the waste drums he handles the filters from the far corner of the pan, clear of the pump\'s pipe (BUG-475)', () => {
  const s = read('js/oilchange.js'), num = re => +s.match(re)[1], pan = num(/const OIL_HOME = \{ pan: \{ x: [-\d.]+, z: ([\d.]+)/), drum = num(/drums: \[\{[^}]*\}, \{ x: [-\d.]+, z: ([\d.]+)/), pipe = drum + 0.12 + 0.07 + 0.8;   // (where the pipe hangs down)
  const old = num(/H\.z \+ \(n === K\.airOld \? [\d.]+ : ([\d.]+)\)/), fresh = num(/H\.pan\.z \+ \(air \? [\d.]+ : ([\d.]+)\)/);
  for (const q of [old, fresh]) assert.ok(pan + q - pipe > 0.84, `${pan + q - pipe} from the pipe, he leans 0.5 in over the pan`);
});
it('a surfboard stands upright in his hands on the streets and the beach of LA, and goes nose first only in a shop', () => {
  const s = read('js/longtools.js'), at = s.indexOf('function keloLongIndoors()'), roof = (trip, la) => new Function('indoorTrip', 'laTrip', s.slice(at, s.indexOf('// Where the tool goes this frame')) + 'return keloLongUnderRoof();')(trip, la);
  assert.equal(roof({ active: true }, { phase: 'la', room: null }), false); assert.equal(roof({ active: true }, { phase: 'la', room: { id: 'pacificSurf' } }), true);
  assert.equal(roof({ active: true }, { phase: 'home', room: null }), true); assert.equal(roof({ active: false }, { phase: 'home' }), false);
  assert.match(s, /if \(board\) G\.inside = dampTo\([^;]*keloLongUnderRoof\(\)/);
});
