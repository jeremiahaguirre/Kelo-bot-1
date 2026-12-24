// A built site kept open, looked at over http: change the hour, the season, the place, run code, take pictures, without a new start each time.
//   PORT=7801 LEVEL=high node scripts/hot-look.cjs <siteDir> &          then:
//   curl -s localhost:7801/run --data-binary 'code; return value'
//   curl -s 'localhost:7801/shot?out=/abs/a.jpg&eye=0,30,60&at=0,0,0&fov=45&wait=3000'      (the game's own camera, held there)
//   day(190,12): day of the year and hour, in the page
const path = require('path'), fs = require('fs'), http = require('http'), { serve, boot, holdArea } = require('./perf-lib.cjs');
// (while it loads the world is not drawn, only what is made once: the sky's light, pictures drawn by the game)
const lightBoot = () => { window.__loading = true; const t = setInterval(() => { try { if (!renderer || !scene) return; } catch (e) { return; } clearInterval(t); const R = renderer.render; renderer.render = function (sc) { const off = window.__loading && sc === scene; if (off) window.__nodraw = true; try { return R.apply(this, arguments); } finally { if (off) window.__nodraw = false; } }; }, 5); };
(async () => {
  const srv = await serve(path.resolve(process.argv[2] || '_site')), { browser, page, errors } = await boot(srv, { level: process.env.LEVEL || 'high', seed: 7, init: lightBoot, settle: 1500, width: +(process.env.W || 1100), height: +(process.env.H || 640) });
  await holdArea(page, 'town');
  await page.evaluate(() => {
    decideNextAction = async () => {}; agendaTick = goalsTick = runAutonomousLifeTick = runFamiliarRoutineTick = agendaLifeTick = () => false; noticeNewPlaces = async () => false; tryActivity = async () => false;
    window.__loading = false; renderer.shadowMap.needsUpdate = true; window.__still = false; const an = animateDiorama; animateDiorama = function (...a) { if (__still) { setTimeout(() => requestAnimationFrame(animateDiorama), 60); return; } const r = an.apply(this, a); if (window.__grab && ++__grab.n > 1) { __grab.res(renderer.domElement.toDataURL('image/jpeg', 0.92)); window.__grab = null; } return r; };   // (stands still between two requests: another one is measured or looked at)
    window.day = (d, h) => { const cal = ensureCalendar(); cal.epoch -= ((h - worldNow().hour + 24) % 24) / 24 * WORLD_DAY_MS; cal.epoch -= ((d - worldNow().dayOfYear + 365) % 365) * WORLD_DAY_MS; applyTimeOfDay(); return [worldNow().dayOfYear, worldNow().hour]; };
    window.grab = () => new Promise(res => { window.__grab = { n: 0, res }; });
  });
  http.createServer((q, s) => { let b = ''; q.on('data', d => { b += d; }); q.on('end', async () => {
    const u = new URL(q.url, 'http://x'), P = u.searchParams;
    try {
      if (u.pathname !== '/quit') await page.evaluate(() => { __still = false; });
      if (u.pathname === '/run') return s.end(JSON.stringify(await page.evaluate(c => new Function('return (async()=>{' + c + '})()')(), b)) + '\n');
      if (u.pathname === '/shot') {
        const v = k => P.get(k).split(',').map(Number);
        if (P.get('eye')) await page.evaluate(([eye, at, fov]) => { __hold = { eye, at }; camera.fov = fov; camera.updateProjectionMatrix(); }, [v('eye'), v('at'), +(P.get('fov') || 45)]);
        await page.waitForTimeout(+(P.get('wait') || 2500));
        fs.writeFileSync(P.get('out'), Buffer.from((await page.evaluate(() => grab())).split(',')[1], 'base64')); return s.end('ok errors ' + errors.length + ' ' + errors.slice(-2).join(' | ') + '\n');
      }
      if (u.pathname === '/quit') { s.end('bye\n'); await browser.close(); process.exit(0); }
      s.end('?\n');
    } catch (e) { s.end('ERR ' + String(e.message).slice(0, 600) + '\n'); } finally { if (u.pathname !== '/quit' && !P.get('run')) await page.evaluate(() => { __still = true; }).catch(() => {}); }
  }); }).listen(+(process.env.PORT || 7801), '127.0.0.1', () => console.log('ready'));
})().catch(e => { console.error(e); process.exit(1); });
