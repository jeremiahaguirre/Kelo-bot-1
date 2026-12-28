// His friends step out of the way of a machine that is moving (the electric forklift backed 1.1 m into the robot friend with a pallet, 2026-12-28)
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm');
const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'companions.js'), 'utf8'), a = src.indexOf('const COMPANION_VEHICLE'), b = src.indexOf('\n    }\n', src.indexOf('function companionFromVehicles')) + 7;
const world = () => { const m = { position: { x: 0, z: 0 }, rotation: { y: -Math.PI / 2 } }, ctx = { Math, Map, companionGameClock: 10, state: { vehicles: [{ id: 'f' }], riding: null }, vehicleMeshes: { f: m }, drvSize: () => ({ len: 4, half: 1, cx: 0 }) };   // (looks along +z)
  vm.createContext(ctx); vm.runInContext(src.slice(a, b), ctx); return { ctx, m, at: (x, z) => ctx.companionFromVehicles({ pos: { x, z } }, { x: 0, z: 0 }) }; };

test('a parked machine pushes nobody', () => { const w = world(); assert.deepEqual({ ...w.at(0.5, -3) }, { x: 0, z: 0 }); });
test('one that moves: aside, away from its line, before and behind it', () => {
  const w = world(); w.at(0, 0); w.m.position.z = -0.2;
  for (const z of [-4, 0, 4]) { const r = w.at(0.5, z), l = w.at(-0.5, z); assert.ok(r.x > 1 && l.x < -1, 'aside at ' + z); assert.ok(Math.abs(r.z) < 1e-9, 'not along its way'); }
  assert.equal(w.at(3, 0).x, 0, 'beside it, clear'); assert.equal(w.at(0.5, -9).x, 0, 'far behind');
  w.ctx.companionGameClock = 20; assert.equal(w.at(0.5, 0).x, 0, 'it has stood a while');
  w.ctx.state.riding = 'f'; assert.ok(w.at(0.5, 0).x > 1, 'but not while he sits in it');
});
test('it goes into every step they take', () => { const f = src.slice(src.indexOf('function companionSeparation'), src.indexOf('function companionStep')); assert.match(f, /return companionFromVehicles\(c, out\)/); });
