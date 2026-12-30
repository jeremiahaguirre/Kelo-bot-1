// He paves a stretch of road with the paver, by the game's own pass (js/roadworks.js)
const get = nm => { let v = state.vehicles.find(o => o.kind === vehicleTypeFor(nm).kind); if (!v) { state.toolInventory.push(nm); v = registerVehicle(nm); } v.fuel = 100; const r = knowHowRule(nm); state.knowHow = state.knowHow || {}; if (r) state.knowHow[r.key] = { at: 1 }; return v; };
const P = get('A tracked asphalt paver with a heated screed'); readyToOperate = () => true;
const E1 = { id: 'pv1', type: 'road', x: 24, z: -152, toX: -10, toZ: -152, width: 6, w: 6, stage: 'primed', prog: 1, at: Date.now() }; state.worldEdits.push(E1); rwRender(E1);
Object.assign(P, { x: 24, z: -152, rotY: Math.PI }); renderVehicles3D(); const b = boardingSpot(P); put(b.x, b.z); await wait(500); fcamJumpToKelo(); await wait(4000);
state.isPracticing = true; rwHopperLoaded(P, true); const stop = rwWatch(E1, 'hot', 0, 1); const ok = await rwDrive(P, rwAlong(E1, 1), 'Laying the mat'); stop(ok === true); rwHopperLoaded(P, false); window.__notes.push('PAVE ' + ok); state.isPracticing = false; await wait(2000); window.__over = true;
