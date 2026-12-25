// Straight from his bed to a job (his place is still "bed"): out by the front door, five times, once held for a moment in front of it. For long.cjs
(async () => { const say = window.__say, out = []; await free(900); state.isPracticing = true;
  for (let i = 0; i < 5; i++) { __put(-10.2, -16.1); state.currentLocKey = 'bed'; await wait(8000); let hold = i % 2 ? 0 : 1; const at = { x: -9.5, z: -12.75 };
    const h = setInterval(() => { if (hold && Math.hypot(state.botPos.x - at.x, state.botPos.z - at.z) < 0.5) { hold = 0; const q = { ...state.botPos }, t0 = Date.now(); const s = setInterval(() => { if (Date.now() - t0 > 1500) clearInterval(s); else { state.targetPos = { ...q }; } }, 16); } }, 16);
    const t = Date.now(), ok = await choreGo(-3.4, -41, 0.4, 90000); clearInterval(h); say(`OUT ${i} held ${i % 2 ? 'no' : hold ? 'never came near' : 'yes'}: ${ok} in ${Math.round((Date.now() - t) / 1000)} s at ${state.botPos.x.toFixed(1)},${state.botPos.z.toFixed(1)} net ${JSON.stringify(solidShut.log.map(l => l.did))}`); out.push(ok); }
  return out; })()
