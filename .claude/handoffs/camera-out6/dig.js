// He digs with the excavator on the meadow, bucket after bucket (js/earthworks.js), having driven it up
const nm = 'A KX308 excavator'; let v = state.vehicles.find(o => o.kind === vehicleTypeFor(nm).kind); if (!v) { state.toolInventory.push(nm); v = registerVehicle(nm); } v.fuel = 100; const kr = knowHowRule(nm); state.knowHow = state.knowHow || {}; if (kr) state.knowHow[kr.key] = { at: 1 }; readyToOperate = () => true;
const O = window.__digAt || { x: 6, z: -44 }; Object.assign(v, { x: O.x - 9, z: O.z, rotY: 0 }); renderVehicles3D(); const b = boardingSpot(v); put(b.x, b.z); await wait(500); fcamJumpToKelo(); await wait(4000);
state.isPracticing = true; window.__notes.push('DRIVE ' + await driveVehicle(v, { x: O.x, z: O.z }, 'Driving the excavator to the dig', { stayIn: true, ownPower: true }));
const m = vehicleMeshes[v.id], a = m.rotation.y, at = (u, w) => ({ x: m.position.x + Math.cos(a) * u + Math.sin(a) * w, z: m.position.z - Math.sin(a) * u + Math.cos(a) * w });
await (typeof workFromSeat === 'function' ? workFromSeat : (q, work) => work())(v, async () => { for (let i = 0; i < 4; i++) window.__notes.push('DUG ' + await excavatorCycle(v, at(6.4 - i * 0.2, i * 0.3), at(1, 7), 0.7)); return true; }, 'Digging with the excavator');
state.isPracticing = false; await wait(1500); window.__over = true;
