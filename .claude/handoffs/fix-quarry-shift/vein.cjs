// vein.cjs <site> <outDir> : env LEVEL, HOURS=9,12,17, AT=x,z, TOG=none|ao|cast|recv (what is turned off), TAG
const { chromium } = require('playwright'), path = require('path'), fs = require('fs'); const { serve, levelOf } = require('./perf-lib.cjs'), { CLOCK } = require('./solid-check.cjs');
const [SITE, OUT] = process.argv.slice(2), E = process.env, W = 960, H = 540;
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); const srv = await serve(path.resolve(SITE)), base = `http://127.0.0.1:${srv.address().port}`, browser = await chromium.launch(), errors = [], t0 = Date.now();
  const page = await (await browser.newContext({ viewport: { width: W, height: H }, serviceWorkers: 'block' })).newPage(); page.on('pageerror', e => errors.push(String(e.message || e).slice(0, 200)));
  await page.route('**/*', r => (r.request().url().startsWith(base) ? r.continue() : r.fulfill({ status: 404, body: '' })));
  await page.addInitScript(CLOCK, 7); await page.addInitScript(l => localStorage.setItem('kelo-graphics', l), levelOf(E.LEVEL || 'high'));
  await page.exposeFunction('__save', (n, d) => fs.writeFileSync(path.join(OUT, n + '.jpg'), Buffer.from(d.split(',')[1], 'base64')));
  await page.goto(base + '/index.html', { timeout: 120000, waitUntil: 'load' });
  const r = await page.evaluate(async ({ W, H, hours, at, togs, tag, day, rot }) => {
    const C = window.__clock; window.alert = () => {}; shaderWarmFrame = () => {}; shaderWarmModel = async () => null; if (typeof shaderWarmLink === 'function') shaderWarmLink = () => true; const world = renderWorld; renderWorld = () => { renderer.info.render.frame++; scene.updateMatrixWorld(); }; decideNextAction = async () => {}; runAutonomousLifeTick = () => {}; getStuckInSnow = () => {};
    await C.idle(); keloFrameHooks.forEach(h => { if (h.fn && h.fn.name === 'shaderWarmFrame') h.fn = () => {}; });
    let hour = +hours[0]; ensureCalendar().startDayOfYear = (ensureCalendar().startDayOfYear + day - worldNow().dayOfYear + DAYS_PER_YEAR) % DAYS_PER_YEAR; const wn = worldNow; worldNow = function () { return { ...wn.apply(this, arguments), hour, isNight: hour < 6 || hour > 20 }; };
    while (C.now < 20000) { state.isPracticing = true; await C.go(50); }
    if (typeof ML_FILES !== 'undefined') await Promise.race([Promise.all(Object.values(ML_FILES).map(q => q.promise)), new Promise(q => C.real && q())]).catch(() => 0);
    state.botPos = { x: at[0], z: at[1] }; state.targetPos = { ...state.botPos }; keloGroup.position.x = at[0]; keloGroup.position.z = at[1]; state.followCam = true; state.cameraMode = 'follow'; state.botRotY = rot; keloGroup.rotation.y = rot;
    const out = [];
    for (const h of hours) { if (h.includes('@')) { const [a, b, c] = h.split('@')[1].split('_').map(Number); state.botPos = { x: a, z: b }; state.targetPos = { ...state.botPos }; keloGroup.position.x = a; keloGroup.position.z = b; state.botRotY = c; keloGroup.rotation.y = c; } hour = parseFloat(h); if (typeof applyTimeOfDay === 'function') applyTimeOfDay(); const s = C.now; while (C.now - s < 9000) { state.isPracticing = true; await C.go(50); }
      for (const tog of togs) { const undo = [];
        if (tog === 'cast' || tog === 'recv') for (const p of window.KELO_ROWS || []) for (const o of p) { const k = tog === 'cast' ? 'castShadow' : 'receiveShadow', w = o[k]; o[k] = false; if (o.material) o.material.needsUpdate = true; undo.push(() => { o[k] = w; o.material.needsUpdate = true; }); }
        if (tog === 'ao') for (const p of (typeof composer !== 'undefined' && composer ? composer.passes : [])) if (p.configuration) { const w = p.configuration.intensity; p.configuration.intensity = 0; undo.push(() => { p.configuration.intensity = w; }); }
        if (typeof renderer.shadowMap !== 'undefined') renderer.shadowMap.needsUpdate = true;
        for (let i = 0; i < 3; i++) { renderer.shadowMap.needsUpdate = true; world(); }
        const q = document.createElement('canvas'); q.width = W; q.height = H; const g = q.getContext('2d'); g.drawImage(renderer.domElement, 0, 0, W, H); const d = g.getImageData(0, 0, W, H).data; let dark = 0, sum = 0; for (let i = 0; i < d.length; i += 4) { const l = .2126 * d[i] + .7152 * d[i + 1] + .0722 * d[i + 2]; sum += l; if (l < 20) dark++; }
        out.push([tag, h, tog, 'mean', (sum / (W * H)).toFixed(1), 'under 20:', (dark / (W * H) * 100).toFixed(1) + '%'].join(' ')); await window.__save(`${tag}-${h}-${tog}`, q.toDataURL('image/jpeg', .9)); undo.forEach(f => f()); } }
    { const D = new THREE.Vector3(), R = new THREE.Raycaster(); for (const [u, v] of [[0.3, 0.5], [-0.2, 0.6], [0.6, -0.4], [-0.8, -0.6]]) { R.setFromCamera(new THREE.Vector2(u, v), camera); const q = R.intersectObjects(scene.children, true).filter(e => e.object.visible && e.object.material && !e.object.material.transparent)[0]; if (q) { const m = q.object.material; out.push('at ' + u + ',' + v + ' ' + (q.object.name || q.object.type) + ' d ' + q.distance.toFixed(1) + ' col ' + (m.color ? m.color.getHexString() : '') + ' env ' + m.envMapIntensity + ' map ' + !!m.map + ' ao ' + !!m.aoMap + ' vc ' + m.vertexColors + ' n ' + (q.face ? q.face.normal.toArray().map(e => e.toFixed(2)) : '') + ' cast ' + q.object.castShadow + ' recv ' + q.object.receiveShadow + ' kids ' + q.object.count); } } }
    out.push('environment ' + !!scene.environment + ' tone ' + renderer.toneMappingExposure + ' lights ' + scene.children.filter(l => l.isLight).map(l => l.type + ':' + l.intensity.toFixed(2) + ':' + (l.visible ? l.color.getHexString() : 'off')).join(' '));
    out.push('level ' + graphicsLevel, 'cam ' + camera.position.toArray().map(v => v.toFixed(1)), 'sun ' + (typeof sunLight !== 'undefined' ? sunLight.intensity + ' ' + sunLight.position.toArray().map(v => v.toFixed(0)) : ''), 'hemi ' + hemiLight.intensity, 'env ' + (scene.environmentIntensity));
    return out;
  }, { W, H, day: +(E.DAY || 200), rot: +(E.ROT || 0), hours: (E.HOURS || '9,12,17').split(','), at: (E.AT || '-240,-341').split(',').map(Number), togs: (E.TOG || 'none').split(','), tag: E.TAG || E.LEVEL || 'high' });
  console.log(r.join('\n'), '\nerrors', errors.length, errors[0] || '', Math.round((Date.now() - t0) / 1000) + ' s'); await browser.close(); srv.close();
})().catch(e => { console.error(String(e.stack || e).slice(0, 700)); process.exit(1); });
