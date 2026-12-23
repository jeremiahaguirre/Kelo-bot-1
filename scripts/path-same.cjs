// The same 660 routes (summer, winter) on two builds with the very same obstacles: is every goal he can reach reached by the
// same route, does he stop at the same point when there is no way, and what does each search cost.
//   node scripts/path-same.cjs <siteOld> <siteNew>
const path = require('path'), { serve, boot } = require('./perf-lib.cjs');
(async () => {
  const P = await Promise.all(process.argv.slice(2, 4).map(async d => { const srv = await serve(path.resolve(d)); return { srv, ...await boot(srv, { level: 'fast', nodraw: true, seed: 7, settle: 8000 }) }; }));
  const season = (page, s) => page.evaluate(async s => {
    decideNextAction = async () => {}; agendaTick = goalsTick = runAutonomousLifeTick = () => false;
    trySetSeason(s);
    // (his look over the snow, whole)
    pathSnow.at = 0; pathSnow.doneAt = -Infinity; pathSnow.season = '';
    await new Promise(q => setTimeout(q, 1500));
    for (let i = 0; i < 4000 && (pathSnow.at || pathSnow.doneAt < 0); i++) pathSnowLook();
  }, s);
  const take = page => page.evaluate(() => [worldObstacles.map(o => Object.fromEntries(Object.entries(o).filter(([, v]) => typeof v !== 'object' && typeof v !== 'function'))), Array.from(pathSnow.kind || []), [pathSnow.deep, pathSnow.street], pathSnowCosts(), currentSeason()]);
  const run = (page, D) => page.evaluate(D => {
    const keep = worldObstacles, out = [], costs = pathSnowCosts;
    pathSnowCosts = () => D[3];   // (what snow costs him: the same for both, whatever the weather does)
    worldObstacles = D[0]; obstacleVersion++;
    if (D[1].length) { pathSnow.kind = Uint8Array.from(D[1]); [pathSnow.deep, pathSnow.street] = D[2]; }
    const was = [state.riding, state.botPos]; state.riding = null; state.botPos = { ...was[1], x: 0, y: 0, z: 0 };   // (on foot, from the same place)
    let s = 12345;
    const rnd = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
    for (let k = 0; k < 330; k++) {
      const a = { x: -60 + rnd() * (k % 5 ? 146 : 200), z: -60 + rnd() * 72 }, b = { x: -60 + rnd() * 146, z: -60 + rnd() * 72 };
      if (k % 3 === 0) { b.x = a.x + (rnd() - .5) * 30; b.z = a.z + (rnd() - .5) * 30; }
      const t = performance.now(), w = findPath(a, b), ms = performance.now() - t, e = w[w.length - 1];
      let len = 0, l = a; for (const q of w) { len += Math.hypot(q.x - l.x, q.z - l.z); l = q; }
      out.push({ ms, shut: currentPathPartial, way: w.map(p => p.x.toFixed(3) + ',' + p.z.toFixed(3)).join(' '), end: e.x.toFixed(2) + ',' + e.z.toFixed(2), off: Math.hypot(e.x - b.x, e.z - b.z), len, q: [a.x, a.z, b.x, b.z].map(v => +v.toFixed(2)) });
    }
    worldObstacles = keep; obstacleVersion++; pathSnowCosts = costs; [state.riding, state.botPos] = was;
    return out;
  }, D);
  const A = [], B = [];
  for (const s of ['Summer', 'Winter']) {
    await Promise.all(P.map(p => season(p.page, s)));
    const D = await take(P[0].page);
    console.log(s, 'obstacles', D[0].length, 'snow cells', D[1].filter(Boolean).length, 'costs', JSON.stringify(D[3]));
    A.push(...await run(P[0].page, D)); B.push(...await run(P[1].page, D));   // (one after the other: nothing beside a time)
  }
  let open = 0, openDiff = 0, shutNow = 0, endDiff = 0, shut = 0, wayDiff = 0, longer = 0; const ex = [];
  A.forEach((a, i) => { const b = B[i];
    if (!a.shut) { open++; if (a.way !== b.way) { openDiff++; if (ex.length < 5) ex.push(`open ${a.q} | ${a.way} | ${b.way}`); } if (b.shut) shutNow++; return; }
    shut++; if (!b.shut || a.end !== b.end) { endDiff++; if (ex.length < 9) ex.push(`shut ${a.q} | ${a.end} off ${a.off.toFixed(3)} | ${b.end} off ${b.off.toFixed(3)} ${b.shut}`); }
    if (a.way !== b.way) { wayDiff++; longer = Math.max(longer, b.len - a.len); } });
  const st = L => { const v = L.map(x => x.ms).sort((a, b) => b - a); return `worst ${v.slice(0, 6).map(x => x.toFixed(0)).join(' ')}, over 50 ms ${v.filter(x => x >= 50).length}, sum ${v.reduce((a, b) => a + b, 0).toFixed(0)}, no way: mean ${(L.filter(x => x.shut).reduce((a, x) => a + x.ms, 0) / (L.filter(x => x.shut).length || 1)).toFixed(1)}`; };
  console.log(`goals he can reach ${open}: other route ${openDiff}, shut now ${shutNow}\nno way ${shut}: stops elsewhere ${endDiff}, other way there ${wayDiff} (at most ${longer.toFixed(1)} u longer)\nold ${st(A)}\nnew ${st(B)}\n${ex.join('\n')}`);
  for (const p of P) { await p.browser.close(); p.srv.close(); }
})();
