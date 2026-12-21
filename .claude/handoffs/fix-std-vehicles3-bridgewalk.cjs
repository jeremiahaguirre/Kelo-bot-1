// Walk Kelo from town to the north yard and back with the LA expansion (rail bridge) on; log where he stops.
// FROM=x,z TO=x,z PORT=
const { boot } = require('./fix-std-vehicles3-boot.cjs');
(async () => {
  const pr = s => s.split(',').map(Number);
  const FROM = pr(process.env.FROM || '12,-14'), TO = pr(process.env.TO || '60,-128');
  const B = await boot({ port: +(process.env.PORT || 8961), seed: 7 });
  const P = B.page;
  const r = await P.evaluate(async ([FROM, TO]) => {
    for (let i = 0; i < 300 && !keloIsFree(); i++) await new Promise(r => setTimeout(r, 100));
    state.isBusy = true; freeWillPaused = true;
    state.unlockedFeatures = state.unlockedFeatures || {}; state.unlockedFeatures.laExpansion = true;
    for (let i = 0; i < 100 && !railBridgeGroup; i++) { try { railSync(); } catch (e) {} await new Promise(r => setTimeout(r, 200)); }
    const out = { bridge: !!railBridgeGroup, legs: [] };
    let maxStep = 0, lp = null; const stepIv = setInterval(() => { const p = state.botPos; if (lp) maxStep = Math.max(maxStep, Math.hypot(p.x - lp.x, p.z - lp.z)); lp = { x: p.x, z: p.z }; }, 16);
    const leg = async (to) => {
      const trail = []; let last = null, stillSince = performance.now();
      const t0 = performance.now();
      state.targetPos = { x: to[0], z: to[1] };
      const iv = setInterval(() => { const p = state.botPos; trail.push([Math.round(p.x * 10) / 10, Math.round(p.z * 10) / 10]); }, 1000);
      for (let k = 0; k < 5 && Math.hypot(state.botPos.x - to[0], state.botPos.z - to[1]) > 1.5; k++) { state.targetPos = { x: to[0], z: to[1] }; await waitForArrival(120000); }
      maxStep = Math.max(maxStep, 0);
      clearInterval(iv);
      const p = state.botPos;
      return { to, at: [+p.x.toFixed(1), +p.z.toFixed(1)], y: +state.botPos.y?.toFixed?.(2), heading: +(state.botRot ?? 0).toFixed?.(2), dist: +Math.hypot(p.x - to[0], p.z - to[1]).toFixed(1), s: Math.round((performance.now() - t0) / 1000), y: +(state.botY ?? 0), path: (currentPath || []).slice(0, 12).map(q => [Math.round(q.x), Math.round(q.z)]), partial: currentPathPartial, trail: trail.filter((_, i) => i % 3 === 0) };
    };
    // (from where he stands: walk to FROM first)
    out.legs.push(await leg(FROM));
    out.legs.push(await leg(TO));
    out.legs.push(await leg(FROM));
    clearInterval(stepIv); out.maxStep16ms = +maxStep.toFixed(2);
    return out;
  }, [FROM, TO]);
  console.log(JSON.stringify(r)); console.log('errors', B.errors.length, B.errors.slice(0, 3));
  await B.close();
})();
