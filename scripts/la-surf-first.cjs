// The first look at LA's beach after he arrives: is there a long frame?  node scripts/la-surf-first.cjs <siteDir> <fast|balanced|high>     (alone on the machine)
// The game runs and draws as it does for a player; 25 s after LA stands the lens goes from the station to the sand. Each frame's own work is timed to the end of the drawing.
const path = require('path'), { serve, boot } = require('./perf-lib.cjs'), [SITE, LEVEL = 'balanced'] = process.argv.slice(2);
(async () => {
  const { page, errors } = await boot(await serve(path.resolve(SITE)), { level: LEVEL, width: 320, height: 180, seed: 7, settle: 500 });
  console.log(LEVEL, JSON.stringify(await page.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms)); decideNextAction = async () => {}; await ensureLaLoaded(); laLife = async () => {}; laSetUnlocked(true, 'test');
    for (let i = 0; i < 2400 && !laWorld; i++) { if (!laTrip.inLA) laTripTeleport(); await __frames(30); await wait(20); }
    const wn = worldNow; worldNow = function () { return { ...wn.apply(this, arguments), hour: 14, isNight: false }; };
    await wait(25000);
    const p = laSheet(0, 1420), at = (x, y, z) => new THREE.Vector3(p.x + x + LA_ORIGIN.x, y, p.z + z + LA_ORIGIN.z), e = laBeachEdge(p.z) - p.x, eye = at(e + 20, 2.6, -60), to = at(e - 60, 0, -30);
    const W = laWorld.surf, made = W ? [W.mat, W.spray.material].map(m => Boolean(renderer.properties.get(m).currentProgram)) : null;
    const RW = renderWorld, T = [], NEW = [], px = new Uint8Array(4), gl = renderer.getContext(); let on = false;
    renderWorld = function () { if (on) { camera.position.copy(eye); camera.lookAt(to); camera.updateMatrixWorld(true); } const t = performance.now(), n = renderer.info.programs.length, had = new Set(renderer.info.programs), r = RW.apply(this, arguments); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); if (on) renderer.info.programs.forEach(p => { if (!had.has(p)) NEW.push(p.name + (W && renderer.properties.get(W.mat).currentProgram === p ? ' (waves)' : W && renderer.properties.get(W.spray.material).currentProgram === p ? ' (spray)' : W && renderer.properties.get(laWorld.parts.sea.material).currentProgram === p ? ' (sea)' : '')); }); T.push([on ? 1 : 0, Math.round(performance.now() - t), renderer.info.programs.length - n]); return r; };
    laWorld.ticks.unshift(() => { if (on) camera.position.copy(eye); });   // (before the waves ask how far the lens is)
    await wait(1500); on = true; await wait(12000);
    const f = T.filter(q => q[0]), late = f.slice(-10).map(q => q[1]).sort((a, b) => a - b);
    return { madeBefore: made, first: f.slice(0, 12).map(q => q[1]), worst: Math.max(...f.map(q => q[1])), usual: late[5], made: NEW, waves: W ? W.patch.visible : null };
  }))); console.log('page errors', errors.length); process.exit(0);
})();
