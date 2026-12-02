// Save while in LA (with a purchase in his bag), reload: he wakes at home (not on LA coordinates), the bag unpacked into
// his things, the expansion still unlocked, the wallet kept, no LA objects, no page errors
const { open } = require('./lib');
(async () => {
  const t0 = Date.now(), log = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(0) + 's', ...a);
  const G = await open({ port: 8931 }); const { page, errors } = G;
  await page.evaluate(() => { laSetUnlocked(true, 'test'); LA_TIME_SCALE = 0.15; walletEarn(500, 'test', 'test money'); laLife = async () => {}; });
  await page.evaluate(() => laTripTeleport());
  await page.waitForTimeout(4000);
  log('in LA', JSON.stringify(await page.evaluate(async () => {
    const s = laWorld.shops.starLane, it = s.catalog.find(c => c.kind !== 'food');
    await laGoTo('starLane'); await laShopVisit('starLane', it.id);
    savePersistentBrainStateNow();
    return { phase: laTripPhase(), bag: laState().bag.map(b => b.name), bal: walletBalance(), botPos: [Math.round(state.botPos.x), Math.round(state.botPos.z)] };
  })));
  await page.reload({ timeout: 420000 });
  await page.waitForFunction(() => typeof state !== 'undefined' && typeof keloGroup !== 'undefined' && keloGroup && typeof scene !== 'undefined', null, { timeout: 300000 });
  await page.waitForTimeout(8000);
  log('after reload', JSON.stringify(await page.evaluate(() => { let n = 0; scene.traverse(o => { if (/^la-/.test(o.name || '')) n++; });
    return { unlocked: laUnlocked(), phase: laTripPhase(), laObjects: n, bag: laState().bag.length, unstoredTail: (state.unstoredItems || []).slice(-2), bal: walletBalance(), botPos: [Math.round(state.botPos.x), Math.round(state.botPos.z)], inLAArea: laInLaArea(state.botPos.x, state.botPos.z), camLayers: camera.layers.mask, busy: state.isBusy, title: state.moodTitle }; })));
  log('errors', errors.length, errors.slice(0, 5));
  await G.close();
})().catch(e => { console.error(e); process.exit(1); });
