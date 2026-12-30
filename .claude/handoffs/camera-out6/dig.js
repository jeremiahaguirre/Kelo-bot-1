// He digs a hole with the excavator, by the game's own digging
for (const nm of ['A KX308 excavator', 'A dump truck', 'A pickup truck']) { let v = state.vehicles.find(o => o.kind === vehicleTypeFor(nm).kind); if (!v) { state.toolInventory.push(nm); v = registerVehicle(nm); } v.fuel = 100; const r = knowHowRule(nm); state.knowHow = state.knowHow || {}; if (r) state.knowHow[r.key] = { at: 1 }; }
renderVehicles3D(); readyToOperate = () => true; await wait(3000); window.__notes.push('DIG ' + JSON.stringify(await digAt(20, -60))); await wait(2000); window.__over = true;
