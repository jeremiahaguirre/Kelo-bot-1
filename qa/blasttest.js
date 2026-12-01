// Dynamite: find a rocky face away from buildings, blast it with the procedure, measure, shots; road line probe
module.exports = async (page, h) => {
  const shot = async (name, cam) => { if (!process.env.SHOTS) return; if (cam) await h.ev(c => { state.cameraMode = 'none'; camera.position.set(c[0], c[1], c[2]); controls.target.set(c[3], c[4], c[5]); controls.update(); }, cam); await h.wait(1200); await h.shot(name); };
  await h.ev(() => { trySetHour(11.5); state.isPracticing = true; const st = document.createElement('style'); st.textContent = 'body *:not(canvas){visibility:hidden !important} canvas{visibility:visible !important}'; document.head.appendChild(st); });
  const probe = await h.ev(() => { let ok = 0, trees = 0, blasts = 0; for (let i = 0; i < 20; i++) { const r = rwPickRoute(); if (r) { ok++; trees += (r.trees || []).length; blasts += (r.blasts || []).length; } } return { ok, of: 20, trees, blasts }; });
  console.log('ROUTES', JSON.stringify(probe));
  const spot = await h.ev(() => {
    const H = getAnalyticalGroundHeight;
    for (let i = 0; i < 4000; i++) {
      const x = -55 + Math.random() * 130, z = -60 + Math.random() * 60;
      const g = (Math.abs(H(x + 1, z) - H(x - 1, z)) + Math.abs(H(x, z + 1) - H(x, z - 1))) / 2;
      if (g < 0.6 || g > 1.0) continue;
      if (blastSafeAt({ x, z })) continue;
      // a flat place to stand 22+ units away, downhill
      for (let a = 0; a < 16; a++) { const sx = x + Math.cos(a / 16 * 6.283) * 25, sz = z + Math.sin(a / 16 * 6.283) * 25; if (!groundTooSteep(sx, sz, 0.25) && H(sx, sz) < H(x, z) - 1 && !offLimits(sx, sz, 0.5) && segmentClear(sx, sz, x, z, { x, z })) return { x, z, sx, sz, h: H(x, z) }; }
    }
    return null;
  });
  console.log('SPOT', JSON.stringify(spot));
  if (!spot) return;
  await h.ev(s => { state.botPos = { x: s.sx, z: s.sz }; state.targetPos = { x: s.sx, z: s.sz }; rwState().stock.dynamite = 50; }, spot);
  await h.wait(2000);
  const before = await h.ev(s => { const H = getAnalyticalGroundHeight, out = []; for (let d = -5; d <= 5; d += 2.5) out.push(+H(s.x + d, s.z).toFixed(2)); return out; }, spot);
  const run = h.ev(s => blastRock({ x: s.x, z: s.z }, { r: 4.5 }).then(r => ({ ok: r.ok, why: r.why, m3: r.edit && r.edit.m3 })), spot);
  // the charge placement (he kneels at the face), the blast from the safe line, the cut after
  for (let i = 0; i < 120; i++) { await h.wait(1000); const k = await h.ev(() => state.microPose); if (k === 'kneel') break; }
  const cam1 = await h.ev(s => { const y = getAnalyticalGroundHeight(s.x, s.z); const dx = s.sx - s.x, dz = s.sz - s.z, L = Math.hypot(dx, dz); return [s.x + dx / L * 6 + dz / L * 3, y + 3.2, s.z + dz / L * 6 - dx / L * 3, s.x, y + 0.6, s.z]; }, spot);
  await shot('blast-1-charge', cam1);
  for (let i = 0; i < 150; i++) { await h.wait(1000); const b = await h.ev(() => !!blastFx); if (b) break; }
  const cam2 = await h.ev(s => { const y = getAnalyticalGroundHeight(s.sx, s.sz); return [s.sx + (s.sx - s.x) * 0.25, y + 6, s.sz + (s.sz - s.z) * 0.25, s.x, getAnalyticalGroundHeight(s.x, s.z) + 1, s.z]; }, spot);
  await shot('blast-2-blast', cam2);
  const res = await run;
  const after = await h.ev(s => { const H = getAnalyticalGroundHeight, out = []; for (let d = -5; d <= 5; d += 2.5) out.push(+H(s.x + d, s.z).toFixed(2)); return out; }, spot);
  console.log('BLAST', JSON.stringify({ res, before, after, edits: await h.ev(() => state.worldEdits.filter(e => e.type === 'blast').length) }));
  await shot('blast-3-after', cam1);
  await h.ev(() => savePersistentBrainStateNow()); await h.wait(1500); await page.reload({ timeout: 400000 }); await h.wait(8000);
  console.log('RELOAD', JSON.stringify(await h.ev(s => ({ blasts: state.worldEdits.filter(e => e.type === 'blast').length, mid: +getAnalyticalGroundHeight(s.x, s.z).toFixed(2) }), spot)));
};
