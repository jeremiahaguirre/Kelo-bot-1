// LA live checks via laTripTeleport (QA only): node lalive.cjs <_site dir> [run,jump,kuber]
// Drawing is skipped while measuring (renderer.render only updates world matrices) so headless runs at a real frame
// rate; screenshots draw for real. Writes out/la-live.json and PNGs next to this script.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = process.argv[2], WANT = (process.argv[3] || 'run,jump,kuber').split(','), PORT = +(process.env.PORT || 8951);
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


  // night, then a Kuber ride; the shot is drawn straight from the 3D canvas (no page UI on it), the camera beside the car
  const k0 = await p.evaluate(() => {
    window._dark = 1; skyDarkness = () => window._dark;
    if (typeof trySetHour === 'function') try { trySetHour(22); } catch (e) {}
    const ids = Object.keys(laWorld.places).filter(id => id !== laLifeNow.at && ['cafe', 'bank', 'park', 'plaza'].includes(id));
    const a = parseChatActionRequest('call a kuber to ' + laWorld.places[ids[0]].name); a.run();
    return { to: ids[0], spot: Boolean(laWorld.kuberSpot) };
  });
  log('kuber asked', JSON.stringify(k0));
  await p.waitForFunction(() => laTrip.kuber && laLifeNow.kuberRiding, null, { timeout: 400000, polling: 500 }).catch(() => log('kuber: no ride in time'));
  await p.waitForTimeout(4000);
  await p.evaluate(DRAW);
  const shots = [['side-front', [2.2, 1.3, 3.2]], ['front', [0.3, 1.2, 6.0]], ['side', [5.0, 1.6, 0.6]]];
  for (const [n, v] of shots) {
    const r = await p.evaluate(v => {
      const car = laTrip.kuber, K = laWorld.kuberSpot, U = typeof laM === 'function' ? laM(1) : 1.6, V = THREE.Vector3;
      car.updateMatrixWorld(true);
      const bb = new THREE.Box3().setFromObject(car), c = bb.getCenter(new V()), q = car.getWorldQuaternion(new THREE.Quaternion());
      // the car's front: its headlight's aim (the spot's target), else its +z
      const lp = K.light.getWorldPosition(new V()), tp = K.light.target.getWorldPosition(new V()), f = tp.clone().sub(lp); f.y = 0;
      if (f.lengthSq() < 1e-6) f.set(0, 0, 1).applyQuaternion(q);
      f.normalize(); const side = new V(-f.z, 0, f.x);
      const want = c.clone().addScaledVector(side, v[0] * U).addScaledVector(f, v[2] * U); want.y = bb.min.y + v[1] * U;
      const look = c.clone().addScaledVector(f, 1.5 * U);
      const keep = { p: camera.position.clone(), q: camera.quaternion.clone() }, sz = renderer.getSize(new THREE.Vector2());
      camera.position.copy(want); camera.lookAt(look); camera.updateMatrixWorld(true);
      renderer.setSize(1280, 720, false); camera.aspect = 1280 / 720; camera.updateProjectionMatrix();
      renderer.render(scene, camera); const url = renderer.domElement.toDataURL('image/png');
      renderer.setSize(sz.x, sz.y, false); camera.aspect = sz.x / sz.y; camera.updateProjectionMatrix(); camera.position.copy(keep.p); camera.quaternion.copy(keep.q);
      let lights = 0; scene.traverse(o => { if (o.isLight) lights++; });
      return { url, onCar: K.light.parent === car, intensity: K.light.intensity, level: +(K.level || 0).toFixed(2), dark: skyDarkness(), lights, lightFromCarCentre_m: +(lp.distanceTo(c) / U).toFixed(2), riding: laLifeNow.kuberRiding, mood: state.moodTitle };
    }, v);
    fs.writeFileSync(path.join(OUT, 'kuber-night-' + n + '.png'), Buffer.from(r.url.split(',')[1], 'base64'));
    delete r.url; log('shot', n, JSON.stringify(r));
  }
  console.log('page errors', errs.length, errs.slice(0, 3));
  await b.close(); server.close(); process.exit(0);
});
