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
  await page.evaluate('window.__prep = ' + require('./all-jobs-list.cjs').prepare.toString() + '; 0');
  const r = await page.evaluate(async ({ W, H, hours, at, togs, tag, day, rot }) => {
    const C = window.__clock; window.alert = () => {}; shaderWarmFrame = () => {}; shaderWarmModel = async () => null; if (typeof shaderWarmLink === 'function') shaderWarmLink = () => true; const world = renderWorld; renderWorld = () => { renderer.info.render.frame++; scene.updateMatrixWorld(); }; decideNextAction = async () => {}; runAutonomousLifeTick = () => {}; getStuckInSnow = () => {};
    await C.idle(); keloFrameHooks.forEach(h => { if (h.fn && h.fn.name === 'shaderWarmFrame') h.fn = () => {}; });
    let hour = +hours[0]; ensureCalendar().startDayOfYear = (ensureCalendar().startDayOfYear + day - worldNow().dayOfYear + DAYS_PER_YEAR) % DAYS_PER_YEAR; const wn = worldNow; worldNow = function () { return { ...wn.apply(this, arguments), hour, isNight: hour < 6 || hour > 20 }; };
    while (C.now < 20000) { state.isPracticing = true; await C.go(50); }
    if (typeof ML_FILES !== 'undefined') await Promise.race([Promise.all(Object.values(ML_FILES).map(q => q.promise)), new Promise(q => C.real && q())]).catch(() => 0);
    state.botPos = { x: at[0], z: at[1] }; state.targetPos = { ...state.botPos }; keloGroup.position.x = at[0]; keloGroup.position.z = at[1]; state.followCam = true; state.cameraMode = 'follow'; state.botRotY = rot; keloGroup.rotation.y = rot;
    const out = [], wait = window.__wait = ms => new Promise(q => setTimeout(q, ms)); window.__put = (x, z) => { state.botPos = { x, z }; state.targetPos = { x, z }; keloGroup.position.x = x; keloGroup.position.z = z; }; window.__fr = async () => true;
    await ensureLaLoaded(); laSetUnlocked(true, 'test'); let ready = 0; (async () => { await wait(3000); await window.__prep('quarry', wait, __put, {}); ready = 1; })().catch(e => { ready = String(e.stack); }); while (!ready) await C.go(1000 / 30); if (ready !== 1) return [ready]; __put(4, -9);
    const Q = quarryState(); if (tag === 'B') { Q.shiftWork = { blasted: true }; const e = state.vehicles.find(v => v.kind === 'excavator'); Object.assign(e, { x: -166, z: -236, rotY: 0 }); renderVehicles3D(); }
    let done = null; const t0 = C.now; state.isPracticing = true; quarryBusy = 'pictures'; quarryJobActive = true; quarryShift().then(r => { done = 'r ' + r; }, e => { done = 'ERR ' + e.stack; });
    let title = '', next = Infinity, n = 0; const shoot = async why => { for (let i = 0; i < 2; i++) { renderer.shadowMap.needsUpdate = true; world(); } const q = document.createElement('canvas'); q.width = W; q.height = H; q.getContext('2d').drawImage(renderer.domElement, 0, 0, W, H); const k = String(n++).padStart(2, '0'); out.push([tag + k, Math.round((C.now - t0) / 1000) + ' s', why, state.botPos.x.toFixed(0) + ',' + state.botPos.z.toFixed(0)].join(' ')); await window.__save(tag + k, q.toDataURL('image/jpeg', .9)); };
    while (!done && C.now - t0 < 2000000) { await C.go(1000 / 30); const t = String(state.moodTitle || ''); if (t !== title) { title = t; next = C.now + 6000; } if (C.now > next) { next = C.now + 60000; await shoot(title); } { const at = (C.now - t0) / 1000, k = state.microPose === 'kneel', b = /^Loading the dump truck/.test(t); if ((k || b) && at - (window.__ls || 0) >= (k ? 0.5 : 5)) { window.__ls = at; await shoot(k ? 'kneel' : 'bucket'); } } if (tag === 'A' && Q.shiftWork && Q.shiftWork.blasted) break; }
    await shoot('end'); out.push(String(done));
    return out;
  }, { W, H, day: +(E.DAY || 200), rot: +(E.ROT || 0), hours: (E.HOURS || '9,12,17').split(','), at: (E.AT || '-240,-341').split(',').map(Number), togs: (E.TOG || 'none').split(','), tag: E.TAG || E.LEVEL || 'high' });
  console.log(r.join('\n'), '\nerrors', errors.length, errors[0] || '', Math.round((Date.now() - t0) / 1000) + ' s'); await browser.close(); srv.close();
})().catch(e => { console.error(String(e.stack || e).slice(0, 700)); process.exit(1); });
