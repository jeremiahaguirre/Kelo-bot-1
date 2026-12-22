// Every floor of js/floors.js side by side under the game's own midday light: 5 x 5 m swatches from standing height, or from above.
//   node scripts/floor-lab.cjs <siteDir> <out.jpg> [level] [names,or,all] [stand|above|low]
const path = require('path'), fs = require('fs');
const { serve, boot } = require('./perf-lib.cjs');
const [SITE_DIR, OUT, LEVEL = 'high', NAMES = 'all', FROM = 'stand'] = process.argv.slice(2);
(async () => {
  const srv = await serve(path.resolve(SITE_DIR)), { browser, page, errors } = await boot(srv, { level: LEVEL, nodraw: true, settle: 500, width: 480, height: 300, seed: 7 });
  page.on('console', m => { if (/error|warn/i.test(m.type()) && /shader|THREE|GL/.test(m.text())) console.log(m.text().slice(0, 900)); });
  const url = await page.evaluate(async ({ NAMES, FROM }) => {
    renderWorld = () => {}; applySkyForHour(11, 200); for (let i = 0; i < 40; i++) updateRealism(clock.elapsedTime, 0); window.__nodraw = false; SKY_STATE.envKey = ''; updateEnvironment();
    const names = NAMES === 'all' ? Object.keys(FLOORS) : NAMES.split(','), S = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, 1.5, 0.1, 400), cols = 4, w = 440, h = 293;
    S.environment = scene.environment; S.environmentIntensity = scene.environmentIntensity; S.background = new THREE.Color(0x9fb4c8);
    const sun = new THREE.DirectionalLight(0xfff2e0, 4.2); sun.position.set(8, 14, -6); S.add(sun, new THREE.HemisphereLight(0x8cadE6, 0x383323, 0.15));
    const c = document.createElement('canvas'); c.width = w * cols; c.height = (h + 18) * Math.ceil(names.length / cols); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
    const mats = names.map(n => floorMaterial(n, n === 'ceramic' ? { check: 0x3a3f45, color: 0xe4e0d6 } : {}));
    for (let k = 0; k < 60 && Object.values(surfacePhotos).some(p => !p.ready && !p.failed); k++) await new Promise(r => setTimeout(r, 100));
    const m = new THREE.Mesh(new THREE.BoxGeometry(48, 0.3, 48)); S.add(m); const ball = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.48, 0.48), new THREE.MeshStandardMaterial({ color: 0xcc3322, roughness: 0.6 })); ball.position.set(1.4, 0.39, -3); S.add(ball);
    const rt = new THREE.Vector2(); renderer.getSize(rt); renderer.setSize(w, h, false);
    names.forEach((n, i) => {
      m.material = mats[i]; if (FROM === 'above') { cam.position.set(0, 20, 0.01); cam.lookAt(0, 0, 0); } else { cam.position.set(0, FROM === 'low' ? 1 : 2.69, 3.2); cam.lookAt(0, 0.1, FROM === 'low' ? -0.5 : -1.6); }
      renderer.setRenderTarget(null); renderer.render(S, cam); const x = (i % cols) * w, y = Math.floor(i / cols) * (h + 18); g.drawImage(renderer.domElement, x, y, w - 3, h); g.fillStyle = '#000'; g.font = '13px sans-serif'; g.fillText(n, x + 6, y + h + 13);
    });
    return c.toDataURL('image/jpeg', 0.88);
  }, { NAMES, FROM });
  fs.writeFileSync(OUT, Buffer.from(url.split(',')[1], 'base64')); console.log('page errors', errors.length, errors.slice(0, 2).join(' | ')); await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
