// Where two builds' frames differ, function by function (V8's own profile, self time per frame): node prof-build.cjs <site A> <site B> <level> <rounds> <place>
const path = require('path'), { serve, boot } = require('../../../scripts/perf-lib.cjs'), [A, B, LEVEL = 'high', ROUNDS = '16', ONLY = ''] = process.argv.slice(2);   // (ONLY: places, joined by a comma)
const P = { lotNoon: [[-9, 6.5, -11], [-40, 7.5, 60], [-14, 0]], street: [[-30, 6, 48], [-8, 4, 18], [-14.5, 34]], stage: [[-20, 3, 62], [-46, 7, 90], [-20, 64]], casting: [[-60, 3.5, 42], [-80, 7, 18], [-60, 34]] };
const open = async site => {
  const srv = await serve(path.resolve(site)), p = await boot(srv, { level: LEVEL, nodraw: true, seed: 7, settle: 500, width: 960, height: 540 });
  await p.page.evaluate(async P => {
    const wait = ms => new Promise(q => setTimeout(q, ms)), until = async (f, s) => { for (let k = 0; k < s * 20 && !f(); k++) await wait(50); };
    decideNextAction = async () => {}; runAutonomousLifeTick = () => {}; const cal = ensureCalendar(); cal.epoch -= ((12 - worldNow().hour + 24) % 24) / 24 * WORLD_DAY_MS;
    await ensureLaLoaded(); laSetUnlocked(true, 'test'); laLife = async () => {}; for (let k = 0; k < 400 && !laTripTeleport(); k++) await wait(200); await until(() => laWorld && laTrip.phase === 'la', 60); await until(() => laWorld.crowd.ready, 20); await laStreetRooms(laWorld);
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
  const ps = await Promise.all([open(A), open(B)]), k = ONLY || 'casting', sum = [new Map(), new Map()], frames = [0, 0], cd = [];
  for (const p of ps) { const c = await p.page.context().newCDPSession(p.page); await c.send('Profiler.enable'); await c.send('Profiler.setSamplingInterval', { interval: 400 }); cd.push(c); }
  for (let w = 0; w < 8; w++) await Promise.all(ps.map(p => p.page.evaluate(k => __block(k), k)));
  for (let r = 0; r < +ROUNDS; r++) for (const i of r % 2 ? [1, 0] : [0, 1]) {
    await cd[i].send('Profiler.start'); for (let q = 0; q < 3; q++) { await ps[i].page.evaluate(k => __block(k), k); frames[i] += 28; } const { profile: P } = await cd[i].send('Profiler.stop');
    const by = new Map(P.nodes.map(n => [n.id, n])); P.samples.forEach((id, j) => { const n = by.get(id), f = n.callFrame, key = (f.functionName || '(anonymous ' + f.lineNumber % 1000 + ')') ; if (/^\((idle|program|root)\)$/.test(key)) return; sum[i].set(key, (sum[i].get(key) || 0) + P.timeDeltas[j] / 1000); });
  }
  const at = (i, f) => (sum[i].get(f) || 0) / frames[i], L = [...new Set([...sum[0].keys(), ...sum[1].keys()])].map(f => [f, at(0, f), at(1, f)]), tot = i => L.reduce((s, q) => s + q[1 + i], 0);
  console.log(LEVEL, k, 'JS ms a frame', tot(0).toFixed(2), '->', tot(1).toFixed(2)); L.sort((x, y) => Math.abs(y[2] - y[1]) - Math.abs(x[2] - x[1])).slice(0, 28).forEach(q => console.log(q[1].toFixed(3).padStart(8), '->', q[2].toFixed(3).padStart(7), (q[2] - q[1] >= 0 ? '+' : '') + (q[2] - q[1]).toFixed(3), q[0])); process.exit(0);
})().catch(e => { console.log('ERR', String(e).slice(0, 500)); process.exit(1); });
