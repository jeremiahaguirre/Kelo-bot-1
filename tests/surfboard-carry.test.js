'use strict';
// He carries a surfboard upright outdoors in LA, nose first only under a roof (BUG-331; js/longtools.js)
const { it } = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), THREE = require('three');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
it('a surfboard stands upright in his hands on the streets and the beach of LA, and goes nose first only in a shop', () => {
  const s = read('js/longtools.js'), at = s.indexOf('function keloLongIndoors()'), roof = (trip, la, obj) => new Function('indoorTrip', 'laTrip', 'obj', s.slice(at, s.indexOf('// Where the tool goes this frame')) + 'return keloLongUnderRoof(obj);')(trip, la, obj);
  assert.equal(roof({ active: true }, { phase: 'la', room: null }), false); assert.equal(roof({ active: true }, { phase: 'la', room: { id: 'pacificSurf' } }), true);
  assert.equal(roof({ active: true }, { phase: 'home', room: null }), true); assert.equal(roof({ active: false }, { phase: 'home' }), false);
  assert.equal(roof({ active: true }, { phase: 'la', room: { id: 'pacificSurf' } }, { userData: { roomAbove: true } }), false);   // (upright still at the rack, under the high ceiling)
  assert.match(s, /if \(board\) G\.inside = dampTo\([^;]*keloLongUnderRoof\(obj\)/);
});

it('down the sand and back he has it under one arm, and before him again where he steps into the water or onto the boardwalk', () => {
  const s = read('js/lacoast.js'), a = s.indexOf('async function laRentSurfboard'), f = s.slice(a, s.indexOf('async function laGoSurfing', a));
  assert.deepEqual([...f.matchAll(/await tuck\((true|false)\)/g)].map(m => m[1]), ['true', 'false', 'true', 'false', 'true', 'false', 'true', 'false']);   // (twice each way: he waxes it on the sand going, and dries himself off there coming)
  assert.ok(f.indexOf('await tuck(false)') < f.indexOf('await laBoardOnWater('));
  const say = ['await laWaxBoard()', 'await laBoardOnWater(', 'await laSurfSession(ride)', 'await laShakeDry()'].map(w => f.indexOf(w));
  assert.ok(say[0] > 0 && say.every((x, i) => !i || x > say[i - 1]), say.join());
  assert.match(read('js/longtools.js'), /if \(G\.oneHand\) G\.reach\.l = null;/);
  // (the board is laid on the water, he stands on the sand under it: he walked on the water there)
  assert.match(f, /await laBoardOnWater\(LA_SEA_Y - 0\.06\)/); assert.match(f, /x: shallowX, z: zSurf, y: laGroundLocal\(shallowX, zSurf\)/);
  assert.match(read('js/kelo-handoff.js'), /Number\.isFinite\(opts\.floor\) \? opts\.floor : keloHandoffFloorY\(\)/);
});

it('he pays for a board once, however often the page is loaded before it is back in its rack', async () => {
  const s = read('js/lacoast.js'), f = s.slice(s.indexOf('const LA_SURF_RENT'), s.indexOf('// (he does not think of it in the dark')), S = {}, paid = new Function('laState', f + 'return { laSurfPaid, LA_SURF_RENT };')(() => S);
  assert.equal(paid.LA_SURF_RENT, 18); assert.equal(paid.laSurfPaid(), false);
  S.surfPaid = Date.now() - 60000; assert.equal(paid.laSurfPaid(), true);
  S.surfPaid = Date.now() - 3 * 3600000; assert.equal(paid.laSurfPaid(), false);   // (the note that brings him back to LA is old by then too)
  const r = s.slice(s.indexOf('async function laRentSurfboard'), s.indexOf('async function laGoSurfing'));
  assert.ok(r.indexOf('if (laSurfPaid())') < r.indexOf('walletSpend(LA_SURF_RENT') && r.indexOf('walletSpend(') === r.lastIndexOf('walletSpend('));
  assert.ok(r.indexOf('surfPaid = 0') > r.indexOf('laStockReturn('));
});

it('the battens of the surf shop\'s front leave its door and its windows open', () => {
  const s = read('js/lacoast.js'), a = s.indexOf('const LA_SURF_HOLES'), { laSurfBattens: at, LA_SURF_HOLES: H } = new Function(s.slice(a, s.indexOf('function laBeachSurf')) + 'return { laSurfBattens, LA_SURF_HOLES };')();
  assert.deepEqual(at(0, 9), [[4.8, 9]]); assert.deepEqual(at(3, 9), [[0, 9]]); assert.deepEqual(at(-6, 9), [[0, 1.2], [5, 9]]);
  for (let x = -13.6; x < 14; x += 0.85) for (const [y0, y1] of at(x, 9)) for (const h of H) assert.ok(x + 0.03 < h.x0 || x - 0.03 > h.x1 || y1 <= h.y0 || y0 >= h.y1, `${x}`);
});

it('he thinks of surfing by himself, but not in the dark, called home or without the money', () => {
  const s = read('js/lacoast.js'), a = s.indexOf('const LA_COAST_CAN'), can = (paid, money, home, no) => new Function('laSurfPaid', 'walletCanAfford', 'laSurferHomeward', 'laSurferNo', 'LA_SURF_RENT', s.slice(a, s.indexOf('\n', a)) + 'return LA_COAST_CAN;')(() => paid, n => money >= n, () => home, () => no, 18);
  assert.equal(can(false, 100, false, '').pacificSurf(), true); assert.equal(can(false, 10, false, '').pacificSurf(), false); assert.equal(can(true, 0, false, '').pacificSurf(), true); assert.equal(can(false, 100, true, 'dark').pacificSurf(), false);
  assert.equal(can(false, 100, false, 'dark').beach(), false); assert.equal(can(false, 100, false, '').beach(), true);
  assert.match(s, /\['pacificSurf', 0\.6, laRentSurfboard\]/); assert.match(s, /can \? \(\) => \(can\(\) \? w : 0\) : w/);
});
