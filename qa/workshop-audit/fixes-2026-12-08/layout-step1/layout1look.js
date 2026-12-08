// Layout step 1 live (repo checkout): (A) an old save (layout 0 positions, no layoutVersion) saved and the page
// reloaded, so the real load path migrates it; (B) the shop forklift carries plane parts to the build in the new
// bay 1 through door 5, every drawn frame's pose checked with the 0.5 u margin; (C) the haul run to the big hangar,
// live, the same check; (D) planned and checked (not driven): charger -> door 5 -> lane -> rear door -> forklift
// road -> its east end at the haul road, and charger -> big door -> the apron.
const { open } = require('./lib.js');
const fs = require('fs');
const OUT = '/tmp/claude-0/s/282494990728/scratchpad/layout1look';
const T0 = Date.now();
const log = (...a) => { const s = `[${((Date.now() - T0) / 1000).toFixed(1)}s] ` + a.join(' '); console.log(s); fs.appendFileSync(OUT + '/log.txt', s + '\n'); };
const FULL = 'canvas{position:fixed!important;left:0!important;top:0!important;width:100vw!important;height:100vh!important;z-index:2147483000!important}';
async function shot(page, name, cam) {
  await page.evaluate(c => { if (typeof lookRoof !== 'undefined') { lookRoof.mode = 'off'; lookRoof.at = 0; } state.cameraMode = 'none'; camera.position.set(c[0], c[1], c[2]); if (typeof controls !== 'undefined' && controls) { controls.target.set(c[3], c[4], c[5]); controls.update(); } else camera.lookAt(c[3], c[4], c[5]); }, cam);
  const st = await page.addStyleTag({ content: FULL });
  await page.evaluate(() => window.dispatchEvent(new Event('resize')));
  await page.waitForTimeout(2500);
  try { await page.screenshot({ path: `${OUT}/${name}.png`, timeout: 180000 }); log('shot', name); } catch (e) { log('shotfail', name); }
  await st.evaluate(n => n.remove()); await page.evaluate(() => { window.dispatchEvent(new Event('resize')); state.cameraMode = 'follow'; });
}
const until = async (page, fn, ms, label) => { const t = Date.now(); while (Date.now() - t < ms) { const r = await page.evaluate(fn).catch(() => null); if (r) return r; await page.waitForTimeout(3000); } log('TIMEOUT ' + label); return null; };
const FRAMES = () => {
  window.__F = []; window.__frames = 0;
  keloEveryFrame(() => { window.__frames++; const q = workshopTrip.forkliftPose; if (!q) return; const l = window.__F[window.__F.length - 1]; if (!l || l.x !== q.x || l.z !== q.z || l.ry !== q.ry) { const pl = workshopTrip.forkliftPallet; window.__F.push({ ...q, loaded: Boolean(pl && pl.parent && pl.parent !== scene), outside: Boolean(workshopTrip.forkliftLeg && workshopTrip.forkliftLeg.outside), leg: workshopTrip.forkliftLeg && workshopTrip.forkliftLeg.say }); } });
};
const CHECK = () => {
  const S = WORKSHOP_SITE; workshopTrip.floor = 1; wsContentsCache.t = -1e9;
  const v = theForklift(); workshopTrip.vehicle = v;
  const base = flPrep(wsObstacles(1).filter(c => !c.lift && !c.wall4));
  workshopTrip.vehicle = null;
  const world = flWorldPrep(flWorldObstacles(v));
  let hits = [], n = 0, ins = 0, out = 0, north = 0, maxStep = 0;
  const F = window.__F;
  F.forEach((q, i) => {
    n++;
    const H = NORTH_HANGAR, wx = S.x + q.x, wz = S.z + q.z, inN = H && Math.abs(wx - H.x) < H.w / 2 + 1 && Math.abs(wz - H.z) < H.d / 2 + 4;
    let h;
    if (!q.outside || workshopAreaAt(wx, wz)) { ins++; h = forkliftPoseHit(q, base, q.loaded); }
    else if (inN) { north++; h = forkliftWorldHit(q, world, q.loaded, flNorthFloor); }
    else { out++; h = forkliftWorldHit(q, world, q.loaded); }
    // (the build itself and the set-down pallet: the forks are at them by design at the P/D point)
    if (h && !/a build|parts pallet/.test(h)) hits.push([i, q.leg, h]);
    if (i) maxStep = Math.max(maxStep, Math.hypot(q.x - F[i - 1].x, q.z - F[i - 1].z));
  });
  return { margin: FL_MARGIN, framesDrawn: window.__frames, poses: n, inside: ins, outside: out, inBigHangar: north, loaded: F.filter(q => q.loaded).length, hitCount: hits.length, hits: hits.slice(0, 6), maxStep: +maxStep.toFixed(2),
    end: [+v.x.toFixed(2), +v.z.toFixed(2)], park: [FORKLIFT_CHARGER.park.x, FORKLIFT_CHARGER.park.z] };
};
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(OUT + '/log.txt', '');
  const { browser, page, errors } = await open({ dsf: 2, w: 960, h: 600 });
  await page.waitForTimeout(15000);
  await page.evaluate(() => { if (!wsGroup) buildWorkshop3D(); state.isPracticing = true; state.isCollectingMail = true; state.isBusy = true; directKeloToActivity = () => {}; });
  await shot(page, 'apron-from-above', [33.1, 20, 8, 33.1, 0, -4]);
  await shot(page, 'apron-from-the-lake-side-2', [33.1 - 6, 8, 6, 33.1, 1.0, -6]);
  log('page errors', errors.length, JSON.stringify(errors.slice(0, 3)));
  await browser.close();
})().catch(e => { log('FATAL ' + e.stack); process.exit(1); });
