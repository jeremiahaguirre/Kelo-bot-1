// What a search for his way costs (js/scene.js findPath) from many places to many, in the built game, and what each one answered:
// two builds' answers can be laid side by side. Every goal is asked twice from the same place, for he tries again (BUG-258).
//   node scripts/path-probe.cjs <site> <out.json> [pairs=400]
const path = require('path'), fs = require('fs'), { serve, boot } = require('./perf-lib.cjs'), [SITE, OUT, N = '400'] = process.argv.slice(2);
(async () => {
  const srv = await serve(path.resolve(SITE)), { browser, page, errors } = await boot(srv, { level: 'fast', nodraw: true, seed: 7, settle: 2000, width: 320, height: 180 });
  const r = await page.evaluate(async N => {
    decideNextAction = async () => {}; tryActivity = async () => false; agendaTick = goalsTick = runAutonomousLifeTick = runFamiliarRoutineTick = agendaLifeTick = () => false; animateDiorama = () => {};
    await new Promise(q => setTimeout(q, 500)); state.riding = null;
    let s = 12345; const rnd = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648, rows = [];
    // half anywhere, half in the middle of something solid or close beside it (where nothing leads); from open ground, the same few places again and again
    const open = () => { for (;;) { const p = { x: -40 + rnd() * 110, z: -60 + rnd() * 100 }; if (!pointBlocked(p.x, p.z, { x: 999, z: 999 })) return p; } }, starts = Array.from({ length: 12 }, open);
    for (let i = 0; i < N; i++) {
      const from = starts[i % 12], o = worldObstacles[Math.floor(rnd() * worldObstacles.length)], to = i % 2 ? { x: -40 + rnd() * 110, z: -60 + rnd() * 100 } : { x: o.x + (rnd() - 0.5) * 2, z: o.z + (rnd() - 0.5) * 2 }, ms = [];
      let way = null, shut = false;
      for (let k = 0; k < 2; k++) { const t = performance.now(); way = findPath({ ...from }, to); ms.push(performance.now() - t); shut = currentPathPartial; }
      rows.push({ ms, shut, way: way.map(p => [+p.x.toFixed(4), +p.z.toFixed(4)]) });
    }
    return { rows, cells: PATH_COLS * PATH_ROWS, things: worldObstacles.length, sig: obstacleSignature() };
  }, +N);
  const say = (n, v) => { v.sort((a, b) => a - b); if (v.length) console.log(`${n}: ${v.length}, median ${v[v.length >> 1].toFixed(1)} ms, mean ${(v.reduce((a, q) => a + q, 0) / v.length).toFixed(1)}, worst ${v[v.length - 1].toFixed(0)}, over 50 ms ${v.filter(q => q > 50).length}`); };
  console.log(`grid ${r.cells} cells, ${r.things} things, ${r.sig}`);
  for (const k of [0, 1]) for (const shut of [false, true]) say(`${shut ? 'no way' : 'a way '} ${k ? 'again' : 'first'}`, r.rows.filter(q => q.shut === shut).map(q => q.ms[k]));
  fs.writeFileSync(OUT, JSON.stringify(r.rows.map(q => [q.shut, q.way]))); console.log('page errors', errors.length); await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
