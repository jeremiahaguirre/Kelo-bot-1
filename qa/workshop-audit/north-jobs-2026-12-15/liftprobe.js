// (ii) live: the freight lift. A test-only machine (registered here, in the page) on the north building's floor 2;
// a job there walks in at the south door, rides the lift up, works, rides down and walks out.
const { open } = require('../lib.js');
const fs = require('fs');
const OUT = '/tmp/claude-0/s/282494990728/scratchpad/north/liftprobe';
fs.mkdirSync(OUT, { recursive: true });
const T0 = Date.now();
const say = (...a) => { const s = `[${((Date.now() - T0) / 1000).toFixed(0)}s] ` + a.join(' '); console.log(s); fs.appendFileSync(OUT + '/log.txt', s + '\n'); };
const FULL = 'canvas{position:fixed!important;left:0!important;top:0!important;width:100vw!important;height:100vh!important;z-index:2147483000!important}';
(async () => {
  fs.writeFileSync(OUT + '/log.txt', '');
  const { browser, page, errors } = await open({ w: 900, h: 560 });
  await page.waitForTimeout(18000);
  await page.evaluate(() => {
    const q = window.__qa = { samples: [], done: false };
    registerWorkshopMachine({ key: 'liftprobe', name: 'Floor 2 test bench (QA only)', kind: 'post', building: 'north', floor: 2, at: { x: 2.0, z: -6.0, ry: Math.PI / 2 }, size: { w: 1.6, h: 1.4, d: 1.0 } });
    if (!wnBuilt.north) buildNorthBuilding3D();
    const t0 = Date.now();
    q.iv = setInterval(() => { const it = indoorTrip, cab = wnBuilt.north.userData.liftCab; q.samples.push({ t: Date.now() - t0, x: +state.botPos.x.toFixed(2), z: +state.botPos.z.toFixed(2), y: it.active && it.pos ? +it.pos.y.toFixed(2) : null, cab: +cab.position.y.toFixed(2), floor: wnJobTrip.floor, mood: state.moodTitle }); }, 150);
    state.isBusy = true;
    goIntoWorkshop({ stops: [{ key: 'liftprobe', act: async ctx => { await machineStep(ctx, 'Working at the floor 2 test bench', 3000); return true; } }] })
      .then(r => { q.res = r; q.done = true; state.isBusy = false; }, e => { q.err = String(e); q.done = true; state.isBusy = false; });
  });
  let shot = false;
  const t = Date.now();
  while (Date.now() - t < 600000) {
    await page.waitForTimeout(1000);
    const s = await page.evaluate(() => ({ done: window.__qa.done, floor: wnJobTrip.floor, mood: state.moodTitle, pos: indoorTrip.pos && [indoorTrip.pos.x, indoorTrip.pos.y, indoorTrip.pos.z] }));
    if (!shot && s.floor === 2 && /test bench/.test(s.mood || '')) {
      shot = true;
      await page.evaluate(() => { state.cameraMode = 'none'; const B = NORTH_BUILDING; camera.position.set(B.x + 14, 20, B.z + 6); controls.target.set(B.x + 2, 7.5, B.z - 6); controls.update(); });
      const st = await page.addStyleTag({ content: FULL });
      await page.waitForTimeout(1200);
      await page.screenshot({ path: OUT + '/kelo-on-floor-2.png' }).catch(() => {});
      await st.evaluate(n => n.remove());
      say('shot on floor 2', JSON.stringify(s));
    }
    if (s.done) break;
  }
  const r = await page.evaluate(() => { const q = window.__qa; clearInterval(q.iv); return { res: q.res, err: q.err, samples: q.samples }; });
  const moods = []; r.samples.forEach(p => { if (!moods.length || moods[moods.length - 1] !== p.mood) moods.push(p.mood); });
  const ys = []; r.samples.forEach(p => { const k = `${p.y}|${p.cab}|${p.floor}`; if (!ys.length || ys[ys.length - 1].k !== k) ys.push({ k, t: p.t, x: p.x, z: p.z }); });
  const maxY = Math.max(...r.samples.map(p => p.y || 0));
  // his feet on the cab while it moves: |y - (pad + cab)| while the cab is between floors
  const pad = await page.evaluate(() => wnBuilt.north.position.y);
  const riding = r.samples.filter(p => p.y !== null && p.cab > 0.2 && p.cab < 7.1);
  const offCab = riding.filter(p => Math.abs(p.y - (pad + p.cab)) > 0.05);
  say('RESULT', JSON.stringify({ res: r.res, err: r.err, maxY, rideSamples: riding.length, feetOffCab: offCab.length, endCab: r.samples[r.samples.length - 1].cab, moods }));
  fs.writeFileSync(OUT + '/samples.json', JSON.stringify(r.samples));
  say('page errors', errors.length, JSON.stringify(errors.slice(0, 3)));
  await browser.close();
})().catch(e => { say('FATAL', e.stack); process.exit(1); });
