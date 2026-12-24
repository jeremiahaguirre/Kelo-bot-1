// When are the photo pictures of floors and surfaces (js/surfaces.js) sent to the graphics card: ahead, or inside a drawn frame?
//   node scripts/live-photo-send.cjs _site [high] [unlock]      (unlock: what LA's unlocking sends; draws skipped; the sending itself is real)
const path = require('path'), { chromium } = require('playwright'), { serve } = require('./perf-lib.cjs');
(async () => {
  const srv = await serve(path.resolve(process.argv[2])), base = `http://127.0.0.1:${srv.address().port}`;
require('./perf-lib.cjs').levelOf(process.argv[3] || 'high');   // (an unknown name is refused, not played as balanced)
  const browser = await chromium.launch(), page = await (await browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
  let errors = 0; page.on('pageerror', e => { errors++; console.log('pageerror', e.message); });
  await page.route('**/*', r => (r.request().url().startsWith(base) ? r.continue() : r.fulfill({ status: 404, body: '' })));
  await page.addInitScript(level => {
    localStorage.setItem('kelo-graphics', level); localStorage.setItem('kelo1_perf_level', 'high');
    const pr = WebGL2RenderingContext.prototype, P = window.__photos = []; window.__frame = 0; const renderer_frame = () => { try { return renderer.info.render.frame; } catch (e) { return -1; } }; window.__depth = 0; window.__sentAhead = 0;
    for (const m of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) pr[m] = function () {};
    for (const m of ['texImage2D', 'texSubImage2D']) { const f = pr[m]; pr[m] = function (...a) {
      const im = a.find(x => x instanceof HTMLImageElement || x instanceof HTMLCanvasElement || (window.ImageBitmap && x instanceof ImageBitmap) || (ArrayBuffer.isView(x) && x.byteLength > 60000)), t = performance.now(), r = f.apply(this, a);
      if (im) P.push({ im, f: window.__frame, ahead: window.__sentAhead > 0, ms: +(performance.now() - t).toFixed(1), n: renderer_frame(), now: Math.round(t), what: im.src ? im.src.slice(0, 60).split('/').pop() : im.constructor.name.replace('HTML', ''), size: im.width || im.byteLength });
      return r; }; }
    (function tick() { window.__frame++; requestAnimationFrame(tick); })();
  }, process.argv[3] || 'high');
  await page.goto(base + '/index.html', { waitUntil: 'load', timeout: 120000 });
  await page.waitForFunction(() => typeof renderer !== 'undefined' && renderer && typeof renderer.initTexture === 'function', null, { timeout: 120000, polling: 20 });
  await page.evaluate(() => { const f = renderer.initTexture; renderer.initTexture = function (t) { window.__sentAhead++; try { return f.call(this, t); } finally { window.__sentAhead--; } }; });
  await page.waitForFunction(() => renderer.info.render.frame > 5 && realModelQueue.length === 0 && realModelLoading === 0, null, { timeout: 180000, polling: 250 });
  await page.waitForTimeout(8000);
  const show = async what => { const r = await page.evaluate(() => { const l = window.__photos.splice(0), on = new Map();
      scene.traverse(o => { if (o.material) [].concat(o.material).forEach(m => { const u = (renderer.properties.get(m) || {}).uniforms || {}, see = (t, k) => { if (t && t.isTexture && t.image && !on.has(t.image)) on.set(t.image, k + ' of ' + (o.name || (o.parent && o.parent.name) || o.type) + '/' + (m.name || m.type)); }; for (const k in u) see(u[k] && u[k].value, k); ['map', 'normalMap', 'roughnessMap', 'bumpMap'].forEach(k => see(m[k], k)); }); });
      return l.map(({ im, ...x }) => ({ ...x, what: x.what + ' (' + (on.get(im) || '?') + ')' })); }); const by = {}; r.filter(x => !x.ahead).forEach(x => { (by[x.f] = by[x.f] || []).push(x); });
    console.log(what, '| sent ahead', r.filter(x => x.ahead).length, '| inside a frame', r.filter(x => !x.ahead).length, Object.values(by).map(l => `[${l.length}: ${l.reduce((s, x) => s + x.ms, 0).toFixed(0)} ms at ${l[0].now} picture ${l[0].n} ${l.map(x => x.what + ' ' + x.size).join(', ')}]`).join(' ')); };
  await show('loading');
  if (process.argv[4] === 'unlock') { await page.evaluate(async () => { await ensureLaLoaded(); laSetUnlocked(true, 'test'); }); await page.waitForTimeout(15000); await show('LA unlocked'); console.log('page errors', errors); await browser.close(); return srv.close(); }
  // every photo set not there yet, on a floor in plain sight
  for (const key of await page.evaluate(() => Object.keys(FLOORS).filter(k => SURFACES[FLOORS[k].surface].set && !surfacePhotos[SURFACES[FLOORS[k].surface].set]))) {
    const did = await page.evaluate(async k => {
      if (surfacePhotos[SURFACES[FLOORS[k].surface].set]) return false;
      const mat = floorMaterial(k), m = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), mat); m.rotation.x = -Math.PI / 2; m.position.set(state.botPos.x, 3, state.botPos.z); m.frustumCulled = false; scene.add(m);
      await new Promise(r => setTimeout(r, 5000)); scene.remove(m); const P = surfacePhotos[SURFACES[FLOORS[k].surface].set]; return P.ready && mat.userData.floorUniforms.floorMap.value === P.map && (m.material === mat || 'material changed: ' + m.material.type + ' ' + JSON.stringify(m.material.userData).slice(0, 200)); }, key);
    if (did !== false) await show(key + (did ? ' shown with its photo ' + (did === true ? '' : did) : ' NO photo'));
  }
  console.log('page errors', errors); await browser.close(); srv.close();
})();
