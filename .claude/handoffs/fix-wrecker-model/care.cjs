// refuelling at the depot, the levers, the wheel straps: where his hands are; then the tires
const play = async ({ step, arg, wait, free, own }) => {
  readyToOperate = () => true; getStuckInSnow = async () => {}; checkSnowStuck = () => {}; scheduleReturnHome = () => {}; noticeNewPlaces = async () => {}; browseInternet = async () => {}; practiseSkill = async () => false; doWhenFree = () => {};
  state.placesNoticed = Object.assign(state.placesNoticed || {}, { workshop: Date.now(), plant: Date.now() }); state.knowHow = state.knowHow || {};
  const REG = async n => { let v = state.vehicles.find(o => o.name === n); if (!v) { state.toolInventory.push(n); v = registerVehicle(n); } const r = knowHowRule(n); if (r) state.knowHow[r.key] = { at: 1 }; renderVehicles3D(); for (let i = 0; i < 100 && !vehicleMeshes[v.id]; i++) await wait(100); v.fuel = 100; return v; };
  await free(); const v = await REG('A heavy wrecker tow truck'); await wait(3000); await free(); v.fuel = 8; let cap = null; const m = vehicleMeshes[v.id], say = [];
  keloFrameHooks.push({ fn: () => { const f = Math.round(v.fuel); if (say[say.length - 1] !== state.speechBubble && say.length < 40) say.push(state.speechBubble); } });
  await step('refuel', () => own(async () => { const r = await fuelDepotRefuel(v); return JSON.stringify(r) + ' fuel ' + Math.round(v.fuel) + ' ' + say.map(s => String(s).slice(0, 70)).join(' | ').slice(0, 900); }), 700000); await free();
};
module.exports = { care: { play, arg: {}, extra: true, game: 1500 } };
