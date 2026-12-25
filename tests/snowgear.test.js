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
test('before a ride: across his back on a bike, in a pickup\'s bed, else they stay standing; what he carries goes down first', async () => {
  const fs = require('node:fs'), path = require('node:path'), read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
  run(`var did = []; var vehicleTypeFor = n => ({ kind: /scooter/.test(n) ? 'scooter' : 'pickup' }); var bed = null;
    gearVehBed = () => bed; gearWallSpot = () => null; gearOff = async (kind, to) => { did.push(to); return true; }; state.isWalking = false;`);
  const board = async (name, b) => { run(`did = []; bed = ${JSON.stringify(b)}; state.riding = null; state.snowGear = { snowshoes: { at: 'feet' } }`); const r = await run(`snowGearAboard({ id: 'v', name: '${name}' })`); return [r, run('did.join()')]; };
  assert.deepEqual(await board('An e-scooter', null), [true, 'back']);
  assert.deepEqual(await board('A pickup', { x: 0, y: 1, z: 0 }), [true, 'veh']);
  assert.deepEqual(await board('A dump truck', null), [true, 'stand']);
  run(`state.snowGear.snowshoes.at = 'stand'`);
  assert.equal(await run(`snowGearAboard({ id: 'v', name: 'A pickup' })`), false);
  // everything that boards a vehicle or starts a way indoors asks first
  for (const [f, re] of [['js/vehicles.js', /async function keloWalkUpTo[\s\S]{0,700}snowGearAboard\(v\)/], ['js/trips.js', /async function tripBoard[\s\S]{0,500}keloWalkUpTo\(v\)/], ['js/basements.js', /async function runIndoorTrip[\s\S]{0,900}snowGearOffFirst\(\)/], ['js/workshopbuilding.js', /async function runWorkshopVisit[\s\S]{0,4200}snowGearOffFirst\(\)/], ['js/latrip.js', /snowGearOffFirst\(\)/], ['js/weather.js', /snowGearOffFirst\(\)/]]) assert.match(read(f), re, f);
});
test('on a vehicle or on him they are in no vehicle\'s way, standing somewhere they are; and never on a low-loader\'s deck (BUG-545)', () => {
  const ctx2 = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/seasons.js'], { THREE, location: { protocol: 'https:', href: 'https://localhost/', hostname: 'localhost', pathname: '/', search: '' } }), go = s => runInCtx(ctx2, s);
  go(`var HOUSE = { x: -9.5, z: -15.2, w: 8.4, d: 6.3, floorY: 0.7 }; inDeepSnow = () => true;`);
  loadScript(ctx2, 'js/snowgear.js');
  go(`var keloGroup = new THREE.Group(), keloIkShown = () => true, truck = new THREE.Group(), deck = new THREE.Group(), vehicleMeshes = { v: truck };
    deck.position.x = -4; const slab = new THREE.Mesh(new THREE.BoxGeometry(12, 0.2, 3)); slab.position.set(-8, 1, 0); deck.add(slab); truck.add(deck); truck.userData.trailer = deck;
    gearParts.skis = [new THREE.Group(), new THREE.Group()]; state.botPos = { x: -12, z: 4 };`);
  assert.equal(go(`gearVehBed('skis', { id: 'v' })`), null);
  assert.ok(go(`truck.userData.trailer = null; gearVehBed('skis', { id: 'v' })`), 'the same bed on a truck of one piece will do');
  const way = at => go(`state.snowGear = { skis: Object.assign({ veh: 'v', on: { x: -12, y: 1.1, z: 0 }, x: 9, y: 0, z: 9, ry: 0, still: true }, { at: '${at}' }) }; gearFrame(); gearParts.skis.every(o => o.userData.vsVehicle)`);
  assert.deepEqual(['veh', 'back', 'hands', 'stand', 'ground'].map(way), [true, true, true, false, false]);
  // an older game's, on the deck: a quarter turn of the trailer about its kingpin takes them round with it
  way('veh'); go(`truck.userData.trailer = deck; deck.rotation.y = Math.PI / 2; truck.updateMatrixWorld(true); gearFrame()`);
  const p = JSON.parse(go(`JSON.stringify(gearParts.skis[0].position)`));
  assert.ok(Math.abs(p.x + 4) < 0.5 && Math.abs(p.z - 8) < 0.3, JSON.stringify(p));
});

test('what he takes off at a vehicle stands clear of it and of the way it sets off', () => {
  run(`var vehicleMeshes = {}, drvSize; state.vehicles = [{ id: 'c', name: 'A jaw crusher', kind: 'crusher', x: 135, z: -95 }, { id: 't', name: 'A dump truck', kind: 'truck', x: 300, z: 300 }];
    for (const v of state.vehicles) { const m = new THREE.Group(); m.isObject3D = true; m.position.set(v.x, 0, v.z); m.rotation.y = 0; vehicleMeshes[v.id] = m; }
    drvSize = v => v.kind === 'crusher' ? { len: 18, half: 2.4, cx: 0, tracked: false } : { len: 12, half: 2.2, cx: 0, tracked: false };`);
  const clear = (x, z, id) => run(`gearClearOfVehicles(${x}, ${z}, state.vehicles.find(v => v.id === '${id}'))`);
  assert.equal(clear(132.6, -94.4, 'c'), false);   // where they stood and held it
  assert.equal(clear(135, -95 + 9, 'c'), false);   // beside it, but its end comes round there
  assert.equal(clear(135, -95 + 10.2, 'c'), true);
  assert.equal(clear(135, -95 + 3.5, ''), true);   // it stays where it is: beside it will do
  assert.equal(clear(300 + 12, 300, 't'), false);  // before the truck
  assert.equal(clear(300, 300 + 3.6, 't'), true);  // beside it
});
