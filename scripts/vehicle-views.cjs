// Pictures of the vehicles' Blender models close up at midday, and what each of their materials is made of.
//   node scripts/vehicle-views.cjs <siteDir> <outDir> "pickup,tractor,..." [level]
const path = require('path'), fs = require('fs');
const { serve, boot } = require('./perf-lib.cjs');
const [SITE_DIR, OUT, NAMES = 'pickup,tractor,bike,forklift,dumptruck,balloon', LEVEL = 'high'] = process.argv.slice(2);
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const srv = await serve(path.resolve(SITE_DIR));
  const { browser, page, errors } = await boot(srv, { level: LEVEL, nodraw: true, settle: 800 });
  await page.evaluate(() => { renderWorld = () => {}; });
  for (const name of NAMES.split(',')) {
    const r = await page.evaluate(async name => {
      const wait = ms => new Promise(r => setTimeout(r, ms)), file = name + '.glb', spec = VGLB_MODELS.find(m => m.file === file), make = eval(spec.fn);
      const args = { tractor4wd: [true], roller: [], tandemroller: [true] }[name] || [], g = make(...args), P = { x: SITE.town.minX + 3, z: SITE.town.maxZ + 22 }; g.position.set(P.x, getIslandGroundHeight(P.x, P.z) + 6, P.z); scene.add(g); g.updateMatrixWorld(true);
      for (let i = 0; i < 60 && !(vglbFiles.get(file) || {}).scene; i++) { if (i === 0) vglbLoadFile(file); await wait(100); }
      for (let i = 0; i < 30; i++) { let ok = false; g.traverse(o => { if (o.userData.vglb) ok = true; }); if (ok) break; vglbTick(); await wait(100); }
      if (typeof surfacePhotos !== 'undefined') for (let i = 0; i < 30 && Object.values(surfacePhotos).some(p => !p.ready && !p.failed); i++) await wait(100);
      const mats = {}, b = new THREE.Box3(); g.updateMatrixWorld(true); g.traverse(o => { if (o.isMesh && o.visible && o.userData.vglb) { mats[o.material.name] = [o.material.userData.surfaceKey || '-', o.material.roughness.toFixed(2), o.material.metalness.toFixed(2), Boolean(o.material.map || o.material.normalMap)].join(' '); b.expandByObject(o); } });
      const c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3()), R = s.length() / 2, cam = new THREE.PerspectiveCamera(32, 1.5, 0.05, 500), shots = [];
      const plate = new THREE.Mesh(new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x9a9a94, roughness: 0.95 })); plate.position.set(c.x, b.min.y, c.z); plate.receiveShadow = true; scene.add(plate);
      applySkyForHour(11.5, 200); for (let i = 0; i < 40; i++) updateRealism(clock.elapsedTime, 0); window.__nodraw = false; SKY_STATE.envKey = ''; updateEnvironment(); renderer.setPixelRatio(1); renderer.setSize(900, 600, false); renderer.setRenderTarget(null);
      let wheel = null; g.traverse(o => { if (!wheel && o.isMesh && o.userData.vglb && /tyre/.test(o.material.name)) wheel = o; }); let seat = null; g.traverse(o => { if (!seat && o.isMesh && o.userData.vglb && /seat|saddle|wicker$|floor/.test(o.material.name)) seat = o; });
      const at = (e, l) => { cam.position.copy(e); cam.lookAt(l); cam.updateMatrixWorld(); renderer.render(scene, cam); const k = document.createElement('canvas'); k.width = 900; k.height = 600; k.getContext('2d').drawImage(renderer.domElement, 0, 0); shots.push(k.toDataURL('image/jpeg', 0.92)); };
      at(new THREE.Vector3(c.x + R * 1.5, c.y + R * 0.7, c.z + R * 2.2), c);
      const sun = new THREE.DirectionalLight(0xffffff, 2.2); scene.add(sun, sun.target); // (a lamp by the camera: both looks lit alike)
      const near = (o, k, dir, clip) => { const w = new THREE.Box3().setFromObject(o), wc = w.getCenter(new THREE.Vector3()), q = w.getSize(new THREE.Vector3()).y, e = wc.clone().addScaledVector(dir.normalize(), q * k); cam.near = clip ? Math.max(0.05, q * (k - clip)) : 0.05; cam.updateProjectionMatrix(); sun.position.copy(e).add(new THREE.Vector3(q, q * 1.5, 0)); sun.target.position.copy(wc); sun.target.updateMatrixWorld(); sun.updateMatrixWorld(); at(e, wc); };
      if (wheel) { const sz = Math.sign(new THREE.Box3().setFromObject(wheel).getCenter(new THREE.Vector3()).z - c.z) || 1; near(wheel, 2.1, new THREE.Vector3(0.35, 0.02, sz)); }
      if (seat) near(seat, name === 'rowboat' ? 14 : name === 'bike' ? 9 : 2.6, new THREE.Vector3(0.8, 0.7, 0.6), 1.0);
      scene.remove(sun, sun.target);
      window.__nodraw = true; scene.remove(g, plate); return { mats, shots };
    }, name);
    r.shots.forEach((u, i) => fs.writeFileSync(path.join(OUT, `${name}-${i}.jpg`), Buffer.from(u.split(',')[1], 'base64')));
    console.log(name, Object.entries(r.mats).map(([k, v]) => `${k}: ${v}`).join(' | '));
  }
  console.log('page errors', errors.length, errors.slice(0, 3).join(' | '));
  await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
