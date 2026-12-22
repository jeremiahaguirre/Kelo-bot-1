// A long run of free play that keeps checking the joined shapes (js/shadowbatch.js, js/picturebatch.js) against the real
// objects: every part drawn by a joined shape must be shown, in the world and exactly where and what it was joined as,
// and its triangles in the buffer; every part that left must be empty there. Also: page errors, memory, longest joins.
//   node scripts/live-joined-check.cjs <siteDir> [minutes=20] [balanced|high]
// Every few minutes it changes something big: Graphics level, season, Los Angeles in and out. GL draws are skipped.
const path = require('path');
const { serve, boot } = require('./perf-lib.cjs');
const MIN = Number(process.argv[3] || 20), LEVEL = process.argv[4] || 'balanced';
(async () => {
  const srv = await serve(path.resolve(process.argv[2])), { browser, page, errors } = await boot(srv, { level: LEVEL, nodraw: true, width: 640, height: 400 });
  const cdp = await page.context().newCDPSession(page);
  await page.evaluate(() => {
    const R = window.__jc = { checks: 0, parts: 0, bad: [], leftSeen: 0, builds: [], frames: [] };
    for (const n of ['shadowBatchBuild', 'pictureBatchBuild']) { const f = window[n]; window[n] = function (...a) { const s = performance.now(); try { return f.apply(this, a); } finally { R.builds.push(performance.now() - s); } }; }
    let last = 0; (function t(now) { if (last) R.frames.push(now - last); last = now; requestAnimationFrame(t); })(0);
    const rw = renderWorld; let n = 0;
    renderWorld = function () { // right after a draw, so what was just drawn is what is checked
      const out = rw.apply(this, arguments);
      if (++n % 40 === 0 && !(typeof levelSwitch !== 'undefined' && levelSwitch.waiting)) window.__jcCheck();
      return out;
    };
    window.__jcCheck = () => {
      R.checks++;
      const shown = o => { for (let a = o; a; a = a.parent) { if (!a.visible) return false; if (a === scene) return true; } return false; };
      const look = (live, active, same, what) => live.forEach(b => {
        if (!active(b.chunk)) return;
        const ix = b.mesh.geometry.index.array;
        for (const r of b.parts) {
          let why = '';
          if (r.on) { R.parts++; if (!shown(r.mesh)) why = 'hidden or gone but still drawn'; else if (!same(r)) why = 'changed but still drawn as before'; else if (r.count > 5 && (ix[r.start + 1] !== b.indices[r.start + 1] || ix[r.start + r.count - 1] !== b.indices[r.start + r.count - 1])) why = 'its triangles are missing'; }
          else { R.leftSeen++; if (ix[r.start] || ix[r.start + r.count - 1]) why = 'left but its triangles are still there'; }
          if (why && R.bad.length < 20) R.bad.push(what + ': ' + why + ' ' + (r.mesh.name || r.mesh.uuid));
        }
      });
      look(shadowBatch.live, c => c.shadow && c.shadowJoined, shadowBatchSame, 'shadow');
      look(pictureBatch.live, pictureBatchActive, pictureBatchSame, 'picture');
    };
  });
  const t0 = Date.now(); let step = 0;
  const events = [
    ['graphics high', () => setGraphicsLevel('high', true)], ['graphics balanced', () => setGraphicsLevel('balanced', true)],
    ['winter look', () => applySeasonLook('Winter')], ['summer look', () => applySeasonLook('Summer')],
    ['Los Angeles in', async () => { await ensureLaLoaded(); laSetUnlocked(true, 'test'); laSceneEnter(); }],
    ['Los Angeles out', () => { laSceneExit(); }]
  ];
  while (Date.now() - t0 < MIN * 60000) {
    await page.waitForTimeout(Math.min(60000, MIN * 60000 / 12));
    const e = events[step++ % events.length];
    let said = ''; try { await page.evaluate(`(${e[1].toString()})()`); said = e[0]; } catch (x) { said = e[0] + ' FAILED ' + String(x.message).slice(0, 120); }
    await cdp.send('HeapProfiler.collectGarbage'); const h = await cdp.send('Runtime.getHeapUsage');
    const r = await page.evaluate(() => { const R = window.__jc, f = R.frames.sort((a, b) => a - b), b = R.builds.sort((a, b) => a - b); const bytes = l => { let n = 0; l.forEach(x => { for (const k in x.mesh.geometry.attributes) n += x.mesh.geometry.attributes[k].array.byteLength; n += x.indices.byteLength * 2; }); return +(n / 1e6).toFixed(1); };
      const o = { doing: state.moodTitle, checks: R.checks, parts: R.parts, left: R.leftSeen, bad: R.bad.length, frames: f.length, worstFrame: Math.round(f[f.length - 1] || 0), joins: b.length, worstJoin: +(b[b.length - 1] || 0).toFixed(1), shadowMB: bytes(shadowBatch.live), pictureMB: bytes(pictureBatch.live), geometries: renderer.info.memory.geometries }; R.frames = []; R.builds = []; return o; });
    console.log(`${((Date.now() - t0) / 60000).toFixed(1)} min heap ${(h.usedSize / 1e6).toFixed(0)} MB ${JSON.stringify(r)} then: ${said}; page errors ${errors.length}`);
  }
  const bad = await page.evaluate(() => window.__jc.bad);
  console.log('WRONG PARTS', bad.length, bad.slice(0, 8).join(' | ')); console.log('page errors', errors.length, errors.slice(0, 3).join(' | '));
  await browser.close(); srv.close(); process.exit(bad.length || errors.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
