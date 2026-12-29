// the balloon: walk-round, in, up
own('A hot air balloon'); buildWorkshop3D(); if (!wnBuilt.north) buildNorthBuilding3D(); GEAR_KNOWHOW.forEach(r => { state.knowHow[r.key] = { at: Date.now(), from: 'x', how: '' }; });
const v = state.vehicles.find(x => /balloon/i.test(x.name)); v.fuel = 100; windOverride = 'breeze'; readyToOperate = () => true; renderVehicles3D(); await wait(3000); put(v.x + 8, v.z - 3); await wait(500); watch(); ghosts(v); N('NOTE start'); await Promise.race([flyBalloon(), wait(120000)]); N('NOTE end'); window.__over = true; return 1;
