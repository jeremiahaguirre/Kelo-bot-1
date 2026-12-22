// What a frame costs at the wood bench and the steel bench on two builds, in turns (one stands still while the other is measured):
//   node scripts/perf-bench-ab.cjs <siteDir A> <siteDir B> [high|balanced|fast] [rounds]      (GL draws counted, not drawn; about 80 s)
const path = require('path'), { serve, boot, holdArea } = require('./perf-lib.cjs');
const [A, B, LEVEL = 'high', ROUNDS = '6'] = process.argv.slice(2);
(async () => {
  const P = await Promise.all([A, B].map(async s => { const srv = await serve(path.resolve(s)); return { srv, ...(await boot(srv, { level: LEVEL, nodraw: true, seed: 7, settle: 1500 })) }; }));
  await Promise.all(P.map(async p => { await holdArea(p.page, 'workshop'); await p.page.evaluate(async () => {
    decideNextAction = async () => {}; agendaTick = goalsTick = runAutonomousLifeTick = runFamiliarRoutineTick = agendaLifeTick = () => false; noticeNewPlaces = async () => false; tryActivity = async () => false;
    const cal = ensureCalendar(); cal.epoch -= ((12 - worldNow().hour + 24) % 24) / 24 * WORLD_DAY_MS; applyTimeOfDay(); __hold = { x: WORK_BENCH.x + 1.5, z: WORK_BENCH.z - 1.2, dist: 5, pitch: 0.3, yaw: 0.3 };
    window.__draws = 0; window.__draw = () => { __draws++; }; window.__still = false; window.__row = null; const an = animateDiorama;
    animateDiorama = function (...a) { if (__still) { requestAnimationFrame(animateDiorama); return; } const d = __draws, s = performance.now(); try { return an.apply(this, a); } finally { if (__row) __row.push([performance.now() - s, __draws - d]); } };
    await new Promise(r => setTimeout(r, 16000)); }); }));
  const out = [[], []], still = (p, on) => p.page.evaluate(v => { __still = v; }, on);
  for (let i = 0; i < +ROUNDS; i++) for (const k of i % 2 ? [1, 0] : [0, 1]) { await still(P[1 - k], true); await still(P[k], false); out[k].push(...await P[k].page.evaluate(async () => { await new Promise(r => setTimeout(r, 500)); __row = []; while (__row.length < 60) await new Promise(r => setTimeout(r, 20)); const r = __row; __row = null; return r; })); }
  const q = (v, f) => { v = v.slice().sort((a, b) => a - b); return +v[Math.floor((v.length - 1) * f)].toFixed(2); };
  console.log(LEVEL, ...out.map((o, k) => `| ${'AB'[k]} ms ${q(o.map(x => x[0]), 0.5)} p95 ${q(o.map(x => x[0]), 0.95)} draws ${q(o.map(x => x[1]), 0.5)}`), '| page errors', P.map(p => p.errors.length).join(' '));
  for (const p of P) { await p.browser.close(); p.srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
