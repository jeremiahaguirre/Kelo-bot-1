'use strict';
// BUG-452: an empty pickup was driven to the pump: it stopped before it had moved, asked for fuel, and was driven again, 105 times in a quarter of an hour, and
// nothing else got done. An empty machine is never driven: a can first; and one that could not be filled is left alone for a while (js/fueldepot.js)
const { it } = require('node:test'), assert = require('node:assert/strict'), { loadBundle } = require('./bundle-sandbox');
const play = body => loadBundle().run(`(async () => { renderAllUI = renderVehicles3D = savePersistentBrainState = showToast = setCarriedObject = () => {}; buildItemModel3D = () => ({}); fuelDepotGroup = {}; fuelPause = async () => {}; getIslandGroundHeight = () => 0;
  state.knowHow = {}; GEAR_KNOWHOW.forEach(k => { state.knowHow[k.key] = { at: 1 }; }); if (typeof fuelCanTake === 'function') { fuelCanTake = fuelCanBack = async () => {}; fuelCanRide = () => () => {}; }
  state.riding = null; state.isBusy = state.isBuilding = state.isPracticing = state.isSleeping = state.isCollectingMail = false; keloIsFree = () => !state.isPracticing; boardingSpot = v => ({ x: v.x, z: v.z }); state.requestsToUser = []; state.activityCooldowns = {};
  let walks = true, now = 1e12; Date.now = () => now; waitForArrival = async () => { if (walks) state.botPos = { ...state.targetPos }; }; const drives = []; driveVehicle = async (v, p) => { drives.push([v.name, fuelLeft(v)]); if (!(fuelLeft(v) > 0)) return false; v.x = p.x; v.z = p.z; return true; };
  const D = fuelDepotState(); D.diesel = D.gasoline = 30000; ${body} })()`).then(JSON.parse);
it('every machine that runs on the depot\'s fuel, its tank empty, far off: filled, and never driven empty', async () => {
  const r = await play(`const out = [], names = ['A dump truck', 'A pickup truck', 'A KX308 excavator', 'A concrete mixer truck', 'A snowmobile', 'Home-built go-kart', 'Home-built ultralight airplane', 'A heavy wrecker tow truck',
      'A low-loader: a heavy-haul tractor unit with a detachable-gooseneck lowboy trailer', ...Object.values(RW_GEAR).filter(g => g.kind === 'vehicle').map(g => g.ask), ...Object.values(FARM_MACHINES).map(m => m.ask)];
    for (const name of new Set(names)) { const v = { id: 'v', name, x: 360, z: -90, rotY: 0, fuel: 0, kind: (vehicleTypeFor(name) || {}).kind }; if (!FUEL_DEPOT_FUELS.includes(fuelNeededBy(v))) continue; state.vehicles = [v]; drives.length = 0; let ok = false; for (let i = 0; i < 4 && !ok; i++) ok = await fuelDepotRefuel(v);
      out.push({ name, ok, full: fuelNeedL(v) < 1, empty: drives.filter(d => !(d[1] > 0)).length }); } return JSON.stringify(out);`);
  assert.ok(r.length >= 12, r.map(q => q.name).join());
  for (const q of r) assert.deepEqual([q.ok, q.full, q.empty], [true, true, 0], q.name);
});
it('one that cannot be filled is tried once, not again until the pause is over, whoever asks; another one gets its turn', async () => {
  const r = await play(`const v = { id: 'p', name: 'A pickup truck', x: 24, z: -5, fuel: 0 }, w = { id: 's', name: 'A snowmobile', x: 20, z: 0, fuel: 100 }; state.vehicles = [v, w]; let n = 0; const seen = [], base = fuelDepotRefuel; fuelDepotRefuel = async (q, ...a) => { n++; seen.push(q.id); return base(q, ...a); };
    const jobs = []; doWhenFree = f => { jobs.push(f); }; const run = async () => { while (jobs.length) await jobs.shift()(); }; walks = false; state.botPos = { x: 0, z: 0 };
    for (let i = 0; i < 20; i++) { requestFuel('gasoline', 'empty', v); fuelDepotTick(); await run(); now += 8500; } const first = n; w.fuel = 0; walks = true; requestFuel('gasoline', 'empty', w); await run(); const second = seen.slice(first);
    now += ACTIVITY_COOLDOWN_MS; fuelDepotTick(); await run(); return JSON.stringify([first, second, seen.at(-1), v.fuel > 99]);`);
  assert.deepEqual(r, [1, ['s'], 'p', true]);
});
