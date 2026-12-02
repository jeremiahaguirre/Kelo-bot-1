// Each heavy machine vs the Workshop's door 1 / car elevator / lift and the garage hall's door and bays; then a
// real drive into the hall bay (garageHallVisit's own drive) with the body's corners checked against the walls
const KINDS = [['truck', 'A dump truck', 12], ['excavator', 'An excavator', 8], ['dozer', 'A crawler bulldozer with a six-way blade', 9], ['grader', 'A motor grader with a 14 ft moldboard', 14]];
module.exports = async (page, h) => {
  await h.wait(6000);
  await h.ev(p => { window.__POSE = p; }, !!process.env.POSE);
  await h.ev(() => { trySetHour(11.5); if (!window.__wf) { window.__wf = waitForArrival; waitForArrival = (ms, ...a) => window.__wf((ms || 60000) * 8, ...a); }
    if (typeof NEW_PLACES_TO_NOTICE !== 'undefined') { state.placesNoticed = state.placesNoticed || {}; NEW_PLACES_TO_NOTICE.forEach(p => { state.placesNoticed[p.key] = Date.now(); }); } });
  for (let i = 0; i < 120 && await h.ev(() => state.isBusy); i++) await h.wait(1000);
  const only = (process.env.ONLY || '').split(',').filter(Boolean);
  for (const [k, name, tonnes] of KINDS) {
    if (only.length && !only.includes(k)) continue;
    const fit = await h.ev(([name, tonnes]) => {
      state.riding = null; state.vehicles.splice(0); renderVehicles3D(); state.toolInventory.push(name); const v = registerVehicle(name); v.fuel = 90; renderVehicles3D(); window.__v = v;
      if (window.__POSE) maintTransportPose(v, true);
      const s = vehicleSizeOf(v), f = wsFitsOne(s), G = GARAGE_HALL, L = Math.max(s.x, s.z), W = Math.min(s.x, s.z);
      if (window.__POSE) maintTransportPose(v, false);
      return { pose: !!window.__POSE, size: [+s.x.toFixed(2), +s.y.toFixed(2), +s.z.toFixed(2)], door1: f.door1, carElevator: f.carElevator, garageLift: f.garageLift, hallWanted: garageHallWanted(v), hallDoor: { w: G.door.w, h: G.door.h, sideGap: +((G.door.w - W) / 2).toFixed(2), headroom: +(G.door.h - s.y).toFixed(2) }, bay: { w: 7.4, d: G.d - 2, sideGap: +((7.4 - W) / 2).toFixed(2), endGap: +((G.d - 2) - L).toFixed(2) }, tonnes, heavyLiftOk: tonnes <= 30 };
    }, [name, tonnes]);
    console.log('FIT', k, JSON.stringify(fit));
    if (process.env.DRIVE) {
      const r = await h.ev(async () => {
        const v = window.__v, bay = garageHallBays().find(b => b.key === 'g2');
        state.isBusy = true; state.botPos = boardingSpot(v); state.targetPos = { ...state.botPos };
        const walls = worldObstacles.filter(o => o.building || o.hw !== undefined).filter(o => Math.hypot(o.x - GARAGE_HALL.x, o.z - GARAGE_HALL.z) < 30);
        let hits = 0, minGap = Infinity, n = 0;
        const iv = setInterval(() => { const m = vehicleMeshes[v.id]; if (!m) return; const b = parkBody(v, m), a = m.rotation.y, fx = Math.cos(a), fz = -Math.sin(a), px = -fz, pz = fx, cx = m.position.x + fx * b.cx, cz = m.position.z + fz * b.cx;
          if (Math.hypot(cx - GARAGE_HALL.x, cz - GARAGE_HALL.z) > 22) return; n++;
          for (const [sa, sb] of [[1, 1], [1, -1], [-1, 1], [-1, -1], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = cx + fx * sa * b.len / 2 + px * sb * b.half, z = cz + fz * sa * b.len / 2 + pz * sb * b.half; for (const o of walls) { const d = obstacleProbe(o, x, z).d; if (d < minGap) minGap = d; if (d < -0.05) { hits++; (window.__hitAt = window.__hitAt || []).push([+x.toFixed(1), +z.toFixed(1), +d.toFixed(2), sa, sb, +o.x.toFixed(1), +o.z.toFixed(1), o.hw && +o.hw.toFixed(1), o.hd && +o.hd.toFixed(1), +m.position.x.toFixed(1), +m.position.z.toFixed(1), +m.rotation.y.toFixed(2)]); } } } }, 150);
        let res;
        try { res = await Promise.race([garageHallVisit(v, 'oil', bay, {}), new Promise(r => setTimeout(() => r('timeout'), 900000))]); } catch (e) { res = 'ERR ' + e.message; }
        clearInterval(iv);
        const m = vehicleMeshes[v.id];
        return { res: String(res), samplesNearHall: n, cornerHits: hits, minWallGap: +minGap.toFixed(2), bayCentre: [+bay.x.toFixed(1), +(GARAGE_HALL.z + 1.2).toFixed(1)], log: maintLog.slice(-2).map(e => e.what), hitAt: window.__hitAt, hall: [GARAGE_HALL.x, GARAGE_HALL.z, GARAGE_HALL.w, GARAGE_HALL.d] };
      });
      console.log('DRIVE', k, JSON.stringify(r));
    }
  }
};
