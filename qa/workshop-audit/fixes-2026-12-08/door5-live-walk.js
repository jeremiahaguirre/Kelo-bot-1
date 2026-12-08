// Live walk (repo checkout): staff door -> shop -> door 4 -> wing -> door 5 -> hangar bay 1; hangar -> weld table;
// weld table -> hangar bay 2; out by the nearest clear door. 100 ms samples of where he is, checked against every
// wall and machine circle on floor 1 and the hangar/wing wall line (door 5 only).
// Look-only aid: while he is in door 5 the walk speed is turned right down for one screenshot, then put back.
const { open } = require('./lib.js');
const fs = require('fs');
const OUT = process.argv[2] || '/tmp/claude-0/s/282494990728/scratchpad/door5d';
fs.mkdirSync(OUT, { recursive: true });
const T0 = Date.now();
const log = (...a) => { const s = `[${((Date.now() - T0) / 1000).toFixed(1)}s] ` + a.join(' '); console.log(s); fs.appendFileSync(OUT + '/log.txt', s + '\n'); };
(async () => {
  const { browser, page, errors } = await open({ dsf: 2, w: 960, h: 600 });
  await page.waitForTimeout(15000);
  await page.evaluate(() => {
    if (!wsGroup) buildWorkshop3D();
    window.__S = [];
    const sample = () => { const p = indoorTrip.active && indoorTrip.pos ? indoorTrip.pos : state.botPos; window.__S.push([Date.now(), +p.x.toFixed(3), +p.z.toFixed(3), indoorTrip.active ? 1 : 0, state.moodTitle]); };
    setInterval(sample, 100); keloEveryFrame(sample);   // (every 100 ms and every drawn frame, whichever comes)
    window.__P = []; const tw = tripWalk; tripWalk = (pts, sp) => { window.__P.push([indoorTrip.pos ? { x: indoorTrip.pos.x, z: indoorTrip.pos.z } : null, ...pts.map(p => ({ x: p.x, z: p.z }))]); return tw(pts, sp); };
    state.roofCutaway = true;
    state.isPracticing = true;   // (keeps his own plans out of the way while the walks run)
    // setup: he starts on the path just outside the staff door (the walks measured below begin there)
    const o = { x: WORKSHOP_SITE.x + WS_DOORS.person.x, z: WORKSHOP_SITE.z + WORKSHOP_SITE.d / 2 + 2.5 };
    state.botPos = { ...o }; state.targetPos = { ...o };
  });
  const legs = [
    ['bay 1 from outside', `(() => { const b = workshopAssemblyBay(1); return { x: b.x + 2, z: b.z + b.d / 2 - 0.8 }; })()`],
    ['weld table from the hangar', `(() => { const w = weldStandLocal(); return { x: WORKSHOP_SITE.x + w.x, z: WORKSHOP_SITE.z + w.z }; })()`],
    ['bay 2 from the weld table', `(() => { const b = workshopAssemblyBay(2); return { x: b.x, z: b.z }; })()`]
  ];
  let shotDone = false;
  const watchDoor = async () => {
    for (let i = 0; i < 1200 && !shotDone; i++) {
      const near = await page.evaluate(() => { if (!indoorTrip.active || !indoorTrip.pos) return false; const lx = indoorTrip.pos.x - WORKSHOP_SITE.x, lz = indoorTrip.pos.z - WORKSHOP_SITE.z; return Math.abs(lx + 8.2) < 0.7 && Math.abs(lz - WS_WING.doors.hangar.z) < 2.2; });
      if (near) {
        await page.evaluate(() => { window.__sp = indoorTrip.speed; indoorTrip.speed = 0.02; state.cameraMode = 'none'; const S = WORKSHOP_SITE, dz = WS_WING.doors.hangar.z; camera.position.set(S.x - 8.2 + 7, 9, S.z + dz + 7); if (typeof controls !== 'undefined' && controls) { controls.target.set(S.x - 8.2, 1, S.z + dz); controls.update(); } else camera.lookAt(S.x - 8.2, 1, S.z + dz); });
        await page.waitForTimeout(1500);
        await page.addStyleTag({ content: 'canvas{position:fixed!important;left:0!important;top:0!important;width:100vw!important;height:100vh!important;z-index:2147483000!important}' }).catch(() => {});
        await page.evaluate(() => window.dispatchEvent(new Event('resize')));
        await page.waitForTimeout(1500);
        try { await page.screenshot({ path: `${OUT}/door5.png`, timeout: 120000 }); log('shot door5 (look-only slow-down)'); } catch (e) { log('shotfail', String(e).slice(0, 80)); }
        await page.evaluate(() => { indoorTrip.speed = window.__sp; state.cameraMode = 'follow'; });
        await page.evaluate(() => { document.querySelectorAll('style').forEach(st => { if (/2147483000/.test(st.textContent)) st.remove(); }); window.dispatchEvent(new Event('resize')); });
        shotDone = true;
      }
      await page.waitForTimeout(100);
    }
  };
  for (const [name, expr] of legs) {
    const w = null;
    const ok = await page.evaluate(async e => { const to = eval(e); return { ok: await workshopWalkTo(to, 'Live walk'), to, at: { ...state.botPos } }; }, expr).catch(e => ({ err: String(e) }));
    log('LEG', name, JSON.stringify(ok));
    if (w) await w;
  }
  // to the wing side of door 5, then the picture from the hangar side looking through it
  const atDoor = await page.evaluate(async () => { const S = WORKSHOP_SITE; const to = { x: S.x - 7.3, z: S.z + WS_WING.doors.hangar.z }; const ok = await workshopWalkTo(to, 'Live walk'); return { ok, at: { ...state.botPos } }; });
  log('LEG door 5 (wing side)', JSON.stringify(atDoor));
  await page.evaluate(() => { state.botRotY = -Math.PI / 2; state.cameraMode = 'none'; const S = WORKSHOP_SITE, dz = WS_WING.doors.hangar.z; camera.position.set(S.x - 15, 6.5, S.z + dz + 4.5); if (typeof controls !== 'undefined' && controls) { controls.target.set(S.x - 7.5, 1.2, S.z + dz); controls.update(); } else camera.lookAt(S.x - 7.5, 1.2, S.z + dz); });
  await page.addStyleTag({ content: 'canvas{position:fixed!important;left:0!important;top:0!important;width:100vw!important;height:100vh!important;z-index:2147483000!important}' });
  await page.evaluate(() => window.dispatchEvent(new Event('resize')));
  await page.waitForTimeout(3000);
  try { await page.screenshot({ path: `${OUT}/door5.png`, timeout: 180000 }); log('shot door5'); } catch (e) { log('shotfail door5', String(e).slice(0, 80)); }
  await page.evaluate(() => { document.querySelectorAll('style').forEach(st => { if (/2147483000/.test(st.textContent)) st.remove(); }); window.dispatchEvent(new Event('resize')); state.cameraMode = 'follow'; });
  const out = await page.evaluate(async () => { const ok = await workshopWalkOut(); return { ok, by: workshopTrip.exitBy, at: { ...state.botPos }, say: state.speechBubble }; });
  log('OUT', JSON.stringify(out));
  try { await page.screenshot({ path: `${OUT}/after-out.png`, timeout: 120000 }); } catch (e) {}
  const res = await page.evaluate(() => {
    const S = WORKSHOP_SITE, s = window.__S, hd = WS_WING.doors.hangar;
    workshopTrip.floor = 1;
    const circles = wsObstacles(1);
    let inside = 0, wallCross = 0, door5 = 0, maxStep = 0, n = 0, ex = [];
    for (let i = 0; i < s.length; i++) {
      const [t, x, z, act] = s[i]; const lx = x - S.x, lz = z - S.z;
      if (act) { n++; const hit = circles.find(c => Math.hypot(lx - c.x, lz - c.z) < c.r - 0.02 && !c.contents); if (hit) { inside++; if (ex.length < 5) ex.push({ t, lx: +lx.toFixed(2), lz: +lz.toFixed(2), c: hit }); } }
      if (i) { const p = s[i - 1], plx = p[1] - S.x; maxStep = Math.max(maxStep, Math.hypot(x - p[1], z - p[2]));
        if ((plx + 8.2) * (lx + 8.2) < 0) { const pz = p[2] - S.z; const zc = (pz + lz) / 2; if (Math.abs(zc - hd.z) < hd.w / 2) door5++; else if (lz < 7.5 && lz > -19.6) wallCross++; } }
    }
    // every straight piece he was sent along (the exact walks), against every wall and machine (not things parked)
    let pathSegs = 0, pathHits = [], pathWall = 0;
    const solid = circles.filter(c => !c.contents);
    for (const w of window.__P) { const pts = w.filter(Boolean).map(p => ({ x: p.x - S.x, z: p.z - S.z }));
      for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1];
        const inA = workshopAreaAt(S.x + a.x, S.z + a.z), inB = workshopAreaAt(S.x + b.x, S.z + b.z);
        if (!inA && !inB) continue; pathSegs++;
        const dx = b.x - a.x, dz = b.z - a.z, L2 = dx * dx + dz * dz || 1e-9;
        solid.forEach(c => { if (Math.hypot(a.x - c.x, a.z - c.z) < c.r || Math.hypot(b.x - c.x, b.z - c.z) < c.r) return; const u = Math.max(0, Math.min(1, ((c.x - a.x) * dx + (c.z - a.z) * dz) / L2)); if (Math.hypot(a.x + dx * u - c.x, a.z + dz * u - c.z) < c.r - 1e-6) pathHits.push({ a, b, c }); });
        if ((a.x + 8.2) * (b.x + 8.2) < 0) { const zc = a.z + (b.z - a.z) * (-8.2 - a.x) / (b.x - a.x); if (Math.abs(zc - hd.z) > hd.w / 2 && zc < 7.5 && zc > -19.6) pathWall++; } } }
    const gaps = []; for (let i = 1; i < s.length; i++) if (s[i][3]) gaps.push(s[i][0] - s[i - 1][0]); gaps.sort((p, q) => p - q);
    return { pathSegs, pathHits: pathHits.slice(0, 5), pathHitCount: pathHits.length, pathWallCrossings: pathWall, sampleGapMs: { median: gaps[gaps.length >> 1], p95: gaps[Math.floor(gaps.length * 0.95)], max: gaps[gaps.length - 1] }, samples: s.length, insideSamples: n, inWallOrMachine: inside, ex, door5Crossings: door5, wallCrossings: wallCross, maxStep100ms: +maxStep.toFixed(3) };
  });
  log('RESULT', JSON.stringify(res));
  fs.writeFileSync(OUT + '/samples.json', JSON.stringify(await page.evaluate(() => window.__S)));
  log('pageerrors', errors.length, JSON.stringify(errors.slice(0, 3)));
  await browser.close();
})().catch(e => { log('FATAL', e.stack); process.exit(1); });
