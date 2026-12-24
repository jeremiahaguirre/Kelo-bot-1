'use strict';
// js/farmhaul.js: goods for the farm from the Post Office by the farm truck, which stops on the shore gravel (BUG-440); a truck that does not get
// there comes home and the next trip is made on foot; a trip that came to nothing is not begun again at once (BUG-442)
const { it } = require('node:test'), assert = require('node:assert/strict'), { loadBundle } = require('./bundle-sandbox');
const play = body => loadBundle().run(`(async () => { state.farm = farmDefaultState(); state.farm.site = { ...FARM_SITE_CANDIDATES.find(s => s.id === 'east'), y: 1.3 }; const F = state.farm, H = farmToHaul(), log = [], truck = { id: 'gt', name: FARM_MACHINES.truck.ask, x: 380, z: -90 };
  state.vehicles = [truck]; farmMachineOf = k => (k === 'truck' ? truck : null); farmVehicleBlock = () => null; farmPause = async () => {}; farmSay = () => () => {}; farmLog = renderAllUI = savePersistentBrainState = setCarriedObject = () => {}; holdJobTool = async () => null;
  farmBoard = farmDrive = async () => { log.push('truck'); return false; }; let there = true; farmGo = async () => { log.push('on foot'); return there; };
  H.seed_wheat = 1000; F.stock.seed_wheat = 0; ${body} })()`).then(JSON.parse);
const byTruck = `const S = farmHaulStop(truck), seen = []; let gets = true; farmHaulPark = async () => { log.push('bay'); state.riding = null; return true; }; farmUnboard = async () => { state.riding = null; };
  farmBoard = async v => { state.riding = v.id; return true; }; farmDrive = async (v, q) => { log.push(q.x === S.x ? 'to the stop' : 'home by the road'); return gets; };`;
it('by truck: to the stop outside the town, piece by piece to its box, home into its bay, into the shed, and only then on the books', async () => {
  const r = await play(byTruck + `farmGo = async () => { log.push(F.stock.seed_wheat); return true; }; const r = await farmHaulSupplies(); return JSON.stringify([r === true, F.stock.seed_wheat, H.seed_wheat || 0, log.filter(q => typeof q === 'string'), log.filter(q => typeof q === 'number'), inTownNoVehicles(S.x, S.z, 7)]);`);
  assert.deepEqual(r, [true, 1000, 0, ['to the stop', 'home by the road', 'home by the road', 'bay'], Array(24).fill(0), false]);
});
it('a truck that does not get there: home, nothing booked, half an hour; the next trip on foot, and the truck again after that', async () => {
  const r = await play(byTruck + `gets = false; const a = await farmHaulSupplies(); const one = [a === true, F.stock.seed_wheat, H.seed_wheat, F.haulOnFoot, farmHaulWaits(), log.splice(0)]; const b = await farmHaulSupplies(); return JSON.stringify([one, b === true, F.stock.seed_wheat, Boolean(F.haulOnFoot), log]);`);
  assert.deepEqual(r, [[false, 0, 1000, true, false, ['to the stop', 'bay']], true, 1000, false, ['on foot', 'on foot']]);
});
it('the stop is one no other vehicle stands on', async () => {
  assert.deepEqual(await play(`const a = farmHaulStop(truck); state.vehicles.push({ id: 'p', x: a.x + 4, z: a.z }); const b = farmHaulStop(truck); return JSON.stringify([Math.hypot(b.x - a.x - 4, b.z - a.z) >= 13, FARM_HAUL_STOPS.every(([x, z]) => !inTownNoVehicles(x, z, 7))]);`), [true, true]);
});
it('a trip that came to nothing books nothing and waits half an hour of his day, in both of the farm\'s stages', async () => {
  const r = await play(`let now = 1e12; Date.now = () => now; there = false; F.haulOnFoot = true; const waits = () => farmHaulWaits(), T = jobMinutesMs(30), out = [waits()];
    const r = await farmHaulSupplies(); out.push(r === true, r.until - now === T, F.stock.seed_wheat, H.seed_wheat, waits()); now += T - 1000; out.push(waits()); now += 2000; out.push(waits()); return JSON.stringify(out);`);
  assert.deepEqual(r, [true, false, true, 0, 1000, false, false, true]);
});
it('the free-time look does not begin it again before that', async () => {
  const r = await play(`let n = 0, now = 1e12; Date.now = () => now; keloIsFree = () => true; farm2Started = () => false; farmHaulSupplies = async () => { n++; return farmHaulLater('x'); }; const tick = async ms => { now += ms; farmHaulSuppliesTick(); for (let i = 0; i < 12; i++) await null; return n; }, T = jobMinutesMs(30);
    return JSON.stringify([await tick(0), await tick(5000), await tick(T - 10000), await tick(10000)]);`);
  assert.deepEqual(r, [1, 1, 1, 2]);
});
