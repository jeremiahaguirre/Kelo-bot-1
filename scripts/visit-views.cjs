// Every thing in the visit's list looked at from its stop (js/visitlist.js svStopFor): a picture of each with the panels as they lie, and measured:
// how much of its outline nothing covers, and whether all of it is in the part of the picture no panel lies over.
//   node scripts/visit-views.cjs <siteDir> <outDir> <desk|phone|side> [part 0..n-1] [parts]     (at most two at once)
//   ONLY=fdm,sla: just those; NOPIC=1: only the numbers. Then: python3 scripts/visit-sheet.py <outDir> <layout>
const path = require('path'), fs = require('fs'); const { serve, boot } = require('./perf-lib.cjs');
const [SITE, OUT, LAY = 'desk', I = '0', N = '1'] = process.argv.slice(2);
const SIZE = { desk: [1440, 900], phone: [390, 844], side: [844, 390] }[LAY];
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const srv = await serve(path.resolve(SITE)), { browser, page, errors } = await boot(srv, { level: 'balanced', nodraw: true, settle: 800, width: SIZE[0], height: SIZE[1] });
  await page.evaluate(() => {
    decideNextAction = async () => {}; agendaTick = goalsTick = runAutonomousLifeTick = runFamiliarRoutineTick = agendaLifeTick = () => false; noticeNewPlaces = async () => false; tryActivity = async () => false;
    if (state.workshop) delete state.workshop.line;   // (floor 2's board line standing, as in an old save)
    const cal = ensureCalendar(); cal.epoch -= ((12 - worldNow().hour + 24) % 24) / 24 * WORLD_DAY_MS; applyTimeOfDay();
    document.querySelectorAll('#toastContainer').forEach(o => { o.style.display = 'none'; });
    const img = document.createElement('img'); img.id = 'shotImg'; img.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;z-index:5;pointer-events:none;display:none'; renderer.domElement.parentElement.appendChild(img);
    window.__measure = t => {
      const W = 300, H = Math.round(W / camera.aspect), cam = camera.clone(); cam.near = 0.05; cam.far = 90; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
      const mat = window.__dm || (window.__dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide })), rt = new THREE.WebGLRenderTarget(W, H);
      const off = [], model = t.type === 'machine' ? svMachineModel(t.def) : null, mine = new Set(); if (model) { model.traverse(o => mine.add(o)); const c = new THREE.Vector3(); svTargets().forEach(o => { const m = o !== t && o.type === 'machine' && !o.box.isEmpty() && t.box.containsPoint(o.box.getCenter(c)) ? svMachineModel(o.def) : null; if (m) m.traverse(q => mine.add(q)); }); }   // (what stands on a bench is part of the view of it)
      scene.traverse(o => { if (o.isSprite || o.isPoints || o.isLine || (o.isMesh && (Array.isArray(o.material) ? o.material : [o.material]).every(m => m && (m.visible === false || (m.transparent && m.opacity < 0.6) || m.transmission > 0.3 || m.colorWrite === false)))) { off.push([o, o.layers.mask]); o.layers.mask = 0; } else if (mine.has(o) && o.isMesh) { off.push([o, o.layers.mask]); o.layers.enable(9); } });
      const bg = scene.background, fog = scene.fog, sh = renderer.shadowMap.autoUpdate, old = renderer.getRenderTarget(), cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha();
      scene.background = null; scene.fog = null; scene.overrideMaterial = mat; renderer.shadowMap.autoUpdate = false; renderer.setClearColor(0xffffff, 1);
      const px = new Uint8Array(W * H * 4), pass = layer => { cam.layers.set(layer); renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, cam); renderer.readRenderTargetPixels(rt, 0, 0, W, H, px); const d = new Float32Array(W * H); for (let i = 0; i < d.length; i++) { const v = px[i * 4] / 256 + px[i * 4 + 1] / 65536 + px[i * 4 + 2] / 16777216; d[i] = v >= 0.99998 ? 1e9 : cam.near * cam.far / (cam.far - v * (cam.far - cam.near)); } return d; };
      window.__nodraw = false; const all = pass(0), own = model ? pass(9) : null; window.__nodraw = true;
      scene.background = bg; scene.fog = fog; scene.overrideMaterial = null; renderer.shadowMap.autoUpdate = sh; renderer.setRenderTarget(old); renderer.setClearColor(cc, ca); off.forEach(([o, m]) => { o.layers.mask = m; }); rt.dispose();
      // the box: what of its face something stands before
      const e = new THREE.Vector3().setFromMatrixPosition(cam.matrixWorld), f = new THREE.Vector3(); cam.getWorldDirection(f); const b = t.box, V = svFreeView(); let hit = 0, blk = 0, m = 0, mf = 0, out = 0; const q = new THREE.Vector3(), D = 0.06; let bx0 = 1, bx1 = -1, by0 = 1, by1 = -1;
      for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
        const k = j * W + i, nx = (i + 0.5) / W * 2 - 1, ny = (j + 0.5) / H * 2 - 1;
        if (own && own[k] < 1e8) { m++; if (all[k] >= own[k] - D) mf++; if (nx < V.x0 || nx > V.x1 || ny < V.y0 || ny > V.y1) out++; bx0 = Math.min(bx0, nx); bx1 = Math.max(bx1, nx); by0 = Math.min(by0, ny); by1 = Math.max(by1, ny); }
        q.set(nx, ny, 0.5).unproject(cam).sub(e).normalize(); const c = q.dot(f); let a = 0, z = 1e9;
        for (const ax of ['x', 'y', 'z']) { const u = (b.min[ax] + (ax === 'y' ? (t.flat ? 0.2 : 0.05) : 0) - e[ax]) / q[ax], w = (b.max[ax] - e[ax]) / q[ax]; a = Math.max(a, Math.min(u, w)); z = Math.min(z, Math.max(u, w)); }
        if (a < z) { const d = all[k] / c; if (d < a - (/lift$|elevator/.test(t.key) && t.type !== 'machine' ? 0.6 : 0.08) && !(t.flat && (q0 => q0.x > b.min.x && q0.x < b.max.x && q0.z > b.min.z && q0.z < b.max.z)(q.clone().multiplyScalar(d).add(e)))) {   // (what stands in a bay is part of the view of it)
         blk++; if (window.__mask) window.__mask.push([i, H - 1 - j, d, a]); } else if (d <= z + 0.05) hit++; }
      }
      const p = svProject(b, e.x, e.y, e.z, shopVisit.yaw, shopVisit.pitch, Math.tan(cam.fov * Math.PI / 360) * cam.aspect, Math.tan(cam.fov * Math.PI / 360)); if (p) { p.x0 += shopVisit.sx; p.x1 += shopVisit.sx; p.y0 += shopVisit.sy; p.y1 += shopVisit.sy; }
      return { own: own ? m : null, free: +((own && m ? mf / m : hit / Math.max(1, hit + blk)) * 100).toFixed(1), box: +(hit / Math.max(1, hit + blk) * 100).toFixed(1), outside: own && m ? +(out / m * 100).toFixed(1) : null, touches: own ? (bx0 < -0.99 || bx1 > 0.99 || by0 < -0.99 || by1 > 0.99) : null, inView: p ? p.x0 >= V.x0 - 0.02 && p.x1 <= V.x1 + 0.02 && p.y0 >= V.y0 - 0.02 && p.y1 <= V.y1 + 0.02 : false, fill: p ? +Math.max((p.x1 - p.x0) / (V.x1 - V.x0), (p.y1 - p.y0) / (V.y1 - V.y0)).toFixed(2) : 0 };
    };
    window.__pic = () => { window.__nodraw = false; const pr = renderer.getPixelRatio(); renderWorld ? renderWorld() : renderer.render(scene, camera); const u = renderer.domElement.toDataURL('image/jpeg', 0.8); window.__nodraw = true; img.src = u; img.style.display = 'block'; return img.decode().catch(() => {}); };
    shopVisitStart('f1');
  });
  await page.waitForFunction(() => shopVisit.on && !shopVisit.fade, null, { timeout: 20000 });
  const only = (process.env.ONLY || '').split(',').filter(Boolean);
  const keys = (await page.evaluate(() => svFlat().map(t => t.key))).filter(k => !only.length || only.includes(k));
  const from = Math.floor(keys.length * I / N), to = Math.floor(keys.length * (+I + 1) / N), rows = [];
  for (const k of keys.slice(from, to)) {
    const r = await page.evaluate(async k => {
      const wait = ms => new Promise(r => setTimeout(r, ms)), t = svTargets().find(o => o.key === k), t0 = performance.now(); document.getElementById('shotImg').style.display = 'none';
      svGoToTarget(t); const tap = performance.now() - t0, how = shopVisit.fade ? 'dark' : 'walk';
      for (let i = 0; i < 200 && (shopVisit.fade || shopVisit.trans); i++) { if (shopVisit.trans) shopVisit.trans.ms = 1; await wait(25); }
      await wait(60); const v = shopVisit, V = svMachineModel(t.def || {}) ;
      return { k, name: svName(t), floor: v.floor, area: svListArea(t), tap: +tap.toFixed(0), how, up: +v.up.toFixed(1), zoom: +v.zoom.toFixed(2), gap: +Math.max(0, t.box.distanceToPoint(camera.position)).toFixed(1), model: Boolean(V), ...__measure(t) };
    }, k).catch(e => ({ k, err: String(e).slice(0, 200) }));
    rows.push(r);
    const bad = r.err || r.free < 90 || !r.inView; console.log((bad ? 'BAD ' : 'ok  ') + JSON.stringify(r));
    if (!process.env.NOPIC && !r.err) { await page.evaluate(() => __pic()); await page.screenshot({ path: path.join(OUT, `${LAY}-${k}.jpg`), type: 'jpeg', quality: 80 }); }
  }
  fs.writeFileSync(path.join(OUT, `${LAY}-${I}.json`), JSON.stringify(rows));
  console.log(`${LAY} ${rows.length} things, ${rows.filter(r => r.err || r.free < 90 || !r.inView).length} bad, page errors ${errors.length} ${errors.slice(0, 2).join(' | ')}`);
  await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
