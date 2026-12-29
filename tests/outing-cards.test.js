'use strict';
// What his card says when he has landed, and when the surfboard is back (js/aircockpit.js, js/lacoast.js)
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm');
const src = f => fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8');
test('the balloon is walked round before it leaves, not again for the way home', async () => {
  const s = src('aircockpit.js'), a = s.indexOf("if (typeof driveVehicle === 'function') {\n  const airBaseDrive"), b = s.indexOf("if (typeof flyPlaneCircuit === 'function')");
  const c = vm.createContext({ now: 0, walks: [], out: true, state: {}, flyKindOf: v => v.k, console });
  c.performance = { now: () => c.now };
  vm.runInContext("const AIR_SAME_OUTING_MS = 60000, airLanded = { id: null, at: 0 }; async function airPreflight(v) { walks.push(v.id); } var driveVehicle = async () => out;\n" + s.slice(a, b), c);
  const v = { id: 'b', k: 'balloon' }, go = q => vm.runInContext('driveVehicle', c)(q || v);
  await go(); c.now += 1500; await go(); assert.deepEqual(c.walks, ['b']);
  c.now += 240000; await go(); assert.equal(c.walks.length, 2);                      // (minutes later: looked over again)
  await go({ id: 'h', k: 'helicopter' }); assert.equal(c.walks.length, 3);            // (another one)
  c.out = false; c.now += 90000; await go(); c.now += 1000; await go(); assert.equal(c.walks.length, 5);   // (it never flew: that was no landing)
});
test('the board handed back, his card does not go on bringing it', () => {
  const s = src('lacoast.js'), i = s.indexOf('laSurfRackGive(s, rental, P); carrying = false'), j = s.indexOf('laShowRoomOf(s, false)', i);
  assert.ok(i > 0 && /state\.moodTitle = 'Leaving the surf shop'/.test(s.slice(i, j)));
});
test('rehearsing he goes from mark to mark with his lines, and the picture is from the front of the set', async () => {
  const s = src('lastudio.js'), a = s.indexOf('async function laPrepareTake('), b = s.indexOf('// The view of a shoot is from behind the film camera');
  const c = vm.createContext({ now: 0, Math, Promise, state: { moodTitle: 'Shooting' }, indoorTrip: { pose: null }, laTrip: {}, here: { x: 9, z: 9 }, said: [], went: [], LA_ORIGIN: { x: 12000, z: 0 }, String });
  c.performance = { now: () => c.now }; c.jobMinutesMs = m => m * 30000; c.laHere = () => c.here; c.laFace = () => {}; c.keloAction = () => true; c.THREE = { Vector3: class { constructor(x, y, z) { Object.assign(this, { x, y, z }); } } };
  c.laWait = async ms => { c.now += ms; c.said.push(c.state.speechBubble); }; c.laWalkLocal = async p => { c.now += 1500; c.here = p[0]; c.went.push(p[0].x); };
  vm.runInContext(s.slice(a, b), c);
  const R = { at: i => ({ x: i * 2, z: 0 }), yaw: 0, floor: 0, beats: [{ mark: 0, act: 'greet', line: 'One' }, { mark: 1, act: 'inspect', line: 'Two' }, { mark: 2, line: 'Three' }] };
  c.R = R; assert.equal(await vm.runInContext('laPrepareTake(1, R)', c), true);
  assert.ok(c.now >= 27000 && c.now < 30000, String(c.now));                        // (each line once: a take needs no more, Jeremiah 2026-12-29)
  assert.deepEqual(c.went, [0, 2, 4]); assert.ok(c.said.some(t => /Three/.test(t)));
  assert.ok(c.laTrip.shot.pos.z > 5 && Math.abs(c.laTrip.shot.pos.x - 12002) < 1.5); assert.equal(c.state.moodTitle, 'Shooting'); assert.equal(c.indoorTrip.pose, null);
});
test('his tricks at the lake are on dry sand', () => {
  const s = src('hobbies.js'), a = s.indexOf('function hobbyDryZ('), b = s.indexOf('async function practiceHobby');
  const z = vm.runInNewContext(s.slice(a, b) + '\nhobbyDryZ(4, 13.9)', { WATER_LEVEL: -0.18, getAnalyticalGroundHeight: (x, q) => (12 - q) * 0.1, Math });
  assert.ok((12 - (z + 0.9)) * 0.1 > -0.06 && z > 10, String(z));
});
test('a wall his own view had faded comes back while LA frames the shot', () => {
  const s = src('latrip.js'), i = s.indexOf('if (laCamFrame(dt)) {'), line = s.slice(i, s.indexOf('\n', i));
  const run = own => { let rest = 0; const r = vm.runInNewContext(`(dt => { ${line} return false; })(0.016)`, { laTrip: {}, laCamFrame: () => own, fcamFadeRest: d => { rest += d; } }); return [r, rest]; };
  assert.deepEqual(run(true), [true, 0.016]); assert.deepEqual(run(false), [false, 0]);
});
