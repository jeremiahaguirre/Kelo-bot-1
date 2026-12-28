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
