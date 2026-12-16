const { open } = require('./lib.cjs');
(async () => {
  const { page, errors, close } = await open({ root: process.env.KELO_ROOT, port: 8971, w: 480, h: 270 });
  await page.waitForTimeout(15000);
  await page.evaluate(() => { decideNextAction = async () => {}; if (typeof runFreeQueue === 'function') runFreeQueue = () => {}; });
  for (let i = 0; i < 200; i++) { const b = await page.evaluate(() => state.isBusy || state.isWalking || (indoorTrip && indoorTrip.active)); if (!b) break; await page.waitForTimeout(1000); }
  const r = await page.evaluate(async () => {
window.__ik = []; window.__ikOn = false; { const f = keloApplyIK; let lp = null; keloApplyIK = function (t, dt) { const P = keloGroup.position; const y0 = P.y; const r = f.apply(this, arguments);   if (window.__ikOn && state.isWalking) { const K = keloIK, a = keloAnim; const step = lp ? Math.hypot(P.x - lp.x, P.z - lp.z) : 0;     __ik.push([+(y0 - P.y).toFixed(3), +(a.speed || 0).toFixed(2), +step.toFixed(3), +dt.toFixed(3), K.L.planted ? +Math.hypot(K.L.lx - P.x, K.L.lz - P.z).toFixed(2) : -1, K.R.planted ? +Math.hypot(K.R.lx - P.x, K.R.lz - P.z).toFixed(2) : -1, a.ikPhase ? 1 : 0, +(a.stepAct || 0).toFixed(2), +(K.stats.jumps || 0)]); }   lp = { x: P.x, z: P.z }; return r; }; } 
    const st = { n: 0, sum: 0, min: 0, frames: 0, dts: [] }; let last = performance.now();
    const f = keloApplyIK; keloApplyIK = function (t, dt, ctx) { const y0 = keloGroup.position.y; const r = f.apply(this, arguments); if (state.isWalking) { const d = keloGroup.position.y - y0; st.n++; st.sum += d; st.min = Math.min(st.min, d); st.dts.push(+dt.toFixed(3)); } return r; };
    __ikOn = true; state.targetPos = { x: state.botPos.x + 12, z: state.botPos.z + 2 };
    await new Promise(r => setTimeout(r, 25000));
    keloApplyIK = f;
    return { ik: __ik.filter((x, i) => i % 3 === 0).slice(0, 14), n: st.n, avg: st.n ? st.sum / st.n : 0, min: st.min, dt: st.dts.slice(0, 12), maxDrop: KELO_IK.maxDrop };
  });
  console.log(JSON.stringify(r)); console.log('page errors', errors.length); await close();
})().catch(e => { console.log('FATAL', e.stack); process.exit(1); });
