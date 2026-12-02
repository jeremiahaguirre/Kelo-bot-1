// A grader breaks down from neglect away from the shop; the dozer tows it in; repaired, it drives again
module.exports = async (page, h) => {
  await h.wait(6000);
  await h.ev(() => { trySetHour(11.5); if (!window.__wf) { window.__wf = waitForArrival; waitForArrival = (ms, ...a) => window.__wf((ms || 60000) * 8, ...a); }
    if (typeof NEW_PLACES_TO_NOTICE !== 'undefined') { state.placesNoticed = state.placesNoticed || {}; NEW_PLACES_TO_NOTICE.forEach(p => { state.placesNoticed[p.key] = Date.now(); }); } });
  for (let i = 0; i < 120 && await h.ev(() => state.isBusy); i++) await h.wait(1000);
  console.log('BREAK', await h.ev(() => {
    state.vehicles.splice(0); renderVehicles3D();
    for (const n of ['A crawler bulldozer with a six-way blade', 'A motor grader with a 14 ft moldboard']) { state.toolInventory.push(n); const v = registerVehicle(n); v.fuel = 80; }
    renderVehicles3D();
    const gr = state.vehicles.find(v => v.kind === 'grader'); window.__g = gr;
    // out on the apron, then neglect: its oil goes past the limit as it works
    Object.assign(gr, { x: 60, z: -150.5, rotY: Math.PI }); renderVehicles3D();
    vehicleService(gr).oil = 99; wearVehicle(gr, 20);
    state.isBusy = true; state.botPos = { x: 62, z: -147 }; state.targetPos = { ...state.botPos };
    return JSON.stringify({ broken: gr.broken, status: maintStatus(gr).level });
  }));
  console.log('REFUSE', await h.ev(async () => JSON.stringify({ r: await driveVehicle(window.__g, { x: 70, z: -150 }, 'test'), speech: state.speechBubble })));
  const t0 = Date.now();
  const res = await h.ev(async () => {
    const g = window.__g; let n = 0, minGap = Infinity, followErr = 0;
    window.__tiv = setInterval(() => { if (!maintTow || !maintTow.following) return; n++; const tm = vehicleMeshes[maintTow.tow.id], gm = vehicleMeshes[g.id]; const d = Math.hypot(tm.position.x - gm.position.x, tm.position.z - gm.position.z); minGap = Math.min(minGap, d); }, 250);
    const r = await Promise.race([maintTowIn(g), new Promise(res => setTimeout(() => res('timeout'), 1500000))]);
    clearInterval(window.__tiv);
    return { r, samples: n, minCentreGap: +minGap.toFixed(2), at: [+g.x.toFixed(1), +g.z.toFixed(1)], shop: maintShopSpot(g), towed: !!(g.broken && g.broken.towed), log: maintLog.filter(e => /tow|hook/.test(e.what)).map(e => e.what + (e.at ? ' ' + JSON.stringify(e.at) : '')) };
  });
  console.log('TOW', Math.round((Date.now() - t0) / 1000) + 's', JSON.stringify(res));
  console.log('FIX', await h.ev(async () => { const g = window.__g; maintAfterService(g, 'oil'); return JSON.stringify({ broken: g.broken, level: maintStatus(g).level }); }));
  console.log('DRIVE', await h.ev(async () => { const g = window.__g; const r = await Promise.race([driveVehicle(g, { x: g.x + 8, z: g.z - 6 }, 'test').then(x => String(x)), new Promise(res => setTimeout(() => res('timeout'), 600000))]); return JSON.stringify({ r, moved: !g.broken }); }));
};
