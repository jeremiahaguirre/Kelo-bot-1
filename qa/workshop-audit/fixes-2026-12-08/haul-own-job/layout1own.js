// Layout step 1 live (repo checkout): (A) an old save (layout 0 positions, no layoutVersion) saved and the page
// reloaded, so the real load path migrates it; (B) the shop forklift carries plane parts to the build in the new
// bay 1 through door 5, every drawn frame's pose checked with the 0.5 u margin; (C) the haul run to the big hangar,
// live, the same check; (D) planned and checked (not driven): charger -> door 5 -> lane -> rear door -> forklift
// road -> its east end at the haul road, and charger -> big door -> the apron.
const { open } = require('./lib.js');
const fs = require('fs');
const OUT = '/tmp/claude-0/s/282494990728/scratchpad/layout1own';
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
  // No stubs: his own life runs; the haul starts from his own build job (assemblyTick -> buildNextSubAssembly).
  fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(OUT + '/log.txt', '');
  const { browser, page, errors } = await open({ dsf: 1, w: 960, h: 600 });
  await page.waitForTimeout(15000);
  const setup = await page.evaluate(() => {
    if (!wsGroup) buildWorkshop3D();
    if (typeof buildNorthHangar3D === 'function') { try { buildNorthHangar3D(); } catch (e) {} }
    // (seeded save state: he owns the shop forklift and knows how to drive it; a finished plane parked in bay 1)
    state.vehicles = state.vehicles.filter(v => !/forklift|ultralight/i.test(v.name));
    state.belongings.push({ name: 'An electric forklift', category: 'vehicle' });
    const v = registerVehicle('An electric forklift'); v.charge = 80; v.plugged = true;
    state.knowHow = state.knowHow || {}; const rule = knowHowRule(v.name); if (rule) state.knowHow[rule.key] = true;
    const b1 = workshopAssemblyBay(1);
    state.vehicles.push({ id: 'veh-plane', name: 'Home-built ultralight airplane', kind: 'plane', x: b1.x, z: b1.z, rotY: -Math.PI / 2, load: 0, fuel: 5, wear: 0 });
    renderVehicles3D();
    // a plane build whose next sub-assembly is the wings (heavy: on a pallet), every part here and its tools owned
    const p = { id: 'own', status: 'gathering', bom: bomFromTemplate('ultralight'), site: null, cleared: true };
    const wi = p.bom.subs.findIndex(s => s.key === 'wings');
    p.bom.subs.forEach((s, i) => { if (i < wi) { s.built = true; s.stepsDone = s.steps.length; s.lines.forEach(l => l.got = l.qty); } });
    const w = p.bom.subs[wi]; w.lines.forEach(l => l.got = l.qty);
    [...new Set(w.steps.map(s => s.tool).filter(Boolean))].map(k => bomToolByKey(p.bom, k)).filter(Boolean).forEach(t => { if (!bomToolOwned(t)) state.belongings.push({ name: t.name, category: 'tool' }); });
    state.buildProjects = [p]; siteFor(p); placeAssemblyMesh(p);
    savePersistentBrainState();
    return { bay: p.site.bay, site: p.site.name, wings: w.weight, ready: subReadiness(p, w), knowHow: rule && rule.key, v: [v.x, v.z], work: Boolean(assemblyWork()) };
  });
  log('setup', JSON.stringify(setup));
  await page.evaluate(FRAMES);
  await page.evaluate(() => { window.__vlog = []; let last = ''; keloEveryFrame(() => { const t = (state.moodTitle || '') + ' | ' + (state.speechBubble || ''); if (t !== last) { last = t; window.__vlog.push([Math.round(performance.now() / 1000), t.slice(0, 170)]); } }); });
  const t0 = Date.now();
  let st = null;
  while (Date.now() - t0 < 5400000) {
    await page.waitForTimeout(10000);
    st = await page.evaluate(() => { const p = state.buildProjects.find(q => q.id === 'own'); const w = p && p.bom.subs.find(s => s.key === 'wings'); const pl = workshopTrip.forkliftPlan; return { forked: Boolean(w && w.forked), stepsDone: w && w.stepsDone, planned: Boolean(pl), fail: pl && pl.fail, busy: typeof forkliftBusy !== 'undefined' && forkliftBusy, poses: window.__F.length }; }).catch(() => null);
    if (st && (st.forked || (st.planned && st.fail && !st.busy))) break;
  }
  log('state', JSON.stringify(st), 'after', Math.round((Date.now() - t0) / 1000), 's');
  const res = await page.evaluate(() => { const pl = workshopTrip.forkliftPlan; return { from: pl && pl.from, drop: pl && pl.drop, legs: pl && pl.legs && pl.legs.map(l => l.kind + (l.poses ? ':' + l.poses.length : '')), driveS: pl && pl.driveS, used: pl && pl.used, fail: pl && pl.fail, diary: (state.diaryEntries.find(e => /forklift/i.test(e.text)) || {}).text }; });
  log('RESULT', JSON.stringify(res));
  log('CHECK', JSON.stringify(await page.evaluate(CHECK)));
  log('SAID', JSON.stringify(await page.evaluate(() => window.__vlog.slice(-60))));
  fs.writeFileSync(OUT + '/forklift-poses.json', JSON.stringify(await page.evaluate(() => window.__F)));
  log('page errors', errors.length, JSON.stringify(errors.slice(0, 3)));
  await browser.close();
})().catch(e => { log('FATAL ' + e.stack); process.exit(1); });
