'use strict';
// The hand tools of his outdoor jobs (js/jobtools.js, BUG-111): never out of bare ground. What he lays down lies there
// until he takes it again; the rest comes out of the Storehouse. (How his hands lay it down and take it up: tests/long-tools.test.js.)
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { createGameContext, runInCtx, loadScript } = require('./harness');
const THREE = require('../node_modules/three');
const ctx = createGameContext(['js/sitedata.js', 'js/agent.js'], { THREE, setTimeout, location: { protocol: 'https:', href: 'https://localhost/', hostname: 'localhost', pathname: '/', search: '' } });
const run = c => runInCtx(ctx, c);
run(`var log = [], carriedObject = null, scene = new THREE.Scene(), perfEvery = () => {}, sleep = async () => {};
  var PUSH = /wheelbarrow/i, pushToolKey = n => PUSH.test(n) ? 'barrow' : null, keptOnItsWheels = n => PUSH.test(n), pushToolOwned = () => 'A wheelbarrow', vehicleTypeFor = () => null;`);
loadScript(ctx, 'js/jobtools.js');
const json = s => JSON.parse(run(`JSON.stringify(${s})`));
const JS = path.join(__dirname, '..', 'js');

test('every job waits for its tool', () => {
  for (const f of fs.readdirSync(JS).filter(n => n.endsWith('.js'))) {
    const bad = fs.readFileSync(path.join(JS, f), 'utf8').split('\n').filter(l => /\bholdJobTool\(/.test(l) && !/await holdJobTool\(|function holdJobTool\(|\/\/ /.test(l));
    assert.deepEqual(bad, [], f);
  }
});

run(`ownedItemNames = () => state.belongings.map(b => b.name); buildItemModel3D = n => model(n); invalidateStoreCache = () => {};
  fetchFromStorehouse = async n => { log.push('storehouse ' + n); state.botPos = { x: 6, z: -12 }; carriedObject = model(n); return { name: n }; };
  choreGo = async (x, z) => { log.push('walk ' + x.toFixed(1) + ',' + z.toFixed(1)); state.botPos = { x, z }; return true; };
  choreStand = async (x, z) => { log.push('stand ' + x.toFixed(1) + ',' + z.toFixed(1)); state.botPos = { x, z }; return true; };
  keloHandoffSettled = async () => {}; renderAllUI = () => {}; storedItems = () => state.belongings; storeCopiesOut = () => []; state.isWalking = false;
  function model(n) { const o = new THREE.Group(); o.userData.itemName = n; return o; }
  setCarriedObject = (o, ms, opts) => {
    const was = carriedObject; carriedObject = o || null;
    if (was) { was.userData.hoStand = { ...state.botPos }; was.userData.hoYaw = 0; scene.add(was); if (!jobToolSetDown(was)) scene.remove(was); }
    if (o) log.push(opts && opts.lies ? 'takes it up' : opts && opts.from ? 'from there' : 'OUT OF NOWHERE');
  };
  pushToolTake = async k => { log.push('wheels ' + k); return true; };
  state.belongings = ['A sturdy shovel', 'A landscape rake', 'A wheelbarrow'].map(name => ({ name })); state.toolInventory = []; state.toys = []; state.unstoredItems = [];`);

test('out of the Storehouse and back; laid down for the barrow; taken up again where it lies', async () => {
  run(`state.botPos = { x: 30, z: -50 }; carriedObject = null; jobLaid.length = 0; log = [];`);
  await run(`(async () => { await holdJobTool(/shovel/i); await holdJobTool(/shovel/i); await holdJobTool(/wheelbarrow/i, 'normal'); state.botPos = { x: 33, z: -50 }; await holdJobTool(/shovel/i); await holdJobTool(/rake/i); await holdJobTool(/shovel/i); })()`);
  const log = json('log');
  assert.ok(!log.includes('OUT OF NOWHERE'), log.join(' | '));
  assert.deepEqual(log.filter(l => /^storehouse/.test(l)), ['storehouse A sturdy shovel', 'storehouse A landscape rake'], 'each fetched once: ' + log.join(' | '));
  assert.equal(log.filter(l => l === 'takes it up').length, 2);
  assert.ok(log.indexOf('walk 30.0,-50.0') === 1, 'back to his work with it: ' + log.join(' | '));
  assert.deepEqual(json('jobLaid.map(l => l.name)'), ['A landscape rake']);
});

test('goods that are right there come from there', async () => {
  run(`carriedObject = null; log = []; state.belongings.push({ name: 'A wooden crate' });`);
  await run(`holdJobTool(/crate/i, 'normal', { here: true, from: { x: 1, y: 1, z: 1 } })`);
  assert.deepEqual(json('log'), ['from there']);
});

test('BUG-530: what he goes to pick up does not stand in his way; one he cannot get to stays there, and no second one comes from the Storehouse', async () => {
  run(`storeCopiesOut = () => [{ name: 'A sturdy shovel', slot: 2, out: true }]; state.botPos = { x: 0, z: 0 }; carriedObject = null; jobLaid.length = 0; log = []; var going = null, stand0 = choreStand;
    { const o = model('A sturdy shovel'); o.userData.hoStand = { x: 5, z: 5 }; scene.add(o); jobLaid.push({ name: 'A sturdy shovel', obj: o }); } fetchFromStorehouse0 = fetchFromStorehouse; fetchFromStorehouse = async n => { log.push('storehouse ' + n); return null; };
    choreStand = async () => { going = jobToolGoing === jobLaid[0].obj; return false; };`);
  assert.equal(await run(`holdJobTool(/shovel/i)`), null);
  assert.deepEqual(json('[going, jobToolGoing, jobLaid.length, storeCopiesOut()[0].out, carriedObject]'), [true, null, 1, true, null]);
  run(`choreStand = stand0; fetchFromStorehouse = fetchFromStorehouse0; storeCopiesOut = () => []; jobLaid.length = 0;`);
});

test('BUG-530: a second one he had out when the game was saved is on its shelf after loading, not in his hands later', () => {
  run(`var two = [{ name: 'A landscape rake', slot: 7, out: true }, { name: 'A sturdy shovel', slot: 2, out: true }]; storeCopiesToPutBack = () => two.filter(c => c.out); carriedObject = null; state.riding = null; state.isSleeping = false;`);
  assert.equal(run('jobHeldAtLoad()'), true);
  assert.deepEqual(json('[carriedObject.userData.itemName, two.map(c => c.out)]'), ['A sturdy shovel', [false, true]]);
  run(`carriedObject = null; two.forEach(c => { c.out = true; }); state.isSleeping = true;`);
  assert.equal(run('jobHeldAtLoad()'), false);
  assert.deepEqual(json('[carriedObject, two.map(c => c.out)]'), [null, [false, false]]);
  run(`state.isSleeping = false;`);
});

test('the game loaded in the middle of a job: what he had out is in his hands at once; nothing when he sits in a vehicle or holds something', () => {
  run(`storeCopiesToPutBack = () => [{ name: 'A landscape rake', slot: 7 }, { name: 'A sturdy shovel', slot: 2 }]; carriedObject = null; log = []; state.riding = null; state.isSleeping = false;`);
  assert.equal(run('jobHeldAtLoad()'), true);
  assert.equal(run('carriedObject.userData.itemName'), 'A sturdy shovel');
  assert.equal(run('jobHeldAtLoad()'), false, 'his hands are full');
  run(`carriedObject = null; state.riding = 'bike'`);
  assert.equal(run('jobHeldAtLoad()'), false);
  run(`state.riding = null; storeCopiesToPutBack = () => []`);
  assert.equal(run('jobHeldAtLoad()'), false);
});

test('BUG-699: what he carries for a step of its own is in his arms only while that step runs, else it is set down by hand', async () => {
  run(`carriedObject = null; jobLaid.length = 0; log = []; storeCopiesOut = () => []; state.riding = null; state.isBusy = state.isBuilding = state.isPracticing = state.isCollectingMail = state.isSleeping = false; keloHandoffDispose = () => {};
    var began = 0, answer = false, press = () => { const o = model('A 3D printer'); Object.assign(o.userData, { jobTool: true, onFoot: true, go: async () => { began++; return answer; } }); carriedObject = o; return o; };`);
  // the step gives up: down with it, and it lies there
  run(`press()`); assert.equal(await run(`jobKeptGo()`), false); assert.deepEqual(json(`[began, carriedObject, jobLaid.map(l => l.name), state.isPracticing]`), [1, null, ['A 3D printer'], false]);
  // while the step runs nobody takes it from him; busy with something else it is not begun either
  run(`jobLaid.length = 0; press().userData.underWay = true`); assert.equal(await run(`jobKeptGo()`), false); assert.equal(run(`began`), 1); assert.equal(run(`jobKept()`), null);
  run(`carriedObject.userData.underWay = false; state.isCollectingMail = true`); await run(`jobKeptGo()`); assert.equal(run(`began`), 1); run(`state.isCollectingMail = false`);
  // an ordinary tool is none of this
  run(`carriedObject = model('A sturdy shovel'); carriedObject.userData.jobTool = true`); assert.equal(run(`jobKept()`), null); run(`carriedObject = null`);
});
test('BUG-699: the free queue and his free time wait until what is in his arms has had its step; the mail begins it in the same moment', () => {
  const r = f => fs.readFileSync(path.join(JS, f), 'utf8'), a = r('agent.js'), q = a.slice(a.indexOf('function runFreeQueue'), a.indexOf('function runFreeQueue') + 1600);
  assert.ok(q.indexOf('jobKeptGo(); return;') > 0 && q.indexOf('jobKeptGo(); return;') < q.indexOf('freeQueue.findIndex'));
  assert.match(r('postoffice.js'), /state\.isCollectingMail = false;\n\s+if \(typeof jobKeptGo === 'function'\) jobKeptGo\(\);/);
  assert.match(r('storehouse.js'), /printerNotShelved\(i\.name\)/); assert.match(r('printer.js'), /delete p\.laid;\n\s+if \(typeof invalidateStoreCache/);
});

test('a tool for a job somewhere else: from the Storehouse straight on, not back to where he thought of it first (axe to the lookout, 400 u, then to the tree)', async () => {
  run(`state.botPos = { x: -136, z: -304 }; carriedObject = null; jobLaid.length = 0; log = []; state.belongings = [{ name: 'An axe' }];`);
  assert.equal(await run(`holdJobTool({ test: n => n === 'An axe' }, 'normal', { onward: true })`), 'An axe');
  assert.deepEqual(json('log'), ['storehouse An axe', 'OUT OF NOWHERE']);   // (the stand-in Storehouse hands it over like that)
  assert.match(fs.readFileSync(path.join(JS, 'landscape.js'), 'utf8'), /holdJobTool\(\{ test: n => n === axe \}, 'normal', \{ onward: true \}\)/);
});

test('gloves that hang out of doors: the card says the way till he is there; the quarry shift names the quarry', () => {
  const g = fs.readFileSync(path.join(JS, 'leathergloves.js'), 'utf8'), a = g.indexOf('function glovePlaceCtx'), b = g.indexOf('const gloveHandsFull');
  run(`var steps = []; keloStepAt = (t, p, at) => steps.push([t, p, at.x]);` + g.slice(a, b) + `; state.moodTitle = 'before';`);
  run(`glovePlaceCtx({ gloves: 'leather', at: { x: 5, z: 6, ry: 0 } }).say('Pulling the leather work gloves on');`);
  assert.deepEqual(json('[steps, state.moodTitle]'), [[['Pulling the leather work gloves on', 'my work gloves', 5]], 'before']);
  run(`glovePlaceCtx({ gloves: 'leather', inside: {}, at: { x: 5, z: 6, ry: 0 } }).say('Pulling the leather work gloves on');`);
  assert.deepEqual(json('[steps.length, state.moodTitle]'), [1, 'Pulling the leather work gloves on']);
  assert.match(fs.readFileSync(path.join(JS, 'quarry.js'), 'utf8'), /quarryJobActive = true;\s*state\.currentLocKey = 'custom'; state\.customPlaceName = 'the Stone Quarry'/);
});

test('the way back from the charge is said as a way, and the card names the shot again once he stands there', () => {
  const b = fs.readFileSync(path.join(JS, 'blasting.js'), 'utf8'), way = b.indexOf("state.moodTitle = 'Walking back to the firing point'"), there = b.indexOf("state.moodTitle = forQuarry ?", way);
  assert.ok(way > 0 && b.indexOf('waitForDriveArrival(', way) < there, 'way, walk, then the shot');
});

test('each step of the quarry says the way to it first, and the place', async () => {
  const q = fs.readFileSync(path.join(JS, 'quarry.js'), 'utf8'), a = q.indexOf('async function quarryWorkAt'), b = q.indexOf('// What is still missing for the next step');
  run(`var order = []; keloStepAt = (t, p) => order.push('way ' + t + ' / ' + p); farmGo = async () => { order.push('goes, place ' + state.customPlaceName); return true; }; jobPhase = async () => {}; state.customPlaceName = 'Okanagan Post Office';` + q.slice(a, b));
  assert.equal(await run(`quarryWorkAt({ x: 1, z: 2 }, 0, 'working', 'Shutting down the crusher')`), true);
  assert.deepEqual(json('order'), ['way Shutting down the crusher / the quarry', 'goes, place the Stone Quarry']);
});
