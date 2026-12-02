// One real flight of the airplane through flyPlaneCircuit: the plane's drawn height vs flyTopAt under it
// and its wing tips, water contact, where it landed, and the tour
module.exports = async (page, h) => {
  await h.wait(6000);
  const r = await h.ev(() => {
    trySetHour(11.5); state.isBusy = true; window.FLY_PREWARM_MS = 60;
    if (typeof NEW_PLACES_TO_NOTICE !== 'undefined') { state.placesNoticed = state.placesNoticed || {}; NEW_PLACES_TO_NOTICE.forEach(p => { state.placesNoticed[p.key] = Date.now(); }); }
    const name = 'A home-built ultralight airplane';
    state.toolInventory.push(name); const v = registerVehicle(name); if (!v) return 'no plane: ' + JSON.stringify(vehicleTypeFor(name));
    const site = { ...workshopAssemblyBay(1), inWorkshop: true }, start = hangarExitFor(site), u = planeRunwayDir(site);
    Object.assign(v, { x: start.x, z: start.z, rotY: Math.atan2(u.x, u.z) - Math.PI / 2, fuel: 90 }); renderVehicles3D();
    state.botPos = boardingSpot(v); state.targetPos = { ...state.botPos };
    window.__fl = { v, start, u, n: 0, minClear: Infinity, at: null, water: 0, maxAlt: 0, track: [] };
    const m = () => vehicleMeshes[v.id];
    window.__fiv = setInterval(() => {
      const F = window.__fl, mm = m(); if (!mm || !mm.userData.flight) return;
      const f = mm.userData.flight, plan = f.plan, P = mm.position, a = f.heading || 0, wx = Math.cos(a), wz = -Math.sin(a);
      F.n++; F.maxAlt = Math.max(F.maxAlt, f.alt || 0); F.tour = plan.tour && plan.tour.map(t => t.name);
      if ((f.alt || 0) > 0.3 && P.y < WATER_LEVEL + 0.3) F.water++;
      if ((f.alt || 0) > 1.5) for (const o of [0, plan.half || 7.9, -(plan.half || 7.9)]) { const top = flyTopAt(P.x + wx * o, P.z + wz * o), c = P.y - top; if (c < F.minClear) { F.minClear = c; F.at = [+P.x.toFixed(1), +P.z.toFixed(1), +P.y.toFixed(1), +top.toFixed(1), f.phase]; } }
      if (F.n % 10 === 0) F.track.push([+P.x.toFixed(0), +P.z.toFixed(0), +P.y.toFixed(0), f.phase]);
    }, 200);
    window.__fdone = flyPlaneCircuit(v, start, u).then(x => { clearInterval(window.__fiv); return x; });
    return 'ok';
  });
  console.log('setup', r);
  if (r !== 'ok') return;
  const res = await h.ev(() => Promise.race([window.__fdone, new Promise(r => setTimeout(() => r('timeout'), 1500000))]));
  console.log('FLIGHT', res, JSON.stringify(await h.ev(() => { const F = window.__fl; return { samples: F.n, minClear: +F.minClear.toFixed(2), at: F.at, water: F.water, maxAlt: +F.maxAlt.toFixed(1), tour: F.tour, landedAt: [+F.v.x.toFixed(1), +F.v.z.toFixed(1)], fromStart: +Math.hypot(F.v.x - F.start.x, F.v.z - F.start.z).toFixed(1), log: flyLog.slice(-6), sights: flySights().map(s => s.name).slice(0, 25), bounds: FLY_BOUNDS(), track: F.track }; })));
};
