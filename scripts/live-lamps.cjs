// More lamps on at once than ever before (js/shaderwarm.js steady lights): how long the longest frame is, how long until
// they are all lit, and that the picture is then the one a count of exactly those lamps gives.
//   node scripts/live-lamps.cjs <siteDir> [lamps=8] [level=high]
const path = require('path'), { serve, boot } = require('./perf-lib.cjs');
(async () => {
  const N = Number(process.argv[3] || 8), srv = await serve(path.resolve(process.argv[2])), { browser, page, errors } = await boot(srv, { level: process.argv[4] || 'high', nodraw: true, width: 320, height: 200, settle: 12000 });
  const out = await page.evaluate(async N => {
    decideNextAction = async () => {};
    const wait = ms => new Promise(r => setTimeout(r, ms)), dts = []; let last = null, on = true, litAt = null, t0 = 0;
    const at = [], lamps = [], held = () => (steadyLights.held ? lamps.filter(l => steadyLights.held.has(l)).length : 0);
    const run = ts => { if (last !== null) { dts.push(ts - last); if (t0 && ts - last > 80) at.push([Math.round(last - t0), Math.round(ts - last)]); } last = ts; if (t0 && litAt === null && !held()) litAt = Math.round(performance.now() - t0); if (on) requestAnimationFrame(run); }; requestAnimationFrame(run);
    await wait(4000); const calm = Math.max(...dts); dts.length = 0;
    const was = { ...steadyLights.want }, programs = renderer.info.programs.length;
    for (let i = 0; i < N; i++) { const l = new THREE.PointLight([0xffaa66, 0x88bbff][i % 2], 20, 14, 2); l.position.set(-12 + i * 4, 3, -8 + (i % 3) * 5); lamps.push(l); scene.add(l); }
    await new Promise(r => requestAnimationFrame(r)); t0 = performance.now(); const waiting = held();
    await wait(9000); on = false;
    const sorted = dts.slice().sort((a, b) => b - a);
    // the same instant drawn with the count held steady, and with the lamps counted exactly
    window.__nodraw = false;
    const still = performance.now(), day = Date.now(); performance.now = () => still; Date.now = () => day; Math.random = () => 0.5;
    const cam = camera.clone(); cam.position.set(4, 14, 22); cam.lookAt(2, 1, -4); cam.updateMatrixWorld();
    const T = new THREE.WebGLRenderTarget(320, 200), shot = () => { const px = new Uint8Array(320 * 200 * 4), rt = renderer.getRenderTarget(); renderer.setRenderTarget(T); renderer.render(scene, cam); renderer.readRenderTargetPixels(T, 0, 0, 320, 200, px); renderer.setRenderTarget(rt); return px; };
    const a0 = shot(), a = shot(); window.KELO_SHADER_WARM_OFF = true; steadyLights.pools.point.forEach(l => { l.visible = false; }); const b = shot(); lamps.forEach(l => { l.visible = false; }); const c = shot();
    let control = 0; for (let i = 0; i < a.length; i++) if (a[i] !== a0[i]) control++;
    let differ = 0, most = 0, lampsDo = 0; for (let i = 0; i < a.length; i++) { const d = Math.abs(a[i] - b[i]); if (d) differ++; most = Math.max(most, d); if (a[i] !== c[i]) lampsDo++; }
    return { was, now: { ...steadyLights.want }, programs: [programs, renderer.info.programs.length], calmWorst: Math.round(calm), waiting, allLitMs: litAt, worst: sorted.slice(0, 5).map(Math.round), longAt: at, over100: sorted.filter(x => x > 100).length, picture: { twoShotsOfTheSameDiffer: control, valuesThatDiffer: differ, most, valuesTheLampsChange: lampsDo } };
  }, N);
  console.log(JSON.stringify(out), 'page errors', errors.length, errors.slice(0, 2).join(' | '));
  await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
