const fs = require('fs'), path = require('path');
module.exports = async (page) => {
  await page.setViewportSize({ width: 560, height: 350 });
  await page.evaluate(async () => {
    await ensureLaLoaded(); laSetUnlocked(true, 'test');
    laSceneEnter();
    window._wallet = typeof walletEarn === 'function' ? walletEarn(100, 'test funds', 'test') : null;
    window._P = { coaster: { maxV: 0, maxA: 0, maxB: 0, stops: [], prevV: 0, holdV: [] }, carousel: { maxW: 0, maxAl: 0, prevW: 0 }, wheel: { maxRim: 0, prevA: null }, kelo: { maxStep: 0, prev: null }, ev: [] };
    const wait = () => new Promise(r => { const f = () => laWorld && laWorld.coaster && laWorld.carousel && laWorld.wheel ? r() : setTimeout(f, 200); f(); });
    await wait();
    laWorld.ticks.push((t, dt) => {
      const P = window._P, C = laWorld.coaster, cr = laWorld.carousel, wh = laWorld.wheel;
      dt = Math.min(dt, 0.25); if (dt <= 0) return;
      const a = (C.v - P.coaster.prevV) / dt / 1.6; P.coaster.maxV = Math.max(P.coaster.maxV, C.v / 1.6); P.coaster.maxA = Math.max(P.coaster.maxA, a); P.coaster.maxB = Math.max(P.coaster.maxB, -a);
      if (C.hold && P.coaster.prevV > 0) P.coaster.stops.push({ vBefore: +(P.coaster.prevV / 1.6).toFixed(3) });
      P.coaster.prevV = C.v;
      const al = ((cr.w || 0) - P.carousel.prevW) / dt; P.carousel.maxW = Math.max(P.carousel.maxW, cr.w || 0); P.carousel.maxAl = Math.max(P.carousel.maxAl, Math.abs(al)); P.carousel.prevW = cr.w || 0;
      // him on the ride, in world space: how far from the seat he should be in (the turned pier)
      P.att = P.att || { coaster: 0, carousel: 0, wheel: 0, n: { coaster: 0, carousel: 0, wheel: 0 } };
      const v3 = window._v3 = window._v3 || new THREE.Vector3(), hp = indoorTrip.pos;
      const att = (k, o, dy) => { o.getWorldPosition(v3); const d = Math.hypot(hp.x - v3.x, hp.z - v3.z); P.att[k] = Math.max(P.att[k], d); P.att.n[k]++; };
      if (C.rider && C.boardK === 1) att('coaster', C.cars[0]);
      if (cr.rider !== null && cr.mountK === 1) att('carousel', cr.horses[cr.rider]);
      if (wh.rider) att('wheel', wh.gondolas[wh.rider.i]);
      if (P.wheel.prevA !== null) P.wheel.maxRim = Math.max(P.wheel.maxRim, Math.abs(wh.angle - P.wheel.prevA) * wh.R / dt / 1.6); P.wheel.prevA = wh.angle;
    });
    const acts = ['coast:coaster', 'coast:carousel', 'coast:wheel'];
    LA_ACTIVITIES.push({ key: 'test:pier', weight: () => 0, run: async W => { for (const k of acts) { const a = LA_ACTIVITIES.find(x => x.key === k); window._P.ev.push([k, 'start', performance.now()]); await a.run(W); window._P.ev.push([k, 'end', performance.now()]); } window._P.ev.push(['done']); } });
    window._laWantActivity = 'test:pier';
    laTripTeleport();
  });
  for (let i = 0; i < 120; i++) {
    await page.waitForTimeout(10000);
    const s = await page.evaluate(() => ({ ev: window._P.ev.map(e => e.slice(0, 2).join(':')), t: state.moodTitle }));
    console.log(i, s.t, JSON.stringify(s.ev));
    if (s.ev.includes('done')) break;
  }
  const out = await page.evaluate(() => { const P = window._P; return { att: P.att, coaster: { maxV: P.coaster.maxV, maxA: P.coaster.maxA, maxB: P.coaster.maxB, stops: P.coaster.stops }, carousel: { maxW: P.carousel.maxW, maxAlpha: P.carousel.maxAl, rimR_m: 5.4 / 1.6 }, wheel: { maxRim: P.wheel.maxRim }, ev: P.ev, diary: (state.diaryEntries || []).slice(0, 3).map(d => d.mood) }; });
  fs.writeFileSync(path.join(process.env.OUT, 'pier.json'), JSON.stringify(out, null, 1));
  console.log(JSON.stringify(out));
};
