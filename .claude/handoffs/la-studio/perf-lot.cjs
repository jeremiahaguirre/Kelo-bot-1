// What the three fronts and the two rooms cost a frame, against the plain ones they replaced, in one page: blocks of 24 frames in turns from three places (on the lot to the
// north, to the south, on the street before the gate). JS ms of a frame, GL draws counted, not drawn: node perf-lot.cjs <site> <level> <seconds a place>
const path = require('path'), { serve, boot } = require('../../../scripts/perf-lib.cjs'); const [SITE, LEVEL = 'high', SEC = '14', ONLY = ''] = process.argv.slice(2);
(async () => {
  const srv = await serve(path.resolve(SITE)), p = await boot(srv, { level: LEVEL, nodraw: true, seed: 7, settle: 500, width: 960, height: 540 });
  const r = await p.page.evaluate(async ([SEC, ONLY]) => {
    const wait = ms => new Promise(q => setTimeout(q, ms)), until = async (f, s) => { for (let k = 0; k < s * 20 && !f(); k++) await wait(50); };
    decideNextAction = async () => {}; runAutonomousLifeTick = () => {}; const cal = ensureCalendar(); cal.epoch -= ((12 - worldNow().hour + 24) % 24) / 24 * WORLD_DAY_MS;
    await ensureLaLoaded(); laStreetTick = () => {}; laSetUnlocked(true, 'test'); laLife = async () => {}; for (let k = 0; k < 400 && !laTripTeleport(); k++) await wait(200); await until(() => laWorld && laTrip.phase === 'la', 60); await until(() => laWorld.crowd.ready, 20);
    const W = laWorld, B = W.studio.backlot.fronts, plain = [], keep = o => { plain.push([o, o.parent]); return o; }; for (const n in LA_STREET_SETS) keep(B[n].plain); for (const R of W.studio.rooms) keep(R.plain);
    const D = laDisposeObject; laDisposeObject = o => { if (!plain.some(q => q[0] === o)) D(o); }; await laStreetRooms(W); laDisposeObject = D; for (const n in LA_STREET_SETS) for (const k in B[n].set.userData.hand) B[n].set.userData.hand[k].children[0].visible = n === 'x'; for (const [o, q] of plain) q.add(o); await wait(1500);
    const set = on => { for (const [o] of plain) o.visible = !on; for (const n in LA_STREET_SETS) B[n].stage.g.visible = on; const c = camera.position; for (const R of W.studio.rooms) if (on) laStudioRoomTick(W, R, c, indoorTrip.pos); else R.room.visible = false; };
    let last = -1, busy = 0, row = null, calls = 0; const raf = window.requestAnimationFrame; window.__draw = () => { calls++; }; window.requestAnimationFrame = f => raf.call(window, t => { const a = performance.now(); if (t !== last) { if (row) { row.push(busy); row.calls = calls; } last = t; busy = 0; calls = 0; } f(t); busy += performance.now() - a; });
    const V = (a, b) => new THREE.Vector3(a[0] + LA_ORIGIN.x, a[1], a[2] + LA_ORIGIN.z), P = { north: [[-50, 6, -45], [-58, 3, -84], [-50, -48]], south: [[-41, 6, -55], [-41, 4, -19], [-41, -50]], street: [[-14.5, 5, 42], [-20, 4, 0], [-14.5, 34]] }, out = {};
    for (const k in P) { if (ONLY && k !== ONLY) continue; const [a, b, h] = P[k]; Object.assign(indoorTrip.pos, { x: h[0] + LA_ORIGIN.x, z: h[1] + LA_ORIGIN.z }); laTrip.shot = { pos: V(a), look: V(b) }; await wait(2500); const R = { plain: [], sets: [], same: [] }, end = performance.now() + SEC * 1000; let t = 0;
      while (performance.now() < end) { const K = t++ % 2 ? ['sets', 'same', 'plain'] : ['plain', 'same', 'sets']; for (const s of K) { set(s === 'sets'); row = null; await wait(40); const mine = row = []; await until(() => mine.length >= 24, 5); row = null; R[s].push({ m: mine.slice().sort((x, y) => x - y).slice(4, 20).reduce((x, y) => x + y, 0) / 16, calls: mine.calls }); } } out[k] = R; }
    return out;
  }, [+SEC, ONLY]);
  const med = l => l.slice().sort((a, b) => a - b)[l.length >> 1]; for (const k in r) { const R = r[k], d = s => med(R[s].map((b, i) => b.m - R.plain[i].m)), m = med(R.plain.map(b => b.m)); console.log(LEVEL, k.padEnd(7), R.plain.length, 'blocks, plain', m.toFixed(2), 'ms, with the sets', (d('sets') >= 0 ? '+' : '') + d('sets').toFixed(2), `(${(d('sets') / m * 100).toFixed(1)} %), plain against itself ${(d('same') / m * 100).toFixed(1)} %, draws`, med(R.plain.map(b => b.calls)), '->', med(R.sets.map(b => b.calls))); }
  console.log('errors', p.errors.length, p.errors[0] || ''); process.exit(0);
})().catch(e => { console.log('ERR', String(e).slice(0, 500)); process.exit(1); });
