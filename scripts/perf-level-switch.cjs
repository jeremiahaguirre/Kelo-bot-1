// The longest frame when the Graphics level is changed in play, and what is on screen meanwhile (GL draws skipped).
//   node scripts/perf-level-switch.cjs <siteDir>
const path = require('path');
const { serve, boot } = require('./perf-lib.cjs');
(async () => {
  const srv = await serve(path.resolve(process.argv[2])), { browser, page, errors } = await boot(srv, { level: 'balanced', nodraw: true, width: 960, height: 600 });
  for (const level of ['high', 'balanced', 'fast', 'balanced', 'high']) {
    const r = await page.evaluate(level => new Promise(res => {
      const dts = [], p0 = renderer.info.programs.length, t0 = performance.now(); let last = null, covered = 0, uncovered = 0;
      const step = t => {
        if (last !== null) { const d = t - last; dts.push(d); const c = typeof levelSwitch !== 'undefined' && document.querySelector('#dioramaViewport canvas:nth-of-type(2)'); if (c) covered = Math.max(covered, d); else uncovered = Math.max(uncovered, d); }
        last = t;
        if (t - t0 < 4000) requestAnimationFrame(step);
        else res({ worst: Math.round(Math.max(...dts)), worstUnderStillPicture: Math.round(covered), worstInOpenView: Math.round(uncovered), newPrograms: renderer.info.programs.length - p0, coverLeft: Boolean(typeof levelSwitch !== 'undefined' && (levelSwitch.cover || levelSwitch.waiting)) });
      };
      requestAnimationFrame(step); setTimeout(() => setGraphicsLevel(level, true), 300);
    }), level);
    console.log(level.padEnd(9), JSON.stringify(r));
  }
  console.log('page errors', errors.length, errors.slice(0, 3).join(' | '));
  await browser.close(); srv.close(); process.exit(errors.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
