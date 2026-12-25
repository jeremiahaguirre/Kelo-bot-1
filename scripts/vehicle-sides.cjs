// Every vehicle file alone on a plate, dressed as in the game, all its sides on one picture.
//   NODE_PATH=$(npm root -g) CAMS=name:yaw:elev:share[:x:y:z],... CELL=600x400 COLS=3 LEVEL=high|fast TAG=before node scripts/vehicle-sides.cjs <siteDir> <outDir> <name> [name ...]
// name: a file of assets/models/vehicles, or la/<file>, item/<file>, chore/<file> of la-vehicles, items and buildings. yaw 0 looks at its nose, 90 at its right side; x y z
// (FN: the builder of one still drawn in code; POSE: a line of script that sets its parts, u its userData.)
// (metres, the file's own frame) is the point looked at, share the part of its half size that fills the picture. A camera whose name ends in ! is at night.
const path = require('path'), fs = require('fs'); const { serve, boot } = require('./perf-lib.cjs');
const [SITE, OUT, ...NAMES] = process.argv.slice(2), E = process.env, [W, H] = (E.CELL || '600x400').split('x').map(Number), COLS = Number(E.COLS || 3);
const CAMS = (E.CAMS || 'front:35:16:1,right:90:6:1,back:215:18:1,left:-90:6:1,above:-40:50:1,night!:-35:14:1').split(',').map(s => { const [n, ...v] = s.split(':'); return { n, v: v.map(Number) }; });
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); const srv = await serve(path.resolve(SITE)); const { browser, page, errors } = await boot(srv, { level: E.LEVEL || 'high', nodraw: true, settle: 800, seed: 7 });
  await page.evaluate(() => { renderWorld = () => {}; }); if (E.POSE) await page.evaluate(`window.__pose = (u, g) => { ${E.POSE} }; 0`);
  for (const name of NAMES) {
    const r = await page.evaluate(async ({ name, CAMS, W, H, COLS, FN, POSE }) => {
      const wait = ms => new Promise(r => setTimeout(r, ms)), file = name + '.glb', spec = VGLB_MODELS.find(m => m.file === file) || (FN && { fn: FN }), h = new THREE.Scene(); let g;
      if (spec) {
        const make = eval(spec.fn); g = make(...({ tractor4wd: [true], tandemroller: [true] }[name] || [])); g.position.set(SITE.town.minX, 500, SITE.town.maxZ); scene.add(g); vglbLoadFile(file);
        for (let i = 0; i < 100; i++) { vglbTick(); let ok = false; g.traverse(o => { if (o.userData.vglb) ok = true; }); if (ok) break; await wait(100); }
        scene.remove(g);
      } else {
        const [dir, f] = name.split('/'), LA = dir === 'la' && { sedan: () => laCarModel(0xb91c1c), pickup: () => laCarModel(0x1d4ed8, { pickup: true }), 'city-bus': () => laBusModel(), coupe: () => laKuberCar(), 'food-truck': () => laFoodTruckModel(0xf97316, new THREE.MeshStandardMaterial({ color: 0xfff7dc, emissive: 0xffdf99 })), 'parked-sedan': () => { const q = new THREE.Group(); scene.add(q); laParkedCars({}, [{ x: 0, z: 0, r: 0, y: 0.001 }], q); return q; } }[f];
        if (LA) { // (as the town builds them: the body, its wheels and lamps put together, js/lamotors.js)
          if (typeof laCarModel !== 'function') await ensureLaLoaded(); g = LA(); scene.add(g); let ok = false; for (let i = 0; i < 100 && !ok; i++) { await wait(100); if (g.userData.blenderModel) ok = true; g.traverse(o => { if (o.userData.blenderModel) ok = true; }); } await wait(300); scene.remove(g);
        } else g = await new Promise((ok, no) => new THREE.GLTFLoader().load('assets/models/' + { la: 'la-vehicles', item: 'items', chore: 'buildings' }[dir] + '/' + f + '.glb', x => ok(x.scene), undefined, no)); if (!LA) g.scale.setScalar(1.6);
      }
      if (typeof surfacePhotos !== 'undefined') for (let i = 0; i < 50 && Object.values(surfacePhotos).some(p => !p.ready && !p.failed); i++) await wait(100);
      applySkyForHour(11.5, 200); for (let i = 0; i < 100 && !envPhotosReady(SKY_STATE); i++) { SKY_STATE.envKey = ''; updateEnvironment(); await wait(100); }   // (the sky's photos: the light is the same every time)
      const pivot = new THREE.Group(); g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); pivot.add(g); h.add(pivot); pivot.updateMatrixWorld(true);
      if (g.userData.mini) { const k = g.userData.mini.getWorldScale(new THREE.Vector3()).x; g.scale.multiplyScalar(1 / k); pivot.updateMatrixWorld(true); }   // (a builder hands out a miniature: full size)
      if (POSE) { let u = null; g.traverse(o => { if (!u && o.userData.door) u = o.userData; }); window.__pose(u, g); pivot.updateMatrixWorld(true); }   // (its moving parts set by hand)
      const shown = o => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true; }, b = new THREE.Box3(); let tris = 0, draws = 0, drawn = 0;
      g.traverse(o => { if (o.isLight) o.visible = false; if (o.isMesh && shown(o) && o.geometry.attributes.position.count) { b.expandByObject(o); o.castShadow = o.receiveShadow = true; draws++; if (!o.userData.vglb) drawn++; tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3 * (o.count || 1); } });
      const S = b.getSize(new THREE.Vector3()), C = b.getCenter(new THREE.Vector3()), R = S.length() / 2, sky = new THREE.Color();
      h.background = sky; applySkyForHour(11.5, 200); SKY_STATE.envKey = ''; window.__nodraw = false; updateEnvironment(); h.environment = scene.environment;
      const p = new THREE.Mesh(new THREE.PlaneGeometry(200, 200).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x8f8f89, roughness: .95 })); p.position.y = b.min.y; p.receiveShadow = true;
      const l = new THREE.DirectionalLight(0xffffff, 2.2), hs = new THREE.HemisphereLight(0xffffff, 0x8a8a80, 1); l.castShadow = true; l.shadow.mapSize.set(2048, 2048); Object.assign(l.shadow.camera, { left: -R * 1.2, right: R * 1.2, top: R * 1.2, bottom: -R * 1.2, near: .1, far: R * 6 }); l.shadow.bias = -.0006; l.shadow.normalBias = .01; h.add(p, l, l.target, hs); l.target.position.copy(C);
      renderer.shadowMap.enabled = true; renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.setRenderTarget(null);
      const q = document.createElement('canvas'); q.width = W * COLS; q.height = H * Math.ceil(CAMS.length / COLS); const x = q.getContext('2d'); x.font = 'bold 18px sans-serif';
      CAMS.forEach(({ n, v }, i) => { const [yaw, el, share, px, py, pz] = v, night = n.endsWith('!'), c = new THREE.PerspectiveCamera(30, W / H, .05, 900), a = yaw * Math.PI / 180, e = el * Math.PI / 180, t = px === undefined || Number.isNaN(px) ? C : new THREE.Vector3(px * 1.6, py * 1.6, pz * 1.6);
        sky.set(night ? 0x0b1020 : 0xb8c6d2); h.environmentIntensity = night ? .12 : 1; l.intensity = night ? .5 : 2.2; hs.intensity = night ? .15 : 1;
        const d = new THREE.Vector3(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)); c.position.copy(t).addScaledVector(d, R * 2.9 * share); c.lookAt(t);
        l.position.copy(C).add(new THREE.Vector3(Math.cos(a + .6), 1.5, Math.sin(a + .6)).multiplyScalar(R * 1.6)); renderer.render(h, c); renderer.render(h, c);
        const X = (i % COLS) * W, Y = Math.floor(i / COLS) * H; x.drawImage(renderer.domElement, X, Y, W, H); x.fillStyle = night ? '#fff' : '#111'; x.fillText(name + ' ' + n, X + 8, Y + 22); });
      window.__nodraw = true; return { url: q.toDataURL('image/jpeg', .9), tris: Math.round(tris), draws, drawn, size: S.toArray().map(k => +(k / 1.6).toFixed(2)) };
    }, { name, CAMS, W, H, COLS, FN: E.FN || '', POSE: E.POSE || '' }).catch(e => ({ err: String(e.message || e).slice(0, 200) }));
    if (r.url) fs.writeFileSync(path.join(OUT, name.replace('/', '-') + (E.TAG ? '-' + E.TAG : '') + '.jpg'), Buffer.from(r.url.split(',')[1], 'base64')); delete r.url; console.log(name, JSON.stringify(r));
  }
  console.log('page errors', errors.length, errors.slice(0, 2).join(' | ')); await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
