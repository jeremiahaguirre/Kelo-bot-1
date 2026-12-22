'use strict';
// His snowshoes and skis are worn, not just owned (BUG-210): js/snowgear.js, js/seasons.js.
const test = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx, loadScript } = require('./harness');
const THREE = require('../node_modules/three');
const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/seasons.js'], { THREE, location: { protocol: 'https:', href: 'https://localhost/', hostname: 'localhost', pathname: '/', search: '' } });
const run = s => runInCtx(ctx, s);
run(`var HOUSE = { x: -9.5, z: -15.2, w: 8.4, d: 6.3, floorY: 0.7 }; inSnow = () => true; inDeepSnow = () => true; snowOnStreet = () => false;`);
loadScript(ctx, 'js/snowgear.js');
const fresh = (tools, gear, loose = []) => run(`state.toolInventory = ${JSON.stringify(tools)}; state.toys = []; state.belongings = []; state.unstoredItems = ${JSON.stringify(loose)}; state.snowGear = ${JSON.stringify(gear)}; state.riding = null; gearPlaces(); JSON.stringify([state.snowGear, state.unstoredItems])`);
const SHOES = 'A pair of snowshoes';

test('an older game: they stand by his own door, and he sinks in until they are on his feet', () => {
  const [g] = JSON.parse(fresh([SHOES], null));
  assert.equal(g.snowshoes.at, 'stand');
  assert.ok(Math.hypot(g.snowshoes.x + 9.5, g.snowshoes.z + 12.05) < 2 && g.snowshoes.y === 0.7, JSON.stringify(g));
  const depth = () => run('snowDepthFor({ x: 6, z: -40 })'), pace = () => run('snowWalkFactor({ x: 6, z: -40 })');
  assert.equal(depth(), run('SNOW_SINK')); assert.equal(pace(), 0.28);
  run(`state.snowGear.snowshoes.at = 'feet'`);
  assert.equal(depth(), 0); assert.equal(pace(), 0.8);
});
test('just unpacked they are carried home, not on a Storehouse list; a broken or lost place is his own door again', () => {
  const [g, loose] = JSON.parse(fresh([SHOES], null, [SHOES, 'A kite']));
  assert.equal(g.snowshoes.at, 'new'); assert.deepEqual(loose, ['A kite']);
  assert.equal(run(`gearIsItem('A pair of cross-country skis') && gearIsItem('${SHOES}') && !gearIsItem('Ski goggles') && !gearIsItem('A snow shovel')`), true);
  for (const bad of [{ at: 'stand', x: null, y: 0, z: 0, ry: 0 }, { at: 'veh', veh: 'gone' }, { at: 'nowhere' }]) assert.equal(JSON.parse(fresh([SHOES], { snowshoes: bad }))[0].snowshoes.y, 0.7);
  assert.deepEqual(JSON.parse(fresh([], { snowshoes: { at: 'feet' } }))[0], {});
});
test('one set down somewhere else stays there', () => {
  const at = { at: 'stand', x: 13.8, y: 0.3, z: 5.5, ry: 0 };
  assert.deepEqual(JSON.parse(fresh([SHOES], { snowshoes: at }))[0].snowshoes, at);
});
