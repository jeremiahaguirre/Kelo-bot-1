'use strict';
// js/farmhaul.js: goods for the farm from the Post Office are brought out on foot, never by the farm truck (it finds no way to the door, BUG-440);
// a trip that came to nothing is not begun again at once (BUG-442)
const { it } = require('node:test'), assert = require('node:assert/strict'), { loadBundle } = require('./bundle-sandbox');
const play = body => loadBundle().run(`(async () => { state.farm = farmDefaultState(); state.farm.site = { ...FARM_SITE_CANDIDATES.find(s => s.id === 'east'), y: 1.3 }; const F = state.farm, H = farmToHaul(), log = [], truck = { id: 'gt', name: FARM_MACHINES.truck.ask, x: 380, z: -90 };
  state.vehicles = [truck]; farmMachineOf = k => (k === 'truck' ? truck : null); farmVehicleBlock = () => null; farmPause = async () => {}; farmSay = () => () => {}; farmLog = renderAllUI = savePersistentBrainState = setCarriedObject = () => {}; holdJobTool = async () => null;
  farmBoard = farmDrive = async () => { log.push('truck'); return false; }; let there = true; farmGo = async () => { log.push('on foot'); return there; };
  H.seed_wheat = 1000; F.stock.seed_wheat = 0; ${body} })()`).then(JSON.parse);
it('with a farm truck too he goes on foot, there and back, and the goods are on the books once', async () => {
  assert.deepEqual(await play("const r = await farmHaulSupplies(); return JSON.stringify([r === true, F.stock.seed_wheat, H.seed_wheat || 0, log]);"), [true, 1000, 0, ['on foot', 'on foot']]);
});
it('a trip that came to nothing books nothing and waits half an hour of his day, in both of the farm\'s stages', async () => {
  const r = await play(`let now = 1e12; Date.now = () => now; there = false; const waits = () => farmHaulWaits(), T = jobMinutesMs(30), out = [waits()];
    const r = await farmHaulSupplies(); out.push(r === true, r.until - now === T, F.stock.seed_wheat, H.seed_wheat, waits()); now += T - 1000; out.push(waits()); now += 2000; out.push(waits()); return JSON.stringify(out);`);
  assert.deepEqual(r, [true, false, true, 0, 1000, false, false, true]);
});
it('the free-time look does not begin it again before that', async () => {
  const r = await play(`let n = 0, now = 1e12; Date.now = () => now; keloIsFree = () => true; farm2Started = () => false; farmHaulSupplies = async () => { n++; return farmHaulLater('x'); }; const tick = async ms => { now += ms; farmHaulSuppliesTick(); for (let i = 0; i < 12; i++) await null; return n; }, T = jobMinutesMs(30);
    return JSON.stringify([await tick(0), await tick(5000), await tick(T - 10000), await tick(10000)]);`);
  assert.deepEqual(r, [1, 1, 1, 2]);
});
