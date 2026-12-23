// What the card says on the way out of the farm and back, on foot and with the grain truck (BUG-325): node dbg.cjs <_site> gate-card.play.js east
const g = farmGatePoint(), yard = farmWorld(40, 18), road = farmLanePoints()[0], out = { x: road[0] - 4, z: road[1] + 4 }, t = farmMachineOf('truck'); state.health = state.fullness = 100;
if (t) { t.fuel = 95; t.wear = 0; } state.knowHow.graintruck = { at: Date.now(), done: true, learned: true }; state.botPos = { ...yard }; state.targetPos = { ...yard }; await wait(1500);
let seen = [], on = true; (async () => { while (on) { const l = seen[seen.length - 1], d = Math.hypot(state.botPos.x - g.x, state.botPos.z - g.z); if (!l || l[0] !== state.moodTitle) seen.push([state.moodTitle, d, d]); else { l[1] = Math.min(l[1], d); l[2] = Math.max(l[2], d); } await wait(50); } })();
const leg = (what, f) => step(what, async () => { Object.assign(state, { moodTitle: 'Off: ' + what, speechBubble: 'On my way.' }); seen = []; const r = await own(() => farm2Locked(f)); return r + ' ' + seen.map(q => `${q[0]} (${q[1].toFixed(0)} to ${q[2].toFixed(0)} u from the gate)`).join(' | ') + ' | says: ' + state.speechBubble; }, 400000);
await leg('on foot out', () => farmGo(out, 300000)); await leg('on foot in', () => farmGo(yard, 300000));
if (t) { await leg('truck out', () => farmDrive(t, out)); await leg('truck home', () => farmPark(t)); }
on = false;
