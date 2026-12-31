runAutonomousLifeTick = () => {}; const N = window.__notes, C = window.__clock, T = () => (C.now - window.__from) / 1000; await wait(3000);
for (let i = 0; i < 600 && !keloIsFree(); i++) await wait(200);
const W = [[-62, -112, -48, -112, 'out of the pasture into town'], [-48, -112, -62, -112, 'and in again'], [215, -8, 260, -100, 'lake side to north of the plants']]; setInterval(() => { state.isPracticing = true; }, 200);
for (const [ax, az, bx, bz, w] of W) { state.targetPos = { ...state.botPos }; await wait(300); put(ax, az); await wait(2500); state.moodTitle = 'Walking to a test spot'; state.targetPos = { x: bx, z: bz }; state.isWalking = true; const t0 = T(); let shut = 0, len = 0, q = { ...state.botPos }, best = 1e9;
  while (T() - t0 < 230) { await wait(500); const p = state.botPos; len += Math.hypot(p.x - q.x, p.z - q.z); q = { x: p.x, z: p.z }; if (/shut/.test(state.moodTitle)) shut += 0.5; best = Math.hypot(p.x - bx, p.z - bz); if (best < 1.5) break; if (window.__walkSlow === undefined) window.__walkSlow = 0; }
  N.push(`SUM ${best < 1.5 ? 'THERE' : 'NOT THERE'} ${w}: ${(T() - t0).toFixed(0)} s, ${len.toFixed(0)} u, straight ${Math.hypot(ax - bx, az - bz).toFixed(0)}, shut ${shut} s, at ${q.x.toFixed(1)},${q.z.toFixed(1)}`); }
window.__over = true; return 'done';
