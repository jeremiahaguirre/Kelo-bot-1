// What the sounds cost a frame: two built sites side by side (same seed, same view), and sound on against muted in each.
//   node scripts/sound-frames.cjs <level> <area> <site A> <site B>      area: quarry | workshop | la
// Main-thread time inside the frame callback (ms), GL draws counted but not made; blocks of 3 s, on and muted in turn.
const { serve, boot, holdArea } = require('./perf-lib.cjs');
const [level, area, ...sites] = process.argv.slice(2);
const med = a => a.sort((x, y) => x - y)[a.length >> 1], p95 = a => a.sort((x, y) => x - y)[Math.floor(a.length * 0.95)];
(async () => {
  const all = await Promise.all(sites.map(async site => {
    const srv = await serve(site), { browser, page, errors } = await boot(srv, { level, nodraw: true, width: 640, height: 360, settle: 500, seed: 7 });
    await page.evaluate(() => {
      decideNextAction = async () => {}; agendaTick = goalsTick = runAutonomousLifeTick = runFamiliarRoutineTick = agendaLifeTick = () => false; tryActivity = async () => false; doWhenFree = () => false; freeQueue.length = 0; state.voiceEnabled = false;
      window.__f = []; window.__d = [0, 0]; window.__draw = () => { __d[0]++; };
      const raf = window.requestAnimationFrame.bind(window); let at = 0, sum = 0;
      window.requestAnimationFrame = f => raf(t => { if (t !== at) { if (at) __f.push(sum); at = t; sum = 0; } const a = performance.now(); try { f(t); } finally { sum += performance.now() - a; } });
    });
    await page.mouse.click(320, 10); await holdArea(page, area);
    await page.evaluate(area => {
      if (typeof trySetSeason === 'function') { trySetSeason('Summer'); trySetHour(12); }
      if (area === 'quarry') { const c = SITE.quarry.crusher; state.quarry = state.quarry || {}; state.quarry.crush = { until: Date.now() + 1e7 }; Object.assign(__hold, { x: c.x + 8, z: c.z + 6, dist: 14 }); }
      if (area === 'workshop') workshopState().cycles = [{ key: 'fdm', stopKey: 'fdm', alone: true, startAt: Date.now(), durMs: 1e7, title: 'Printing' }];
      if (area === 'la') Object.assign(__hold, { dist: 14, pitch: 0.25 });
    }, area);
    await page.waitForTimeout(area === 'la' ? 14000 : 6000);
    const r = await page.evaluate(async () => {
      const out = { on: [], off: [], draws: 0 }, wait = ms => new Promise(r => setTimeout(r, ms)); let n = 0; __d[0] = 0;
      for (let k = 0; k < 10; k++) { const m = Boolean(k % 2); setSoundMuted(m); await wait(400); __f.length = 0; const d0 = __d[0]; await wait(2600); n += __f.length; out.draws += __d[0] - d0; out[m ? 'off' : 'on'].push(...__f); }
      out.draws = Math.round(out.draws / n); out.running = typeof sndS !== 'undefined' ? [...sndS.live.values()].map(e => e.kind) : []; return out;
    });
    await browser.close(); srv.close();
    return { on: r.on, off: r.off, draws: r.draws, running: [...new Set(r.running)].join(), errors: errors.length };
  }));
  all.forEach((r, i) => console.log(level.padEnd(9), area.padEnd(9), i ? 'after ' : 'before', 'sound on', med(r.on).toFixed(2), 'p95', p95(r.on).toFixed(2), '| muted', med(r.off).toFixed(2), 'p95', p95(r.off).toFixed(2), '| frames', r.on.length + r.off.length, 'draws', r.draws, r.running, 'errors', r.errors));
})();
