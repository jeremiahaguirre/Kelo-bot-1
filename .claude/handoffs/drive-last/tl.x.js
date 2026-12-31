// timeline: what he does second by second, as segments [s, what, from, to, metres]
const run = job => `(async () => { const T = window.__clock, segs = []; let cur = null, t0 = T.now, recl = [];
  const B0 = vehClimbStart; vehClimbStart = function (v, d, f, t) { if (d === 'in' && Math.hypot(f.x - v.x, f.z - v.z) < 0.4) recl.push([+((T.now - t0) / 1000).toFixed(1), v.name]); return B0.apply(this, arguments); };
  const p = () => (indoorTrip.active ? indoorTrip.pos : state.botPos); let last = { ...p() };
  const I = setInterval(() => { const q = p(), d = Math.hypot(q.x - last.x, q.z - last.z); last = { x: q.x, z: q.z }; const c = keloClip.cur, a = c && c.A ? c.A.name + '/' + c.phase : '-';
    const v = state.riding && state.vehicles.find(o => o.id === state.riding); const k = [String(state.moodTitle || '').slice(0, 60), indoorTrip.active ? 'in' : 'out', v ? 'RIDES ' + v.name : 'foot', d > 0.02 ? 'moves' : 'stands', a].join(' | ');
    if (!cur || cur.k !== k) { cur = { k, t: T.now, at: [q.x, q.z].map(n => +n.toFixed(1)), m: 0 }; segs.push(cur); } cur.m += d; cur.e = T.now; cur.to = [q.x, q.z].map(n => +n.toFixed(1)); }, 100);
  let r; try { r = await (${job}); } finally { clearInterval(I); vehClimbStart = B0; }
  return JSON.stringify({ r, s: +((T.now - t0) / 1000).toFixed(1), recl, segs: segs.filter(g => g.e - g.t > 250).map(g => [+((g.t - t0) / 1000).toFixed(1), +((g.e - g.t) / 1000).toFixed(1), g.k, g.at.join(), g.to.join(), +g.m.toFixed(1)]) }); })()`;
module.exports = {
  'tl:boat': { run: run('goBoating()') },
  'tl:rowboat': { run: run('takeTrip("rowboat", "lake")') },
  'tl:mixer': { run: run('takeTrip("mixer", null)') },
  'tl:trade': { run: run('(async () => { await ensureLaLoaded(); laSetUnlocked(true, "test"); for (let i = 0; i < 100 && !railShown; i++) await wait(300); quarryState().stock.gravel = 260; return tradeCounterVisit(); })()') },
  'tl:samewater': { run: run('(async () => { const w0 = waitForDriveArrival, a0 = waitForArrival, D = [{ x: 2, z: 26 }, { x: -7, z: 24 }, { x: -14, z: 26 }]; let i = 0; const v0 = driveVehicle; driveVehicle = (v, t, l, o) => { Object.assign(t, D[0]); return v0(v, t, l, o); }; const p = goBoating(); let last = null; const I = setInterval(() => { const t = state.targetPos; if (/out onto/.test(state.moodTitle || "") && state.riding && t && t !== last && Math.hypot(t.x - state.botPos.x, t.z - state.botPos.z) > 1 && i < 2 && window.__legN) { } }, 100); const a1 = a0; waitForArrival = (...q) => { if (/out onto/.test(state.moodTitle || "") && state.riding && i < 2) state.targetPos = { ...D[++i] }; return a1(...q); }; const r = await p; clearInterval(I); waitForArrival = a0; driveVehicle = v0; return r; })()') },
  'tl:crate': { run: run('(state.poCrate = { what: "a table saw", at: Date.now(), name: "A table saw" }, wait(3000).then(() => forkliftFetchPoCrate()))') },
};
