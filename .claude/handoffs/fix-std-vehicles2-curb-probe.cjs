const { boot } = require(process.env.BOOT);
(async () => {
  const B = await boot({ root: process.env.ROOT, port: 8975 });
  const { page, errors } = B;
  await page.waitForTimeout(4000);
  const r = await page.evaluate(async () => {
    window.alert = () => {};
    state.toolInventory.push('Pickup truck'); const nv = registerVehicle('Pickup truck'); if (nv) nv.fuel = 100;
    state.knowHow = Object.assign(state.knowHow || {}, { pickup: { at: 1 }, truck: { at: 1 } });
    if (typeof renderVehicles3D === 'function') renderVehicles3D();
    await new Promise(r => setTimeout(r, 3000));
    const v = state.vehicles.find(x => /pickup/i.test(x.name));
    if (!v) return { none: state.vehicles.map(x => x.name) };
    // (his own routines held off for this one drive, a single-routine proof: wait till he is free, then busy)
    for (let i = 0; i < 600 && (state.isBusy || state.isPracticing || state.isBuilding || state.isSleeping || (typeof keloIsFree === 'function' && !keloIsFree())); i++) await new Promise(r => setTimeout(r, 1000));
    state.isBusy = true; state.targetPos = { ...state.botPos };
    await new Promise(r => setTimeout(r, 1500));
    const rec = []; let on = true, lastT = performance.now();
    const tick = () => { if (!on) return; const m = vehicleMeshes[v.id], t = performance.now();
      if (m && state.riding === v.id) rec.push({ t: (t - lastT) / 1000, y: m.position.y, x: m.position.x, z: m.position.z, g: typeof groundDrawnAt === 'function' ? groundDrawnAt(m.position.x, m.position.z) : getIslandGroundHeight(m.position.x, m.position.z) });
      lastT = t; requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
    const ok = await driveVehicle(v, { x: 72, z: 3.5 }, 'curb probe');
    on = false; state.isBusy = false;
    let maxDy = 0, maxRate = 0, at = null, maxGapUnder = 0, maxGapOver = 0, steps = [];
    for (let i = 1; i < rec.length; i++) {
      const dy = rec[i].y - rec[i - 1].y, dt = Math.max(1e-3, rec[i].t);
      if (Math.abs(dy) > Math.abs(maxDy)) { maxDy = dy; at = [+rec[i].x.toFixed(1), +rec[i].z.toFixed(1)]; }
      maxRate = Math.max(maxRate, Math.abs(dy) / dt);
      if (Math.abs(dy) > 0.03) steps.push([+rec[i].x.toFixed(1), +rec[i].z.toFixed(1), +(dy * 62.5).toFixed(1)]);
    }
    for (const q of rec) { maxGapUnder = Math.max(maxGapUnder, q.g - q.y); maxGapOver = Math.max(maxGapOver, q.y - q.g); }
    return { speech: state.speechBubble, bot: [state.botPos.x, state.botPos.z], sleeping: state.isSleeping, mood: state.moodTitle, ok, frames: rec.length, maxDyCm: +(maxDy * 62.5).toFixed(1), at, maxRateMps: +(maxRate / 1.6).toFixed(2), belowDrawnCm: +(maxGapUnder * 62.5).toFixed(1), aboveDrawnCm: +(maxGapOver * 62.5).toFixed(1), stepsOver2cm: steps.slice(0, 20), nSteps: steps.length, end: [v.x, v.z] };
  });
  console.log(JSON.stringify(r));
  console.log('errors', errors.length, errors.slice(0, 2));
  await B.close();
})().catch(e => { console.error(e); process.exit(1); });
