// Live proof that soft things bend in his hands and lie flat again: Kelo-1 picks each thing up, stands, walks on the spot
// and sets it down in the running game. Prints how far its lowest point hangs under his hands, whether any length was
// stretched, and what a frame of it costs; writes pictures (held | walking | laid down).
//   node scripts/live-soft.cjs <siteDir> <outDir> "Name|Name|..." [level]
const path = require('path'), fs = require('fs');
const { serve, boot } = require('./perf-lib.cjs');
const [SITE_DIR, OUT, NAMES, LEVEL = 'high'] = process.argv.slice(2);
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const srv = await serve(path.resolve(SITE_DIR));
  const { browser, page, errors } = await boot(srv, { level: LEVEL, nodraw: true, settle: 1500 });
  await page.evaluate(() => {
    renderWorld = () => {}; applySkyForHour(12.5, 200); window.__nodraw = false; SKY_STATE.envKey = ''; updateEnvironment(); window.__nodraw = true;
    window.__cam = new THREE.PerspectiveCamera(30, 1.2, 0.05, 400);
    window.__shot = () => { if (window.__close) return __near(); const P = keloGroup.position, a = keloGroup.rotation.y + 0.75; __cam.position.set(P.x + Math.sin(a) * 4.4, P.y + 2.1, P.z + Math.cos(a) * 4.4); __cam.lookAt(P.x + Math.sin(keloGroup.rotation.y) * 0.3, P.y + 0.95, P.z + Math.cos(keloGroup.rotation.y) * 0.3); __cam.updateMatrixWorld();
      const r = renderer.getPixelRatio(), s = renderer.getSize(new THREE.Vector2()); applySkyForHour(12.5, 200); for (let i = 0; i < 40; i++) updateRealism(clock.elapsedTime, 0); window.__nodraw = false; updateEnvironment(); renderer.setPixelRatio(1); renderer.setSize(480, 400, false); renderer.setRenderTarget(null); renderer.render(scene, __cam);
      const c = document.createElement('canvas'); c.width = 480; c.height = 400; c.getContext('2d').drawImage(renderer.domElement, 0, 0); renderer.setPixelRatio(r); renderer.setSize(s.x, s.y, false); window.__nodraw = true; return c.toDataURL('image/png'); };
    // CLOSE=1: an arm's length from what he holds
    window.__near = () => { const o = carriedObject || window.__m, b = new THREE.Box3().setFromObject(o), c = b.getCenter(new THREE.Vector3()), a = keloGroup.rotation.y + 0.5, r = renderer.getPixelRatio(), s = renderer.getSize(new THREE.Vector2()); __cam.aspect = 1.5; __cam.updateProjectionMatrix(); __cam.position.set(c.x + Math.sin(a) * 1.5, c.y + 0.75, c.z + Math.cos(a) * 1.5); __cam.lookAt(c); __cam.updateMatrixWorld();
      applySkyForHour(12.5, 200); for (let i = 0; i < 40; i++) updateRealism(clock.elapsedTime, 0); window.__nodraw = false; updateEnvironment(); renderer.setPixelRatio(1); renderer.setSize(960, 640, false); renderer.setRenderTarget(null); renderer.render(scene, __cam); const k = document.createElement('canvas'); k.width = 960; k.height = 640; k.getContext('2d').drawImage(renderer.domElement, 0, 0); renderer.setPixelRatio(r); renderer.setSize(s.x, s.y, false); window.__nodraw = true; return k.toDataURL('image/png'); };
    // the lowest and the edge lengths of what he holds, in metres
    window.__measure = () => { const S = softHeld.S; if (!S) return { rigid: true }; let lo = 1e9, hi = -1e9, worst = 0, bias = 0; const a = new THREE.Vector3(), b = new THREE.Vector3(), p = new THREE.Vector3(), q = new THREE.Vector3();
      for (const t of S.parts) { const P = t.geo.attributes.position; for (let i = 0; i < P.count; i += 1) { a.fromBufferAttribute(P, i).applyMatrix4(t.M); lo = Math.min(lo, a.y); hi = Math.max(hi, a.y); } if (!t.c) continue; const I = t.geo.index, at = i => I ? I.getX(i) : i, n = I ? I.count : P.count; for (let i = 0; i + 1 < n; i++) { if (i % 3 === 2) continue; const u = at(i), v = at(i + 1); a.fromBufferAttribute(P, u).applyMatrix4(t.M); b.fromBufferAttribute(P, v).applyMatrix4(t.M); p.fromArray(t.p, u * 3); q.fromArray(t.p, v * 3); const L = p.distanceTo(q), dx = Math.abs(p.x - q.x) / L, dz = Math.abs(p.z - q.z) / L, e = a.distanceTo(b) / L - 1; if (L * S.m < 0.008) continue; if (dx > 0.998 || dz > 0.998) worst = Math.max(worst, e); else bias = Math.max(bias, e); } }
      return { hangs: +((S.box.min.y - lo) * S.m).toFixed(3), flat: +((S.box.max.y - S.box.min.y) * S.m).toFixed(3), stretch: +worst.toFixed(3), bias: +bias.toFixed(3), ms: +softHeld.ms.toFixed(2), verts: S.parts.reduce((n, t) => n + t.geo.attributes.position.count, 0) }; };
  });
  if (process.env.CLOSE) await page.evaluate(() => { window.__close = true; });
  for (const name of NAMES.split('|')) {
    const r = await page.evaluate(async name => {
      const wait = ms => new Promise(r => setTimeout(r, ms)), out = {};
      if (typeof preloadRealModel === 'function') await preloadRealModel(name);
      setCarriedObject(null, 0, { stow: true }); await wait(500);
      const m = buildItemModel3D(name, { label: false }); window.__m = m; const V = () => { let s = 0; m.traverse(o => { if (o.isMesh) { const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i += 7) s += Math.abs(p.getY(i)) + p.getX(i); } }); return +s.toFixed(4); };
      const before = V(); setCarriedObject(m); await wait(2600);
      out.held = __measure(); out.a = __shot();
      const w = Object.getOwnPropertyDescriptor(state, 'isWalking'); let lo = 1e9, hi = -1e9; const mv = keloMotion && keloMotion.speed;
      state.isWalking = true; for (let i = 0; i < 12; i++) { state.isWalking = true; await wait(60); const q = __measure(); if (!q.rigid) { lo = Math.min(lo, q.hangs); hi = Math.max(hi, q.hangs); } } out.b = __shot(); state.isWalking = false; out.swing = [lo, hi];
      setCarriedObject(null); await wait(1700); out.c = __shot(); out.same = V() === before; out.left = Boolean(m.parent); out.soft = Boolean(softHeld.S);
      return out;
    }, name);
    const f = name.toLowerCase().replace(/[^a-z]+/g, '-'); 'abc'.split('').forEach(k => fs.writeFileSync(path.join(OUT, `${f}-${k}.png`), Buffer.from(r[k].split(',')[1], 'base64')));
    console.log(name.padEnd(32), JSON.stringify(r.held), 'walking', r.swing.join('..'), '| laid down:', r.left ? 'lies there' : 'gone', r.same ? 'shape exactly as before' : 'SHAPE CHANGED');
  }
  console.log('page errors', errors.length, errors.slice(0, 3).join(' | '));
  await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
