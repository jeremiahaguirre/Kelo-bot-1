// join.cjs site out LEVEL hour "name|name" : a parked vehicle drawn as one shape while he walks up, gets in, gets out and walks off. Camera stands still.
// Every frame of the 15 before and 15 after each change (one shape <-> parts): the frame as the game draws it against the same frame with the parts themselves.
const { chromium } = require('playwright'), { serve } = require('./perf-lib.cjs'), { CLOCK } = require('./solid-check.cjs'), fs = require('fs');
(async () => { const [, , site, outp, level, hour, names] = process.argv, srv = await serve(site), base = 'http://127.0.0.1:' + srv.address().port, b = await chromium.launch(), page = await (await b.newContext({ viewport: { width: 480, height: 300 }, serviceWorkers: 'block' })).newPage(), errs = []; page.on('pageerror', e => errs.push(e.message.slice(0, 200)));
  await page.route('**/*', r => (r.request().url().startsWith(base) ? r.continue() : r.fulfill({ status: 404, body: '' }))); await page.addInitScript(CLOCK, 7); await page.addInitScript(l => localStorage.setItem('kelo-graphics', l), level);
  await page.goto(base + '/index.html', { waitUntil: 'load', timeout: 120000 });
  for (const name of names.split('|')) { const r = await page.evaluate(async ({ name, hour, first }) => { const C = __clock; 
    decideNextAction = async () => {}; getStuckInSnow = async () => {}; checkSnowStuck = () => {}; scheduleReturnHome = () => {}; noticeNewPlaces = async () => {}; browseInternet = async () => {}; readyToOperate = () => true; practiseSkill = async () => false; doWhenFree = () => {}; window.alert = () => {};
    state.placesNoticed = Object.assign(state.placesNoticed || {}, { workshop: Date.now(), plant: Date.now() });
    if (!window.__rw) { window.__rw = renderWorld; renderWorld = () => {}; }
    const rw = window.__rw, hold = () => { state.isPracticing = true; if (typeof _busyStuckSince !== 'undefined') _busyStuckSince = 0; };
    const go = async ms => { const e = C.now + ms; while (C.now < e) { hold(); await C.go(1000 / 30); } };
    if (first) { await go(12000); const cal = ensureCalendar(); cal.epoch -= ((hour - worldNow().hour + 24) % 24) / 24 * WORLD_DAY_MS; applyTimeOfDay(); }
    let v = state.vehicles.find(o => o.name === name); if (!v) { state.toolInventory.push(name); v = registerVehicle(name); } state.knowHow = state.knowHow || {}; const k = knowHowRule(name); if (k) state.knowHow[k.key] = { at: 1 };
    renderVehicles3D(); await go(3000); Object.assign(v, { x: 63.5, z: -44, rotY: 1.776 }); renderVehicles3D(); await go(2000);
    const b0 = boardingSpot(v), a = Math.atan2(b0.x - v.x, b0.z - v.z), far = { x: b0.x + Math.sin(a) * 9, z: b0.z + Math.cos(a) * 9 }; state.riding = null;
    state.botPos = { ...far }; state.targetPos = { ...far }; keloGroup.position.x = far.x; keloGroup.position.z = far.z; for (let i = 0; i < 24 && !(keloParked.get(v.id) || {}).on; i++) await go(500);
    const m = vehicleMeshes[v.id], len = m.userData.boardLen || 5, bl = m.userData.boardLen || 0, D = Math.max(9, len * 1.5), side = a + 0.75, cam = () => { controls.target.set(v.x, 1.8, v.z); camera.position.set(v.x + Math.sin(side) * D, 4.2, v.z + Math.cos(side) * D); camera.lookAt(controls.target); camera.updateMatrixWorld(); }; exploreCameraUpdate = () => { cam(); return true; };
    const cv = document.createElement('canvas'); cv.width = renderer.domElement.width; cv.height = renderer.domElement.height; const cx = cv.getContext('2d', { willReadFrequently: true });
    const px = () => { cam(); scene.updateMatrixWorld(); rw(); cx.drawImage(renderer.domElement, 0, 0); return cx.getImageData(0, 0, cv.width, cv.height).data; }, jpg = () => cv.toDataURL('image/jpeg', 0.8);
    const dif = (A, B) => { let n = 0, w = 0; for (let i = 0; i < A.length; i += 4) { const d = Math.max(Math.abs(A[i] - B[i]), Math.abs(A[i + 1] - B[i + 1]), Math.abs(A[i + 2] - B[i + 2])); if (d > 16) n++; if (d > w) w = d; } return [n, w]; };
    const E = () => keloParked.get(v.id), R = { name, dots: cv.width * cv.height, start: Boolean(E() && E().on), ev: [], one: [], step: [], pics: [] }, ring = []; let phase = '', was = R.start, after = 0, last = null, doneP = false, n = 0;
    const plain = f => { const on = [...keloParked.values()].filter(e => e.on); on.forEach(e => { e.group.visible = false; e.parts.forEach(o => { o.__l = o.layers; o.layers = o.layers.was; }); }); const q = f(); on.forEach(e => { e.group.visible = true; e.parts.forEach(o => { o.layers = o.__l; }); }); return q; };
    (async () => { const w = ms => new Promise(r => setTimeout(r, ms)); state.isBusy = false; await w(1000); phase = 'walk up'; await wnWalk({ ...boardingSpot(v) }); phase = 'get in'; R.in = await wnBoard(v); phase = 'seated'; await w(1500); phase = 'get out'; await wnPark(v); phase = 'walk off'; await wnWalk(far); phase = 'away'; await w(4500); })().then(() => { doneP = true; }, e => { R.err = String(e).slice(0, 200); doneP = true; });
    R.real0 = Math.round(C.real() / 1000); const t0 = C.now; let ph = '', moved = -1;
    while (!doneP && C.now - t0 < 90000) { hold(); await C.go(1000 / 30); n++; const on = Boolean(E() && E().on), t = +((C.now - t0) / 1000).toFixed(2);
      const p = m.position, near = Math.hypot(p.x - keloGroup.position.x, p.z - keloGroup.position.z) - 4 * 1.6 - bl / 2;
      const close = (phase === 'walk up' || phase === 'walk off' || phase === 'away') && ((on && near < 0.25) || (E() && !on && E().nodes && performance.now() - E().since > (E().wait || 2500) - 180)) ;
      if (on !== was) { R.ev.push([t, phase, on ? 'ONE' : 'PARTS', +near.toFixed(2)]); after = 6; }
      if (close || after > 0 || (phase !== ph) || n % 24 === 0) { const A = px().slice(), J = jpg(); const rec = { t, n, on, phase, J };
        if (on) { const q = plain(() => px()); const d = dif(A, q); R.one.push([t, ...d]); }
        if (last && last.n === n - 1) R.step.push([t, ...dif(A, last.A), on ? 1 : 0, on !== was ? 'X' : '']); last = { n, A };
        if (on !== was) { R.pics.push(...ring.slice(-3), rec); } else if (after > 2) R.pics.push(rec); else if (n % 24 === 0) R.pics.push(rec); ring.push(rec); if (ring.length > 4) ring.shift(); }
      ph = phase; was = on; after--; }
    state.vehicles = state.vehicles.filter(q => q !== v); renderVehicles3D(); await go(500); return R; }, { name, hour: +hour, first: name === names.split('|')[0] });
    const tag = outp + '-' + name.replace(/\W+/g, '').slice(1, 9); for (const f of fs.readdirSync(require('path').dirname(tag))) if (f.startsWith(require('path').basename(tag) + '-')) fs.unlinkSync(require('path').dirname(tag) + '/' + f);
    r.pics.forEach((q, i) => fs.writeFileSync(`${tag}-${String(i).padStart(3, '0')}.jpg`, Buffer.from(q.J.split(',')[1], 'base64')));
    const X = r.step.map((s, i) => [s, i]).filter(([s]) => s[4]).map(([s, i]) => ({ t: s[0], at: s[1], before: (r.step[i - 1] || [])[1], next: (r.step[i + 1] || [])[1] }));
    console.log(JSON.stringify({ name: name.slice(2, 14), level, hour, start: r.start, in: r.in, err: r.err, ev: r.ev, cmp: r.one.length, worst: r.one.sort((a, b) => b[1] - a[1])[0], of: r.dots, load: r.real0, X, pics: r.pics.map(q => q.t + q.phase[0] + (q.on ? '1' : 'p')).join(' ') })); }
  console.log(errs.length ? 'ERR ' + errs.join(' / ') : '0 page errors'); await b.close(); srv.close(); })().catch(e => { console.error(String(e).slice(0, 600)); process.exit(1); });
