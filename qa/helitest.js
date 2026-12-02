// Helicopter and balloon: driveVehicle to a few destinations (one across the workshop hangar, one into
// town, home); per trip the tightest clearance of the craft over what stands under its disc while airborne,
// water contact, and whether the spot it set down on passes flyLandingOk
const TRIPS = {
  helicopter: ['A helicopter', [{ x: 60, z: -8 }, { x: -10, z: -4 }, { x: 60, z: -128 }, { x: 38.5, z: -2 }]],
  balloon: ['A hot-air balloon', [{ x: 10, z: -20 }, { x: 45, z: -4 }, { x: -28.8, z: 1.6 }]]
};
module.exports = async (page, h) => {
  await h.wait(6000);
  await h.ev(w => { window.__WIND = w; }, process.env.WIND || 'calm');
  await h.ev(() => { trySetHour(11.5); if (typeof windOverride !== 'undefined') windOverride = window.__WIND || 'calm'; if (!window.__wf) { window.__wf = waitForArrival; waitForArrival = (ms, ...a) => window.__wf((ms || 60000) * 8, ...a); }
    if (typeof NEW_PLACES_TO_NOTICE !== 'undefined') { state.placesNoticed = state.placesNoticed || {}; NEW_PLACES_TO_NOTICE.forEach(p => { state.placesNoticed[p.key] = Date.now(); }); } });
  for (let i = 0; i < 120 && await h.ev(() => state.isBusy); i++) await h.wait(1000);
  console.log('PAD', await h.ev(() => { const rows = []; scene.traverse(o => { if (!o.isMesh || !o.visible || flyIsMover(o)) return; const b = new THREE.Box3().setFromObject(o); if (b.isEmpty() || b.max.y < 3 || b.max.x - b.min.x > 80) return; for (const [x, z, n] of [[38.5, -2, 'helipad'], [-28.8, 1.6, 'balloon field']]) { const cx = Math.max(b.min.x, Math.min(x, b.max.x)), cz = Math.max(b.min.z, Math.min(z, b.max.z)), d = Math.hypot(cx - x, cz - z); if (d < 7) rows.push([n, o.name || (o.parent && o.parent.name) || o.geometry.type, +d.toFixed(1), +b.max.y.toFixed(1)]); } }); return JSON.stringify(rows.sort((a, b) => a[2] - b[2]).slice(0, 8)); }));
  const only = (process.env.ONLY || '').split(',').filter(Boolean);
  for (const [kind, [name, trips]] of Object.entries(TRIPS)) {
    if (only.length && !only.includes(kind)) continue;
    await h.ev(name => {
      state.riding = null; state.vehicles.splice(0); renderVehicles3D();
      state.toolInventory.push(name); const v = registerVehicle(name); v.fuel = 100; renderVehicles3D(); window.__v = v;
      state.botPos = boardingSpot(v); state.targetPos = { ...state.botPos }; state.isBusy = true; state.isPracticing = true;
    }, name);
    for (const to of trips) {
      await h.ev(() => { window.__F = { n: 0, min: Infinity, at: null, water: 0, maxAlt: 0, held: 0 }; window.__fiv = setInterval(() => {
        const v = window.__v, mm = vehicleMeshes[v.id]; if (!mm || state.riding !== v.id) return; const u = mm.userData, F = window.__F, P = mm.position;
        F.n++; F.maxAlt = Math.max(F.maxAlt, u.alt || 0); if (F.n % 15 === 1) (F.trk = F.trk || []).push([Math.round(P.x), Math.round(P.z), Math.round(u.alt || 0), Math.round(u.balloonWant || 0)]); if (u.flyHeld) F.held++;
        if ((u.alt || 0) > 0.3 && P.y < WATER_LEVEL + 0.3 && getAnalyticalGroundHeight(P.x, P.z) < WATER_LEVEL) F.water++;
        if ((u.alt || 0) > 1.5 && !u.landing) { const top = flyTopDisc(P.x, P.z, flyRadiusOf(v)), c = P.y - top; if (c < F.min) { F.min = c; F.at = [+P.x.toFixed(1), +P.z.toFixed(1), +P.y.toFixed(1), +top.toFixed(1)]; } }
      }, 200); });
      const t0 = Date.now();
      const r = await h.ev(to => Promise.race([driveVehicle(window.__v, to, 'test').then(() => 'done'), new Promise(r => setTimeout(() => r('timeout'), 900000))]), to);
      const res = await h.ev(to => { clearInterval(window.__fiv); window.__noGo = flyLog.some(e => e.what === 'balloon-no-go' && e.t > performance.now() - 1e6); const v = window.__v, F = window.__F, k = flyKindOf(v), pad = [...AIR_SLOTS, ...BALLOON_SLOTS].some(([x, z]) => Math.hypot(v.x - x, v.z - z) < 0.6);
        return { to, at: [+v.x.toFixed(1), +v.z.toFixed(1)], off: +Math.hypot(v.x - to.x, v.z - to.z).toFixed(1), samples: F.n, track: F.trk, minClear: F.min === Infinity ? null : +F.min.toFixed(2), clearAt: F.at, water: F.water, maxAlt: +F.maxAlt.toFixed(1), heldToClimb: F.held, landingOk: pad || flyLandingOk(v.x, v.z, k, false, v), pad, log: flyLog.filter(e => /balloon/.test(e.what)).slice(-3).concat(flyLog.slice(-2)).map(e => e.what + (e.to ? ' ' + JSON.stringify(e.to) : '') + (e.why ? ' ' + e.why : '') + (e.goalOff !== undefined ? ' off ' + e.goalOff : '')) }; }, to);
      console.log('TRIP', kind, r, Math.round((Date.now() - t0) / 1000) + 's', JSON.stringify(res));
    }
  }
};
