// A pallet from the Post Office, start to end: it is given to him as any delivery is (receiveItem), he sets off by himself, and the empty truck goes home.
// NODE_PATH=$(npm root -g) [DRY=1] [CLEAR=1] node scripts/item-probes/posttrip.cjs SITE PORT yard|x,z [warp 3] ["40 cedar decking boards (3 m)"] [out.jpg]
// (yard: to its place in the pallet yard; x,z: straight to a job there, 53.5,4.4 is the Workshop's front. DRY=1: no snow; else it lies as in winter.
//  Rendering off (on for the pictures only), free will paused. Him against the game's own clock: steps of keloSim, 1/60 s each, at 4.92 u/s at most with the truck, 8.6 running with free hands;
//  the truck and the load in his own frame, so that only what slips in his hands counts. Times are game seconds. `long`: script only, no drawing.)
const { boot } = require('./boot.cjs'), fs = require('fs');
const [, , ROOT, PORT, TO = 'yard', WARP = '3', NAME = '40 cedar decking boards (3 m)', OUT = ''] = process.argv;
(async () => {
  const g = await boot({ root: ROOT, port: +PORT, w: 160, h: 100 });
  const r = await g.page.evaluate(async ({ TO, WARP, NAME, DRY, PICS }) => {
    if (DRY) window.snowLies = () => false;
    window.decideNextAction = async () => {}; window.keloExploreToDiscover = () => false; window.renderWorld = () => {};
    for (const k of ['runFamiliarRoutineTick', 'startProject', 'driveVehicle', 'browseInternet', 'synthesizeUnboundedExperience', 'practiseSkill', 'takeTrip', 'maybeStartHobbyFromItem']) if (typeof window[k] === 'function') window[k] = async () => false;
    ensureCalendar(); state.calendar.startHour = 13.2 - (Date.now() - state.calendar.epoch) / WORLD_DAY_MS * 24; applyTimeOfDay();
    const next = () => new Promise(r => requestAnimationFrame(r)), now = () => performance.now(), P = () => state.botPos;
    __warp(8);
    for (const t0 = now(); (!keloIsFree() || indoorTrip.active || state.isWalking) && now() - t0 < 300000;) await next();
    __warp(WARP);
    state.health = state.fullness = state.hydration = state.energy = 100;
    const U = 1.6, M = pushTools.pallettruck, out = { from: [P().x, P().z].map(v => +v.toFixed(1)), marks: [], stops: [], jumps: [], him: 0, slip: 0, palms: 0, low: 0, snow: 0, frames: 0, rode: 0, moved: [] };
    for (const n of ['findPath', 'heavyFrame', 'keloWalkStep', 'heavyMatch', 'pushRouteStep']) { const f = window[n]; if (typeof f === 'function') window[n] = function (...a) { const t = performance.now(), q = f.apply(this, a), d = (performance.now() - t) / WARP; if (d > 15) (out.slowFn = out.slowFn || []).push(`${n} ${d.toFixed(0)} ms at ${((t - t00) / 1000).toFixed(0)}s`); return q; }; }
    const t00 = now(), cars = JSON.stringify((state.vehicles || []).map(v => [v.id, v.x, v.z]));
    receiveItem(NAME, 'material', 'Jeremiah');
    let H; for (let i = 0; i < 300 && !(H && H.group.parent); i++) { await sleep(50); H = heavyThings.find(q => q.rec.name === NAME); }
    out.start = { at: H.rec.at, x: H.rec.x, z: H.rec.z }; const t0 = now(), job = TO !== 'yard';
    let brought = null;
    if (job) { window.megaItemsAtSite = () => [NAME]; state.isPracticing = true; heavyBring(NAME, ...TO.split(',').map(Number)).then(h => { brought = h || 'no'; state.isPracticing = false; }); }
    let was = null, mk0 = '', still = null, shot = 0; const shots = [], cam = new THREE.PerspectiveCamera(46, 1.4, 0.05, 500), v = new THREE.Vector3();
    const inHis = o => keloGroup.worldToLocal(o.getWorldPosition(new THREE.Vector3()));
    while (now() - t0 < 1500000) {
      await next(); out.frames++;
      const t = now(), a = keloGroup.position.clone(), M0 = M.held, L = M0 ? inHis(M.group) : null, G = M.goods === H ? inHis(H.group) : null, s = ((t - t0) / 1000).toFixed(0) + 's ';
      if (state.riding) out.rode++;
      if (was) {
        const d = Math.hypot(a.x - was.a.x, a.z - was.a.z), most = (keloSim.steps + 1) / 60 * (M0 ? 4.92 : 8.6) + 0.03;
        out.him = Math.max(out.him, +((d - most) / U * 100).toFixed(1)); if (d > most) out.jumps.push(s + `him ${(d / U * 100).toFixed(0)} cm in ${keloSim.steps} steps, ${state.moodTitle}`);
        for (const [k, p, q] of [['truck', L, was.L], ['load', G, was.G]]) if (p && q && !M.ease) { const e = p.distanceTo(q) * keloGroup.scale.x / U * 100; out.slip = Math.max(out.slip, +e.toFixed(1)); if (e > 8) out.jumps.push(s + `${k} slips ${e.toFixed(0)} cm, ${H.rec.at} yaw ${keloMotion.yawRate.toFixed(2)} steps ${keloSim.steps}`); }
        const h = H.group.getWorldPosition(v), e = h.distanceTo(was.h); if (H.group.parent === scene && was.free && e > 0.1) out.jumps.push(s + `boards on their own ${(e / U * 100).toFixed(0)} cm`);
        const real = (t - was.t) / WARP; if (real > (out.longest || 0)) { out.longest = Math.round(real); out.longestAt = s + state.moodTitle; } if (real > 50) out.over50 = (out.over50 || 0) + 1;
        const on = d > 0.002 || Math.abs(keloMotion.yawRate) > 0.02;
        if (on) { if (still && t - still.t > 3000) out.stops.push(still.s + ((t - still.t) / 1000).toFixed(1) + ' s ' + still.w); still = null; } else if (!still) still = { t, s, w: `${M0 ? 'truck in hand' : 'no truck'}, boards ${H.rec.at} @${a.x.toFixed(0)},${a.z.toFixed(0)}` + (pushRoute && pushRoute.plan ? ', planning' : '') + ', ' + state.moodTitle + ' / to ' + [state.targetPos.x, state.targetPos.z].map(v => v.toFixed(0)) + (keloClipHolds && keloClipHolds() ? ' clip' : '') + (currentPathPartial ? ' partial' : '') };
        out.snow += inSnow(P()) && d > 0.001 ? d : 0; out.way = (out.way || 0) + d;
      }
      was = { t, a, L, G, h: H.group.getWorldPosition(new THREE.Vector3()), free: H.group.parent === scene };
      if (M0 && !M.ease) { const p = pushPalmsOff(M) / U * 100; if (p > out.palms) { out.palms = +p.toFixed(1); out.palmsAt = s + H.rec.at + ' yaw ' + keloMotion.yawRate.toFixed(2); } }
      if (pushRoute && pushRoute !== out.R) { if (out.R && (out.R.plan || out.R.i < out.R.pieces.length)) (out.again = out.again || []).push(s + `after ${out.Rn} frames, to ${pushRoute.x.toFixed(1)},${pushRoute.z.toFixed(1)}, ${out.R.signature === pushRoute.signature ? 'same things round him' : 'something changed: ' + worldObstacles.length + ' for ' + out.Ro}`); out.Ro = worldObstacles.length; out.R = pushRoute; out.Rt = t; out.Rn = 0; }
      if (out.R && out.R.plan) out.Rn++;
      if (out.R && !out.R.plan && !out.R.told) { out.R.told = 1; (out.routes = out.routes || []).push(s + `${out.Rn} frames, ` + (out.R.none ? 'NONE' : out.R.pieces.map(q => q.a !== undefined ? 'a' + q.a.toFixed(1) + (q.r ? 'r' : '') : 'd' + q.d.toFixed(0)).join(' ')) + ` from ${a.x.toFixed(1)},${a.z.toFixed(1)}`); }
      const mk = `${M0 ? 'truck in hand' : 'truck ' + (pushState().pallettruck || { at: 'home' }).at}, boards ${H.rec.at}`; if (mk !== mk0) { mk0 = mk; out.marks.push(s + mk + ` @${a.x.toFixed(1)},${a.z.toFixed(1)}`); }
      if (PICS && M0 && shots.length < 9 && t - shot > 1000 * (inSnow(P()) ? 30 : 9)) {
        shot = t; const y = keloGroup.rotation.y + 1.9; cam.position.set(a.x + Math.sin(y) * 9, a.y + 4, a.z + Math.cos(y) * 9); cam.lookAt(a.x + Math.sin(keloGroup.rotation.y) * 3, a.y + 0.8, a.z + Math.cos(keloGroup.rotation.y) * 3);
        renderer.setPixelRatio(1); renderer.setSize(490, 350, false); renderer.render(scene, cam); const c = document.createElement('canvas'); c.width = 490; c.height = 350; c.getContext('2d').drawImage(renderer.domElement, 0, 0); shots.push(c); was = null;
      }
      const truckHome = !M0 && (pushState().pallettruck || { at: 'home' }).at === 'home';
      if (truckHome && (job ? brought && !state.isBusy && t - t0 > 9000 : H.rec.at === 'home')) break;
      if (brought === 'no') { out.failed = 'not brought'; break; }
    }
    Object.assign(out, { secs: Math.round((now() - t0) / 1000), snow: Math.round(out.snow), way: Math.round(out.way), end: { boards: { at: H.rec.at, x: +H.rec.x.toFixed(1), z: +H.rec.z.toFixed(1) }, truck: pushState().pallettruck }, carsMoved: cars !== JSON.stringify((state.vehicles || []).map(v => [v.id, v.x, v.z])), jumpN: out.jumps.length, jumps: out.jumps.slice(0, 8), season: currentSeason() });
    delete out.R; delete out.Rt; delete out.Rn; delete out.Ro; if (out.again) { out.againN = out.again.length; out.again = out.again.slice(0, 6); }
    if (shots.length) { const c = document.createElement('canvas'); c.width = 1470; c.height = 1050; shots.forEach((q, i) => c.getContext('2d').drawImage(q, i % 3 * 490, Math.floor(i / 3) * 350)); out.img = c.toDataURL('image/jpeg', 0.85); }
    return out;
  }, { TO, WARP: +WARP, NAME, DRY: Boolean(process.env.DRY), PICS: Boolean(OUT) });
  if (r.img) { fs.writeFileSync(OUT, Buffer.from(r.img.split(',')[1], 'base64')); delete r.img; }
  console.log(JSON.stringify(r, null, 1), 'errors', g.errors.length, g.errors[0] || ''); await g.close();
})().catch(e => { console.log(e.message); process.exit(1); });
