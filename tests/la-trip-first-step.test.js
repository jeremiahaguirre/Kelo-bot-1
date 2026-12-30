'use strict';
// Each Kuber ride began with a leap of the lens, 3 to 4.6 u in one frame (2026-12-30): the trip's camera counted the time since it last had the view as its first step (js/latrip.js laInstallHooks)
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const S = fs.readFileSync(path.join(__dirname, '../js/latrip.js'), 'utf8'), i = S.indexOf("      if (typeof exploreCameraUpdate === 'function') {\n        const orig"), j = S.indexOf("      if (typeof basementCamClaims === 'function') {", i);
test('the trip camera takes the view: its first step is one frame, the next go by the clock', () => {
  assert.ok(i > 0 && j > i); const steps = [], c = vm.createContext({ Math, performance: { now: () => c.T }, T: 1000, laTrip: { camLast: 10, kuber: {} }, laCamFrame: dt => { steps.push(dt); return true; }, state: {}, exploreCam: {}, exploreCameraUpdate: () => true });
  vm.runInContext(S.slice(i, j) + 'globalThis.go = exploreCameraUpdate;', c); c.go(); c.T += 33; c.go(); c.laTrip.kuber = null; c.T += 9000; c.go(); c.laTrip.kuber = {}; c.T += 33; c.go();
  assert.ok(Math.abs(steps[0] - 1 / 60) < 1e-9, String(steps[0])); assert.ok(Math.abs(steps[1] - 0.033) < 1e-9); assert.ok(Math.abs(steps[2] - 1 / 60) < 1e-9, 'the second ride too');
});
