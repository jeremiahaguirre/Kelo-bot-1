// His visit to Pacific Motors on a clock of its own (scripts/solid-check.cjs CLOCK), every frame written down: jumps, hands to what they reach for, head and feet
// in the SUV, his body in anything solid. node scripts/la-motors-visit.cjs --site _site --out <dir> [--what sit|rest|buy] [--shots 1] [--gfx fast]
const fs = require('fs'), path = require('path'), { chromium } = require('playwright'), { serve } = require('./perf-lib.cjs'), { CLOCK } = require('./solid-check.cjs');
const A = { site: '_site', what: 'sit', shots: '1', gfx: 'fast', hour: '13', every: '0', stop: '900' }; for (let i = 2; i < process.argv.length; i += 2) A[process.argv[i].slice(2)] = process.argv[i + 1];
fs.mkdirSync(A.out, { recursive: true });
(async () => {
  const srv = await serve(path.resolve(A.site)), base = `http://127.0.0.1:${srv.address().port}`, b = await chromium.launch(), page = await (await b.newContext({ viewport: { width: 900, height: 506 }, serviceWorkers: 'block' })).newPage(), errs = [];
  page.on('pageerror', e => errs.push(String(e.stack || e).slice(0, 300))); await page.route('**/*', r => (r.request().url().startsWith(base) ? r.continue() : r.fulfill({ status: 404, body: '' })));
  await page.addInitScript(CLOCK, 7); await page.addInitScript(g => localStorage.setItem('kelo-graphics', g), A.gfx); await page.goto(base + '/index.html', { timeout: 180000, waitUntil: 'load' });
  await page.evaluate(async ({ hour }) => {
    const C = window.__clock; window.__rw = renderWorld; renderWorld = () => { renderer.info.render.frame++; scene.updateMatrixWorld(); }; shaderWarmFrame = () => {}; shaderWarmModel = async () => null; if (typeof shaderWarmLink === 'function') shaderWarmLink = () => true;
    await C.idle(); decideNextAction = async () => {}; runAutonomousLifeTick = () => {}; ensureCalendar().epoch -= ((hour - worldNow().hour + 24) % 24) / 24 * WORLD_DAY_MS;
    while (C.now < 12000) await C.go(50); window.__done = 0;
    (async () => { await ensureLaLoaded(); laSetUnlocked(true, 'test'); laLife = async () => {}; await laTripTeleport(); await laMotorsReady(laWorld); window.__done = 1; })().catch(e => { window.__done = e.stack; });
    for (let i = 0; i < 6000 && !window.__done; i++) await C.go(1000 / 30); if (window.__done !== 1) throw new Error(String(window.__done || 'never ready').slice(0, 300));
    const p = laWorld.places.motors.door, y = LA_CURB; Object.assign(indoorTrip.pos, { x: p.x + LA_ORIGIN.x, y, z: p.z + LA_ORIGIN.z }); for (let i = 0; i < 90; i++) await C.go(1000 / 30);
  }, { hour: +A.hour });
  const res = await page.evaluate(async ({ what, every, shots, stop: STOP }) => {
    const C = window.__clock, F = laWorld.motors.g.position, U = LA_U, T = [], pics = [], car = laWorld.motors.g.children.find(o => o.name === 'la-motors-show-1'), door = car.userData.door, v = new THREE.Vector3(), w = new THREE.Vector3(), r2 = q => +q.toFixed(3);
    let reach = null; const sr = setKeloReach; setKeloReach = (f, ...a) => { reach = f; return sr(f, ...a); }; const cr = clearKeloReach; clearKeloReach = (...a) => { reach = null; return cr(...a); };
    const palm = h => { v.set(0, -KELO_PALM, 0); return h.localToWorld(v.clone()); }, boxes = [];
    if (what !== 'buy') { const real = laMotorsLounge, dice = { sit: [0.99, 0.99, 0.1], rest: [0.1, 0.1, 0.99] }[what]; laGoTo = async () => true; window.__job = async () => { const m = Math.random; let k = 0; Math.random = () => (k < dice.length ? dice[k++] : (Math.random = m)()); await real(laWorld); }; }
    else window.__job = async () => { walletEarn(60000, 'test', 'test'); return laShopVisit('motors', 'pm-pickup'); };
    window.__res = null; const t0 = C.now; window.__job().then(q => { window.__res = { r: JSON.stringify(q) || 'done' }; }, e => { window.__res = { r: 'ERROR ' + (e.stack || e) }; });
    const cams = [[12.6, 1.9, 6.9, 15.7, 1.0, 4.1, 50], [14.95, 1.5, 2.6, 15.75, 1.0, 4.4, 62], [16.9, 1.55, 3.2, 15.6, 1.05, 4.2, 62]], look = (c, name) => { const g = [camera.position.clone(), camera.fov]; camera.position.set(F.x + LA_ORIGIN.x + c[0] * U, c[1] * U + 0.2, F.z + LA_ORIGIN.z + c[2] * U); camera.fov = c[6]; camera.updateProjectionMatrix(); camera.lookAt(F.x + LA_ORIGIN.x + c[3] * U, c[4] * U + 0.2, F.z + LA_ORIGIN.z + c[5] * U); __rw(); __rw(); pics.push([name, renderer.domElement.toDataURL('image/jpeg', 0.85)]); camera.position.copy(g[0]); camera.fov = g[1]; camera.updateProjectionMatrix(); };
    const stop = +STOP; const seen = {}; let last = null, i = 0;
    while (!window.__res && C.now - t0 < stop * 1000) {
      await C.go(1000 / 30); i++; const P = keloGroup.position, k = keloClip.cur, name = k ? k.A.name + ':' + k.phase : '-', q = reach && reach(), l = palm(keloLeftHand), r = palm(keloRightHand), row = { t: r2((C.now - t0) / 1000), x: r2((P.x - LA_ORIGIN.x - F.x) / U), y: r2((P.y - laWorld.motors.F) / U), z: r2((P.z - LA_ORIGIN.z - F.z) / U), ry: r2(keloGroup.rotation.y), door: r2(door.rotation.y), rest: laWorld.motors.rest, clip: name, says: state.speechBubble, title: state.moodTitle };
      if (q) for (const s of ['l', 'r']) if (q[s]) row['h' + s] = r2(Math.min(q[s].distanceTo(l), q[s].distanceTo(r)) / U);
      if (indoorTrip.into) { const b = new THREE.Box3(); keloGroup.traverseVisible(o => { if (o.isMesh && !o.keloShadow && o.geometry && o.geometry.attributes.position) { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); b.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld)); } }); row.top = r2((b.max.y - car.position.y) / U); row.low = r2((b.min.y - car.position.y) / U); row.box = [b.min.x, b.max.x, b.min.z, b.max.z].map((q, i) => r2((q - LA_ORIGIN[i < 2 ? 'x' : 'z'] - F[i < 2 ? 'x' : 'z']) / U)); }
      if (last) { row.step = r2(Math.hypot(row.x - last.x, row.y - last.y, row.z - last.z)); row.turn = r2(Math.abs(Math.atan2(Math.sin(row.ry - last.ry), Math.cos(row.ry - last.ry)))); }
      T.push(row); last = row; const key = name + (row.hl || row.hr ? 'h' : '') + (row.door < -0.02 ? 'o' : ''); seen[key] = (seen[key] || 0) + 1;
      if (+shots && (seen[key] === 12 || (+every && i % +every === 0)) && pics.length < 60) (what === 'sit' && row.x < 17 ? cams : [[row.x - 1.7, 2, row.z + 1.9, row.x, 1, row.z, 55]]).forEach((c, j) => look(c, String(row.t).padStart(6, '0') + '-' + j + '-' + key.replace(/\W/g, '_')));
    }
    return { res: window.__res, T, pics, wallet: walletBalance(), bag: JSON.stringify((laState().bag || []).slice(-2)).slice(0, 300) };
  }, A);
  for (const [n, d] of res.pics) fs.writeFileSync(path.join(A.out, n + '.jpg'), Buffer.from(d.split(',')[1], 'base64'));
  fs.writeFileSync(path.join(A.out, 'track.json'), JSON.stringify(res.T)); const T = res.T, top = (k, n = 4) => T.filter(q => q[k] !== undefined).sort((a, b) => b[k] - a[k]).slice(0, n).map(q => `${q[k]} at ${q.t}s ${q.clip}`);
  console.log(String(res.res && res.res.r || 'stopped').slice(0, 400), T.length, 'frames', T[T.length - 1].t, 's', res.wallet, res.bag); console.log('steps', top('step')); console.log('turns', top('turn'));
  let was = ''; for (const q of T) { const k = q.clip + '|' + (q.hl !== undefined ? 'L' : '') + (q.hr !== undefined ? 'R' : '') + '|' + q.says; if (k !== was) console.log(q.t, `x ${q.x} y ${q.y} z ${q.z} ry ${q.ry} door ${q.door} rest ${q.rest}`, k, q.hl ?? '', q.hr ?? '', q.top ?? '', q.low ?? '', q.box ? q.box.join() : ''); was = k; }
  for (const c of ['hl', 'hr']) { const by = {}; for (const q of T) if (q[c] !== undefined) { const k = q.title + q.clip + (q.door !== 0 ? ' door' : ''); (by[k] = by[k] || []).push(q[c]); } for (const k in by) { const a = by[k].sort((x, y) => x - y); console.log(c, k, 'n', a.length, 'least', a[0], 'middle', a[a.length >> 1], 'most', a[a.length - 1]); } }
  const sat = T.filter(q => q.clip === 'carSeat:loop'); if (sat.length) console.log('sitting: top', Math.max(...sat.map(q => q.top)), 'lowest', Math.min(...sat.map(q => q.low)), 'last box', sat[sat.length - 1].box);
  console.log('errors', errs.length, errs.slice(0, 3)); await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
