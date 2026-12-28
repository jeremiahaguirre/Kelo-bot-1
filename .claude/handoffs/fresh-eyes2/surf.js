await ensureLaLoaded(); laSetUnlocked(true, "test"); laLife = async () => {}; if (laTripTeleport() === false) return 'no way in';
for (let i = 0; i < 300 && !(laWorld && laWorld.crowd && laWorld.crowd.people && laWorld.crowd.people.length); i++) await wait(100);
laSurfDay = () => 2.3; laSurfNow.day = 2.3; laSurfNow.heights.clear(); walletState().balance = 500; laJobLeft = () => 0;
{ const p = laWorld.places.beach; indoorTrip.pos.x = LA_ORIGIN.x + p.door.x; indoorTrip.pos.z = LA_ORIGIN.z + p.door.z; indoorTrip.pos.y = p.door.y !== undefined ? p.door.y : LA_CURB; laLifeNow.at = 'beach'; laLifeNow.arrivedInAct = false; }
await wait(500); const why = laSurferNo(); let e = ''; try { await laRentSurfboard(laWorld); } catch (x) { e = x.message + ' ' + JSON.stringify(solid.gave || 0) + ' at ' + [indoorTrip.pos.x - LA_ORIGIN.x, indoorTrip.pos.z - LA_ORIGIN.z].map(v => v.toFixed(2)); } window.__notes.push('RENT ' + JSON.stringify(why) + ' ' + e); return 'over ' + e;
