// LA live checks via laTripTeleport (QA only): node lalive.cjs <_site dir> [run,jump,kuber]
// Drawing is skipped while measuring (renderer.render only updates world matrices) so headless runs at a real frame
// rate; screenshots draw for real. Writes out/la-live.json and PNGs next to this script.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = process.argv[2], WANT = (process.argv[3] || 'run,jump,kuber').split(','), PORT = 8951;
const OUT = path.join(__dirname, 'out'); fs.mkdirSync(OUT, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.ktx2': 'image/ktx2' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
});
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);
const NODRAW = () => { if (!window._realRender) { window._realRender = renderer.render.bind(renderer); renderer.render = (s, c) => { s.updateMatrixWorld(); if (c && c.updateMatrixWorld) c.updateMatrixWorld(); if (window._onFrame) window._onFrame(); }; } };
const DRAW = () => { if (window._realRender) { renderer.render = window._realRender; window._realRender = null; } };

server.listen(PORT, async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 640, height: 360 } });
  const cdp = await p.context().newCDPSession(p); await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  const res = {};
  await p.goto(`http://localhost:${PORT}/`, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof keloGroup !== 'undefined' && keloGroup && typeof renderer !== 'undefined' && typeof ensureLaLoaded === 'function', null, { timeout: 120000 });
  await p.waitForTimeout(10000);
  const HOME = WANT.includes('home');
  if (!HOME) await p.evaluate(async () => { state.unlockedFeatures = state.unlockedFeatures || {}; state.unlockedFeatures.laExpansion = true; await ensureLaLoaded(); });
  await p.waitForTimeout(3000);
  const t0 = Date.now(); let inLA = HOME;
  while (!inLA && Date.now() - t0 < 300000) {
    inLA = await p.evaluate(() => { if (!keloIsFree() || state.riding) return false; return laTripTeleport(); });
    if (!inLA) await p.waitForTimeout(3000);
  }
  log('teleported', inLA, 'after', Math.round((Date.now() - t0) / 1000), 's');
  res.teleportRefusedWhileBusy = await p.evaluate(() => { const was = state.isPracticing; return { note: 'checked in unit tests' }; });
  if (!HOME) await p.waitForFunction(() => laTrip.phase === 'la' && indoorTrip.active, null, { timeout: 120000, polling: 1000 });
  await p.evaluate(NODRAW);
  await p.waitForTimeout(8000);
  res.fpsNoDraw = await p.evaluate(() => new Promise(r => { let n = 0; window._onFrame = () => n++; setTimeout(() => { window._onFrame = null; r(n / 3); }, 3000); }));
  log('fps without drawing', res.fpsNoDraw);

  if (WANT.includes('run')) {
    // a normal walk first is whatever his day has him do; then the chat ask, the real Talk path
    const ask = await p.evaluate(() => {
      const ids = Object.keys(laWorld.places).filter(id => id !== laLifeNow.at && id !== 'stationBridge');
      const L = LA_ORIGIN, h = indoorTrip.pos;
      // a place 40-120 units away along the streets (straight-line here), so the way is short enough that he would not run on his own
      const near = ids.map(id => ({ id, d: Math.hypot(laWorld.places[id].door.x + L.x - h.x, laWorld.places[id].door.z + L.z - h.z) })).filter(o => o.d > 30 && o.d < 110).sort((a, b) => a.d - b.d)[0];
      const name = near ? laWorld.places[near.id].name : 'the bank';
      const a = parseChatActionRequest('run to ' + name);
      window._rec = [];
      const v = new THREE.Vector3(), sole = f => { f.getWorldPosition(v); return { x: v.x, y: v.y - KELO_IK.ankle, z: v.z }; };
      window._onFrame = () => {
        const L = sole(keloLeftFoot), R = sole(keloRightFoot), P = indoorTrip.pos;
        const g = laWorld && laWorld.ground ? laWorld.ground(P.x - LA_ORIGIN.x, P.z - LA_ORIGIN.z) : P.y;
        window._rec.push({ t: performance.now(), x: keloGroup.position.x, z: keloGroup.position.z, sp: indoorTrip.speed || 0, as: keloAnim.speed, hurry: laGait.hurry, walk: Boolean(indoorTrip.path), L, R, g: P.y, gl: g });
      };
      const r = a ? a.run() : null;
      return { label: a && a.label, reply: a && a.reply, to: name, d: near && Math.round(near.d) };
    });
    log('run ask', JSON.stringify(ask));
    await p.waitForFunction(() => window._rec.length > 30 && !laGait.hurry && !indoorTrip.path, null, { timeout: 240000, polling: 500 }).catch(() => log('run: did not finish in time'));
    res.run = await p.evaluate(() => {
      window._onFrame = null;
      const f = window._rec, U = 1.6, m = u => +(u / U).toFixed(3);
      const moving = f.filter(s => s.walk && s.hurry);
      const sp = moving.map(s => s.sp), as = moving.map(s => s.as);
      // foot slide: a sole within 2 cm of the ground in two frames in a row: its ground speed (m/s)
      const slides = [];
      for (let i = 1; i < f.length; i++) {
        const a = f[i - 1], b = f[i], dt = (b.t - a.t) / 1000; if (!(dt > 0) || !b.walk || !b.hurry || b.as < 6.3) continue;
        for (const k of ['L', 'R']) if (a[k].y - a.g < 0.032 && b[k].y - b.g < 0.032) slides.push(Math.hypot(b[k].x - a[k].x, b[k].z - a[k].z) / dt / U);
      }
      slides.sort((x, y) => x - y);
      const q = k => slides.length ? +slides[Math.min(slides.length - 1, Math.floor(k * slides.length))].toFixed(3) : null;
      const runW = v => { const k = Math.max(0, Math.min(1, (v - 4.3) / 2)); return k * k * (3 - 2 * k); };
      return { frames: f.length, hurryFrames: moving.length, peakSpeed_ms: m(Math.max(0, ...sp)), peakAnimSpeed_ms: m(Math.max(0, ...as)),
        framesFullRun: moving.filter(s => runW(s.as) >= 0.999).length, stanceSamples: slides.length, slide_ms_median: q(0.5), slide_ms_p90: q(0.9), slide_ms_max: q(1),
        fps: +(f.length / ((f[f.length - 1].t - f[0].t) / 1000)).toFixed(1), hurryAfter: laGait.hurry, at: laLifeNow.at };
    });
    res.run.ask = ask;
    log('run', JSON.stringify(res.run));
  }

  if (WANT.includes('jump')) {
    res.jump = [];
    for (let n = 0; n < 2; n++) {
      await p.waitForFunction(() => keloJumpCanNow() && (typeof laTrip === 'undefined' || laTrip.phase === 'home' ? !state.isWalking && (!state.microPose || state.microPose === 'normal') : indoorTrip.active && !indoorTrip.path) && !(keloClip && keloClip.cur), null, { timeout: 240000, polling: 200 }).catch(() => {});
      const r = await p.evaluate(async (n) => {
        if (typeof laLifeNow !== 'undefined') laLifeNow.stop = true;   // (his day waits: he stands for the jump)
        if (!keloJumpSource().trip) state.targetPos = { x: state.botPos.x, z: state.botPos.z };
        await new Promise(r => setTimeout(r, 1500));
        const gAt = s => keloJumpSource().trip ? indoorTrip.pos.y : keloIkGroundAt(s.x, s.z, keloGroup.position.y);
        const f = []; window._tr = [];
        const v = new THREE.Vector3(), sole = ft => { ft.getWorldPosition(v); return { x: v.x, y: v.y - KELO_IK.ankle, z: v.z }; };
        window._onFrame = () => { if (!keloJump.on && !f.tail) return; if (!keloJump.on) f.tail--; const L = sole(keloLeftFoot), R = sole(keloRightFoot); f.push({ t: keloJump.t, y: keloGroup.position.y, x: keloGroup.position.x, z: keloGroup.position.z, L, R, g: Math.min(gAt(L), gAt(R)), ph: keloJump.last ? keloJump.last.phase : 'after', air: keloJumpAirborne(), want: keloJump.last ? (keloJump.last.air ? keloJump.last.y : keloJump.last.y - keloJump.last.dip) : null }); };
        const o = keloJumpLayer; keloJumpLayer = (out, dt) => { const pre = keloGroup.position.y; o(out, dt); if (keloJump.last) window._tr.push({ jt: +keloJump.t.toFixed(3), pre: +pre.toFixed(3), lift: +out.lift.toFixed(3), pose: typeof indoorTrip.pose === 'function', clip: Boolean(keloClip && keloClip.cur), mp: state.microPose }); };
        f.tail = 6;
        const src = keloJumpSource(), yaw = src.yaw(), U = 1.6, ahead = { x: src.pos.x + Math.sin(yaw) * U, z: src.pos.z + Math.cos(yaw) * U };
        const clear = keloJumpClear(ahead.x, ahead.z, src);
        const ok = await keloJumpTo(n === 0 && clear ? ahead : null);
        await new Promise(r => setTimeout(r, 800));
        window._onFrame = null; keloJumpLayer = o;
        const cm = u => +(u / U * 100).toFixed(1), first = f[0];
        let maxRoot = 0, maxFoot = 0, footAt = '';
        for (let i = 1; i < f.length; i++) {
          const a = f[i - 1], b = f[i], dtj = Math.max(1e-3, b.t - a.t);
          if (b.t === a.t) continue;
          const r = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) / dtj / 60, fm = Math.max(Math.hypot(b.L.x - a.L.x, b.L.y - a.L.y, b.L.z - a.L.z), Math.hypot(b.R.x - a.R.x, b.R.y - a.R.y, b.R.z - a.R.z)) / dtj / 60;
          if (r > maxRoot) maxRoot = r; if (fm > maxFoot) { maxFoot = fm; footAt = b.ph; }
        }
        const touch = f.find((s, i) => i > 0 && f[i - 1].air && !s.air), last = f[f.length - 1], off = f.filter(s => s.want !== null).map(s => ({ d: Math.abs(s.y - s.want), ph: s.ph }));
        const worst = off.reduce((a, b) => (b.d > a.d ? b : a), { d: 0, ph: '' });
        return { n, ok, clear, frames: f.length, rootOffArcMax_cm: cm(worst.d), worstAt: worst.ph, distance_cm: cm(Math.hypot(last.x - first.x, last.z - first.z)),
          touchdown: touch ? { soleL_cm: cm(touch.L.y - touch.g), soleR_cm: cm(touch.R.y - touch.g) } : null, settled: { L: cm(last.L.y - last.g), R: cm(last.R.y - last.g) },
          maxRootPer60_cm: cm(maxRoot), maxFootPer60_cm: cm(maxFoot), footAt, trace: window._tr.filter(x => Math.abs(x.lift) > 0.02 || x.pose || x.clip).slice(0, 12) };
      }, n);
      res.jump.push(r);
      log('jump', JSON.stringify(r));
    }
    if (!HOME) await p.evaluate(() => { laLifeNow.stop = false; if (!laLifeNow.running) laLife(); });
  }

  if (WANT.includes('kuber')) {
    const k0 = await p.evaluate(() => {
      window._dark = 1; skyDarkness = () => window._dark;   // (night for the light; the sky itself is not part of this check)
      let lights = 0; scene.traverse(o => { if (o.isLight) lights++; });
      const ids = Object.keys(laWorld.places).filter(id => id !== laLifeNow.at && ['cafe', 'bank', 'park', 'plaza'].includes(id));
      const a = parseChatActionRequest('call a kuber to ' + laWorld.places[ids[0]].name); a.run();
      return { lights, spot: Boolean(laWorld.kuberSpot), to: ids[0] };
    });
    log('kuber asked', JSON.stringify(k0));
    await p.waitForFunction(() => laTrip.kuber, null, { timeout: 300000, polling: 500 }).catch(() => log('kuber: no ride in time'));
    await p.waitForTimeout(3000);
    const k1 = await p.evaluate(() => { let lights = 0; scene.traverse(o => { if (o.isLight) lights++; }); const K = laWorld.kuberSpot; return { lights, onCar: K.light.parent === laTrip.kuber, intensity: K.light.intensity, level: +K.level.toFixed(2), pos: K.light.position.toArray().map(v => +v.toFixed(2)), tgt: K.light.target.position.toArray().map(v => +v.toFixed(2)) }; });
    await p.evaluate(DRAW);
    await p.evaluate(() => { if (laTrip.kuber) { const c = laTrip.kuber, w = new THREE.Vector3(); c.getWorldPosition(w); laTrip.shot = null; } });
    await p.waitForTimeout(2500);
    await p.screenshot({ path: path.join(OUT, 'la-kuber-night.png') });
    await p.evaluate(NODRAW);
    await p.waitForFunction(() => !laLifeNow.kuberRiding, null, { timeout: 400000, polling: 1000 }).catch(() => {});
    const k2 = await p.evaluate(() => { let lights = 0; scene.traverse(o => { if (o.isLight) lights++; }); const K = laWorld.kuberSpot; return { lights, parked: K.light.parent === laWorld.group, intensity: K.light.intensity }; });
    res.kuber = { before: k0, riding: k1, after: k2 };
    log('kuber', JSON.stringify(res.kuber));
  }
  await p.evaluate(DRAW);
  await p.waitForTimeout(2000);
  await p.screenshot({ path: path.join(OUT, 'la-end.png') });
  res.pageErrors = errs.length; res.errs = errs.slice(0, 5);
  fs.writeFileSync(path.join(OUT, HOME ? 'home-live.json' : 'la-live.json'), JSON.stringify(res, null, 1));
  console.log('page errors', errs.length, errs.slice(0, 3));
  await b.close(); server.close(); process.exit(0);
});
