'use strict';
// js/farmhaul.js: goods for the farm from the Post Office. A truck that does not get there comes home and he goes on foot next time; a trip that came to nothing is not begun again at once (BUG-442)
const { it } = require('node:test'), assert = require('node:assert/strict'), { loadBundle } = require('./bundle-sandbox');
const play = body => loadBundle().run(`(async () => { state.farm = farmDefaultState(); state.farm.site = { ...FARM_SITE_CANDIDATES.find(s => s.id === 'east'), y: 1.3 }; const F = state.farm, H = farmToHaul(), log = [], truck = { id: 'gt', name: FARM_MACHINES.truck.ask, x: 380, z: -90 };
  state.vehicles = [truck]; farmMachineOf = k => (k === 'truck' ? truck : null); farmVehicleBlock = () => null; farmPause = async () => {}; farmSay = () => () => {}; farmLog = renderAllUI = savePersistentBrainState = setCarriedObject = () => {}; holdJobTool = async () => null;
  farmBoard = async v => { state.riding = v.id; return true; }; farmUnboard = async () => { state.riding = null; }; farmPark = async () => { log.push('home'); state.riding = null; return true; }; farmGo = async () => { log.push('on foot'); return true; };
  const po = farmPostOfficeSpot(); H.seed_wheat = 1000; F.stock.seed_wheat = 0; ${body} })()`).then(JSON.parse);
const drive = off => `farmDrive = async (v, q) => { const out = q.x === po.x; log.push('truck'); state.botPos = out ? { x: po.x + ${off}, z: po.z } : { ...q }; return !out; }; const once = async () => { const r = await farmHaulSupplies(); return [r === true, F.stock.seed_wheat, H.seed_wheat || 0, Boolean(F.haulOnFoot)]; };`;
it('a step short of the spot is there: loaded and brought out by truck', async () => { assert.deepEqual(await play(drive(0.9) + 'return JSON.stringify([await once(), log]);'), [[true, 1000, 0, false], ['truck', 'truck']]); });
it('held at the edge of the town: nothing booked, the truck home; next time on foot, booked, and the truck again after that', async () => {
  assert.deepEqual(await play(drive(55) + 'const a = await once(), b = await once(); H.seed_wheat = 500; log.push("|"); await farmHaulSupplies(); return JSON.stringify([a, b, log]);'), [[false, 0, 1000, true], [true, 1000, 0, false], ['truck', 'home', 'on foot', 'on foot', '|', 'truck', 'home']]);
});
it('a trip that came to nothing is begun again only after 30 minutes of his day', async () => {
  const r = await play(`let n = 0, now = 1e12; Date.now = () => now; keloIsFree = () => true; farm2Started = () => false; farmHaulSupplies = async () => { n++; return { type: 'time' }; }; const tick = async ms => { now += ms; farmHaulSuppliesTick(); for (let i = 0; i < 12; i++) await null; return n; }, T = jobMinutesMs(30);
    return JSON.stringify([await tick(0), await tick(5000), await tick(T - 10000), await tick(10000)]);`);
  assert.deepEqual(r, [1, 1, 1, 2]);
});
