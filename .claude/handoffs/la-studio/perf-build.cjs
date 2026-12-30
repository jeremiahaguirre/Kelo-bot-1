// Two builds against each other at the studio, all models in: node perf-build.cjs <site A> <site B> <level> <rounds> <places>. Both pages are open, only one runs at a time (the other's
// frames are held), blocks of 28 frames in turns, one place after the other, the order turned round every round. JS ms of a frame, draw calls and triangles handed over; GL counted, not drawn
const path = require('path'), { serve, boot } = require('../../../scripts/perf-lib.cjs'), [A, B, LEVEL = 'high', ROUNDS = '16', ONLY = ''] = process.argv.slice(2);   // (ONLY: places, joined by a comma)
const P = { lotNoon: [[-9, 6.5, -11], [-40, 7.5, 60], [-14, 0]], street: [[-30, 6, 48], [-8, 4, 18], [-14.5, 34]], stage: [[-20, 3, 62], [-46, 7, 90], [-20, 64]], casting: [[-60, 3.5, 42], [-80, 7, 18], [-60, 34]] };
const open = async site => {
  const srv = await serve(path.resolve(site)), p = await boot(srv, { level: LEVEL, nodraw: true, seed: 7, settle: 500, width: 960, height: 540 });
  await p.page.evaluate(async P => {
    const wait = ms => new Promise(q => setTimeout(q, ms)), until = async (f, s) => { for (let k = 0; k < s * 20 && !f(); k++) await wait(50); };
    decideNextAction = async () => {}; runAutonomousLifeTick = () => {}; const cal = ensureCalendar(); cal.epoch -= ((12 - worldNow().hour + 24) % 24) / 24 * WORLD_DAY_MS;
    await ensureLaLoaded(); laSetUnlocked(true, 'test'); laLife = async () => {}; for (let k = 0; k < 400 && !laTripTeleport(); k++) await wait(200); await until(() => laWorld && laTrip.phase === 'la', 240); await until(() => laWorld.crowd.ready, 20); await laStreetRooms(laWorld);
    let last = -1, busy = 0, row = null, calls = 0, tris = 0, held = false; const kept = [], raf = window.requestAnimationFrame.bind(window);
    window.__draw = n => { calls++; tris += n || 0; };
    const run = (f, t) => { const a = performance.now(); if (t !== last) { if (row) { row.push(busy); row.calls += calls; row.tris += tris; } last = t; busy = 0; calls = 0; tris = 0; } f(t); busy += performance.now() - a; };
    window.requestAnimationFrame = f => (held ? kept.push(f) : raf(t => (held ? kept.push(f) : run(f, t))));
    window.__block = async k => {
      held = false; kept.splice(0).forEach(f => window.requestAnimationFrame(f)); const [a, b, h] = P[k], V = q => new THREE.Vector3(q[0] + LA_ORIGIN.x, q[1], q[2] + LA_ORIGIN.z);
      Object.assign(indoorTrip.pos, { x: h[0] + LA_ORIGIN.x, z: h[1] + LA_ORIGIN.z }); laTrip.shot = { pos: V(a), look: V(b), fov: 50 }; row = null; await wait(120); const mine = row = []; mine.calls = mine.tris = 0; for (let i = 0; i < 400 && mine.length < 28; i++) await wait(15); row = null; held = true;
      return { m: mine.slice().sort((x, y) => x - y).slice(4, 20).reduce((x, y) => x + y, 0) / 16, calls: Math.round(mine.calls / mine.length), tris: mine.tris / mine.length };
    };
    held = true;
  }, P);
  return p;
};
(async () => {
  const t0 = Date.now(), say = q => console.error(((Date.now() - t0) / 1000).toFixed(0) + ' s', q); const [a, b] = await Promise.all([open(A), open(B)]), R = {}; for (const k in P) R[k] = []; say('open');
  for (const k in P) { if (ONLY && !ONLY.split(',').includes(k)) { delete R[k]; continue; } for (let w = 0; w < 6; w++) await Promise.all([a, b].map(p => p.page.evaluate(k => __block(k), k)));   // (what comes and goes with a new place is over)
    for (let i = 0; i < +ROUNDS; i++) { const q = {}; for (const s of i % 2 ? ['b', 'a'] : ['a', 'b']) q[s] = await (s === 'a' ? a : b).page.evaluate(k => __block(k), k); R[k].push(q); } } say('measured');
  const med = l => l.slice().sort((x, y) => x - y)[l.length >> 1];
  for (const k in R) { const L = R[k], d = i => med(L.filter((_, n) => i === undefined || n % 2 === i).map(q => q.b.m - q.a.m)), m = med(L.map(q => q.a.m)), pc = v => (v >= 0 ? '+' : '') + (v / m * 100).toFixed(1) + ' %'; console.log(LEVEL, k.padEnd(8), 'A', m.toFixed(2), 'ms, B', pc(d()), '(A first', pc(d(0)) + ', B first', pc(d(1)) + ') draws', med(L.map(q => q.a.calls)), '->', med(L.map(q => q.b.calls)), 'tris k', (med(L.map(q => q.a.tris)) / 1000).toFixed(0), '->', (med(L.map(q => q.b.tris)) / 1000).toFixed(0)); }
  console.log('errors', a.errors.length, b.errors.length, b.errors[0] || ''); process.exit(0);
})().catch(e => { console.log('ERR', String(e).slice(0, 500)); process.exit(1); });
