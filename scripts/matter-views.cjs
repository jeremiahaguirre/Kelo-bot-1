// Pictures of the state things are in (js/matterstate.js): dry and wet from the same eye, inside a building in the rain,
// cloth in the wind, hot metal cooling. Shader errors are reported.
//   node scripts/matter-views.cjs <siteDir> <outDir> "wet,inside,flag,parasol,hot" [level]
const path = require('path'), fs = require('fs');
const { serve, boot } = require('./perf-lib.cjs');
const [SITE_DIR, OUT, VIEWS = 'wet,inside,flag,parasol,hot', LEVEL = 'high'] = process.argv.slice(2);
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const srv = await serve(path.resolve(SITE_DIR));
  const { browser, page, errors } = await boot(srv, { level: LEVEL, nodraw: true, settle: 800 });
  const shader = []; page.on('console', m => { if (/Shader Error|WebGLProgram|ERROR: 0/.test(m.text())) shader.push(m.text().slice(0, 600)); });
  await page.evaluate(() => {
    renderWorld = () => {}; renderer.debug.checkShaderErrors = true; window.__cam = new THREE.PerspectiveCamera(36, 1.5, 0.05, 900);
    window.__shot = (e, a, hour = 12.5) => { __cam.position.set(...e); __cam.lookAt(...a); __cam.updateMatrixWorld(); applySkyForHour(hour, 200); for (let i = 0; i < 30; i++) updateRealism(clock.elapsedTime, 0); window.__nodraw = false; SKY_STATE.envKey = ''; updateEnvironment(); renderer.setPixelRatio(1); renderer.setSize(900, 600, false); renderer.setRenderTarget(null); renderer.render(scene, __cam); renderer.render(scene, __cam);
      const c = document.createElement('canvas'); c.width = 900; c.height = 600; c.getContext('2d').drawImage(renderer.domElement, 0, 0); window.__nodraw = true; return c.toDataURL('image/jpeg', 0.92); };
  });
  for (const v of VIEWS.split(',')) {
    const r = await page.evaluate(async v => {
      const wait = ms => new Promise(r => setTimeout(r, ms)), g = getIslandGroundHeight, H = SITE.layout.house, out = []; const has = typeof matterWet !== 'undefined', wet = w => { wetShown = w; if (has) matterWet[0] = w; };
      const pair = (e, a) => { wet(0); out.push(__shot(e, a)); wet(1); out.push(__shot(e, a)); wet(0); };
      if (v === 'wet') pair([-11, g(-11, 4) + 3.4, 9.5], [-20, g(-19, 5) + 0.6, 4]);
      if (v === 'wet2') pair([H.x + 7, g(H.x, H.z + 8) + 2.4, H.z + 9], [H.x, 2.2, H.z + 2]);
      if (v === 'yard') pair([40, 5, 8], [53, 5, -8]);
      if (v === 'inside') pair([H.x + 2.6, 2.9, H.z + 2.6], [H.x - 2.5, 1.2, H.z - 2.5]);
      // under porches, awnings and the farm's roofs (BUG-92), with the rain (or snow) itself round the spot
      const falls = (o, x, y, z, on) => { if (!o) return; o.visible = on; if (o.material.opacity < 0.6) o.material.opacity = 0.6; o.position.set(x, y - 4, z); };
      if (v === 'under') { const U = [[[H.x + 5.5, g(H.x, H.z + 6) + 3, H.z + 9.5], [H.x, 1.8, H.z + 4]], [[-25, g(-19, 5) + 3, 12.5], [-19.5, 2, 4.5]], [[17, g(11, 6) + 3, 12], [11.1, 2.2, 4.5]]]; for (const [e, a] of U) for (const w of [0, 1]) { wet(w); falls(rainfall, ...a, w); out.push(__shot(e, a)); } wet(0); falls(rainfall, 0, 0, 0, false); for (const [e, a] of U.slice(0, 1)) { falls(snowfall, ...a, true); out.push(__shot(e, a)); falls(snowfall, 0, 0, 0, false); } }
      if (v.startsWith('farm')) { isBrainPaused = true; const F = farmState(), S = FARM_SITE_CANDIDATES.find(s => s.id === (window.__west ? 'west' : 'east')); F.site = { ...S, y: g((S.minX + S.maxX) / 2, S.maxZ - 60) }; Object.keys(FARM_BUILDINGS).forEach(k => { F.buildings[k] = { stage: 'done', prog: 1 }; }); farmInit3D(); await wait(2500); farmGroup.children.forEach(c => { c.visible = true; }); if (typeof matterFarmNow === 'function') matterFarmNow(); const gy = farmSiteY();
        for (const [k, dx, dz] of [['farmhouse', 9, 15], ['shed', 8, 24], ['hayshed', 9, 17], ['stand', 4, 7]].filter(k => v === 'farm' || v === 'farm:' + k[0])) { const c = farmBuildingRect(k), q = S.id === 'west' ? -1 : 1, by = farmBuildingMeshes[k].position.y; for (const w of [0, 1]) { wet(w); falls(rainfall, c.x, by, c.z, w); out.push(__shot([c.x + dx * q, by + 4, c.z + (c.hd + dz) * q], [c.x, by + 1.6, c.z + c.hd * 0.6 * q])); } } wet(0); falls(rainfall, 0, 0, 0, false); }
      if (v.startsWith('hang')) { const V0 = { towel: [[-0.9, 2.9, 5.6], [1.8, 3, 3.9]], coat: [[-0.2, 2.9, 5.9], [-1.38, 2.6, 3.2]], tarp: [[10.2, 2.6, 2.6], [4.3, 1.7, -1.2]], porch: [[1, 3, 13], [0, 2.4, 3.5]] }, only = v.split(':')[1]; for (const [k, [e, a]] of Object.entries(V0).filter(x => !V0[only] || x[0] === only)) for (let i = 0; i < (k === 'porch' ? 1 : 2); i++) { const o = k === 'tarp' ? 0 : 0.0; out.push(__shot([H.x + e[0], e[1] + o, H.z + e[2]], [H.x + a[0], a[1] + o, H.z + a[2]], v === 'hang:night' ? 20.5 : 12.5)); FOLIAGE_WIND.keloWindTime.value += 0.9; } }
      if (v === 'flag') { let f = null; scene.traverse(o => { if (o.userData.sways || (o.isMesh && o.geometry.type === 'PlaneGeometry' && o.geometry.parameters.width === 0.9 && o.geometry.parameters.height === 0.55)) f = o; }); const p = f.getWorldPosition(new THREE.Vector3()); for (let i = 0; i < 2; i++) { out.push(__shot([p.x + 1, p.y - 0.6, p.z + 6], [p.x, p.y, p.z])); await wait(700); FOLIAGE_WIND.keloWindTime.value += 0.9; } }
      if (v === 'parasol') { let f = null; scene.traverse(o => { if (o.isMesh && /canvas_orange/.test(o.material.name || '')) f = o; }); const b = new THREE.Box3().setFromObject(f), p = b.getCenter(new THREE.Vector3()); for (let i = 0; i < 2; i++) { out.push(__shot([p.x + 2, p.y - 0.4, p.z + 5], [p.x, p.y - 0.2, p.z])); FOLIAGE_WIND.keloWindTime.value += 0.9; } }
      if (v === 'hot') { const m = new THREE.Mesh(new THREE.TorusKnotGeometry(0.25, 0.08, 80, 12), surfaceMaterial('steel', 0x8a9099)); m.position.set(-3, g(-3, -8) + 1.4, -8); scene.add(m); m.updateMatrixWorld(true); const log = []; hotThing(m, { heat: 1, secs: 1.2 }); for (let i = 0; i < 4; i++) { log.push(hotThings.get(m) ? +hotThings.get(m).heat.toFixed(2) : 'cold'); out.push(__shot([-3, m.position.y + 0.3, -6], m.position.toArray(), 19.5)); await wait(1100); } out.push(__shot([-3, m.position.y + 0.3, -6], m.position.toArray(), 19.5)); window.__log = log; scene.remove(m); }
      if (v.startsWith('broken')) { const names = ['Bent sheet of steel', 'Snapped shovel', 'Torn tarp', 'Squashed cardboard box', 'Bent crowbar', 'Snapped axe'], x0 = -3, z0 = -8, y0 = g(x0, z0) + 14, objs = []; for (const [i, n] of names.entries()) { if (typeof preloadRealModel === 'function') await preloadRealModel(n); const m = buildItemModel3D(n, { label: false }); m.position.set(x0 + (i % 3 - 1) * 1.7, y0 - 0.0 + (i > 2 ? 1.5 : 0), z0); if (!m.userData.realSize) m.scale.setScalar(1); else m.scale.setScalar(1.6); scene.add(m); objs.push(m); } await wait(900); scene.updateMatrixWorld(true); out.push(__shot([x0, y0 + 2, z0 + 6.5], [x0, y0 + 0.9, z0])); objs.forEach(o => scene.remove(o)); }
      if (v === 'places') { await wait(4000); const y = (x, z) => g(x, z); for (const [e, a] of [[[-26, 2.6, -12.2], [-22, 0.8, -15]], [[13.6, 2.4, -9.4], [9.6, 1.6, -12]], [[4, 1.6, 7.5], [1.5, 0.2, 4]], [[21.5, 2.2, 3], [24, 0.6, 0]], [[45, 2, -18.5], [47, 1.6, -22.5]], [[54.6, 2.4, -20.6], [55.8, 1.2, -23.6]]]) out.push(__shot([e[0], y(a[0], a[2]) + e[1], e[2]], [a[0], y(a[0], a[2]) + a[1], a[2]])); }
      if (v === 'seat') { isBrainPaused = true; decideNextAction = async () => {}; for (const n of ['Forklift', 'Row-Crop Tractor']) { const v2 = { id: 'tv' + n, name: n, x: SITE.town.minX + 12, z: -6, rotY: 0, kind: vehicleTypeFor(n).kind }; state.vehicles.push(v2); renderVehicles3D(); const m = vehicleMeshes[v2.id]; for (let i = 0; i < 40; i++) { let ok = false; m.traverse(o => { if (o.userData.vglb) ok = true; }); if (ok) break; vglbTick(); await wait(100); }
        for (let i = 0; i < 35; i++) { state.riding = v2.id; state.botPos = { x: v2.x, z: v2.z }; state.targetPos = { ...state.botPos }; await wait(100); } const P = (typeof softRide !== 'undefined' ? softRide.place : null); const b = new THREE.Box3().setFromObject((P ? P.meshes : (() => { const a = []; m.traverse(o => { if (o.isMesh && /^seat$/.test(o.material.name)) a.push(o); }); return a; })())[0]), c = b.getCenter(new THREE.Vector3()), f = keloGroup.rotation.y; __cam.near = 0.9; __cam.updateProjectionMatrix();
        out.push(__shot([c.x + Math.sin(f + 1.1) * 2.2, c.y + 0.7, c.z + Math.cos(f + 1.1) * 2.2], [c.x, b.min.y + 0.35, c.z])); state.riding = null; state.vehicles = state.vehicles.filter(x => x !== v2); renderVehicles3D(); } __cam.near = 0.05; __cam.updateProjectionMatrix(); }
      if (v === 'split') { isBrainPaused = true; const p = { x: -3, z: -8 }; state.currentLocKey = 'custom'; state.botPos = { ...p }; state.targetPos = { ...p }; state.botRotY = 0.6; await wait(400); const y = g(p.x, p.z); for (let k = 0; k < 6; k++) { splitStroke(k); await wait(k % 3 === 2 ? 700 : 250); if (k === 1 || k === 5) out.push(__shot([p.x + 3.6, y + 1.9, p.z + 2.6], [p.x + 0.6, y + 0.4, p.z + 0.9])); } splitDone(); }
      return { out, log: window.__log };
    }, v);
    r.out.forEach((u, i) => fs.writeFileSync(path.join(OUT, `${v}-${i}.jpg`), Buffer.from(u.split(',')[1], 'base64')));
    if (r.log) console.log(v, r.log.join(' '));
  }
  console.log('page errors', errors.length, errors.slice(0, 3).join(' | '), 'shader errors', shader.length, shader[0] || '');
  await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
