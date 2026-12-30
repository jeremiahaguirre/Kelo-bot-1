// What the hall, the crew's work and the monitors cost in the take, in one page: blocks of 24 frames in turns, the same moment held. Two builds against each
// other differ by 16 % on this machine even when they are the same build (perf.cjs), so this is the one to read. JS ms of a frame, GL draws counted, not drawn
//   node perf-in.cjs <site> <level> <seconds> [role]
const path = require('path'), { serve, boot } = require('../../../scripts/perf-lib.cjs');
const [SITE, LEVEL = 'high', SEC = '30', ROLE = 'cereal'] = process.argv.slice(2);
(async () => {
  const srv = await serve(path.resolve(SITE)), p = await boot(srv, { level: LEVEL, nodraw: true, seed: 7, settle: 500, width: 960, height: 540 });
  const r = await p.page.evaluate(async ([ROLE, SEC]) => {
    const wait = ms => new Promise(q => setTimeout(q, ms)), until = async (f, s) => { for (let k = 0; k < s * 20 && !f(); k++) await wait(50); };
    decideNextAction = async () => {}; runAutonomousLifeTick = () => {}; const cal = ensureCalendar(); cal.epoch -= ((12 - worldNow().hour + 24) % 24) / 24 * WORLD_DAY_MS;
    await ensureLaLoaded(); laSetUnlocked(true, 'test'); laLife = async () => {}; for (let k = 0; k < 400 && !laTripTeleport(); k++) await wait(200); await until(() => laWorld && laTrip.phase === 'la', 60);
    const n = laWorld.places.stage2.node || laWorld.places.stage2.door; Object.assign(indoorTrip.pos, { x: n.x + LA_ORIGIN.x, z: n.z + LA_ORIGIN.z }); await until(() => laWorld.crowd.ready, 20); await wait(1500);
    laPrepareTake = async () => true; const st = laWorld.studio.stage, role = LA_ROLES.find(q => q.id === ROLE), raf = window.requestAnimationFrame;
    laShoot(laWorld, role); await until(() => st.spotLights[0].intensity > 0, 60); await wait(3000);
    // (held here: his next steps wait)
    laCaption = () => new Promise(() => {}); laWait = () => new Promise(() => {}); await wait(2500);
    const H = st.hall, tick = laStageCrewTick, view = laHallViewDraw, shut = laHallShut, crew = Object.values(st.crew).map(c => c.userData.person).filter(Boolean), done = crew.map(c => c.mixer.update), two = [st.crew.lamp, st.crew.script].map(c => c.userData.person), plain = THREE.AnimationMixer.prototype.update;
    const all = { every: 1, hall: 1, crew: 1, view: 1, shut: 1 }, S = { nothing: {}, all, noView: { ...all, view: 0 }, noCrew: { ...all, crew: 0 }, open: { ...all, shut: 0 } }, set = s => {
      H.g.visible = Boolean(s.hall); H.extra.forEach(o => { o.visible = Boolean(s.hall); }); laHallViewDraw = s.view ? view : () => {}; laStageCrewTick = s.every ? tick : () => {}; laHallShut = s.shut ? shut : () => {}; shut(laWorld, st, Boolean(s.shut));
      crew.forEach((c, i) => { c.mixer.update = s.crew ? done[i] : plain; }); two.forEach(c => { c.root.scale.setScalar(s.every ? 1 : 1e-6); });
    };
    let last = -1, busy = 0, row = null, calls = 0; window.__draw = () => { calls++; };
    window.requestAnimationFrame = f => raf.call(window, t => { const a = performance.now(); if (t !== last) { if (row) { row.push(busy); row.calls = calls; } last = t; busy = 0; calls = 0; } f(t); busy += performance.now() - a; });
    const keys = Object.keys(S), R = {}; for (const k of keys) R[k] = []; const end = performance.now() + SEC * 1000; let turn = 0;
    while (performance.now() < end) { const o = turn++ % 2 ? keys.slice().reverse() : keys; for (const k of o) { set(S[k]); row = null; await wait(40); const mine = row = []; await until(() => mine.length >= 24, 5); row = null; R[k].push(mine); } }
    return Object.fromEntries(keys.map(k => [k, R[k].map(b => ({ mean: b.reduce((x, y) => x + y, 0) / b.length, med: b.slice().sort((x, y) => x - y)[b.length >> 1], calls: b.calls }))]));
  }, [ROLE, +SEC]);
  const med = l => l.slice().sort((a, b) => a - b)[l.length >> 1], K = Object.keys(r);
  for (const k of K) { const d = r[k].map((b, i) => b.mean - r.nothing[i].mean); console.log(LEVEL, k.padEnd(8), `${r[k].length} blocks, mean of a frame ${med(r[k].map(b => b.mean)).toFixed(2)} ms, over "nothing" ${med(d).toFixed(2)} ms (${(med(d) / med(r.nothing.map(b => b.mean)) * 100).toFixed(1)} %), draws ${med(r[k].map(b => b.calls))}`); }
  console.log('errors', p.errors.length, p.errors[0] || ''); process.exit(0);
})().catch(e => { console.log('ERR', String(e).slice(0, 500)); process.exit(1); });
