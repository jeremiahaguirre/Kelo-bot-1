// Controlled live check (real _site bundle in Chromium): an LA fill (café coffee), a barn building session and
// the farm fence. Travel is stubbed (arrives at once); waits run on a virtual clock and are summed in game minutes.
const { chromium } = require('playwright');
(async () => {
  const port = process.argv[2] || 8971;
  const b = await chromium.launch(); const page = await b.newPage();
  const errors = []; page.on('pageerror', e => errors.push(String(e)));
  const c = await page.context().newCDPSession(page); await c.send('Network.setCacheDisabled', { cacheDisabled: true });
  await page.goto(`http://127.0.0.1:${port}/`, { timeout: 240000 });
  await page.waitForFunction(() => typeof farmBuildStep === 'function' && typeof state === 'object' && state.botPos, null, { timeout: 240000 });
  await page.waitForTimeout(4000);
  const r = await page.evaluate(async () => { try {
    const GM = 30000, out = {};
    // --- farm: site, land, a barn at its frame stage, then the fence ---
    state.farm = farmDefaultState(); const F = state.farm;
    F.site = { ...FARM_SITE_CANDIDATES[0] }; F.site.y = farmSurveySite(F.site).y; F.surveyed = true; F.startedAt = 1;
    let work = 0;
    farmPause = async ms => { work += ms; };
    farmGo = async p => { state.botPos = { x: p.x, z: p.z }; state.targetPos = { ...state.botPos }; return true; };
    farmPartsHere = () => true; savePersistentBrainState = () => {};
    F.buildings.barn = { stage: 'frame', prog: 0 };
    let res; try { res = await farmBuildStep('barn'); } catch (e) { return { err: String(e.stack).slice(0, 600) }; }
    out.barn = { result: res, sessionGameMin: work / GM, prog: +F.buildings.barn.prog.toFixed(4), stageGameMin: jobMinutes('farm.barn.stage'), expectProg: +(120 / jobMinutes('farm.barn.stage')).toFixed(4) };
    // fence
    Object.assign(F.land, { cleared: 1, graded: 1, drained: 1, fenced: 0 });
    F.stock = Object.assign(F.stock || {}, { posts: 99, wire: 99, gates: 9 });
    hasItem = () => true; rwGearOwned = () => ({});
    work = 0;
    farmBuildLand3D();
    const fr = await farmLandStep('fence');
    out.fence = { result: fr, gameMin: +(work / GM).toFixed(1), metres: +farmPerimeterM().toFixed(1), expectMin: +(farmPerimeterM() * jobMinutes('farm.fence.per')).toFixed(1), fenced: F.land.fenced };
    // --- LA: café coffee (la.cafe.coffee) on a virtual clock ---
    await ensureLaLoaded();
    const realNow = Date.now, base = realNow(); let virt = 0;
    Date.now = () => base + virt;
    laWait = async ms => { virt += ms * LA_TIME_SCALE; };
    laGoTo = async () => true; laWalkLocal = async () => {}; laFace = () => {};
    walletCanAfford = () => true; walletSpend = () => true;
    const W = { cafe: { counter: { x: 0, z: 0 }, door: { x: 2, z: 2 }, tables: [{ x: 3, z: 3 }] } };
    indoorTrip.pos = indoorTrip.pos || { x: 0, y: 0, z: 0 };
    await laCoffee(W);
    Date.now = realNow;
    out.la = { gameMin: +(virt / GM).toFixed(2), target: jobMinutes('la.cafe.coffee'), LA_TIME_SCALE };
    return out;
  } catch (e) { return { fatal: String(e.stack).slice(0, 800) }; } });
  console.log(JSON.stringify(r)); console.log('pageErrors', errors.length, errors.slice(0, 3));
  await b.close();
})();
