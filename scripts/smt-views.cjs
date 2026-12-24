// The six machines of the circuit board line as they stand in the game, each alone on a plate, from any side.
//   NODE_PATH=$(npm root -g) CAMS=name:yaw:elev:share[:x:y:z],... SIZE=640x480 NIGHT=1 OPEN=1 node scripts/smt-views.cjs <siteDir> <outDir> [key ...]
// yaw 0 looks at its front, x y z (metres from the middle of its footprint) the point looked at, share how much of the machine fills the picture.
const path = require('path'), fs = require('fs'); const { serve, boot } = require('./perf-lib.cjs');
const [SITE, OUT, ...K] = process.argv.slice(2), E = process.env, [W, H] = (E.SIZE || '640x480').split('x').map(Number), KEYS = K.length ? K : ['laser', 'pcbmill', 'paste', 'pnp', 'reflow', 'aoi'];
const CAMS = (E.CAMS || 'front:30:16:1,left:-38:14:1,back:152:20:1,near:12:26:.55').split(',').map(s => { const [n, ...v] = s.split(':'); return { n, v: v.map(Number) }; });
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); const srv = await serve(path.resolve(SITE)); const { browser, page, errors } = await boot(srv, { level: E.LEVEL || 'high', nodraw: true, settle: 800 });
  await page.evaluate(() => { renderWorld = () => {}; });
  for (const k of KEYS) {
    const r = await page.evaluate(async ({ k, CAMS, W, H, night, open }) => {
      const m = WORKSHOP_MACHINES[k].model(), u = m.userData, h = new THREE.Scene(); for (let i = 0; i < 80 && !u.ready; i++) await new Promise(q => setTimeout(q, 50)); await new Promise(q => setTimeout(q, 300));
      if (open && SMT_SET[k]) SMT_SET[k](u)(1); h.add(m);
      h.background = new THREE.Color(night ? 0x0b1020 : 0xb8c6d2); h.environment = scene.environment; h.environmentIntensity = night ? .12 : 1;
      const p = new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x8f8f89, roughness: .95 })); p.position.y = -.002; p.receiveShadow = true;
      const l = new THREE.DirectionalLight(0xffffff, night ? .5 : 2.2); l.position.set(4, 9, 7); l.castShadow = true; l.shadow.mapSize.set(2048, 2048); Object.assign(l.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6 }); l.shadow.bias = -.0006; l.shadow.normalBias = .02;
      h.add(p, new THREE.HemisphereLight(0xffffff, 0x8a8a80, night ? .15 : 1), l);
      window.__nodraw = false; renderer.shadowMap.enabled = true; renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.setRenderTarget(null);
      const S = WORKSHOP_MACHINES[k].size, R = Math.hypot(S.w, S.h, S.d) / 2, out = {}; let tris = 0, draws = 0;
      m.traverse(o => { if (o.isMesh && o.geometry.attributes.position.count) { draws++; tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; } });
      CAMS.forEach(({ n, v }) => { const [yaw, el, share, x, y, z] = v, c = new THREE.PerspectiveCamera(30, W / H, .02, 200), a = yaw * Math.PI / 180, e = el * Math.PI / 180, t = new THREE.Vector3((x || 0) * 1.6, y === undefined ? S.h / 2 : y * 1.6, (z || 0) * 1.6);
        c.position.copy(t).addScaledVector(new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)), R * 3.9 * share); c.lookAt(t); renderer.render(h, c); renderer.render(h, c);
        const q = document.createElement('canvas'); q.width = W; q.height = H; q.getContext('2d').drawImage(renderer.domElement, 0, 0); out[n] = q.toDataURL('image/jpeg', .92); });
      window.__nodraw = true; return { out, tris: Math.round(tris), draws, ready: u.ready };
    }, { k, CAMS, W, H, night: E.NIGHT === '1', open: E.OPEN === '1' });
    Object.entries(r.out).forEach(([n, d]) => fs.writeFileSync(path.join(OUT, k + '-' + n + '.jpg'), Buffer.from(d.split(',')[1], 'base64'))); delete r.out; console.log(k, JSON.stringify(r));
  }
  console.log('errors', errors.length, errors.slice(0, 2).join('|')); await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
