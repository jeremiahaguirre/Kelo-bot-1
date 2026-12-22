// Close-up pictures of his things on one stage: same game sky light, same sun, same camera, so two builds compare.
//   node scripts/material-shots.cjs <siteDir> <out.png> [level] "Name one|Name two|..."   (EXTRA='js run in the page before')
const path = require('path'), fs = require('fs');
const { serve, boot } = require('./perf-lib.cjs');
const [SITE_DIR, OUT, LEVEL = 'high', NAMES = ''] = process.argv.slice(2);
(async () => {
  const srv = await serve(path.resolve(SITE_DIR));
  const { browser, page, errors } = await boot(srv, { level: LEVEL, nodraw: true, settle: 500 });
  if (process.env.EXTRA) await page.evaluate(process.env.EXTRA);
  const r = await page.evaluate(async ({ names, cols, size }) => {
    if (typeof preloadRealModel === 'function') await Promise.all(names.map(n => Promise.resolve(preloadRealModel(n)).catch(() => 0)));
    // (only this stage is drawn: the game's own picture stops, its sky light is made once for real)
    window.KELO_PICTURE_BATCH_OFF = true; renderWorld = () => {}; window.__nodraw = false;
    applySkyForHour(12.5, 200); SKY_STATE.envKey = ''; updateEnvironment();
    const st = new THREE.Scene(); st.environment = scene.environment; st.environmentIntensity = scene.environmentIntensity;
    const sun = new THREE.DirectionalLight(0xfff1dd, 2.6); sun.position.set(3, 5, 4); st.add(sun, new THREE.HemisphereLight(0xbfd6ea, 0x6d6252, 0.7));
    st.background = new THREE.Color(0xa9a59d);
    const cam = new THREE.PerspectiveCamera(28, 1, 0.01, 60), rows = Math.ceil(names.length / cols);
    const cv = document.createElement('canvas'); cv.width = cols * size; cv.height = rows * (size + 22); const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.fillStyle = '#111'; g.font = '14px sans-serif';
    const models = names.map(n => { const m = buildItemModel3D(n, { label: false }); if (typeof lifeSize === 'function' && m.scale.x === 1) lifeSize(m, 1.4); m.visible = false; st.add(m); return m; });
    const out = [];
    // let late pictures arrive, then draw
    for (let i = 0; i < 80 && (i < 5 || (typeof surfacePhotos !== 'undefined' && Object.values(surfacePhotos).some(p => !p.ready && !p.failed))); i++) await new Promise(r => setTimeout(r, 200));
    const old = [renderer.getPixelRatio(), renderer.getSize(new THREE.Vector2())];
    models.forEach((m, i) => {
      m.visible = true; m.updateMatrixWorld(true);
      const b = new THREE.Box3().setFromObject(m), c = b.getCenter(new THREE.Vector3()), R = b.getBoundingSphere(new THREE.Sphere()).radius, d = R / Math.sin(14 * Math.PI / 180) * 1.02;
      cam.position.set(c.x + d * 0.45, c.y + d * 0.55, c.z + d * 0.7); cam.lookAt(c); cam.updateMatrixWorld();
      renderer.setPixelRatio(1); renderer.setSize(size, size, false); renderer.setRenderTarget(null); renderer.render(st, cam);
      const x = (i % cols) * size, y = Math.floor(i / cols) * (size + 22); g.drawImage(renderer.domElement, x, y, size, size); g.fillText(names[i].slice(0, 34), x + 4, y + size + 16);
      m.visible = false;
      const s = b.getSize(new THREE.Vector3()); out.push(names[i] + ' ' + [s.x, s.y, s.z].map(v => (v / 1.6).toFixed(3)).join('x') + ' m');
    });
    renderer.setPixelRatio(old[0]); renderer.setSize(old[1].x, old[1].y, false); window.__nodraw = true;
    return { url: cv.toDataURL('image/png'), out };
  }, { names: NAMES.split('|'), cols: Number(process.env.COLS || 6), size: Number(process.env.SIZE || 260) });
  fs.writeFileSync(OUT, Buffer.from(r.url.split(',')[1], 'base64'));
  if (process.env.SIZES) console.log(r.out.join('\n'));
  console.log('page errors', errors.length, errors.slice(0, 3).join(' | '));
  await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
