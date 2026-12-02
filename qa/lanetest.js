module.exports = async (page, h) => {
  await h.wait(5000);
  await h.ev(() => { trySetHour(11.5); state.isPracticing = true; if (!window.__wf) { window.__wf = waitForArrival; waitForArrival = (ms, ...a) => window.__wf((ms || 60000) * 8, ...a); }
    if (typeof NEW_PLACES_TO_NOTICE !== 'undefined') { state.placesNoticed = state.placesNoticed || {}; NEW_PLACES_TO_NOTICE.forEach(p => { state.placesNoticed[p.key] = Date.now(); }); } });
  for (let i = 0; i < 120 && await h.ev(() => state.isBusy); i++) await h.wait(1000);
  await h.ev(() => {
    const st = document.createElement('style'); st.textContent = 'body *:not(canvas){visibility:hidden !important} canvas{visibility:visible !important}'; document.head.appendChild(st);
    state.riding = null; state.vehicles.splice(0); renderVehicles3D();
    state.toolInventory.push('A crawler bulldozer with a six-way blade'); const v = registerVehicle('A crawler bulldozer with a six-way blade'); v.fuel = 80;
    Object.assign(v, { x: 1.6, z: -161, rotY: -Math.PI / 2 }); renderVehicles3D(); window.__v = v;
    state.botPos = { x: 5, z: -149 }; state.targetPos = { ...state.botPos }; state.isBusy = true;
    window.__trk = []; window.__iv = setInterval(() => { const p = state.riding ? state.botPos : null; if (p) window.__trk.push([+p.x.toFixed(1), +p.z.toFixed(1), tripOnRoad(p.x, p.z) ? 1 : 0]); }, 400);
  });
  const t0 = Date.now();
  const r = await h.ev(() => Promise.race([driveVehicle(window.__v, { x: 60, z: -150.5 }, 'out').then(() => 'done'), new Promise(r => setTimeout(() => r('timeout'), 500000))]));
  const out = await h.ev(() => { clearInterval(window.__iv); const T = window.__trk, on = T.filter(t => t[2]).length; return { end: +Math.hypot(window.__v.x - 60, window.__v.z + 150.5).toFixed(2), samples: T.length, onRoad: on, offRoadAt: T.filter(t => !t[2]).slice(0, 8), inLane: T.filter(t => t[0] > 16 && t[0] < 46 && t[1] > -149.5 && t[1] < -143.5).length, inReserve: T.filter(t => t[0] > 14 && t[0] < 46 && t[1] < -150).length, path: T.filter((_, i) => i % 6 === 0).map(t => [t[0], t[1]]), minZ: Math.min(...T.map(t => t[1])), maxZ: Math.max(...T.map(t => t[1])), drv: drvLog.filter(e => !/route/.test(e.what)).map(e => e.what).slice(-10) }; });
  console.log('LANE', r, Math.round((Date.now() - t0) / 1000) + 's', JSON.stringify(out));
};
