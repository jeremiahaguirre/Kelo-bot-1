// What a frame costs in the garage hall on two builds, taking turns (one stands still while the other is measured), so the
// computer's own ups and downs hit both alike: JS ms of a frame (median and 95 %) and draws, from four places in the hall.
//   node scripts/perf-hall-ab.cjs <siteDir A> <siteDir B> [high|balanced|fast] [rounds] [vehicle]      (GL draws counted, not drawn)
// HOUR=22: by night. With a vehicle ('A dump truck') it stands in bay 2, the plain bay, in both, and two of the four places are right beside it.
const path = require('path'), { serve, boot } = require('./perf-lib.cjs');
const [A, B, LEVEL = 'high', ROUNDS = '6', TRUCK = ''] = process.argv.slice(2);
const SEATS = TRUCK ? [[-8, 11, Math.PI * 0.76], [12, 9, -Math.PI * 0.75], [-4, 11, Math.PI], [1.5, 6, Math.PI * 1.3]] : [[-8, 11, Math.PI * 0.76], [12, 9, -Math.PI * 0.75], [-10, 2, -Math.PI / 2], [0, -9, 0]];   // (hall-local x, z, yaw)
(async () => {
  const P = await Promise.all([A, B].map(async s => { const srv = await serve(path.resolve(s)); return { srv, ...(await boot(srv, { level: LEVEL, nodraw: true, seed: 7, settle: 1500 })) }; }));
  const there = await Promise.all(P.map(p => p.page.evaluate(async ([truck, HOUR]) => {
    decideNextAction = async () => {}; agendaTick = goalsTick = runAutonomousLifeTick = runFamiliarRoutineTick = agendaLifeTick = () => false; noticeNewPlaces = async () => false; tryActivity = async () => false;
    const cal = ensureCalendar(); cal.epoch -= ((HOUR - worldNow().hour + 24) % 24) / 24 * WORLD_DAY_MS; applyTimeOfDay();
    window.__draws = 0; window.__draw = () => { __draws++; }; window.__still = false; window.__row = null;
    const an = animateDiorama; animateDiorama = function (...a) { if (__still) { requestAnimationFrame(animateDiorama); return; } const d = __draws, s = performance.now(); try { return an.apply(this, a); } finally { if (__row) __row.push([performance.now() - s, __draws - d]); } };
    if (truck) { state.belongings.push({ name: truck, category: 'vehicle' }); const v = registerVehicle(truck); Object.assign(v, { x: GARAGE_HALL.x + GARAGE_HALL_BAYS[1].x, z: GARAGE_HALL.z + 1.2, rotY: Math.PI / 2, hallStay: { x: 104, z: -80, rotY: Math.PI / 2 } }); renderVehicles3D(); }
    shopVisitStart('hall'); await new Promise(r => setTimeout(r, 16000));   // (what stands still is joined after a while)
    return truck ? state.vehicles.filter(v => v.name === truck).map(v => [v.name, +v.x.toFixed(1), +v.z.toFixed(1), Boolean(vehicleMeshes[v.id] && vehicleMeshes[v.id].visible)]) : null;
  }, [TRUCK, +(process.env.HOUR || 12)])));
  if (TRUCK) console.log('stands there', JSON.stringify(there));
  const out = P.map(() => SEATS.map(() => [])), still = (p, on) => p.page.evaluate(v => { __still = v; }, on);
  for (let i = 0; i < +ROUNDS; i++) for (const k of i % 2 ? [1, 0] : [0, 1]) {
    await still(P[1 - k], true); await still(P[k], false);
    for (const [n, s] of SEATS.entries()) out[k][n].push(...await P[k].page.evaluate(async ([x, z, yaw]) => {
      Object.assign(shopVisit, { x: GARAGE_HALL.x + x, z: GARAGE_HALL.z + z, yaw, pitch: 0.12, trans: null }); await new Promise(r => setTimeout(r, 350));
      __row = []; while (__row.length < 30) await new Promise(r => setTimeout(r, 20)); const r = __row; __row = null; return r;
    }, s));
  }
  const q = (v, f) => { v = v.slice().sort((a, b) => a - b); return +v[Math.floor((v.length - 1) * f)].toFixed(2); };
  SEATS.forEach((s, n) => console.log(LEVEL, 'seat', n, ...out.map((o, k) => `| ${'AB'[k]} ms ${q(o[n].map(x => x[0]), 0.5)} p95 ${q(o[n].map(x => x[0]), 0.95)} draws ${q(o[n].map(x => x[1]), 0.5)}`)));
  console.log(LEVEL, 'all', ...out.map((o, k) => `| ${'AB'[k]} ms ${q(o.flat().map(x => x[0]), 0.5)} p95 ${q(o.flat().map(x => x[0]), 0.95)} frames ${o.flat().length}`), '| page errors', P.map(p => p.errors.length).join(' '));
  for (const p of P) { await p.browser.close(); p.srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
