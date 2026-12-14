const fs = require('fs'), path = require('path');
module.exports = async (page) => {
  await page.setViewportSize({ width: 560, height: 350 });
  await page.evaluate(async () => {
    { const cal = ensureCalendar(), h = worldNow().hour; cal.epoch -= (((13 - h) % 24 + 24) % 24) / 24 * WORLD_DAY_MS; }
    await ensureLaLoaded(); laSetUnlocked(true, 'test'); laSceneEnter();
    window._P = { shots: {}, ev: [], maxStep: 0, prev: null };
    const snap = (name, c, l) => { if (window._P.shots[name]) return; const sz = renderer.getSize(new THREE.Vector2()); renderer.setSize(1280, 800, false); const cam = camera.clone(); cam.aspect = 1.6; cam.updateProjectionMatrix(); cam.position.set(LA_ORIGIN.x + c[0], c[1], LA_ORIGIN.z + c[2]); cam.lookAt(LA_ORIGIN.x + l[0], l[1], LA_ORIGIN.z + l[2]); cam.updateMatrixWorld(true); renderer.render(scene, cam); window._P.shots[name] = renderer.domElement.toDataURL('image/png'); renderer.setSize(sz.x, sz.y, false); };
    LA_ACTIVITIES.push({ key: 'test:pierend', weight: () => 0, run: async W => {
      const P = W.pierEnd;
      W.ticks.push(() => { const p = laHere(), b = window._P; if (b.prev) b.maxStep = Math.max(b.maxStep, Math.hypot(p.x - b.prev.x, p.z - b.prev.z)); b.prev = p;
        if (p.x < P.walk.x1 - 20 && p.x > P.walk.x0 + 5) snap('1-walking-out', [p.x + 10, 4, p.z + 6], [p.x - 4, 1.5, p.z]); });
      window._P.ev.push('start');
      await laVisitPierEnd(W);
      window._P.ev.push('back');
      snap('2-observation-deck', [P.deck.x1 + 14, 12, P.deck.z1 + 18], [(P.deck.x0 + P.deck.x1) / 2, 2, P.zc]);
      snap('3-stairs-to-landing', [P.stair.x + 6, 3, P.land.z1 + 8], [P.stair.x, 0.4, P.stair.z0 + 2]);
      window._P.ev.push('done');
    } });
    window._laWantActivity = 'test:pierend'; laTripTeleport();
  });
  for (let i = 0; i < 90; i++) {
    await page.waitForTimeout(10000);
    const s = await page.evaluate(() => ({ ev: window._P.ev.join(','), t: state.moodTitle }));
    console.log(i, s.t, s.ev);
    if (s.ev.includes('done')) break;
  }
  const out = await page.evaluate(() => ({ shots: window._P.shots, maxStep: window._P.maxStep, diary: (state.diaryEntries || [])[0] && state.diaryEntries[0].mood }));
  for (const [k, v] of Object.entries(out.shots)) fs.writeFileSync(path.join(process.env.OUT, k + '.png'), Buffer.from(v.split(',')[1], 'base64'));
  console.log(JSON.stringify({ maxMovePerFrame: out.maxStep, diary: out.diary, shots: Object.keys(out.shots) }));
};
