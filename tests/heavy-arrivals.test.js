'use strict';
// js/farmhaul.js: a big machine he ordered stands in its place only once nobody sees it come: neither the camera nor he himself close by (BUG-446).
// Without a camera (the tests), or for a bike, a boat, a pickup: at once, as before
const { it } = require('node:test'), assert = require('node:assert/strict'), { loadBundle } = require('./bundle-sandbox');
const run = body => JSON.parse(loadBundle().run(`(() => { renderVehicles3D = savePersistentBrainState = showToast = () => {}; const D = 'A dump truck', own = n => state.belongings.push({ name: n, category: 'vehicle' }), all = () => state.vehicles.map(v => v.name); state.vehicles = []; state.belongings = []; state.arrivals = []; let seen = true;
  ${body} })()`));
it('seen: his at once, not there yet, and his plan waits for it; out of sight: there, once', () => {
  assert.deepEqual(run(`heavyArrivalSeen = () => seen; own(D); const r = registerVehicle(D), a = [r, all(), heavyArrivalsDue()]; heavyArrivalTick(); a.push(all().length); seen = false; heavyArrivalTick(); heavyArrivalTick(); return JSON.stringify([...a, all(), heavyArrivalsDue()]);`), [null, [], true, 0, ['A dump truck'], false]);
});
it('a small one is there at once, and a big one too where nobody can see', () => {
  assert.deepEqual(run(`heavyArrivalSeen = (n, t) => seen; own('A mountain bike'); registerVehicle('A mountain bike'); seen = false; own(D); registerVehicle(D); return JSON.stringify([all(), state.arrivals]);`), [['A mountain bike', 'A dump truck'], []]);
});
it('without a camera nothing waits', () => { assert.deepEqual(run(`camera = null; own(D); registerVehicle(D); return JSON.stringify(all());`), ['A dump truck']); });
