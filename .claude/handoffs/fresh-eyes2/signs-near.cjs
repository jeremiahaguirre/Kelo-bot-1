// Every sign and painted word outside the Workshops (farm, quarry, yards, town, LA) from near, on sheets:
//   node signs-near.cjs <site> <out dir> <setup.js|-> <hour> [minX,maxX,minZ,maxZ] [part/of] [la]
// Found: js/signs.js's list and every small mesh with a drawn picture that had words written on it. Each is seen from its front, a little from the
// side and above, Kelo put near first (far buildings are not drawn). list.json: words, place, size, way it faces, what stands before it.
const fs = require('fs'), path = require('path'), R = path.join(__dirname, process.env.SCRIPTS || '../../../scripts') + '/', { execFileSync } = require('child_process'), { chromium } = require('playwright');
const { serve } = require(R + 'perf-lib.cjs'), { CLOCK } = require(R + 'solid-check.cjs');
const [, , site, out, setup, hour = '12', box = '-900,900,-900,900', slice = '0/1', la = ''] = process.argv, [part, of] = slice.split('/').map(Number);
(async () => {
  fs.mkdirSync(out, { recursive: true }); const srv = await serve(path.resolve(site)), base = 'http://127.0.0.1:' + srv.address().port;
  const b = await chromium.launch(), page = await (await b.newContext({ viewport: { width: 400, height: 250 }, serviceWorkers: 'block' })).newPage();
  page.on('pageerror', e => console.log('PAGE ERROR', String(e.stack || e).slice(0, 300)));
  await page.route('**/*', r => r.request().url().startsWith(base) ? r.continue() : r.fulfill({ status: 404, body: '' }));
  await page.addInitScript(CLOCK, 7);
  await page.addInitScript(() => { localStorage.setItem('kelo-graphics', 'balanced'); localStorage.setItem('kelo1_fps_cap', '0'); const f = CanvasRenderingContext2D.prototype.fillText; CanvasRenderingContext2D.prototype.fillText = function (t, ...a) { (this.canvas.__words = this.canvas.__words || []).push(String(t)); return f.call(this, t, ...a); }; });
  await page.goto(base + '/index.html', { timeout: 120000, waitUntil: 'load' });
  await page.evaluate('window.__setup=async(wait,put)=>{' + (setup === '-' ? '' : fs.readFileSync(setup, 'utf8')) + '\n};0');
  const list = await page.evaluate(async ({ hour, box, la }) => {
    const C = window.__clock, RW = renderWorld; window.alert = () => {}; window.__pic = false;
    renderWorld = () => { if (!window.__pic) { renderer.info.render.frame++; scene.updateMatrixWorld(); return; } const v = window.__v, p = camera.position.clone(), q = camera.quaternion.clone(), f = camera.far; camera.far = 70; camera.updateProjectionMatrix(); camera.position.set(...v.p); camera.lookAt(...v.t); camera.updateMatrixWorld(true); [skyMesh, starField, skyDome].forEach(o => { if (o) { o.position.copy(camera.position); o.updateMatrixWorld(true); } }); /* (the sky goes with this lens: BUG-655) */ RW(); camera.far = f; camera.updateProjectionMatrix(); camera.position.copy(p); camera.quaternion.copy(q); };
    shaderWarmFrame = () => {}; shaderWarmModel = async () => null; if (typeof shaderWarmLink === 'function') shaderWarmLink = () => true;
    await C.idle(); decideNextAction = async () => {}; runAutonomousLifeTick = () => {}; ensureCalendar().startDayOfYear = (ensureCalendar().startDayOfYear + 200 - worldNow().dayOfYear + DAYS_PER_YEAR) % DAYS_PER_YEAR; while (C.now < 60000) await C.go(50);
    ensureCalendar().epoch -= ((+hour - worldNow().hour + 24) % 24) / 24 * WORLD_DAY_MS;
    const wait = ms => new Promise(r => setTimeout(r, ms)), put = (x, z) => { state.botPos = { x, z }; state.targetPos = { x, z }; keloGroup.position.x = x; keloGroup.position.z = z; };
    window.__put = put; let done = false, err; (async () => { try { await window.__setup(wait, put); await wait(5000); for (let k = 0; k < 200 && typeof realModelQueue !== 'undefined' && (realModelQueue.length || realModelLoading); k++) await wait(500); } catch (e) { err = String(e.stack); } done = true; })(); while (!done && C.now < 2400000) await C.go(100); if (err) return { err };
    const [x0, x1, z0, z1] = box, V = (x, y, z) => new THREE.Vector3(x, y, z), found = [], inShop = c => { const S = WORKSHOP_SITE, N = NORTH_BUILDING; return Math.abs(c.x - S.x) < 22 && Math.abs(c.z - S.z) < 22 || Math.abs(c.x - N.x) < 22 && Math.abs(c.z - N.z) < 22; };
    const add = (mesh, M, g, text) => { g.computeBoundingBox(); const bb = g.boundingBox, s = bb.getSize(V(0, 0, 0)), sc = V(0, 0, 0).setFromMatrixScale(M), d = [s.x * sc.x, s.y * sc.y, s.z * sc.z], ax = d[2] <= d[0] && d[2] <= d[1] ? 2 : d[0] <= d[1] ? 0 : 1, l = V(+(ax === 0), +(ax === 1), +(ax === 2)), c = bb.getCenter(V(0, 0, 0)).applyMatrix4(M), n = l.transformDirection(M), big = Math.max(...d);
      if (/^KELO \| KD5|^A\d-0/.test(text) || big > 14 || big < 0.12 || c.x < x0 || c.x > x1 || c.z < z0 || c.z > z1 || (!la && inShop(c))) return; found.push({ text: String(text).slice(0, 60), at: c.toArray().map(q => +q.toFixed(2)), n: n.toArray().map(q => +q.toFixed(2)), big: +big.toFixed(2), name: mesh.name || '' , mesh, flat: Math.abs(n.y) > 0.8 }); };
    scene.updateMatrixWorld(true); const seen = new Set();
    for (const s of signList) { seen.add(s.mesh); const M = s.at && s.root ? new THREE.Matrix4().multiplyMatrices(s.root.matrixWorld, s.at) : s.mesh.matrixWorld; add(s.root || s.mesh, M, s.mesh.geometry, s.text); }
    const kelo = new Set(); keloGroup.traverse(o => kelo.add(o));
    scene.traverse(m => { if (!m.isMesh || seen.has(m) || kelo.has(m) || m.isInstancedMesh || !m.geometry.attributes.position || m.geometry.attributes.position.count > 600) return; const mt = (Array.isArray(m.material) ? m.material : [m.material]).find(q => q && q.map && q.map.image && q.map.image.__words); if (!mt || /^(signs|floorPaint)$/.test(mt.name || '')) return; add(m, m.matrixWorld, m.geometry, mt.map.image.__words.slice(0, 6).join(' | ')); });
    found.sort((p, q) => Math.round(p.at[0] / 30) - Math.round(q.at[0] / 30) || p.at[2] - q.at[2]); window.__found = found; return found.map(({ mesh, ...q }) => q);
  }, { hour, box: box.split(',').map(Number), la });
  if (list.err) { console.log(list.err); process.exit(1); }
  fs.writeFileSync(out + '/list.json', JSON.stringify(list, null, 0).replace(/},/g, '},\n')); console.log(list.length, 'signs'); if (slice === 'list') { await b.close(); srv.close(); return; }
  await page.addStyleTag({ content: 'body *{visibility:hidden!important} canvas.the-game{visibility:visible!important}' }); await page.evaluate(() => renderer.domElement.classList.add('the-game'));
  const files = []; let at = null, t0 = Date.now(); const n = list.length, from = Math.floor(n * part / of), to = Math.floor(n * (part + 1) / of);
  for (let i = from; i < to; i++) {
    const q = list[i]; if (process.env.ONLY && !process.env.ONLY.split(',').some(w => q.text.includes(w))) continue; const move = !at || Math.hypot(at[0] - q.at[0], at[2] - q.at[2]) > 14; if (move) at = q.at;
    const more = await page.evaluate(async ({ i, move, la }) => { const f = window.__found[i], n = new THREE.Vector3(...f.n), c = new THREE.Vector3(...f.at);
      // (which side has the words: the one whose face is drawn there with the written picture)
      { const T = new THREE.Raycaster(), seen = k => { T.layers.mask = 0xffffffff; T.set(c.clone().addScaledVector(n, k * 0.7), n.clone().multiplyScalar(-k)); const h = T.intersectObject(f.mesh, false)[0]; if (!h || !h.face) return false; const mt = Array.isArray(f.mesh.material) ? f.mesh.material[h.face.materialIndex] : f.mesh.material; return Boolean(mt && mt.map); }; if (!seen(1) && seen(-1)) n.negate(); }
      const up = Math.abs(n.y) > 0.8, side = up ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0).cross(n).normalize(), d = Math.max(1.3, f.big * 1.45);
      const e = c.clone().addScaledVector(n, d).addScaledVector(side, up ? 0 : d * 0.35); e.y += up ? 0.2 : d * 0.08; if (up) e.z += d * 0.5;
      if (move) { const k = c.clone().addScaledVector(n, 7); if (la) { indoorTrip.pos.x = k.x; indoorTrip.pos.z = k.z; } else __put(k.x, k.z); await __clock.go(2500); for (let k = 0; k < 40 && typeof realModelQueue !== 'undefined' && (realModelQueue.length || realModelLoading); k++) await __clock.go(1000); await __clock.go(1500); }
      const hid = []; for (let o = f.mesh; o; o = o.parent) if (!o.visible) { o.visible = true; hid.push(o); }
      window.__v = { p: e.toArray(), t: c.toArray() }; window.__pic = true; await __clock.go(34); window.__pic = false; const was = hid.length; hid.forEach(o => { o.visible = false; });
      const ray = new THREE.Raycaster(); ray.camera = camera; ray.layers.mask = 0xffffffff; ray.set(e, c.clone().sub(e).normalize()); ray.far = e.distanceTo(c) - 0.06; const hit = ray.intersectObjects(scene.children, true).find(h => { for (let o = h.object; o; o = o.parent) if (!o.visible) return false; return true; }); return { hidden: was, before: hit ? (hit.object.name || (hit.object.parent && hit.object.parent.name) || hit.object.type) : '' }; }, { i, move, la });
    Object.assign(q, more); const f = `${out}/s-${String(i).padStart(3, '0')}.jpg`; await page.screenshot({ path: f, type: 'jpeg', quality: 85 });
    files.push([f, `${i} ${q.text.slice(0, 34)} ${q.at.map(v => v.toFixed(0))}${more.hidden ? ' (was hidden)' : ''}${more.before ? ' BEFORE IT: ' + more.before : ''}`]); if (Date.now() - t0 > 420000) { console.log('time is up at', i); break; }
  }
  for (let s = 0; s * 30 < files.length; s++) { const a = []; for (const [f, t] of files.slice(s * 30, (s + 1) * 30)) a.push('-label', t.replace(/[%\\@]/g, ' '), f); execFileSync('montage', [...a, '-tile', '6x', '-geometry', '262x+2+2', '-pointsize', '9', `${out}/sheet-${part}-${s + 1}.jpg`]); }
  files.forEach(f => fs.unlinkSync(f[0])); console.log(files.length, 'seen in', Math.round((Date.now() - t0) / 1000), 's'); await b.close(); srv.close();
})().catch(e => { console.log(String(e.stack).slice(0, 700)); process.exit(1); });
