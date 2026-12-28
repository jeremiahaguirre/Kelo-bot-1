const own = n => { if (!ownedItemNames().includes(n)) state.belongings.push({ name: n, category: 'vehicle', at: Date.now() }); if (!state.vehicles.some(v => v.name === n)) registerVehicle(n); };
own('A hot air balloon'); buildWorkshop3D(); if (!wnBuilt.north) buildNorthBuilding3D(); GEAR_KNOWHOW.forEach(r => { state.knowHow[r.key] = { at: Date.now(), from: 'x', how: '' }; });
const v = state.vehicles.find(x => /balloon/i.test(x.name)); v.fuel = 100; windOverride = 'breeze'; readyToOperate = () => true;
const N = (...a) => window.__notes.push(a.join(' '));
if (FROM) { v.x = 54; v.z = 17; } renderVehicles3D(); await wait(3000); put(v.x + 6, v.z - 3); await wait(500);
const t = setInterval(() => { while (flyLog.length) { const n = flyLog.shift(); N('LOG', JSON.stringify(n)); } }, 500);
N('START', v.x, v.z, 'wind', windNow().angle.toFixed(2), windNow().strength.toFixed(2));
const r = FROM ? await returnVehicleHome(v) : await flyBalloon(); N('ENDED', r, v.x.toFixed(1), v.z.toFixed(1), state.moodTitle, '| him', state.botPos.x.toFixed(1), state.botPos.z.toFixed(1), '| ' + (state.diaryEntries[0] || {}).text);
await wait(12000); window.__over = true; return 'end';
