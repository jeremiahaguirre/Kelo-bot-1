// What a frame at LA's beach costs, builds against each other: the same walk along the sand and out on the pier, step by step in
// turns (one page at work at a time), each step the whole frame: what moves, and the picture drawn to the end. The first build is
// opened twice: how far it is from itself is the noise.  (software GL here: compare, do not read as a player's)
//   node scripts/la-surf-perf.cjs <siteA> <siteB> <fast|balanced|high> [steps]      (nothing else may run)
const path = require('path'), { serve, boot } = require('./perf-lib.cjs');
const [A, B, LEVEL = 'balanced', STEPS = '16'] = process.argv.slice(2);
(async () => {
  const P = await Promise.all([A, A, B].map(async d => boot(await serve(path.resolve(d)), { level: LEVEL, width: 640, height: 360, seed: 7, settle: 500, nodraw: true })));
  for (const { page } of P) await page.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms)); decideNextAction = async () => {}; await ensureLaLoaded(); laLife = async () => {}; laSetUnlocked(true, 'test');
    for (let i = 0; i < 2400 && !laWorld; i++) { if (!laTrip.inLA) laTripTeleport(); await __frames(30); await wait(20); }
    const wn = worldNow; worldNow = function () { return { ...wn.apply(this, arguments), hour: 14, isNight: false }; }; if (typeof laSurfDay === 'function') laSurfDay = () => 2.7;
    await wait(6000);
    const p = laSheet(0, 1420), th = Math.atan(LA_COAST.slope), o = { x: laBeachEdge(p.z), z: p.z }, at = (s, d) => [o.x + s * Math.sin(th) - d * Math.cos(th) + LA_ORIGIN.x, o.z - s * Math.cos(th) - d * Math.sin(th) + LA_ORIGIN.z];
    const RW = renderWorld, ticks = laWorld.ticks.slice(); let D = 0, T = 0; window.__draw = t => { D++; T += t; };
    window.__step = (k, n) => {
      // (along the sand looking out over the surf, then beside the pier looking back at it)
      const u = k / n, sand = u < 0.7, a = sand ? at(-20 + 170 * u / 0.7, -14) : at(265, -20 + 160 * (u - 0.7)), b = sand ? at(30 + 60 * u, 70) : at(60, 60);
      camera.position.set(a[0], sand ? 2.6 : 5, a[1]); camera.lookAt(b[0], 0, b[1]); camera.updateMatrixWorld(true);
      window.__nodraw = Boolean(window.__nodrawStep); D = T = 0; const gl = renderer.getContext(), px = new Uint8Array(4), t0 = performance.now();
      for (const f of ticks) try { f(1000 + k * 0.7, 1 / 30); } catch (e) {}
      const t1 = performance.now(); RW(); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      return [performance.now() - t0, D, T, t1 - t0];
    };
    // (each page the same number of frames on the beach first, undrawn: what is joined and made ready there is, in all of them alike)
    window.__nodraw = true; const p0 = at(60, -14); let f = 0, last = '', same = 0;
    renderWorld = function () { camera.position.set(p0[0], 2.6, p0[1]); camera.updateMatrixWorld(true); f++; return RW.apply(this, arguments); };
    for (let i = 0; i < 900 && (f < 120 || same < 12); i++) { await wait(100); window.__nodrawStep = true; __step(5, 16); window.__nodrawStep = false; window.__nodraw = true; const c = [D, Math.round(T / 2000)].join(); same = c === last ? same + 1 : 0; last = c; }
    window.requestAnimationFrame = () => 0; await wait(300);
  });
  // (TRY=<js>: done to the third page first, to see what a part of it costs)
  if (process.env.TRY) await P[2].page.evaluate(process.env.TRY);
  const n = +STEPS, R = [[], [], []], step = (i, k) => P[i].page.evaluate(([k, n]) => __step(k, n), [k, n]);
  for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++) await step(i, k * n / 4);   // (warm)
  for (let turn = 0; turn < +(process.env.TURNS || 3); turn++) for (let k = 0; k < n; k++) for (const i of turn % 2 ? [2, 1, 0] : [0, 1, 2]) (R[i][k] = R[i][k] || []).push(await step(i, k));
  const best = r => r.map(v => Math.min(...v.map(x => x[0]))), mean = v => v.reduce((a, b) => a + b, 0) / v.length, m = R.map(r => mean(best(r)));
  const say = (i, name) => console.log(name.padEnd(12), `${m[i].toFixed(1)} ms`, `${((m[i] / m[0] - 1) * 100).toFixed(1)} %`, `draws ${mean(R[i].map(v => v[0][1])).toFixed(0)}`, `triangles ${(mean(R[i].map(v => v[0][2])) / 1000).toFixed(0)}k`, `scripts ${mean(R[i].map(v => Math.min(...v.map(x => x[3])))).toFixed(2)} ms`);
  console.log(LEVEL); say(0, 'before'); say(1, 'before again'); say(2, 'now'); console.log('page errors', P.map(p => p.errors.length).join(' ')); process.exit(0);
})();
