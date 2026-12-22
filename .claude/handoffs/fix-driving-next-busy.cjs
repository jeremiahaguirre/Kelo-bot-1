// BUG-94: the busy session (scripts/perf-busy-session.js of fix/freeze-rest) with nothing drawn; every drive is followed
// to its own end, however long, with its track and driving notes.
//   ROOT=<_site> PLAY=<perf-busy-session.js> ROUNDS=3 [SEED=1] [DRIVES=1 (drives only)] node .claude/handoffs/fix-driving-next-busy.cjs
const path = require('path'), fs = require('fs'), { serve, boot } = require('../../scripts/perf-lib.cjs');
(async () => {
  const srv = await serve(path.resolve(process.env.ROOT)), { browser, page, errors } = await boot(srv, { level: 'low', nodraw: true, settle: 3000, seed: +(process.env.SEED || 0) || undefined });
  await page.evaluate(() => {
    window.__drives = []; const base = driveVehicle, t0 = performance.now(), s = () => +((performance.now() - t0) / 1000).toFixed(0);
    driveVehicle = async function (v, to, label, o) {
      const d = { t: s(), v: v.name, running: String(vehDriveRunning), from: [v.x, v.z].map(Math.round), to: [to.x, to.z].map(Math.round), track: [], notes: [] }; __drives.push(d); window.__d = d;
      const iv = setInterval(() => { d.track.push([s(), +state.botPos.x.toFixed(0), +state.botPos.z.toFixed(0), state.riding ? 1 : 0]); if (d.track.length > 400) d.track.shift(); }, 2000);
      try { return d.result = await base.call(this, v, to, label, o); } catch (e) { d.result = 'threw ' + e; throw e; } finally { clearInterval(iv); d.end = s(); d.at = [v.x, v.z].map(Math.round); d.why = state.lastDriveFail || ''; d.speech = state.speechBubble; }
    };
    const n = drvNote; drvNote = function (k, x) { if (window.__d) __d.notes.push(s() + ' ' + k + ' ' + JSON.stringify(x || '').slice(0, 140)); return n.apply(this, arguments); };
  });
  let src = fs.readFileSync(process.env.PLAY, 'utf8'); src = src.replace('round < 20', 'round < ' + (process.env.ROUNDS || 3)).replace("  })();\n  return 'busy", "    window.__over = true;\n  })();\n  return 'busy");
  if (process.env.DRIVES) src = src.replace(/^ *await step\('(Workshop|gravel|build|walk).*$/gm, '').replace(/^ *if \(S\) await step\('gravel.*$/gm, '');
  console.log(await page.evaluate(src)); const t0 = Date.now(), max = +(process.env.MAX || 1500) * 1000;
  while (Date.now() - t0 < max && !(await page.evaluate(() => window.__over))) await page.waitForTimeout(5000);
  const r = await page.evaluate(() => ({ busy: __busy.map(b => `${b.what}: ${((b.to - b.from) / 1000).toFixed(0)} s -> ${b.end}`), drives: __drives }));
  console.log(r.busy.join('\n')); for (const d of r.drives) { console.log(JSON.stringify({ ...d, track: undefined, notes: undefined }), '\n   notes', d.notes.slice(0, 40).join(' ; ')); if (d.end - d.t > 85 || d.result !== true) console.log('   track', d.track.map(a => a.join(',')).join(' ')); }
  console.log('page errors', errors.length, errors.slice(0, 3).join(' | ')); await browser.close(); srv.close(); process.exit(0);
})();
