'use strict';
// What weighs over 25 kg goes on the hand truck, a wheelie bin on its own wheels (js/heavygoods.js, js/pushtools.js; BUG-125, BUG-126):
// never in his arms, never on a Storehouse shelf, one record for each he owns, old saves included.
const test = require('node:test');
const assert = require('node:assert');
const { loadBundle } = require('./bundle-sandbox.js');
const { run } = loadBundle();
const json = s => JSON.parse(run(`JSON.stringify(${s})`)), U = 1.6;
const own = names => run(`state.belongings = ${JSON.stringify(names)}.map(name => ({ name, at: 1 })); state.unstoredItems = []; state.toolInventory = []; state.toys = [];`);

test('which things are too heavy for his arms', () => {
  const key = n => run(`heavyKey(${JSON.stringify(n)})`);
  assert.equal(key('A fire hydrant'), 'hydrant');
  assert.equal(key('An oak barrel'), 'barrel');
  assert.equal(key('Round-bale net wrap (roll, about 350 bales)'), 'netwrap');
  for (const n of ['A toy fire hydrant', 'A hydrant wrench', 'Frost-free yard hydrant', 'A rain barrel', 'An oil drum', 'A gun barrel', 'A barrel pump', 'A 4 × 5 ft round baler with net wrap', 'Bubble wrap', 'A pier lure', '']) assert.equal(key(n), null, n);
  for (const g of Object.values(json('HEAVY_GOODS'))) assert.ok(g.kg > 25);
  for (const n of ['A fire hydrant', 'An oak barrel', 'A wheelie bin', 'A recycling bin', 'A hand truck']) assert.equal(run(`keptOnItsWheels(${JSON.stringify(n)})`), true, n);
  assert.equal(run(`pushToolKey('A wheelie bin')`), 'bin');
  for (const n of ['A wheelie bin liner', 'A trash can', 'A toy wheelie bin']) assert.equal(run(`pushToolKey(${JSON.stringify(n)})`), null, n);
});

test('an older save: they stand in the yard, each in its own place, none on a shelf or on its way to one', () => {
  own(['A fire hydrant', 'An oak barrel', 'An oak barrel', 'A sturdy shovel']);
  run('state.heavyGoods = undefined; heavyMatch(false)');
  const S = json('state.heavyGoods');
  assert.equal(S.length, 3);
  assert.ok(S.every(r => r.at === 'home'));
  assert.equal(new Set(S.map(r => r.home)).size, 3);
  assert.deepEqual(json('storeShelfOwned().map(i => i.name)'), ['A sturdy shovel']);
});

test('a new one waits by the Post Office; given away, its record goes; more than there is room for wait inside', () => {
  own(['An oak barrel']);
  run('state.heavyGoods = []; heavyMatch(true)');
  assert.equal(json('state.heavyGoods')[0].at, 'post');
  own(Array(9).fill('An oak barrel'));
  run('heavyMatch(true)');
  const S = json('state.heavyGoods');
  assert.equal(S.length, 9);
  assert.equal(S.filter(r => run(`heavyShown(${JSON.stringify(r)})`)).length, 4);
  own([]);
  run('heavyMatch(true)');
  assert.equal(json('state.heavyGoods').length, 0);
  // (rubbish in the save does no harm)
  own(['A fire hydrant']);
  run(`state.heavyGoods = [null, { name: 'A fire hydrant', at: 'yard', x: 'a' }]; heavyMatch(false)`);
  assert.deepEqual(json('state.heavyGoods').map(r => [r.name, r.at]), [['A fire hydrant', 'home']]);
});

test('places on dry ground, clear of each other and of the tools that stand there', () => {
  for (const [list, tools] of [['HEAVY_HOME', 'PUSH_HOME'], ['HEAVY_POST', 'PUSH_POST']]) {
    const H = json(list), P = json(tools), T = json('PUSH_TOOLS');
    H.forEach((a, i) => H.slice(i + 1).forEach(b => assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 0.68 * U + 0.3, list)));
    for (const a of H) {
      if (list === 'HEAVY_POST') assert.ok(run(`getIslandGroundHeight(${a.x}, ${a.z})`) > -0.05);
      for (const k in P) for (let d = 0; d <= T[k].long * U; d += 0.2) assert.ok(Math.hypot(P[k].x + Math.sin(P[k].ry) * d - a.x, P[k].z + Math.cos(P[k].ry) * d - a.z) > 0.34 * U + T[k].wide / 2 * U - 0.1, `${list} and ${k}`);
    }
  }
});

test('tipped back the grips come to his hands and the load over the axle; the plate reaches under it', () => {
  const T = json('PUSH_TOOLS.handtruck'), [y, z] = json(`pushGripAt(PUSH_TOOLS.handtruck, ${T.tilt})`);
  assert.ok(y / U > 0.85 && y / U < 1.0, 'grips at ' + y / U);
  assert.ok(Math.abs(run('pushLeanRoll(PUSH_TOOLS.handtruck)') - (-0.10 * U - z)) < 1e-9);
  const D = json('heavyDock({ d: 0.44 }, { x: 5, z: 7, ry: 0 })');
  assert.ok(Math.abs(7 - D.z - (0.195 + 0.22) * U) < 1e-9 && D.x === 5);
});
