// the low sun: he stands where it burnt the picture white, looking into it and across it, at the hour it was (day 200)
const hourTo = h => { ensureCalendar().epoch -= ((h - worldNow().hour + 24) % 24) / 24 * WORLD_DAY_MS; };
const pose = async (x, y, z, h, n) => { hourTo(h); await wait(600); const s = SKY_STATE.sunDir, a0 = Math.atan2(s.x, s.z); for (const [d, w] of [[0, 'into'], [0.6, 'beside'], [Math.PI / 2, 'across']]) { const a = a0 + d; const t = setInterval(() => { Object.assign(indoorTrip.pos, { x, y, z }); indoorTrip.rotY = a; if (exploreCam.goal) { exploreCam.goal.yaw = exploreCam.cur.yaw = a + Math.PI; } }, 30); state.moodTitle = n + ' ' + w + ' elev ' + (Math.asin(s.y) * 57.3).toFixed(0); await wait(3900); clearInterval(t); } };
await enter(); await wait(500);
for (const q of (window.__spots || [[11600, LA_CURB, 152, 7.6, 'beach'], [11831.2, LA_CURB, 9.2, 8.17, 'street'], [11831.4, LA_CURB, 28.8, 8.83, 'crosswalk']])) await pose(...q);
window.__over = true; return 1;
