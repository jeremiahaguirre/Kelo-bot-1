'use strict';
// BUG-532: he dug behind the Storehouse where his heavy goods stand; the dirt pile lay on the way to the gas cylinder's place
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');
const { run } = loadBundle();
const get = code => JSON.parse(run(`JSON.stringify((() => { ${code} })())`));
test('kept free: the places that are taken and the next one, not the whole row', () => {
  assert.deepEqual(get(`state.heavyGoods = [{ name: 'A 75/25 argon-CO2 shielding gas cylinder', at: 'home', home: 0 }]; return HEAVY_HOME.map(p => digGoodsNear(p.x, p.z, 0.01)).slice(0, 5)`), [true, true, false, false, false]);
});
test('he digs and piles nothing there, in 400 picks of his own', () => {
  const bad = get(`pointBlocked = () => false; worldObstacles = []; digNoWay = () => false; digRigShut = () => false; state.heavyGoods = [0, 1, 2].map(home => ({ name: 'A 75/25 argon-CO2 shielding gas cylinder', at: 'home', home })); state.digSites = [{ x: 7.7, z: -22.9, depth: 2, dirt: 1 }]; const bad = [];
    for (let i = 0; i < 400; i++) { const s = chooseDigSpot(), p = pileSideFor(s.x, s.z); if (digGoodsNear(s.x, s.z, 1.6) || p && digGoodsNear(s.x + p.dx, s.z + p.dz, 1.6)) bad.push([s.x, s.z]); } return bad;`);
  assert.deepEqual(bad, []);
});
test('an old save keeps its hole there, and the pile moves off the place', () => {
  const r = get(`pointBlocked = () => false; worldObstacles = []; refreshTerrainAround = () => {}; updateDirtPile3D = () => {}; savePersistentBrainState = () => {};
    state.heavyGoods = [0, 1].map(home => ({ name: 'A 75/25 argon-CO2 shielding gas cylinder', at: 'home', home })); state.digSites = [{ id: 'a', x: 3.7, z: -22.9, depth: 2, dirt: 2, pile: { dx: 4.2, dz: 0.8 } }]; tidyEarthworksInBuildings(); const s = state.digSites[0], p = s && pileOffset(s); return [state.digSites.length, p && digGoodsNear(p.x, p.z, 1.2)];`);
  assert.deepEqual(r, [1, false]);
});
// BUG-535: between the bypass, the Storehouse and a building there was no side for it: the pile stayed, and the cylinder never got home
test('a pile there with no free side goes back into its hole; one beside a building with no free side stays as before', () => {
  const r = get(`pointBlocked = () => false; worldObstacles = []; refreshTerrainAround = () => {}; updateDirtPile3D = () => {}; savePersistentBrainState = () => {}; const was = [openGroundNear, pileSideFor]; openGroundNear = () => null; pileSideFor = () => null;
    state.heavyGoods = [0, 1].map(home => ({ name: 'A 75/25 argon-CO2 shielding gas cylinder', at: 'home', home })); state.digSites = [{ id: 'a', x: 11, z: -22.5, depth: 2.2, dirt: 3.5, pile: { dx: -4.2, dz: 0.8 } }, { id: 'b', x: -37, z: -11.8, depth: 1, dirt: 1.6, pile: { dx: 0.8, dz: -4.2 } }]; tidyEarthworksInBuildings(); [openGroundNear, pileSideFor] = was; return state.digSites.map(s => s.id);`);
  assert.deepEqual(r, ['b']);
});
// Why buried find-1 moved from (12, -23) to (-32, -37): between town, bypass and Workshop the only side left there for a dirt pile was the
// second and the first place of his heavy goods, so that hole and those places could not both be (tests/audit-life.test.js: every find can be dug up)
test('the treasure that lay behind the Storehouse lies in the open, the same find at the same depth', () => {
  const r = get(`pointBlocked = () => false; const f = HIDDEN_FINDS[1]; return [f.id, f.name, f.depth, HEAVY_HOME.every(p => Math.hypot(p.x - f.x, p.z - f.z) > 7), !earthworkBlocked(f.x, f.z) && Boolean(pileSideFor(f.x, f.z))];`);
  assert.deepEqual(r, ['find-1', 'Quartz crystal cluster', 2.1, true, true]);
});
// BUG-719: after forty tries the last spot counted, taken or not: 1 of 4 runs of the test above fell by the dice
test('where all but one spot in twenty is taken he still picks a free one, and none at all: he does not dig', () => {
  const r = get(`pointBlocked = () => false; worldObstacles = []; digNoWay = () => false; state.heavyGoods = []; state.digSites = []; let n = 0; const was = Math.random; let q = 7; Math.random = () => (q = q * 16807 % 2147483647) / 2147483647;
    const out = []; digRigShut = () => ++n % 20 !== 0; for (let i = 0; i < 60; i++) { const s = chooseDigSpot(); out.push(s === null ? 'none' : n % 20 === 0 ? 'free' : 'taken'); } digRigShut = () => true; const none = chooseDigSpot(); Math.random = was; return [out.filter(s => s === 'taken').length, out.filter(s => s === 'free').length > 40, none];`);
  assert.deepEqual(r, [0, true, null]);
});
