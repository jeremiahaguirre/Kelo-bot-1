const own = n => { if (!ownedItemNames().includes(n)) state.belongings.push({ name: n, category: 'vehicle', at: Date.now() }); if (!state.vehicles.some(v => v.name === n)) registerVehicle(n); };
own('A hot air balloon'); buildWorkshop3D(); if (!wnBuilt.north) buildNorthBuilding3D(); GEAR_KNOWHOW.forEach(r => { state.knowHow[r.key] = { at: Date.now(), from: 'x', how: '' }; });
const v = state.vehicles.find(x => /balloon/i.test(x.name)); v.fuel = 100; state.knowsWindDanger = true; windOverride = 'windy'; v.x = AT[0]; v.z = AT[1]; renderVehicles3D(); put(-6, -8);
const N = (...a) => window.__notes.push(a.join(' ')); setInterval(() => { while (flyLog.length) N('LOG', JSON.stringify(flyLog.shift())); }, 500);
const s0 = scheduleReturnHome; scheduleReturnHome = x => { N('FETCH asked', x.name, windNow().key); return s0(x); }; flyFetchAt = performance.now() - FLY_FETCH_MS + 12000;
await wait(20000); N('STRONG WIND, balloon at', v.x, v.z, state.moodTitle); windOverride = 'breeze'; flyFetchAt = performance.now() - FLY_FETCH_MS + 5000;
for (let i = 0; i < 600 && Math.hypot(v.x + 100, v.z + 62) > 2.2; i++) await wait(500); await wait(9000); N('ENDED', v.x.toFixed(1), v.z.toFixed(1), 'him', state.botPos.x.toFixed(1), state.botPos.z.toFixed(1), state.moodTitle); window.__over = true; return 'end';
