// (after look.js) He goes and practises flying the helicopter: the game's own flight, out and home again
const nmH = 'A helicopter'; let vh = state.vehicles.find(o => o.name === nmH); if (!vh) { state.toolInventory.push(nmH); vh = registerVehicle(nmH); } const rk = knowHowRule(nmH); if (rk) state.knowHow[rk.key] = { at: 1 }; vh.fuel = 100; safeToFly = () => true; renderVehicles3D(); await wait(2500);
put(vh.x + 4, vh.z + 5); await wait(500); if (window.__pre) await window.__pre(vh);
const home = { x: vh.x, z: vh.z }, to = window.__to || { x: 60, z: -60 }, did = [await driveVehicle(vh, to, 'Flying over the valley', { ownPower: true, stayIn: true }), await driveVehicle(vh, home, 'Flying home', { ownPower: true })];
await wait(6000); window.__over = true; return JSON.stringify([did, window.__in]);
