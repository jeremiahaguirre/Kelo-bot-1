// (for --do of play-check: he stands on LA's pier, by the observation deck and at the carousel, the game's own follow camera goes all the way round him, at three hours)
await ensureLaLoaded(); laSetUnlocked(true, 'test'); laLife = async () => {}; let g = false; for (let i = 0; i < 400 && !(g = laTripTeleport()); i++) await wait(500); if (!g) return 'no way in';
for (let i = 0; i < 300 && !(laWorld && laTrip.phase === 'la'); i++) await wait(200); await wait(1500); window.__at0 = true;
for (const h of [12, 7, 19]) { ensureCalendar().epoch -= ((h - worldNow().hour + 24) % 24) / 24 * WORLD_DAY_MS; applyTimeOfDay();
  for (const p of ['pierObs', 'carousel', 'wheel']) { const q = laWorld.places[p]; if (!q) { window.__notes.push('no place ' + p + ' of ' + Object.keys(laWorld.places)); continue; }
    Object.assign(indoorTrip.pos, { x: q.door.x + LA_ORIGIN.x, z: q.door.z, y: q.door.y ?? indoorTrip.pos.y }); state.moodTitle = p; await wait(1800);
    for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; for (const s of [exploreCam.goal, exploreCam.cur]) s.yaw = a; exploreCam.lastInput = Date.now(); state.moodTitle = p + ' ' + k * 60; window.__notes.push('VIEW ' + p + ' ' + k * 60 + ' sky off lens ' + skyMesh.position.distanceTo(camera.position).toFixed(2)); await wait(1000); } } }
window.__over = true; return 'end';
