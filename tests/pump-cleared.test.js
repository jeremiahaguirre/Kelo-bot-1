'use strict';
// BUG-544: the full roller still stood at the pump after a reload, and he drove up behind it with the next one again and again
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');
test('what stands at the pump goes home before the next one is driven there; what cannot go is no reason to try', async () => {
  const { run } = loadBundle();
  const r = JSON.parse(await run(`(async () => { const P = FUEL_DEPOT.pumps.diesel, out = [], bay = { x: 70, z: -158 }, full = { id: 'a', name: 'A single-drum vibratory soil compactor', x: P.x + 0.3, z: P.z - 5, fuel: 100 }, low = { id: 'b', name: 'A tandem vibratory asphalt roller', x: 0, z: -161, fuel: 10 };
    state.vehicles = [full, low]; state.riding = null; homeBayFor = () => bay; out.push(fuelAtPump('diesel', low).id, fuelAtPump('diesel', full)); full.x = 70; full.z = -158; out.push(fuelAtPump('diesel', low)); full.x = P.x; full.z = P.z - 5;
    let job = null, can = true; const did = []; doWhenFree = f => { job = f; }; fuelRestUntil = 0; fuelDepotNext = () => low; fuelCooling = v => did.includes('cool depot:' + v.id); coolDownActivity = k => did.push('cool ' + k); returnVehicleHome = async v => { did.push('home ' + v.id); return can; }; fuelDepotRefuel = async v => { did.push('fuel ' + v.id); v.fuel = 100; return true; };
    fuelDepotQueue('diesel'); await job(); out.push(did.splice(0).join()); can = false; low.fuel = 10; fuelRestUntil = 0; fuelDepotQueue('diesel'); await job(); out.push(did.join()); return JSON.stringify(out); })()`));
  assert.deepEqual(r, ['a', null, null, 'home a,fuel b', 'home a,cool depot:b']);
});
