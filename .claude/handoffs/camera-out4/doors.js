// He goes into each house of the town and out again, from round its corner, as he does by himself (home, day): with trace.js, for pumps.cjs
decideNextAction = async () => {}; runAutonomousLifeTick = () => {}; state.vehicles = [];
const go = async (k, t, ms, done) => { state.currentLocKey = k; state.targetPos = { ...t }; for (let i = 0; i < ms / 100 && !done(); i++) await wait(100); };
for (const k of (typeof KEYS !== 'undefined' ? KEYS : ['house', 'cyber', 'cafe', 'post_office', 'storehouse'])) { const L = TOWN_LOCATIONS[k], b = fcamRoomKnown(k); if (!L || !b) { window.__notes.push('NO ' + k + ' ' + Boolean(L) + Boolean(b)); continue; } put(b.x1 + 3, b.z0 - 1); await wait(2500); window.__notes.push('BOX ' + k + ' ' + [b.x0, b.x1, b.z0, b.z1, b.y0, b.y1, L.x, L.z].map(v => v.toFixed(1)).join(' '));
  await go('custom', { x: b.x1 + 1.6, z: b.z1 + 1.5 }, 9000, () => !state.isWalking && Math.hypot(keloGroup.position.x - b.x1 - 1.6, keloGroup.position.z - b.z1 - 1.5) < 0.6);
  await go(k, { x: L.x, z: L.z }, 14000, () => indoorTrip.active); window.__notes.push('IN ' + k + ' ' + indoorTrip.active); await wait(9000); await go('custom', { x: b.x1 + 4, z: b.z1 + 6 }, 25000, () => !indoorTrip.active && !state.isWalking); window.__notes.push('OUT ' + k); await wait(2500); }
window.__over = true;
