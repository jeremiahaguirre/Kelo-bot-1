// Goes to every machine of the Workshop, the north building and the garage hall, stands him where he works it and marks what is burnt out white, and
// what gives that light: the picture is made again without the sun, without the lamps, without what glows by itself, without the sky, and the first that takes it away is the cause.
//   npm run build:site && NODE_PATH=$(npm root -g) node scripts/light-check.cjs <siteDir> <outDir> [key,key|north1|floor2|hall|all]
// HOUR=10,14,20,23 the hours, LEVEL=high|fast|balanced, DAY=200 the day of the year, SIZE=640x360, EYE=0 only the follow camera, ALL=1 keeps every picture,
// CAM=x,y,z,tx,ty,tz also from a fixed place (building's own units), WHY=1 the cause for every marked one, MIN=0.004 the least burnt part, % of the picture, PRE=<js> run in the page first.
// SPOTS=name:x:z:yaw,... he stands there in the open instead (world units; yaw degrees), PLAY=<part>: a part of scripts/solid-parts.cjs played, looked at every EVERY=2 s (FROM, TO).
// Out: marks.json, marks.txt and a picture of each marked one. Marked: brighter than the game's own glow threshold (js/lighting.js bloom.threshold), his own small glints left out.
const { chromium } = require('playwright'), path = require('path'), fs = require('fs'); const { serve, levelOf } = require('./perf-lib.cjs'), { CLOCK } = require('./solid-check.cjs');
const [SITE, OUT, WHICH = 'all'] = process.argv.slice(2), E = process.env, [W, H] = (E.SIZE || '640x360').split('x').map(Number);
// In the page: looks at the picture just drawn. Returns the burnt pieces, biggest first
const PAGE = () => {
  const cv = document.createElement('canvas'), q = cv.getContext('2d', { willReadFrequently: true });
  window.__grab = (w, h) => { cv.width = w; cv.height = h; q.drawImage(renderer.domElement, 0, 0, w, h); return q.getImageData(0, 0, w, h).data; };
  window.__jpg = () => cv.toDataURL('image/jpeg', .9);
  // the light itself, before it is made a picture (js/lighting.js bloom.threshold 3.2: from there on it glows on High and is all but white on every level)
  let T = null, F = null; window.__hdr = (w, h, fresh) => { const S = renderer.shadowMap, auto = S.autoUpdate; S.autoUpdate = false; S.needsUpdate = Boolean(fresh); if (!T) { T = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType }); F = new Uint16Array(w * h * 4); } renderer.setRenderTarget(T); renderer.render(scene, camera); renderer.readRenderTargetPixels(T, 0, 0, w, h, F); renderer.setRenderTarget(null); S.autoUpdate = auto; const L = new Float32Array(w * h), f = THREE.DataUtils.fromHalfFloat; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = ((h - 1 - y) * w + x) * 4; L[y * w + x] = .2126 * f(F[k]) + .7152 * f(F[k + 1]) + .0722 * f(F[k + 2]); } return L; };
  let S0 = null; window.__shade = () => { S0 = S0 || new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType }); renderer.shadowMap.needsUpdate = true; renderer.setRenderTarget(S0); renderer.render(scene, camera); renderer.setRenderTarget(null); };
  window.__burnt = (L, w, h, lim) => {
    const hot = new Uint8Array(w * h), out = []; for (let i = 0; i < w * h; i++) hot[i] = L[i] >= lim ? 1 : 0;
    const st = []; for (let s = 0; s < w * h; s++) { if (hot[s] !== 1) continue; let n = 0, x0 = w, x1 = 0, y0 = h, y1 = 0, top = 0, at = s; st.push(s); hot[s] = 2;
      while (st.length) { const i = st.pop(), x = i % w, y = (i / w) | 0; n++; if (L[i] > top) { top = L[i]; at = i; } x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const X = x + a, Y = y + b, j = Y * w + X; if (X >= 0 && Y >= 0 && X < w && Y < h && hot[j] === 1) { hot[j] = 2; st.push(j); } } }
      out.push({ n, top: +top.toFixed(1), at: [at % w, (at / w) | 0], box: [x0, y0, x1, y1] }); }
    return out.sort((a, b) => b.n - a.n);
  };
  // what is drawn at a point of the picture (its first solid thing), and what machine it is of
  const R = new THREE.Raycaster(); window.__what = (x, y, w, h) => { R.setFromCamera(new THREE.Vector2(x / w * 2 - 1, 1 - y / h * 2), camera); R.far = 120; const vis = o => { for (let a = o; a; a = a.parent) if (!a.visible) return false; return true; };
    for (const c of R.intersectObjects(scene.children, true)) { const m = Array.isArray(c.object.material) ? c.object.material[c.face ? c.face.materialIndex : 0] : c.object.material; if (!m || !vis(c.object) || !m.visible || (m.transparent && m.opacity < .3)) continue; let a = c.object, own = ''; for (; a; a = a.parent) if (a.userData && (a.userData.machineKey || a.userData.look || a.userData.machineModel)) { own = String(a.userData.machineKey || a.userData.look || a.userData.machineModel); break; }
      const names = []; for (let o = c.object; o && names.length < 4; o = o.parent) if (o.name) names.push(o.name); return `${own || '-'} ${names.join('<') || c.object.type} mat ${m.name || (m.userData && m.userData.surfaceKey) || m.type} #${m.color ? m.color.getHexString() : '?'} r${m.roughness} m${m.metalness} e${m.emissive && m.emissive.getHex() ? m.emissiveIntensity : 0} at ${c.point.toArray().map(v => +v.toFixed(2))} n ${c.face ? c.face.normal.clone().transformDirection(c.object.matrixWorld).toArray().map(v => +v.toFixed(2)) : ''} takesShadow ${c.object.receiveShadow}`; } return 'the sky'; };
  // the cause: the same picture without one light after another
  window.__cause = (w, h, p) => {
    const lum = () => { const L = __hdr(w, h); let s = 0; for (let y = p.box[1]; y <= p.box[3]; y++) for (let x = p.box[0]; x <= p.box[2]; x++) s += Math.max(0, L[y * w + x] - 1); return s; };   // (what is over plain white)
    const full = lum() || 1, out = {}, lamps = []; scene.traverse(o => { if ((o.isPointLight || o.isSpotLight) && o.intensity > .01) lamps.push(o); });
    const t = (name, off, on) => { off(); out[name] = Math.round(100 * (1 - lum() / full)); on(); };
    const s = sunLight.intensity; t('sun', () => { sunLight.intensity = 1e-5; }, () => { sunLight.intensity = s; });
    lamps.map(l => [l, l.getWorldPosition(new THREE.Vector3()).distanceTo(camera.position)]).sort((a, b) => a[1] - b[1]).slice(0, 4).forEach(([l], i) => { const v = l.intensity; const at = l.getWorldPosition(new THREE.Vector3()); t('lamp ' + at.toArray().map(k => +k.toFixed(1)) + ' ' + v.toFixed(1), () => { l.intensity = 1e-5; }, () => { l.intensity = v; }); });
    const e = scene.environmentIntensity; t('sky light', () => { scene.environmentIntensity = 0; }, () => { scene.environmentIntensity = e; });
    const gl = new Map(); scene.traverse(o => { [].concat(o.material || []).forEach(m => { if (m.emissive && m.emissiveIntensity > 0 && m.emissive.getHex() && !gl.has(m)) gl.set(m, m.emissiveIntensity); }); }); t('own glow', () => gl.forEach((v, m) => { m.emissiveIntensity = 0; }), () => gl.forEach((v, m) => { m.emissiveIntensity = v; }));
    return Object.entries(out).filter(q => q[1] >= 15).sort((a, b) => b[1] - a[1]).map(q => q[0] + ' ' + q[1] + '%').join(', ') || 'none alone';
  };
};
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); const srv = await serve(path.resolve(SITE)), base = `http://127.0.0.1:${srv.address().port}`, browser = await chromium.launch(), t0 = Date.now(), errors = [], marks = [];
  const page = await (await browser.newContext({ viewport: { width: W, height: H }, serviceWorkers: 'block' })).newPage(); page.on('pageerror', e => errors.push(String(e.message || e).slice(0, 200))); page.on('console', m => { if (m.text().startsWith('LC ')) console.log(m.text().slice(3)); });
  await page.route('**/*', r => (r.request().url().startsWith(base) ? r.continue() : r.fulfill({ status: 404, body: '' })));
  await page.addInitScript(CLOCK, +(E.SEED || 7)); await page.addInitScript(l => { localStorage.setItem('kelo-graphics', l); }, levelOf(E.LEVEL || 'high')); if (E.PRE) await page.addInitScript(E.PRE);
  await page.exposeFunction('__save', (name, d) => fs.writeFileSync(path.join(OUT, name.replace(/[^a-z0-9.]+/gi, '-') + '.jpg'), Buffer.from(d.split(',')[1], 'base64')));
  await page.exposeFunction('__mark', m => { marks.push(m); console.log(`${m.name}  ${m.pct}% up to ${m.top} at ${m.at}  ${m.what}  <- ${m.cause || ''}`); });
  await page.goto(base + '/index.html', { timeout: 120000, waitUntil: 'load' }); await page.evaluate(PAGE);
  const part = E.PLAY ? require('./solid-parts.cjs')[E.PLAY] || require('./solid-parts-out.cjs')[E.PLAY] : null; if (E.PLAY && !part) throw new Error('no part ' + E.PLAY); if (part) await page.evaluate('window.__play = ' + part.play.toString() + '; 0');
  const r = await page.evaluate(async ({ WHICH, W, H, hours, day, eye, all, cam, why, min, spots, arg, play, every, from, to, max }) => {
    const C = window.__clock, r0 = C.real(); window.alert = () => {}; shaderWarmFrame = () => {}; shaderWarmModel = async () => null; if (typeof shaderWarmLink === 'function') shaderWarmLink = () => true;
    const world = renderWorld; renderWorld = () => { renderer.info.render.frame++; }; decideNextAction = async () => {}; runAutonomousLifeTick = () => {}; getStuckInSnow = () => {}; await C.idle();
    if (day) ensureCalendar().startDayOfYear = (ensureCalendar().startDayOfYear + day - worldNow().dayOfYear + DAYS_PER_YEAR) % DAYS_PER_YEAR;
    while (C.now < 60000) { if (typeof state !== 'undefined') { state.isPracticing = true; if (typeof _busyStuckSince !== 'undefined') _busyStuckSince = 0; } await C.go(50); }
    keloFrameHooks.forEach(h => { if (h.fn && h.fn.name === 'shaderWarmFrame') h.fn = () => {}; }); if (typeof ML_FILES !== 'undefined') await Promise.all(Object.values(ML_FILES).map(q => q.promise));
    // (the game's steady count of lamps, js/shaderwarm.js, without the rest of its warming up: else every lamp that goes on or off builds all shaders anew)
    if (typeof steadyLightsFrame === 'function' && !scene.userData.keloSteadyLights) { scene.userData.keloSteadyLights = true; const b = scene.onBeforeRender; scene.onBeforeRender = function (r, sc, cam, target) { steadyLightsFrame(cam, true); return b.call(this, r, sc, cam, target); }; }
    let hour = hours[0]; const wn = worldNow; worldNow = function () { return { ...wn.apply(this, arguments), hour, isNight: hour < 6 || hour > 20 }; };
    state.followCam = true; state.cameraMode = 'follow'; buildWorkshop3D(); if (typeof wsBuildFloor1Ahead === 'function') { let d = 0; wsBuildFloor1Ahead().then(() => { d = 1; }, () => { d = 1; }); for (let i = 0; i < 400 && !d; i++) await C.go(33); wsBuildQueued(Infinity); }
    const light = () => { if (typeof applyTimeOfDay === 'function') applyTimeOfDay(); SKY_STATE.envKey = ''; updateEnvironment(); };
    const go = async n => { for (let i = 0; i < n; i++) { state.isPracticing = true; _busyStuckSince = 0; await C.go(1000 / 30); } };
    // (the camera put down behind him, then until it stands still: from a machine to the next it would fly through the walls)
    const settle = async () => { try { fcamJumpToKelo(); } catch (e) {} state.followCam = true; state.cameraMode = 'follow'; await go(20); const p = V(), l = V(); for (let i = 0, still = 0; i < 260 && still < 8; i++) { l.copy(camera.position); await go(1); still = l.distanceTo(p.copy(camera.position)) < .004 ? still + 1 : 0; } }, V = () => new THREE.Vector3();
    const count = {}, times = { settle: 0, light: 0, shadow: 0, look: 0, what: 0, cause: 0 }; let seen = 0; const boot = Math.round((C.real() - r0) / 1000);
    const look = async (name, set, fresh = !set) => {   // (twice where the light is new: the game picks what throws a shadow by the shadow camera of the frame before, js/chunks.js)
      const a = camera.aspect; camera.aspect = W / H; camera.updateProjectionMatrix(); const keep = set ? [camera.position.clone(), camera.quaternion.clone(), camera.fov, keloGroup.visible] : null; if (set) { set(); camera.updateProjectionMatrix(); camera.updateMatrixWorld(true); }
      const t0 = C.real(); if (fresh) __shade(); times.shadow += C.real() - t0; let b = __burnt(__hdr(W, H, fresh), W, H, 3.2).filter(q => 100 * q.n / W / H >= min); seen++; times.look += C.real() - t0;
      const t1 = C.real(), mine = []; for (const p of b.slice(0, 5)) { p.what = __what(p.at[0], p.at[1], W, H); if (/ Kelo-1/.test(p.what)) { if (100 * p.n / W / H < 0.02) continue; p.what = 'HIM ' + p.what; } mine.push(p); } times.what += C.real() - t1; b = mine;
      if (b.length || all) { renderer.setRenderTarget(null); const S = renderer.shadowMap; S.autoUpdate = false; world(); S.autoUpdate = true; __grab(W, H); await __save(name, __jpg()); }
      if (b.length) { const t2 = C.real(); for (const p of b.slice(0, 2)) await __mark({ name, pct: +(100 * p.n / W / H).toFixed(3), top: p.top, at: p.at, box: p.box, what: p.what, cause: why ? __cause(W, H, p) : '' }); times.cause += C.real() - t2; }
      if (set) { camera.position.copy(keep[0]); camera.quaternion.copy(keep[1]); camera.fov = keep[2]; keloGroup.visible = keep[3]; } camera.aspect = a; camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
    };
    const views = async (name, at) => {
      await look(name + ' follow'); if (eye && at) await look(name + ' eye', () => { const h = keloGroup.position; camera.position.set(h.x, h.y + 2.1, h.z); camera.fov = 60; camera.lookAt(at.x, at.y, at.z); keloGroup.visible = false; });
      if (cam) { const o = indoorTrip.site ? indoorTrip.site.group.position : { x: 0, y: 0, z: 0 }; await look(name + ' cam', () => { camera.position.set(o.x + cam[0], o.y + cam[1], o.z + cam[2]); camera.lookAt(o.x + cam[3], o.y + cam[4], o.z + cam[5]); }); }
    };
    if (play) {
      let held = true, done = false, title = ''; const wait = ms => new Promise(q => setTimeout(q, ms)), free = async () => { state.isBusy = false; for (let i = 0; i < 600; i++) { const m = state.isPracticing; state.isPracticing = false; const f = keloIsFree(); state.isPracticing = m; if (f) return; await wait(200); } };
      const own = async f => { await free(); held = false; state.isPracticing = false; try { return await f(); } finally { for (let i = 0; i < 300 && state.isPracticing; i++) await wait(33); held = state.isPracticing = true; } }, step = async (w, f, ms) => { title = w; try { return await Promise.race([f(), wait(ms || 6e5).then(() => 'time up')]); } catch (e) { console.log('LC ' + w + ' failed ' + (e && e.message)); } };
      const t1 = C.now; let next = from; light(); __play({ wait, free, step, own, arg, S: {} }).then(() => { done = true; }, e => { done = true; console.log('LC play ' + (e && e.message)); });
      while (!done && (C.now - t1) / 1000 < to && C.real() - r0 < max) { if (held) { state.isPracticing = true; _busyStuckSince = 0; } await C.go(1000 / 30); const s = (C.now - t1) / 1000; if (s >= next) { next = s + every; await look('play ' + s.toFixed(1).padStart(6, '0') + ' ' + String(state.moodTitle || title).slice(0, 40)); } }
      return { seen, s: Math.round((C.real() - r0) / 1000), game: Math.round((C.now - t1) / 1000), done };
    }
    if (spots.length) for (const [name, x, z, yaw] of spots) { state.botPos = { x, z }; state.targetPos = { x, z }; keloGroup.position.x = x; keloGroup.position.z = z; state.botRotY = yaw * Math.PI / 180; await settle(); for (hour of hours) { light(); await go(4); const p = keloGroup.position; await views(name + ' ' + hour + 'h', { x: p.x + Math.sin(state.botRotY) * 5, y: p.y + 1.5, z: p.z + Math.cos(state.botRotY) * 5 }); } }
    else {
      const place = d => d.building === 'north' ? 'north' + d.floor : d.building || 'floor' + d.floor, want = WHICH.split(','), keys = Object.entries(WORKSHOP_MACHINES).filter(([k, d]) => d.at && !(/^gloves/.test(k) && !want.includes(k)) && (WHICH === 'all' || want.includes(k) || want.includes(place(d)))).map(q => q[0]).sort((a, b) => (place(WORKSHOP_MACHINES[a]) < place(WORKSHOP_MACHINES[b]) ? -1 : 1));
      const task = new THREE.PointLight(0xffe8c2, 0, 7, 1.8); wsGroup.add(task); const roofs = cutawayRoofMeshes.filter(r => r.parent === wsGroup && !wsDeckMeshes.includes(r) && !wsDeck3Meshes.includes(r)); let was = '';
      for (const k of keys) {
        const d = WORKSHOP_MACHINES[k], P = place(d), S = d.building === 'north' ? northBuildingSite() : d.building === 'hall' ? garageHallSite() : workshopSite(), st = machineStand(d), y = d.building === 'north' ? NORTH_BUILDING.floors[d.floor - 1] : d.building === 'hall' ? HALL_FLOOR_Y : wsFloorY(d.floor);
        const p = siteToWorld(S, st.x, st.z, y), q = siteToWorld(S, d.at.x, d.at.z, y); count[P] = (count[P] || 0) + 1;
        state.botPos = { x: p.x, z: p.z }; state.targetPos = { x: p.x, z: p.z }; Object.assign(indoorTrip, { active: true, site: S, pos: { ...p }, rotY: Math.atan2(q.x - p.x, q.z - p.z), path: null, pose: null, crouch: 0, crouchTarget: 0, lastT: null, cutLevel: 0 });
        if (P !== was) { wnJobTrip.active = d.building === 'north'; if (d.building === 'north') { wnJobTrip.floor = d.floor; wnSetDecksFor(d.floor); } else { wnSetDecksFor(0); wnLampAt(null); } hallTrip.active = d.building === 'hall'; if (d.building === 'hall') { wnTrip.active = true; wnTrip.vehicle = null; wnShowInsides(true); } else wnTrip.active = false;
          workshopTrip.active = !d.building; if (!d.building) { workshopTrip.floor = d.floor; roofs.forEach(r => wsSetOpacity(r, .1)); wsSetFrontFade(.12); wsSetDecksFor(d.floor); wsShowFloor1(true); wsBuildQueued(Infinity); } }
        workshopTrip.stop = { key: k, i: 0, n: 1, t0: performance.now() };
        if (d.building === 'north') { northMachineModel(k); const L = typeof wnMachineLamp === 'function' ? wnMachineLamp(d, st, d.floor) : d.size && d.size.d > 4 ? { x: st.x + Math.sin(d.at.ry || 0) * 2.2, z: st.z + Math.cos(d.at.ry || 0) * 2.2 } : d.at; if (typeof wnLampWith === 'function') { wnLampAt(null); wnLampWith(d.floor, L, st); } else wnLampAt(d.floor, L);   // (else: as the builds before it had it)
        } else if (d.building === 'hall') hallMachineModel(k); else workshopModel(k);
        task.intensity = d.building ? 0 : typeof WS_TASK_LAMP !== 'undefined' ? WS_TASK_LAMP.on : 3.2; if (typeof wsTaskLampSpot === 'function') { const w = wsTaskLampSpot(d.at, st, d); task.position.set(w.x, wsFloorY(d.floor) + (typeof WS_TASK_LAMP !== 'undefined' ? WS_TASK_LAMP.y : 2.6), w.z); } else task.position.set(d.at.x, wsFloorY(d.floor) + 2.4, d.at.z);
        { const t = C.real(); await settle(); times.settle += C.real() - t; } was = P;
        console.log('LC . ' + P + ' ' + k + ' ' + Math.round((C.real() - r0) / 1000) + ' s ' + JSON.stringify(Object.fromEntries(Object.entries(times).map(q => [q[0], Math.round(q[1] / 1000)]))));
        for (hour of hours) { { const t = C.real(); light(); wsUpdateLighting(); await go(4); times.light += C.real() - t; } await views(`${P} ${k} ${hour}h`, { x: q.x, y: q.y + (d.size ? Math.min(1.6, d.size.h / 2) : 1), z: q.z }); }
      }
    }
    return { seen, count, boot, times, s: Math.round((C.real() - r0) / 1000) };
  }, { WHICH, W, H, hours: (E.HOUR || '10,14,20,23').split(',').map(Number), day: +(E.DAY || 200), eye: E.EYE !== '0', all: E.ALL === '1', cam: E.CAM ? E.CAM.split(',').map(Number) : null, why: E.WHY !== '0', min: +(E.MIN || .004), spots: (E.SPOTS || '').split(',').filter(Boolean).map(s => s.split(':').map((v, i) => (i ? +v : v))), arg: part && part.arg || {}, play: Boolean(part), every: +(E.EVERY || 2), from: +(E.FROM || 0), to: +(E.TO || 900), max: 1000 * +(E.MAX || 540) });
  fs.writeFileSync(path.join(OUT, 'marks.json'), JSON.stringify(marks, null, 1)); fs.writeFileSync(path.join(OUT, 'marks.txt'), marks.map(m => [m.name, m.pct + '% up to ' + m.top, m.at, m.what, m.cause].join(' | ')).join('\n') + '\n');
  console.log(JSON.stringify(r), 'marked', marks.length, 'page errors', errors.length, errors.slice(0, 3).join(' | '), Math.round((Date.now() - t0) / 1000) + ' s'); await browser.close(); srv.close();
})().catch(e => { console.error(String(e.stack || e).slice(0, 900)); process.exit(1); });
