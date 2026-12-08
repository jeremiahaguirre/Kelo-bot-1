// Live LA visit from home (KELO_ROOT = main): the train in, the footbridge arrival, a Hollywood Blvd walk, a Kuber ride,
// the train home. Every frame: Kelo's position; a move over 2 units in one frame while he walks (not riding the train
// or the Kuber, not the tunnel switch) is a teleport. Wallet ledger rows added during the visit; page errors.
const { open } = require('../lib');
const fs = require('fs');
(async () => {
  const t0 = Date.now(), log = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(0) + 's', ...a);
  const G = await open({ port: 8955 }); const { page, errors, shot } = G;
  await page.evaluate(() => (typeof ensureLaLoaded === 'function' ? ensureLaLoaded() : null));
  await page.evaluate(() => {
    laSetUnlocked(true, 'test'); walletEarn(400, 'farm', 'visit test money'); laLife = async () => {};
    window.__rows0 = state.wallet.ledger.length;
    // the arrival over the footbridge: its coin flip is the first random number after the doors close on arrival
    const od = laDoors;
    laDoors = async function (side, open) { const r = await od.apply(this, arguments); if (!open && laTripPhase() === 'arriving-la') { const mr = Math.random; Math.random = () => { Math.random = mr; return 0.1; }; } return r; };
    // the frame sampler
    const S = window.__S = { jumps: [], maxStep: 0, frames: 0, phases: {}, prev: null, bridge: null };
    const tick = () => {
      const p = new THREE.Vector3(); keloGroup.getWorldPosition(p);
      const ph = laTripPhase(), riding = /riding|tunnel|boarding/.test(ph) || laLifeNow.kuberRiding || Boolean(laTrip.kuber && laTrip.kuber.userData && laTrip.kuber.userData.riding);
      if (S.prev) {
        const d = Math.hypot(p.x - S.prev.x, p.z - S.prev.z);
        S.frames++; S.phases[ph] = (S.phases[ph] || 0) + 1;
        if (!riding && d > S.maxStep && d < 500) S.maxStep = d;
        if (d > 2 && !riding) S.jumps.push({ d: +d.toFixed(2), ph, from: [Math.round(S.prev.x), Math.round(S.prev.z)], to: [Math.round(p.x), Math.round(p.z)], inLA: p.x > 6000, kuber: laLifeNow.kuberRiding });
      }
      if (laTrip.overBridge !== undefined && S.bridge === null && ph === 'la') S.bridge = laTrip.overBridge;
      S.prev = { x: p.x, z: p.z };
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  const wait = async (want, maxS) => { let last = ''; for (let i = 0; i < maxS; i++) { const ph = await page.evaluate(() => laTripPhase()); if (ph !== last) { log('phase', ph); last = ph; } if (ph === want) return true; await page.waitForTimeout(1000); } return false; };
  await page.evaluate(() => { window.__trip = laTripStart('visit test'); });
  log('in LA', await wait('la', 1200));
  log('over the footbridge', await page.evaluate(() => laTrip.overBridge));
  await shot('pm-arrived');
  log('hollywood walk', JSON.stringify(await page.evaluate(async () => { const a = await laGoTo('sunsetThreads', laWorld, { walkOnly: true }); const b = await laGoTo('starLane', laWorld, { walkOnly: true }); return { a, b }; })));
  await shot('pm-hollywood');
  log('kuber ride', JSON.stringify(await page.evaluate(async () => { const t = performance.now(); const r = await laGoTo('bank', laWorld, { kuber: true }); return { r, s: Math.round((performance.now() - t) / 1000), fares: laState().fares }; })));
  await page.evaluate(() => { window.__ret = laTripReturn(); });
  log('home', await wait('home', 1200));
  await page.waitForTimeout(3000);
  await shot('pm-home');
  const r = await page.evaluate(() => { const S = window.__S; return { frames: S.frames, maxWalkStep: +S.maxStep.toFixed(2), jumps: S.jumps.slice(0, 20), nJumps: S.jumps.length, phases: S.phases, newRows: state.wallet.ledger.slice(window.__rows0), balance: state.wallet.balance, fares: laState().fares, laWorld: Boolean(laWorld), camLayers: camera.layers.mask }; });
  fs.writeFileSync(__dirname + '/visit.json', JSON.stringify(r, null, 1));
  log('result', JSON.stringify(r));
  log('errors', errors.length, errors.slice(0, 5));
  await G.close();
})().catch(e => { console.error(e); process.exit(1); });
