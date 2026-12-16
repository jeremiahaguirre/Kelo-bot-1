// Live visit: staff door -> welding table stand -> welder front/side spots -> bench stand -> out. Free will paused.
const { open } = require('./lib.cjs'); const path = require('path'); const fs = require('fs');
const OUT = process.argv[2]; fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const { page, errors, close } = await open({ root: process.env.KELO_ROOT, port: 8965, w: 640, h: 360 });
  await page.waitForTimeout(15000);
  await page.evaluate(() => { decideNextAction = async () => {}; if (typeof runFreeQueue === 'function') runFreeQueue = () => {}; });
  for (let i = 0; i < 300; i++) { const b = await page.evaluate(() => state.isBusy || state.isBuilding || state.isPracticing || state.isSleeping || state.isWalking || state.riding || (indoorTrip && indoorTrip.active)); if (!b) break; await page.waitForTimeout(1000); }
  await page.evaluate(() => {
    const S = WORKSHOP_SITE; window.__S = []; window.__F = { n: 0, max: 0, last: null, at: '' };
    keloEveryFrame(() => { const p = keloGroup.position, F = window.__F; if (F.last) { const d = Math.hypot(p.x - F.last.x, p.z - F.last.z); if (d > F.max) { F.max = d; F.at = state.moodTitle; } } F.last = { x: p.x, z: p.z }; F.n++; });
    window.__iv = setInterval(() => { const p = keloGroup.position; window.__S.push([performance.now() | 0, +(p.x - S.x).toFixed(3), +(p.z - S.z).toFixed(3), +p.y.toFixed(3), state.moodTitle]); }, 100);
    window.__hold = null;
    const stand = (k) => async () => { window.__at = k; for (let i = 0; i < 400 && window.__hold === k; i++) await new Promise(r => setTimeout(r, 100)); return true; };
    window.__visit = goIntoWorkshop({ title: 'Visiting the weld table and the bench', stops: [
      { floor: 1, stand: weldStandLocal(), act: async () => { window.__hold = 'weld'; await stand('weld')(); await weldWalkTo('front'); await weldWalkTo('side'); await weldWalkTo('weld'); return true; } },
      { floor: 1, stand: workshopStationStandLocal('bench'), act: async () => { window.__hold = 'bench'; return stand('bench')(); } }
    ] }).then(r => { window.__res = r; });
  });
  const shot = async (name, cam) => {
    await page.evaluate(c => { state.roofCutaway = true; state.cameraMode = 'none'; camera.position.set(c[0], c[1], c[2]); controls.target.set(c[3], c[4], c[5]); camera.lookAt(c[3], c[4], c[5]); }, cam);
    await page.waitForTimeout(3000);
    const cp = await page.evaluate(() => camera.position.toArray().map(v => +v.toFixed(2)));
    await page.screenshot({ path: path.join(OUT, name + '.png') });
    return cp;
  };
  const S = { x: 53.5, z: -7.1 };
  for (const k of ['weld', 'bench']) {
    for (let i = 0; i < 900; i++) { if (await page.evaluate(k => window.__at === k, k)) break; await page.waitForTimeout(1000); }
    const kx = k === 'weld' ? -2.8 : 2.8;
    const cp = await shot('at-' + k, [S.x + kx + 2.6, 3.6, S.z - 12.6, S.x + kx, 1.0, S.z - 17.4]);
    console.log('shot', k, JSON.stringify(cp), await page.evaluate(() => ({ cam: state.cameraMode, mood: state.moodTitle, pos: [keloGroup.position.x - 53.5, keloGroup.position.z + 7.1] })));
    await page.evaluate(() => { state.cameraMode = 'follow'; window.__hold = null; });
  }
  for (let i = 0; i < 900; i++) { if (await page.evaluate(() => window.__res !== undefined)) break; await page.waitForTimeout(1000); }
  const r = await page.evaluate(() => { clearInterval(window.__iv); return { res: window.__res, F: window.__F, S: window.__S, foot: ['weld', 'bench'].map(k => { const st = WORKSHOP_STATIONS[k]; return st.foot.map(([x0, x1, z0, z1]) => [st.local.x + x0, st.local.x + x1, st.local.z + z0, st.local.z + z1]); }).flat(), end: state.botPos }; });
  // gaps of his drawn position to every footprint box, while inside
  const gap = (x, z, b) => Math.hypot(Math.max(0, b[0] - x, x - b[1]), Math.max(0, b[2] - z, z - b[3]));
  let minGap = 1e9, minAt = null, maxStep = 0, maxDt = 0;
  r.S.forEach((s, i) => { r.foot.forEach(b => { const g = gap(s[1], s[2], b); if (g < minGap) { minGap = g; minAt = s; } }); if (i) { maxStep = Math.max(maxStep, Math.hypot(s[1] - r.S[i - 1][1], s[2] - r.S[i - 1][2])); maxDt = Math.max(maxDt, s[0] - r.S[i - 1][0]); } });
  const dur = (r.S[r.S.length - 1][0] - r.S[0][0]) / 1000;
  fs.writeFileSync(path.join(OUT, 'samples.json'), JSON.stringify(r.S));
  const sum = { result: r.res, frames: r.F.n, fps: +(r.F.n / dur).toFixed(1), maxFrameMove: +r.F.max.toFixed(3), maxFrameAt: r.F.at, samples: r.S.length, dur, maxSampleGapMs: maxDt, maxSampleStep: +maxStep.toFixed(3), minGapToFootprint: +minGap.toFixed(3), minAt, end: r.end, pageErrors: errors.length };
  fs.writeFileSync(path.join(OUT, 'summary.json'), JSON.stringify(sum, null, 1));
  console.log(JSON.stringify(sum));
  await close();
})().catch(e => { console.log('FATAL', e.stack); process.exit(1); });
