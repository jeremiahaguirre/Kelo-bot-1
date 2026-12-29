// Still pictures from fixed places of one built site: node views.cjs <site> <out> --hour 8.33 --day 356 [--la] [--size 1280x720] [--level balanced] [--do file.js] [--run seconds] name=x,y,z,tx,ty,tz ...
// (day: of the year. The setup of --do runs first; what it returns, and what window.__say holds, is printed. x may be "la:" to count from the origin of LA)
const path = require('path'), R = path.resolve(__dirname, '../../..'), fs = require('fs'), { chromium } = require('playwright'), { serve } = require(R + '/scripts/perf-lib.cjs'), { CLOCK } = require(R + '/scripts/solid-check.cjs');
const [site, out, ...rest] = process.argv.slice(2), A = { hour: '12', size: '1280x720', level: 'balanced', run: '3', seed: '7' }, views = [];
for (let i = 0; i < rest.length; i++) if (rest[i].startsWith('--')) { const k = rest[i].slice(2); if (/^(la|switch|oldsky)$/.test(k)) A[k] = true; else A[k] = rest[++i]; } else { const [a, b] = rest[i].split('='), [n, level] = a.split('@'), [v, hour] = b.split('#'); views.push({ n: a.replace('@', '-') + (hour ? '-' + hour : ''), level, hour, own: v.startsWith('own:'), v: v.replace('own:', '').replace('la:', '').split(',').map(Number), la: v.includes('la:') }); }
// name@high=...: at that graphics level, switched in the running game (setGraphicsLevel), a picture 1, 2 and 4 frames after the switch too with --switch.
// name=own:x,z,yaw,pitch,dist (own:la:x,... in LA): the game's own free camera round him there. name=... with a trailing #13.5: at that hour.
// The sky goes with this tool's lens (it stood round the game's own camera: a black patch in LA's sky, BUG-655).
(async () => {
  const [W, H] = A.size.split('x').map(Number), srv = await serve(path.resolve(site)), base = `http://127.0.0.1:${srv.address().port}`; fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch(), page = await (await b.newContext({ viewport: { width: W, height: H }, serviceWorkers: 'block' })).newPage(); page.on('pageerror', e => console.log('PAGE ERROR ' + String(e.stack || e).slice(0, 300)));
  await page.route('**/*', r => (r.request().url().startsWith(base) ? r.continue() : r.fulfill({ status: 404, body: '' })));
  await page.addInitScript(CLOCK, +A.seed); await page.addInitScript(l => { localStorage.setItem('kelo-graphics', l); localStorage.setItem('kelo1_fps_cap', '0'); }, A.level);
  await page.goto(base + '/index.html', { timeout: 120000, waitUntil: 'load' });
  await page.evaluate('window.__setup = async (wait, put) => {' + (A.do ? fs.readFileSync(A.do, 'utf8') : '') + '\n}; 0');
  console.log(await page.evaluate(async ({ hour, day, la, run }) => {
    const C = window.__clock; window.alert = () => {}; window.__say = []; const RW = renderWorld; window.__cam = null;
    renderWorld = () => { if (!window.__cam) { renderer.info.render.frame++; scene.updateMatrixWorld(); return; } const v = window.__cam; if (v === 'own') { RW(); return; } camera.position.set(v[0], v[1], v[2]); camera.lookAt(v[3], v[4], v[5]); camera.updateMatrixWorld(true); if (!window.__oldSky) [skyMesh, starField, skyDome].forEach(o => { if (o) { o.position.copy(camera.position); o.updateMatrixWorld(true); } }); if (typeof chunkFrame === "function") chunkFrame(performance.now()); RW(); };
    shaderWarmFrame = () => {}; shaderWarmModel = async () => null; if (typeof shaderWarmLink === 'function') shaderWarmLink = () => true; await C.idle(); decideNextAction = async () => {}; runAutonomousLifeTick = () => {};
    if (day) ensureCalendar().startDayOfYear = (ensureCalendar().startDayOfYear + +day - worldNow().dayOfYear + DAYS_PER_YEAR) % DAYS_PER_YEAR;
    while (C.now < 40000) await C.go(50); const cal = ensureCalendar(); cal.epoch -= ((+hour - worldNow().hour + 24) % 24) / 24 * WORLD_DAY_MS;
    let done = false, r = ''; const wait = ms => new Promise(q => setTimeout(q, ms)), put = (x, z) => { state.botPos = { x, z }; state.targetPos = { x, z }; keloGroup.position.x = x; keloGroup.position.z = z; };
    (async () => { try { if (la) { await ensureLaLoaded(); laSetUnlocked(true, 'test'); laLife = async () => {}; for (let i = 0; i < 300 && !keloIsFree(); i++) await wait(200); let g = false; for (let i = 0; i < 400 && !(g = laTripTeleport()); i++) { state.riding = null; await wait(500); } for (let i = 0; i < 300 && !(laWorld && laTrip.phase === 'la'); i++) await wait(200); window.__say.push('LA ' + g + ' ' + laTrip.phase); await wait(6000); } r = await window.__setup(wait, put); } catch (e) { r = 'ERR ' + e.stack; } done = true; })();
    while (!done) await C.go(50); const t = C.now + run * 1000; while (C.now < t) await C.go(50); return JSON.stringify([r, worldNow().hour.toFixed(2), worldNow().dayOfYear, currentSeason(), window.__say]);
  }, { ...A, run: +A.run }));
  await page.addStyleTag({ content: 'body *{visibility:hidden!important} canvas.g{visibility:visible!important}' }); await page.evaluate(() => renderer.domElement.classList.add('g'));
  const shot = n => page.screenshot({ path: path.join(out, n + '.jpg'), type: 'jpeg', quality: 88 });
  for (const { n, v, la, level, own, hour } of views) {
    const info = await page.evaluate(async ({ v, la, own, hour, oldSky }) => {
      const C = window.__clock, o = la ? LA_ORIGIN.x : 0; window.__oldSky = oldSky;
      if (hour) { ensureCalendar().epoch -= ((+hour - worldNow().hour + 24) % 24) / 24 * WORLD_DAY_MS; applyTimeOfDay(); await C.go(3000); }
      const him = own ? { x: v[0] + o, z: v[1] } : { x: v[0] + o, z: v[2] + 3 };
      if (la) { Object.assign(indoorTrip.pos, him); await C.go(own ? 3000 : 1500); } /* (in LA he goes along behind the lens: signs far from him are not drawn) */
      if (own) { state.cameraMode = 'explore'; state.followCam = false; for (const k of ['cur', 'goal']) { const s = exploreCam[k]; s.target.set(him.x, keloGroup.position.y + 1.4, him.z); s.yaw = v[2]; s.pitch = v[3]; s.dist = v[4]; } await C.go(1000); }
      window.__cam = own ? 'own' : [v[0] + o, v[1], v[2], v[3] + o, v[4], v[5]];
      if (renderer.shadowMap) renderer.shadowMap.needsUpdate = true; for (let i = 0; i < 4; i++) await C.go(33);
      return `h ${worldNow().hour.toFixed(2)} cam ${camera.position.toArray().map(q => q.toFixed(1))} sky ${skyMesh.position.toArray().map(q => q.toFixed(1))}`;
    }, { v, la, own, hour, oldSky: Boolean(A.oldsky) });
    if (level) {
      if (A.switch) await shot(n + '-before');
      await page.evaluate(l => { setGraphicsLevel(l); if (renderer.shadowMap) renderer.shadowMap.needsUpdate = true; }, level);
      let f = 0; for (const k of A.switch ? [1, 2, 4] : []) { await page.evaluate(async m => { for (let i = 0; i < m; i++) await window.__clock.go(33); }, k - f); f = k; await shot(n + '-f' + k); }
      await page.evaluate(async () => { for (let i = 0; i < 8; i++) await window.__clock.go(33); });
    }
    await shot(n); console.log(n, info);
    await page.evaluate(() => { window.__cam = null; });
  }
  await b.close(); srv.close();
})().catch(e => { console.error(String(e.stack || e).slice(0, 700)); process.exit(1); });
