// A save made on another build in the middle of a job with something in his hand, loaded on this one:
// NODE_PATH=$(npm root -g) node scripts/item-probes/oldsave.cjs OLD_SITE NEW_SITE PORT plant|bar   (rendering off, free will paused; plant: saved with the shovel in his hands, bar: with long boards out of the Storehouse)
// 0 page errors, belongings, projects and money as they were, then what is still out goes home and the next job with the same thing finishes.
const { boot } = require('./boot.cjs');
const [, , OLD, NEW, PORT, JOB = 'plant'] = process.argv;
const calm = () => {
  window.decideNextAction = async () => {}; window.keloExploreToDiscover = () => false; window.renderWorld = () => {};
  for (const k of ['runFamiliarRoutineTick', 'startProject', 'browseInternet', 'synthesizeUnboundedExperience', 'practiseSkill', 'takeTrip', 'researchSnowTravel']) if (window[k]) window[k] = async () => false;
  window.readyToOperate = () => true; window.groundworkReady = () => true;
  const jm = jobMinutesMs; window.jobMinutesMs = m => jm(m) / 15; const jms = jobMs; window.jobMs = (...a) => jms(...a) / 15;
  window.__free = () => keloIsFree() && !state.isBusy && !state.isBuilding && !state.isPracticing && !state.isBrowsing;
  window.__run = J => { state.isPracticing = true; return J === 'bar' ? holdJobTool(/cedar boards/i, 'normal') : (state.isPracticing = false, plantSeeds(__spot.x, __spot.z)); };
  window.__facts = () => ({ things: state.belongings.map(b => b.name).sort(), money: JSON.stringify(state.wallet && (state.wallet.balance ?? state.wallet)), projects: (state.projects || []).length, edits: (state.worldEdits || []).length, vehicles: (state.vehicles || []).map(v => v.id || v.type).sort().join() });
};
(async () => {
  const a = await boot({ root: OLD, port: +PORT, w: 160, h: 100, init: calm });
  await a.page.evaluate(() => __warp(14));
  await a.page.waitForFunction(() => __free(), null, { timeout: 240000 });
  const saved = await a.page.evaluate(async J => {
    window.doWhenFree = () => true; state.health = state.fullness = state.hydration = 100;
    for (const n of J === 'bar' ? ['Cedar boards'] : ['A sturdy shovel', 'A watering can', 'A packet of tree seeds']) state.belongings.push({ name: n, at: Date.now() });
    syncStoreCopies(); invalidateStoreCache();
    for (let x = 0; x < 60 && !window.__spot; x += 4) for (let z = -60; z < -26 && !window.__spot; z += 4) if (!inTown(x, z) && !offLimits(x, z, 3) && !worldObstacles.some(o => obstacleProbe(o, x, z).d < 2.5)) window.__spot = { x, z };
    __warp(3); __run(J).catch(e => { window.__err = e.stack; });
    const t0 = performance.now();
    while (performance.now() - t0 < 600000) {
      await new Promise(r => requestAnimationFrame(r));
      if (carriedObject && !keloHand.up && !indoorTrip.active && (J === 'bar' || !state.isWalking)) { savePersistentBrainStateNow(); return { held: carriedObject.userData.itemName, title: state.moodTitle, at: { ...state.botPos }, spot: window.__spot, facts: __facts(), ls: { ...localStorage } }; }
    }
    return { never: state.moodTitle, err: window.__err };
  }, JOB);
  const { ls, ...said } = saved; console.log('OLD', JSON.stringify(said).slice(0, 700), 'errors', a.errors.length, a.errors[0] || ''); await a.close();
  if (!ls) process.exit(1);
  const b = await boot({ root: NEW, port: +PORT, w: 160, h: 100, localStorageInit: ls, init: calm });
  const f = await b.page.evaluate(() => ({ ...__facts(), held: carriedObject && carriedObject.userData.itemName, out: storeCopiesOut().map(c => c.name) }));
  const gone = said.facts.things.filter(n => !f.things.includes(n)), same = ['money', 'projects', 'edits', 'vehicles'].filter(k => String(f[k]) !== String(said.facts[k]));
  console.log('NEW loaded: missing things', JSON.stringify(gone), '| changed', JSON.stringify(same.map(k => [k, said.facts[k], f[k]])), '| held', f.held, '| out', JSON.stringify(f.out), 'errors', b.errors.length);
  await b.page.evaluate(() => __warp(14));
  await b.page.waitForFunction(() => __free(), null, { timeout: 240000 });
  const r = await b.page.evaluate(async ({ J, spot }) => {
    window.doWhenFree = () => true; state.health = state.fullness = state.hydration = 100; window.__spot = spot; __warp(3);
    let res; try { res = await __run(J); await keloHandoffSettled(); state.isPracticing = state.isBusy = false; for (let i = 0; i < 6 && (jobLaid.length || storeCopiesOut().length || carriedObject); i++) await putAwayItems(); } catch (e) { res = 'ERR ' + e.stack; }
    return { res, held: carriedObject && carriedObject.userData.itemName, out: storeCopiesOut().map(c => c.name), things: state.belongings.map(b => b.name).sort() };
  }, { J: JOB, spot: said.spot || null });
  console.log('NEXT JOB', JSON.stringify(r).slice(0, 600), 'errors', b.errors.length, b.errors[0] || ''); await b.close();
  process.exit(b.errors.length || gone.length ? 1 : 0);
})().catch(e => { console.log(JOB, e.stack); process.exit(1); });
