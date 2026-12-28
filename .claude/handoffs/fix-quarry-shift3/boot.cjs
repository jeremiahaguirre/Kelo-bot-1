// boot.cjs <site> <outDir> <script.js>: boots, prepares the quarry job, evaluates the script (an async function body with W,H,wait,C,shoot,out)
const { chromium } = require('playwright'), path = require('path'), fs = require('fs'); const { serve, levelOf } = require('./perf-lib.cjs'), { CLOCK } = require('./solid-check.cjs');
const [SITE, OUT, JS] = process.argv.slice(2), E = process.env, W = +(E.W || 960), H = +(E.H || 540);
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); const srv = await serve(path.resolve(SITE)), base = `http://127.0.0.1:${srv.address().port}`, browser = await chromium.launch(), errors = [], t0 = Date.now();
  const page = await (await browser.newContext({ viewport: { width: W, height: H }, serviceWorkers: 'block' })).newPage(); page.on('pageerror', e => errors.push(String(e.message || e).slice(0, 300)));
  await page.route('**/*', r => (r.request().url().startsWith(base) ? r.continue() : r.fulfill({ status: 404, body: '' })));
  await page.addInitScript(CLOCK, +(E.SEED || 7)); await page.addInitScript(l => localStorage.setItem('kelo-graphics', l), levelOf(E.LEVEL || 'high'));
  await page.exposeFunction('__save', (n, d) => fs.writeFileSync(path.join(OUT, n + '.jpg'), Buffer.from(d.split(',')[1], 'base64')));
  await page.goto(base + '/index.html', { timeout: 120000, waitUntil: 'load' });
  await page.evaluate('window.__prep = ' + require('./all-jobs-list.cjs').prepare.toString() + '; 0');
  await page.evaluate(async ({ W, H, hour0, day, la, prep }) => {
    const C = window.__clock; window.alert = () => {}; shaderWarmFrame = () => {}; shaderWarmModel = async () => null; if (typeof shaderWarmLink === 'function') shaderWarmLink = () => true; window.__world = renderWorld; renderWorld = () => { renderer.info.render.frame++; scene.updateMatrixWorld(); }; decideNextAction = async () => {}; runAutonomousLifeTick = () => {}; getStuckInSnow = () => {};
    await C.idle(); keloFrameHooks.forEach(h => { if (h.fn && h.fn.name === 'shaderWarmFrame') h.fn = () => {}; });
    window.__hour = hour0; ensureCalendar().startDayOfYear = (ensureCalendar().startDayOfYear + day - worldNow().dayOfYear + DAYS_PER_YEAR) % DAYS_PER_YEAR; const wn = worldNow; worldNow = function () { return { ...wn.apply(this, arguments), hour: window.__hour, isNight: window.__hour < 6 || window.__hour > 20 }; };
    while (C.now < 20000) { state.isPracticing = true; await C.go(50); }
    const wait = window.__wait = ms => new Promise(q => setTimeout(q, ms)); window.__put = (x, z) => { state.botPos = { x, z }; state.targetPos = { x, z }; keloGroup.position.x = x; keloGroup.position.z = z; }; window.__fr = async () => true;
    if (la) { await ensureLaLoaded(); laSetUnlocked(true, 'test'); }
    if (prep) { let ready = 0; (async () => { await wait(3000); await window.__prep(prep, wait, __put, {}); ready = 1; })().catch(e => { ready = String(e.stack); }); while (!ready) await C.go(1000 / 30); if (ready !== 1) throw new Error(ready); }
    window.__run = async p => { let r, d = 0; p.then(v => { r = v; d = 1; }, e => { r = 'ERR ' + e.stack; d = 1; }); while (!d) await C.go(1000 / 30); return r; };
    // a picture: from the follow camera, or from eye [x,y,z] to at [x,y,z]
    window.__shoot = async (n, eye, at, fov) => { window.KELO_CHUNKS_OFF = !!eye; const k = camera.fov, p = camera.position.clone(), q = camera.quaternion.clone(); if (eye) { camera.position.set(...eye); camera.lookAt(...at); if (fov) camera.fov = fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); } for (let i = 0; i < 2; i++) { renderer.shadowMap.needsUpdate = true; if (eye) { scene.updateMatrixWorld(); renderer.render(scene, camera); } else __world(); } const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').drawImage(renderer.domElement, 0, 0, W, H); window.KELO_CHUNKS_OFF = false; camera.fov = k; camera.position.copy(p); camera.quaternion.copy(q); camera.updateProjectionMatrix(); await window.__save(n, c.toDataURL('image/jpeg', .9)); };
  }, { W, H, hour0: +(E.HOUR || 12), day: +(E.DAY || 200), la: E.LA === '1', prep: E.PREP === undefined ? 'quarry' : E.PREP });
  await page.evaluate(o => { window.__opt = o; }, JSON.parse(E.OPT || "{}")); const r = await page.evaluate(`(async () => { const C = window.__clock, wait = window.__wait, out = [], run = window.__run, shoot = window.__shoot; ${fs.readFileSync(JS, 'utf8')}\n; return out; })()`);
  console.log(r.map(x => typeof x === 'string' ? x : JSON.stringify(x)).join('\n'), '\nerrors', errors.length, errors[0] || '', Math.round((Date.now() - t0) / 1000) + ' s'); await browser.close(); srv.close();
})().catch(e => { console.error(String(e.stack || e).slice(0, 1200)); process.exit(1); });
