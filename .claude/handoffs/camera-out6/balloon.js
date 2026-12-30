// He flies in the hot-air balloon, by the game's own flight
const nm = 'A hot-air balloon'; let v = state.vehicles.find(isBalloon); if (!v) { state.toolInventory.push(nm); v = registerVehicle(nm); } renderVehicles3D(); readyToOperate = () => true; safeToFly = () => true; v.fuel = 100; await wait(2000);
{ const b = homeBayFor(v) || v; put(b.x + 6, b.z + 6); } await wait(3000); await flyBalloon(); window.__over = true;
