// Live proof of the real jump: node jump.cjs <_site dir> [home|la]
// Samples every rendered frame: root, soles of both feet, the drawn ground under each foot, the jump phase.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = process.argv[2], MODE = process.argv[3] || 'home', PORT = 8941 + (MODE === 'la' ? 1 : 0);
const OUT = path.join(__dirname, 'out'); fs.mkdirSync(OUT, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.ktx2': 'image/ktx2' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
});
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);

// in the page: record frames after each render while a jump runs
const RECORDER = () => {
  window._jf = [];
  const r = renderer, orig = r.render.bind(r), v = new THREE.Vector3();
  r.render = (s, c) => {
    orig(s, c);
    if (!keloJump.on && !window._jfTail) return;
    if (!keloJump.on) window._jfTail--;
    const sole = foot => { foot.getWorldPosition(v); return { x: v.x, y: v.y - KELO_IK.ankle, z: v.z }; };
    const L = sole(keloLeftFoot), R = sole(keloRightFoot);
    const ground = p => (typeof indoorTrip !== 'undefined' && indoorTrip.active) ? (window._laGround !== undefined ? window._laGround : indoorTrip.pos.y) : keloIkGroundAt(p.x, p.z, keloGroup.position.y);
    window._jf.push({ t: performance.now(), x: keloGroup.position.x, y: keloGroup.position.y, z: keloGroup.position.z,
      L, R, gL: ground(L), gR: ground(R), ph: keloJump.last ? keloJump.last.phase : 'after', air: keloJumpAirborne(), jt: keloJump.t,
      want: keloJump.last ? (keloJump.last.air ? keloJump.last.y : keloJump.last.y - keloJump.last.dip) : null, apexPlan: keloJump.plan ? keloJump.plan.apex : null });
  };
};
const SUMMARY = () => {
  const f = window._jf.filter((s, i, A) => i === 0 || s.jt !== A[i - 1].jt || s.ph !== A[i - 1].ph), U = 1.6, cm = u => +(u / U * 100).toFixed(1);
  const ground0 = f[0].gL;
  let maxRoot = 0, maxFoot = 0, maxRootAt = '', maxFootAt = '';
  for (let i = 1; i < f.length; i++) {
    const a = f[i - 1], b = f[i];
    const r = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
    const fm = Math.max(Math.hypot(b.L.x - a.L.x, b.L.y - a.L.y, b.L.z - a.L.z), Math.hypot(b.R.x - a.R.x, b.R.y - a.R.y, b.R.z - a.R.z));
    const dtj = Math.max(1e-3, b.jt - a.jt || (b.t - a.t) / 1000);
    // per 1/60 s of jump time, so slow headless frames compare with 60 fps
    const rN = r * (1 / 60) / dtj, fN = fm * (1 / 60) / dtj;
    if (rN > maxRoot) { maxRoot = rN; maxRootAt = b.ph; }
    if (fN > maxFoot) { maxFoot = fN; maxFootAt = b.ph; }
  }
  const airF = f.filter(s => s.air);
  const touch = f.find((s, i) => i > 0 && f[i - 1].air && !s.air);
  const first = f[0], last = f[f.length - 1];
  return {
    frames: f.length, airFrames: airF.length, apexPlan_cm: f[0].apexPlan !== null ? +(f[0].apexPlan * 100).toFixed(1) : null,
    rootOffPlanMax_cm: cm(Math.max(...f.filter(s => s.want !== null).map(s => Math.abs(s.y - s.want)))),
    apexRootAboveStart_cm: cm(Math.max(...f.map(s => s.y)) - first.y),
    solesMaxAboveGround_cm: cm(Math.max(...airF.map(s => Math.min(s.L.y - s.gL, s.R.y - s.gR)))),
    distance_cm: cm(Math.hypot(last.x - first.x, last.z - first.z)),
    touchdown: touch ? { phase: touch.ph, soleL_cm: cm(touch.L.y - touch.gL), soleR_cm: cm(touch.R.y - touch.gR) } : null,
    settled: { soleL_cm: cm(last.L.y - last.gL), soleR_cm: cm(last.R.y - last.gR) },
    takeoffSoles: { L_cm: cm(first.L.y - first.gL), R_cm: cm(first.R.y - first.gR) },
    groundStepUnderFeet_cm: cm(last.gL - ground0),
    maxRootPerFrame60_cm: cm(maxRoot), at: maxRootAt, maxFootPerFrame60_cm: cm(maxFoot), footAt: maxFootAt,
    rows: f.map(s => [s.ph, +s.jt.toFixed(2), cm(s.y - f[0].y), s.want === null ? null : cm(s.want - f[0].y), cm(s.L.y - s.gL), cm(s.R.y - s.gR)].join(' ')),
    headlessFps: +(f.length / ((last.t - first.t) / 1000)).toFixed(1)
  };
};

