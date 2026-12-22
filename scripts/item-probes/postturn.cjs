// Several heavy things with the post at once (BUG-222, 223): each one's first appearance, how far he is and whether the camera sees the place, all wheeled home in turn; his palms off the grips in cm (palmsPost: at the hand truck's places).
// JOB=x,z: a job there wants the last of them straight away (heavyBring), so he makes room himself.
// NODE_PATH=$(npm root -g) [JOB=53.5,4.4] node scripts/item-probes/postturn.cjs SITE PORT ["name|name"] [most game seconds]   (no snow, rendering off, free will paused, 30 even frames a game second)
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), liveClock = require('../live-clock.cjs');
const [, , ROOT, PORT, NAMES = '40 cedar decking boards (3 m)|16 sheets of plywood', MOST = '900'] = process.argv;
const T = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm' };
const srv = http.createServer((q, r) => { let p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { r.writeHead(e ? 404 : 200, { 'Content-Type': T[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); r.end(d); }); }).listen(+PORT);
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] }), page = await browser.newPage({ viewport: { width: 160, height: 100 } }), errors = [];
  page.on('pageerror', e => errors.push(e.message.slice(0, 200)));
  await page.addInitScript(liveClock);
  await page.route('**/*', r => r.request().url().startsWith(`http://localhost:${PORT}`) ? r.continue() : r.fulfill({ status: 404, body: '' }));
  await page.goto(`http://localhost:${PORT}/index.html`, { timeout: 420000, waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => typeof state === 'object' && worldObstacles.length > 20 && pushTools.handtruck && pushTools.pallettruck, null, { timeout: 300000 });
  const r = await page.evaluate(async ({ NAMES, MOST, JOB }) => {
    window.snowLies = () => false; window.decideNextAction = async () => {}; window.keloExploreToDiscover = () => false; window.renderWorld = () => {};
    for (const k of ['runFamiliarRoutineTick', 'startProject', 'browseInternet', 'synthesizeUnboundedExperience', 'practiseSkill', 'takeTrip', 'researchSnowTravel']) if (window[k]) window[k] = async () => false;
    ensureCalendar(); state.calendar.startHour = 10 - (Date.now() - state.calendar.epoch) / WORLD_DAY_MS * 24; applyTimeOfDay();
    const f = () => new Promise(r => requestAnimationFrame(r)), t0 = performance.now(), names = NAMES.split('|'), out = { marks: [], jumps: [], palms: 0 }, seen = new Map(), was = new Map();
    if (!pushToolOwned('handtruck')) { state.toolInventory.push('A hand truck'); pushState().handtruck = { at: 'home', ...PUSH_HOME.handtruck }; }
    window.__warp = true;
    names.forEach(name => state.belongings.push({ name, at: Date.now() })); heavySync(true);
    if (JOB) { const want = names[names.length - 1]; window.megaItemsAtSite = () => [want]; while (!keloIsFree() || indoorTrip.active || state.isWalking) await f(); state.isPracticing = true; heavyBring(want, ...JOB.split(',').map(Number)).then(h => { out.brought = h ? [h.rec.at, h.rec.x.toFixed(1), h.rec.z.toFixed(1)].join(' ') : 'no'; }, e => { out.brought = e.stack; }); }
    while (performance.now() - t0 < MOST * 1000) {
      if (out.brought) { out.done = Math.round((performance.now() - t0) / 1000) + 's'; break; }
      await f(); state.health = state.fullness = state.hydration = state.energy = 100;
      const s = Math.round((performance.now() - t0) / 1000) + 's ', b = state.botPos;
      for (const H of heavyThings) if (H.group.parent) {
        const p = H.group.getWorldPosition(new THREE.Vector3()), w = was.get(H);
        if (!seen.has(H)) { seen.set(H, 1); out.marks.push(`${s}${H.rec.name} is there, at ${H.rec.at} ${p.x.toFixed(1)}, ${p.z.toFixed(1)}; he is ${(Math.hypot(b.x - p.x, b.z - p.z) / 1.6).toFixed(0)} m off, in view: ${!farmHaulBoxUnseen([p], 0, 2, true)}`); }
        else if (w && p.distanceTo(w) / 1.6 > 0.3) out.jumps.push(`${s}${H.rec.name} ${(p.distanceTo(w) / 1.6 * 100).toFixed(0)} cm`);
        if (H.rec.at === 'home' && seen.get(H) !== 2) { seen.set(H, 2); out.marks.push(`${s}${H.rec.name} home at ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`); }
        was.set(H, p);
      }
      if (pushHeld && !pushHeld.ease) { const q = pushPalmsOff(pushHeld) / 1.6 * 100, near = Math.hypot(b.x - 34, b.z - 8) < 7 ? 'palmsPost' : 'palms'; if (q > (out[near] || 0)) { out[near] = +q.toFixed(1); out[near + 'At'] = s + state.moodTitle; } }
      const a = keloGroup.position.clone(), w = was.get('him'); if (w && !indoorTrip.active && a.distanceTo(w) / 1.6 > 0.36) out.jumps.push(`${s}him ${(a.distanceTo(w) / 1.6 * 100).toFixed(0)} cm, ${state.moodTitle}`); was.set('him', a);
      if (out.title !== state.moodTitle) { out.title = state.moodTitle; out.marks.push(s + out.title); }
      if (heavyState().length === names.length && heavyState().every(r => r.at === 'home') && !pushHeld && !state.isBusy) { out.done = s; break; }
    }
    return Object.assign(out, { recs: heavyState(), jumpN: out.jumps.length, jumps: out.jumps.slice(0, 8), marks: out.marks.slice(0, 60) });
  }, { NAMES, MOST: +MOST, JOB: process.env.JOB || '' });
  console.log(JSON.stringify(r, null, 1), 'errors', errors.length, errors[0] || ''); await browser.close(); srv.close();
})().catch(e => { console.log(e.stack); process.exit(1); });
