// What the penthouse's models cost and when: LA's own building time and memory with each build, then (new builds) the lens goes to the plaza under Tower B and
// every frame's own work is timed while they come. One browser after the other, nothing else running:  node late.cjs <siteA> <siteB> [level]
const path = require('path'), { serve, boot } = require('../../../scripts/perf-lib.cjs');
const [A, B, LEVEL = 'high'] = process.argv.slice(2);
(async () => {
  for (const d of [A, B]) {
    const { page, browser, errors } = await boot(await serve(path.resolve(d)), { level: LEVEL, width: 480, height: 270, settle: 300, nodraw: true, seed: 5 });
    const r = await page.evaluate(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms)), mem = () => ({ heap: Math.round((performance.memory || {}).usedJSHeapSize / 1e6), shapes: renderer.info.memory.geometries, pictures: renderer.info.memory.textures });
      decideNextAction = async () => {}; await ensureLaLoaded(); await laKitsReady(); laLife = async () => {}; laSetUnlocked(true, 'test'); const t0 = performance.now();
      for (let i = 0; i < 1500 && !(laWorld && indoorTrip.pos); i++) { if (!laTrip.inLA) laTripTeleport(); await wait(100); }
      const out = { build: Object.values(laWorld.buildTimes).reduce((a, b) => a + b, 0), tower: laWorld.buildTimes.laBuildTowers || laWorld.buildTimes, entered: Math.round(performance.now() - t0) }; await wait(4000); out.before = mem();
      const o = LA_ORIGIN; exploreCameraUpdate = () => { camera.position.set(150 + o.x, 3, -10 + o.z); controls.target.set(215 + o.x, 34, -95 + o.z); camera.lookAt(215 + o.x, 34, -95 + o.z); return true; };
      const F = []; let last = performance.now(), stop = false; const tick = () => { const n = performance.now(); F.push(n - last); last = n; if (!stop) requestAnimationFrame(tick); }; requestAnimationFrame(tick);
      await wait(1500); const calm = F.splice(0); const L = laWorld.phLate; if (L) { for (let i = 0; i < 1200 && !L.done; i++) await wait(100); out.late = { done: L.done, longestStep: Math.round(L.longest), built: Math.round(L.built), took: Math.round(L.took) }; } else await wait(8000);
      stop = true; const q = v => { v.sort((a, b) => a - b); return { n: v.length, middle: Math.round(v[v.length >> 1]), p95: Math.round(v[Math.floor(v.length * 0.95)]), most: Math.round(v[v.length - 1]) }; };
      out.calm = q(calm); out.frames = q(F); await wait(3000); out.after = mem(); return out;
    });
    console.log(d, LEVEL, JSON.stringify(r), 'page errors', errors.length, errors.slice(0, 2)); await browser.close();
  }
  process.exit(0);
})().catch(e => { console.error(String(e).slice(0, 800)); process.exit(1); });
