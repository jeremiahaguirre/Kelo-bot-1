// Live: winter, no snow gear, a job walk (isPracticing, as the fuel/workshop jobs set) through deep snow to a spot
// ~90 u away, walked the way the jobs walk (targetPos + waitForArrival, 3 tries of 90 s). Must arrive.
const { boot } = require('./fix-std-vehicles3-boot.cjs');
(async () => {
  const g = await boot({ root: process.env.ROOT, port: +process.env.PORT || 8983, seed: 7 });
  const P = g.page; P.setDefaultTimeout(0);
  await P.evaluate(() => { window.alert = () => {}; decideNextAction = async () => {}; scheduleReturnHome = () => {}; doWhenFree = () => false; runFreeQueue = () => {}; freeQueue.length = 0; renderer.render = function () { scene.updateMatrixWorld(); };
    const wn = worldNow; worldNow = (...a) => Object.assign({}, wn(...a), { season: 'Winter' }); });
  const r = await P.evaluate(async () => {
    const R = n => Math.round(n * 100) / 100;
    for (let i = 0; i < 1800 && !keloIsFree(); i++) await new Promise(r => setTimeout(r, 100));
    state.knowsSnow = true; askForSnowGear = () => {};
    lastStuckAt = Date.now() + 600000; for (let i = 0; i < 1800 && (indoorTrip.active || Math.hypot(state.botPos.x - 30, state.botPos.z + 20) > 2 || !keloIsFree() || state.isBusy); i++) { if (!indoorTrip.active) state.targetPos = { x: 30, z: -20 }; await new Promise(r => setTimeout(r, 100)); } window.__pre = [R(state.botPos.x), R(state.botPos.z), indoorTrip.active, state.isBusy];
    const start = { x: state.botPos.x, z: state.botPos.z };
    const goal = { x: Number(window.GX || -20), z: Number(window.GZ || -70) };
    let stuck = 0; const gs = getStuckInSnow; window.__sk = []; getStuckInSnow = async () => { stuck++; const b = { busy: state.isBusy, tgd: typeof tripGoToDepth !== "undefined" ? tripGoToDepth : null, ind: typeof indoorTrip !== "undefined" && indoorTrip.active, t0: [R(state.targetPos.x), R(state.targetPos.z)], at: [R(state.botPos.x), R(state.botPos.z)] }; const p = gs(); b.t1 = [R(state.targetPos.x), R(state.targetPos.z)]; window.__sk.push(b); return p; };
    const t0 = performance.now(), trk = [];
    const iv = setInterval(() => trk.push([R((performance.now() - t0) / 1000), R(state.botPos.x), R(state.botPos.z), R(state.targetPos.x), R(state.targetPos.z)]), 10000);
    lastStuckAt = 0; state.isPracticing = true; state.moodTitle = 'Walking to the job';
    const at = () => Math.hypot(state.botPos.x - goal.x, state.botPos.z - goal.z) <= 1.5;
    let tries = 0;
    for (; tries < 3 && !at(); tries++) { state.targetPos = { ...goal }; await waitForArrival(90000); }
    state.isPracticing = false; clearInterval(iv);
    return { snowAtStart: inSnow(start), snowAtGoal: inSnow(goal), start: [R(start.x), R(start.z)], goal: [goal.x, goal.z], arrived: at(), tries, stuckEvents: stuck, s: R((performance.now() - t0) / 1000), end: [R(state.botPos.x), R(state.botPos.z)], mood: state.moodTitle, sk: window.__sk, pre: window.__pre, trk };
  });
  console.log('RUN', JSON.stringify(r));
  console.log('page errors', g.errors.length, g.errors.slice(0, 2)); await g.close();
})().catch(e => { console.log('FATAL', e.message); process.exit(1); });
