module.exports = async (page, h) => {
  await h.wait(6000);
  console.log('A', await h.ev(async () => {
    trySetHour(11.5); state.vehicles.splice(0); renderVehicles3D();
    state.toolInventory.push('A crawler bulldozer with a six-way blade'); const v = registerVehicle('A crawler bulldozer with a six-way blade'); v.fuel = 80;
    delete v.service; // like an old save
    const out = { oldSave: maintStatus(v), parts: maintParts(v).oilFilter };
    const s = vehicleService(v); s.oil = 84; wearVehicle(v, 1); out.at84 = [maintStatus(v).level, JSON.stringify(maintLamps(v))];
    s.oil = 94; wearVehicle(v, 1); out.at94 = [maintStatus(v).level, maintStatus(v).limp];
    s.oil = 104; wearVehicle(v, 1); out.at104 = [maintStatus(v).level, !!v.broken, v.broken && v.broken.why];
    out.drive = await driveVehicle(v, { x: v.x + 10, z: v.z }, 'test');
    out.speech = state.speechBubble;
    maintAfterService(v, 'oil'); out.afterOil = [maintStatus(v).level, !!v.broken, s.oil, maintService(v).oilFilter, vehicleCondition(v)];
    out.garageHasDozer = garageVehicles().some(x => x === v);
    out.log = maintLog.map(e => e.what);
    return JSON.stringify(out);
  }));
  // a limping drive: half the riding speed
  console.log('B', await h.ev(async () => {
    const v = state.vehicles[0], s = maintService(v); s.airFilter = 97; maintCheck(v);
    state.isBusy = true; state.botPos = boardingSpot(v); state.targetPos = { ...state.botPos };
    let seen = null; const iv = setInterval(() => { if (state.riding === v.id) seen = state.ridingSpeed; }, 200);
    const type = vehicleTypeFor(v.name);
    await Promise.race([driveVehicle(v, { x: 60, z: -150.5 }, 'test'), new Promise(r => setTimeout(r, 240000))]);
    clearInterval(iv);
    return JSON.stringify({ level: maintStatus(v).level, typeSpeed: type.speed, ridingSpeedSeen: seen });
  }));
};
