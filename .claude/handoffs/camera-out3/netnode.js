// He goes to NetNode, sits there, and comes out again (home, day)
decideNextAction = async () => {}; runAutonomousLifeTick = () => {}; const L = TOWN_LOCATIONS.cyber; state.vehicles = []; put(L.x + 9, L.z + 9); await wait(1500); state.currentLocKey = 'cyber'; state.targetPos = { x: L.x, z: L.z };
for (let i = 0; i < 100 && !indoorTrip.active; i++) await wait(200); window.__notes.push('IN ' + indoorTrip.active); await wait(20000); state.currentLocKey = 'custom'; state.targetPos = { x: L.x + 12, z: L.z + 8 }; await wait(25000); window.__over = true;