server.listen(PORT, async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 640, height: 360 } });
  const cdp = await p.context().newCDPSession(p); await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(`http://localhost:${PORT}/`, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof keloGroup !== 'undefined' && keloGroup && typeof keloJumpTo === 'function' && typeof renderer !== 'undefined', null, { timeout: 120000 });
  await p.waitForTimeout(12000);
  if (MODE === 'la') {
    log('unlocking LA and taking the train');
    await p.evaluate(async () => {
      state.unlockedFeatures = state.unlockedFeatures || {}; state.unlockedFeatures.laExpansion = true;
      if (typeof walletBalance === 'function' && walletBalance() < 100 && typeof walletAdd === 'function') walletAdd(200, 'test');
      await ensureLaLoaded();
    });
    await p.waitForTimeout(5000);
    // wait for him to be free (the brain may be mid-activity), then go
    const t0 = Date.now();
    let started = false;
    while (!started && Date.now() - t0 < 240000) {
      started = await p.evaluate(() => { if (!keloIsFree()) return false; laTripStart('live jump check'); return laTrip.phase !== 'home'; });
      if (!started) await p.waitForTimeout(3000);
    }
    log('trip started', started);
    await p.waitForFunction(() => laTrip.phase === 'la' && indoorTrip.active && !indoorTrip.path, null, { timeout: 900000, polling: 2000 }).catch(() => {});
    log('phase', await p.evaluate(() => laTrip.phase + ' at ' + JSON.stringify(indoorTrip.pos)));
    // stand him still on the sidewalk: wait until he is between walks
    await p.waitForFunction(() => indoorTrip.active && !indoorTrip.path && !keloJump.on && !(keloClip && keloClip.cur) && laTrip.phase === 'la', null, { timeout: 300000, polling: 200 }).catch(() => {});
  }
  await p.evaluate(RECORDER);
  // the jump's own clock at 1/60 s a frame (headless draws ~1.5 fps): every frame of the jump is seen, as at 60 fps
  await p.evaluate(() => {
    const o = keloJumpLayer; window._tr = [];
    keloJumpLayer = (out, dt) => { const pre = keloGroup.position.y; o(out, Math.min(dt, 1 / 60)); if (keloJump.last) window._tr.push({ jt: +keloJump.t.toFixed(3), pre: +pre.toFixed(3), lift: +out.lift.toFixed(3), swim: typeof keloSwimState === 'function' ? keloSwimState().active : null, loc: state.currentLocKey, mp: state.microPose, riding: !!state.riding }); };
    const fs = keloSmoothRoot; keloSmoothRoot = dt => { const y0 = keloGroup.position.y; fs(dt); const c = window._tr[window._tr.length - 1]; if (c && c.s0 === undefined) { c.s0 = +y0.toFixed(3); c.s1 = +keloGroup.position.y.toFixed(3); } };
    const ik = keloApplyIK; keloApplyIK = (t, dt, ctx) => { const y0 = keloGroup.position.y; ik(t, dt, ctx); const c = window._tr[window._tr.length - 1]; if (c && c.i0 === undefined) { c.i0 = +y0.toFixed(3); c.i1 = +keloGroup.position.y.toFixed(3); } };
  });
  const res = [];
  for (let n = 0; n < 2; n++) {
    // n 0: a hop forward (1 m if clear ground ahead, else straight up); n 1: straight up
    const r = await p.evaluate(async (n) => {
      // free and on his feet (free will is NOT paused: wait for a gap between activities)
      for (let i = 0; i < 360 && !(keloJumpCanNow() && !(keloClip && keloClip.cur)); i++) await new Promise(r => setTimeout(r, 500));
      // standing still first (the brain may have him walking)
      if (!keloJumpSource().trip) { state.targetPos = { x: state.botPos.x, z: state.botPos.z }; }
      for (let i = 0; i < 40 && (state.isWalking || keloAnim.mode === 'walk'); i++) await new Promise(r => setTimeout(r, 250));
      await new Promise(r => setTimeout(r, 2500));
      window._jf = []; window._jfTail = 4;
      const src = keloJumpSource(), yaw = src.yaw(), U = 1.6;
      const ahead = { x: src.pos.x + Math.sin(yaw) * U, z: src.pos.z + Math.cos(yaw) * U };
      const clear = keloJumpClear(ahead.x, ahead.z, src);
      const ok = await keloJumpTo(n === 0 && clear ? ahead : null);
      await new Promise(r => setTimeout(r, 1500));
      const P = src.pos, fl = typeof keloFloorAt === 'function' ? keloFloorAt(P.x, P.z) : null, ik = keloIkGroundAt(P.x, P.z, keloGroup.position.y);
      return { ok, clear, n, la: src.trip, floorVsDrawn_cm: src.trip ? null : +((fl - ik) / 1.6 * 100).toFixed(2) };
    }, n);
    const s = await p.evaluate(SUMMARY);
    s.trace = await p.evaluate(() => window._tr.filter(x => x.jt > 0.34 && x.jt < 0.92).map(x => JSON.stringify(x))); await p.evaluate(() => { window._tr = []; });
    res.push({ ...r, ...s });
    await p.screenshot({ path: path.join(OUT, `${MODE}-after-${n}.png`) });
  }
  // a mid-air shot
  await p.evaluate(() => { window._shotAt = null; const src = keloJumpSource(); keloJumpTo(null); });
  await p.waitForFunction(() => keloJumpAirborne() && keloJump.last && keloJump.last.y - keloJump.plan.from.y > 0.3, null, { timeout: 20000, polling: 'raf' }).catch(() => {});
  await p.screenshot({ path: path.join(OUT, `${MODE}-midair.png`) });
  console.log(JSON.stringify(res, null, 1));
  console.log('page errors', errs.length, errs.slice(0, 3));
  fs.writeFileSync(path.join(OUT, `${MODE}.json`), JSON.stringify({ res, errs }, null, 1));
  await b.close(); server.close(); process.exit(0);
});
