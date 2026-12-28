// Still pictures from fixed places of one built site: node look.cjs <site> <out> --hour 8.33 --day 356 [--la] [--size 1280x720] [--level balanced] [--do file.js] [--run seconds] name=x,y,z,tx,ty,tz ...
// (day: of the year. The setup of --do runs first; what it returns, and what window.__say holds, is printed. x may be "la:" to count from the origin of LA)
const path = require('path'), R = path.resolve(__dirname, '../../..'), fs = require('fs'), { chromium } = require('playwright'), { serve } = require(R + '/scripts/perf-lib.cjs'), { CLOCK } = require(R + '/scripts/solid-check.cjs');
const [site, out, ...rest] = process.argv.slice(2), A = { hour: '12', size: '1280x720', level: 'balanced', run: '3', seed: '7' }, views = [];
for (let i = 0; i < rest.length; i++) if (rest[i].startsWith('--')) { const k = rest[i].slice(2); if (k === 'la') A.la = true; else A[k] = rest[++i]; } else { const [n, v] = rest[i].split('='); views.push({ n, v: v.replace('la:', '').split(',').map(Number), la: v.startsWith('la:') }); }
(async () => {
  const [W, H] = A.size.split('x').map(Number), srv = await serve(path.resolve(site)), base = `http://127.0.0.1:${srv.address().port}`; fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch(), page = await (await b.newContext({ viewport: { width: W, height: H }, serviceWorkers: 'block' })).newPage(); page.on('pageerror', e => console.log('PAGE ERROR ' + String(e.stack || e).slice(0, 300)));
  await page.route('**/*', r => (r.request().url().startsWith(base) ? r.continue() : r.fulfill({ status: 404, body: '' })));
  await page.addInitScript(CLOCK, +A.seed); await page.addInitScript(l => { localStorage.setItem('kelo-graphics', l); localStorage.setItem('kelo1_fps_cap', '0'); }, A.level);
  await page.goto(base + '/index.html', { timeout: 120000, waitUntil: 'load' });
  await page.evaluate('window.__setup = async (wait, put) => {' + (A.do ? fs.readFileSync(A.do, 'utf8') : '') + '\n}; 0');
  console.log(await page.evaluate(async ({ hour, day, la, run }) => {
    const C = window.__clock; window.alert = () => {}; window.__say = []; const RW = renderWorld; window.__cam = null;
    renderWorld = () => { if (!window.__cam) { renderer.info.render.frame++; scene.updateMatrixWorld(); return; } const v = window.__cam; camera.position.set(v[0], v[1], v[2]); camera.lookAt(v[3], v[4], v[5]); camera.updateMatrixWorld(true); if (typeof chunkFrame === "function") chunkFrame(performance.now()); RW(); };
    shaderWarmFrame = () => {}; shaderWarmModel = async () => null; if (typeof shaderWarmLink === 'function') shaderWarmLink = () => true; await C.idle(); decideNextAction = async () => {}; runAutonomousLifeTick = () => {};
    if (day) ensureCalendar().startDayOfYear = (ensureCalendar().startDayOfYear + +day - worldNow().dayOfYear + DAYS_PER_YEAR) % DAYS_PER_YEAR;
    while (C.now < 40000) await C.go(50); const cal = ensureCalendar(); cal.epoch -= ((+hour - worldNow().hour + 24) % 24) / 24 * WORLD_DAY_MS;
    let done = false, r = ''; const wait = ms => new Promise(q => setTimeout(q, ms)), put = (x, z) => { state.botPos = { x, z }; state.targetPos = { x, z }; keloGroup.position.x = x; keloGroup.position.z = z; };
    (async () => { try { if (la) { await ensureLaLoaded(); laSetUnlocked(true, 'test'); laLife = async () => {}; for (let i = 0; i < 300 && !keloIsFree(); i++) await wait(200); const g = laTripTeleport(); for (let i = 0; i < 300 && !(laWorld && laTrip.phase === 'la'); i++) await wait(200); window.__say.push('LA ' + g + ' ' + laTrip.phase); await wait(6000); } r = await window.__setup(wait, put); } catch (e) { r = 'ERR ' + e.stack; } done = true; })();
    while (!done) await C.go(50); const t = C.now + run * 1000; while (C.now < t) await C.go(50); return JSON.stringify([r, worldNow().hour.toFixed(2), worldNow().dayOfYear, currentSeason(), window.__say]);
  }, { ...A, run: +A.run }));
  await page.addStyleTag({ content: 'body *{visibility:hidden!important} canvas.g{visibility:visible!important}' }); await page.evaluate(() => renderer.domElement.classList.add('g'));
  for (const { n, v, la } of views) {
    await page.evaluate(async ({ v, la }) => { const C = window.__clock, o = la ? LA_ORIGIN.x : 0; window.__cam = [v[0] + o, v[1], v[2], v[3] + o, v[4], v[5]]; if (la) { Object.assign(indoorTrip.pos, { x: v[0] + o, z: v[2] + 3 }); await C.go(1500); } /* (in LA he goes along behind the lens: signs far from him are not drawn) */ if (renderer.shadowMap) renderer.shadowMap.needsUpdate = true; for (let i = 0; i < 4; i++) await C.go(33); }, { v, la });
    await page.screenshot({ path: path.join(out, n + '.jpg'), type: 'jpeg', quality: 88 });
    await page.evaluate(() => { window.__cam = null; });
  }
  await b.close(); srv.close();
})().catch(e => { console.error(String(e.stack || e).slice(0, 700)); process.exit(1); });
