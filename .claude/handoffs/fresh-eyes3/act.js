// (for --do of play-check: one shoot in LA, THE_SET: stage or backlot)
await ensureLaLoaded(); laSetUnlocked(true, 'test'); laLife = async () => {}; let g = false; for (let i = 0; i < 400 && !(g = laTripTeleport()); i++) await wait(500); if (!g) return 'no way in';
for (let i = 0; i < 300 && !(laWorld && laTrip.phase === 'la'); i++) await wait(200); await wait(1500);
const role = JSON.parse(JSON.stringify(LA_ROLES.find(r => (r.location === 'backlot') === (THE_SET === 'backlot')))); const d = laWorld.places[THE_SET === 'backlot' ? 'backlot' : 'stage2'].door; Object.assign(indoorTrip.pos, { x: d.x + LA_ORIGIN.x, z: d.z, y: d.y ?? indoorTrip.pos.y }); await wait(500);
let c = ''; setInterval(() => { if (state.moodTitle !== c) { c = state.moodTitle; window.__notes.push('CARD ' + c); } }, 250); const r = await laShoot(laWorld, role); window.__over = true; return r && r.takes;
