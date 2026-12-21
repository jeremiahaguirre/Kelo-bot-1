// The mixer's mount, a short drive and the dismount: Kelo's state position and drawn root every frame
const { boot } = require('./boot.cjs');
const NAME = process.env.NAME || 'Concrete mixer truck';
(async () => {
  const g = await boot({ root: process.env.ROOT, port: +process.env.PORT || 8967, seed: 42 });
  const P = g.page;
  await P.evaluate(() => { window.alert = () => {}; decideNextAction = async () => {}; scheduleReturnHome = () => {}; });
  const r = await P.evaluate(async NAME => {
    const R = n => Math.round(n * 100) / 100;
    state.isBusy = true; for (let i = 0; i < 300 && (state.riding || vehDriveRunning); i++) await new Promise(r => setTimeout(r, 100));
    const v = registerVehicle(NAME); v.fuel = 100;
    state.knowHow = Object.assign(state.knowHow || {}, { mixer: { at: 1 }, truck: { at: 1 }, pickup: { at: 1 } });
    if (typeof renderVehicles3D === 'function') renderVehicles3D();
    const b = boardingSpot(v); state.botPos = { x: b.x + 3, z: b.z + 3 }; state.targetPos = { ...b };
    await waitForArrival(30000);
    const rec = []; let lb = null, ld = null;
    keloFrameHooks.push({ fn: () => {
      const p = state.botPos, k = keloGroup.position, c = keloClip && keloClip.cur;
      const mm = vehicleMeshes[v.id]; const e = { m: mm ? [R(mm.position.x), R(mm.position.z)] : null, cl: vehClimb ? vehClimb.dir : '', b: [R(p.x), R(p.z)], d: [R(k.x), R(k.y), R(k.z)], rd: state.riding ? 1 : 0, ph: c && c.A ? c.A.name + ':' + c.phase : '', db: lb ? R(Math.hypot(p.x - lb.x, p.z - lb.z)) : 0, dd: ld ? R(Math.hypot(k.x - ld.x, k.z - ld.z)) : 0, dy: ld ? R(k.y - ld.y) : 0, t: Date.now() };
      lb = { x: p.x, z: p.z }; ld = { x: k.x, y: k.y, z: k.z }; rec.push(e);
    } });
    const target = { x: v.x + 25, z: v.z + 4 };
    const t0 = Date.now(); const dr = await driveVehicle(v, target, 'probe');
    for (let i = 0; i < 80; i++) await new Promise(r => setTimeout(r, 100));
    const top = k => rec.map((e, i) => ({ i, ...e })).sort((a, b) => b[k] - a[k]).slice(0, 6);
    const first = rec.findIndex(e => e.rd), last = rec.length - 1 - rec.slice().reverse().findIndex(e => e.rd);
    return { dr, v: [R(v.x), R(v.z), R(v.rotY || 0)], seat: vehicleMeshes[v.id].userData.seat, cab: !!(typeof keloCabOf === 'function' && keloCabOf(vehicleMeshes[v.id])), frames: rec.length, mount: rec.slice(Math.max(0, first - 3), first + 6), dismount: rec.slice(last - 2, last + 8), topB: top('db'), topD: top('dd'), climb: (() => { const c = rec.map((e, i) => ({ ...e, dt: i ? e.t - rec[i - 1].t : 0 })).filter(e => /drive:(in|out)/.test(e.ph) || e.cl); const f = c.filter(e => e.dt > 0); return { n: c.length, maxDb: Math.max(...c.map(e => e.db)), maxDd: Math.max(...c.map(e => e.dd)), maxDbPerS: Math.max(...f.map(e => e.db / e.dt * 1000)), maxDdPerS: Math.max(...f.map(e => e.dd / e.dt * 1000)), medDt: f.map(e => e.dt).sort((a, b) => a - b)[f.length >> 1] }; })(), gap: rec.map((e, i) => ({ i, rd: e.rd, cl: e.cl, g: e.m ? R(Math.hypot(e.m[0] - e.b[0], e.m[1] - e.b[1])) : -1 })).filter(e => e.rd && e.g > 0.5).slice(0, 12), vEnd: [v.x, v.z] };
  }, NAME);
  console.log(JSON.stringify(r, null, 0).replace(/\},\{/g, '},\n{'));
  console.log('errors', g.errors.length, g.errors.slice(0, 2)); await g.close();
})().catch(e => { console.log('FATAL', e.message); process.exit(1); });
