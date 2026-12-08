const fs = require('fs'), path = require('path');
module.exports = async (page) => {
  await page.setViewportSize({ width: 560, height: 350 });
  await page.evaluate(async () => {
    // (the photos at 1 pm: the world calendar's start moved, test only)
    { const cal = ensureCalendar(), h = worldNow().hour; cal.epoch -= (((13 - h) % 24 + 24) % 24) / 24 * WORLD_DAY_MS; }
    await ensureLaLoaded(); laSetUnlocked(true, 'test'); laSceneEnter();
    window._B = { shots: {}, ev: [], ys: [], maxStep: 0, prev: null };
    const snap = (name, c, l) => { if (window._B.shots[name]) return; const sz = renderer.getSize(new THREE.Vector2()); renderer.setSize(1280, 800, false); const cam = camera.clone(); cam.aspect = 1.6; cam.updateProjectionMatrix(); cam.position.set(LA_ORIGIN.x + c[0], c[1], LA_ORIGIN.z + c[2]); cam.lookAt(LA_ORIGIN.x + l[0], l[1], LA_ORIGIN.z + l[2]); cam.updateMatrixWorld(true); renderer.render(scene, cam); window._B.shots[name] = renderer.domElement.toDataURL('image/png'); renderer.setSize(sz.x, sz.y, false); };
    LA_ACTIVITIES.push({ key: 'test:bridge', weight: () => 0, run: async W => {
      const SB = W.stationBridge, B = SB.plan;
      window._B.ev.push('start');
      await laGoTo('stationBridge', W, { walkOnly: true });
      window._B.ev.push('atBase');
      const tick = () => {
        const p = laHere(), b = window._B;
        b.ys.push(+p.y.toFixed(3));
        if (b.prev) b.maxStep = Math.max(b.maxStep, Math.hypot(p.x - b.prev.x, p.z - b.prev.z));
        b.prev = p;
        if (p.y > 2.5 && p.y < 5 && p.x < B.deck.x0) snap('1-on-the-tower-stairs', [B.T.x1 - 0.6, p.y + 2.2, B.T.zLand0 + 0.8], [p.x, p.y + 1.0, p.z]);
        if (Math.abs(p.x - B.sx) < 2 && p.y > 8) snap('2-mid-bridge', [p.x - 9, p.y + 2.2, p.z + 1.2], [p.x, p.y + 1.3, p.z]);
        if (p.x > B.M.x1 + 6 && p.y < 4) snap('3-arriving-in-the-hall', [p.x + 6, p.y + 3, p.z + 9], [p.x, p.y + 1, p.z]);
      };
      W.ticks.push(tick);
      await laWalkLocal(SB.up, 1.4);
      window._B.ev.push('inHall');
      snap('4-supports-wide', [B.sx + 6, 4, B.zb + 48], [B.sx - 6, 5, B.zb]);
      window._B.ev.push('done');
    } });
    window._laWantActivity = 'test:bridge'; laTripTeleport();
  });
  for (let i = 0; i < 90; i++) {
    await page.waitForTimeout(10000);
    const s = await page.evaluate(() => ({ ev: window._B.ev.join(','), t: state.moodTitle, n: window._B.ys.length }));
    console.log(i, s.t, s.ev, s.n);
    if (s.ev.includes('done')) break;
  }
  const out = await page.evaluate(() => ({ shots: window._B.shots, ys: window._B.ys, maxStep: window._B.maxStep }));
  for (const [k, v] of Object.entries(out.shots)) fs.writeFileSync(path.join(process.env.OUT, k + '.png'), Buffer.from(v.split(',')[1], 'base64'));
  const ys = out.ys; let maxDy = 0; for (let i = 1; i < ys.length; i++) maxDy = Math.max(maxDy, Math.abs(ys[i] - ys[i - 1]));
  console.log(JSON.stringify({ frames: ys.length, yMin: Math.min(...ys), yMax: Math.max(...ys), maxDyPerFrame: maxDy, maxMovePerFrame: out.maxStep, shots: Object.keys(out.shots) }));
};
