const { boot } = require('./boot.cjs');
(async () => {
  const b = await boot({ root: process.argv[2], port: +(process.env.PORT || 8990) });
  const logs = []; b.page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') logs.push(m.text().slice(0, 200)); });
  await b.page.waitForTimeout(3000);
  await b.page.evaluate(k => { window.__warp(k); }, +(process.env.WARP || 1));
  const r = await b.page.evaluate(async () => {
    const t0 = Date.now();
    while ((state.isBusy || state.isPracticing || state.isBuilding) && Date.now() - t0 < 600000) await new Promise(r => setTimeout(r, 500));
    state.unstoredItems.push('Claw Hammer', 'Tape Measure');
    const track = []; const iv = setInterval(() => track.push([+state.botPos.x.toFixed(1), +state.botPos.z.toFixed(1), (state.moodTitle || '').slice(0, 30)]), 1000);
    let ok, err = null; const site = basementSite('storehouse'); const out = siteToWorld(site, site.outside.x, site.outside.z, 0); const orig = runIndoorTrip; let tripRes = 'none'; runIndoorTrip = async (...a) => { const r = await orig(...a); tripRes = r; return r; };
    try { ok = await putAwayItems(); } catch (e) { err = String(e && e.stack || e).slice(0, 400); }
    clearInterval(iv);
    return { ok, err, tripRes, outside: [out.x, out.z], end: [state.botPos.x, state.botPos.z], target: state.targetPos, riding: state.riding, left: state.unstoredItems.slice(), stored: typeof syncStoreCopies === 'function' ? syncStoreCopies().filter(c => /Claw Hammer|Tape Measure/.test(c.name)).length : null, secs: (Date.now() - t0) / 1000, track: track.slice(-40) };
  });
  console.log(JSON.stringify(r)); console.log('pageerrors', JSON.stringify(b.errors)); console.log('console', JSON.stringify(logs.slice(0, 8))); await b.close();
})();
