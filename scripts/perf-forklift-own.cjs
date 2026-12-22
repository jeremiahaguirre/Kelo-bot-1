// The forklift's own share of a frame, in one running game.
//   node scripts/perf-forklift-own.cjs <siteDir> [high|fast]      STILL=0: only the second part
// 1) standing still in the hangar: blocks of frames taken turn about with every loose pallet drawn (A) and hidden (B): what they cost at most.
// 2) one pallet moved: the time in the forklift's own functions (js/forklift.js, js/liftpallets.js; the outermost call counts), per frame.
const path = require('path'), { serve, boot } = require('./perf-lib.cjs');
const [SITE, LEVEL = 'high'] = process.argv.slice(2);
(async () => {
  const srv = await serve(path.resolve(SITE)), { browser, page, errors } = await boot(srv, { level: LEVEL, nodraw: true, seed: 7, settle: 500 });
  const r = await page.evaluate(async q0 => {
    decideNextAction = async () => {}; agendaTick = goalsTick = runAutonomousLifeTick = runFamiliarRoutineTick = agendaLifeTick = () => false; noticeNewPlaces = async () => false; tryActivity = async () => false; inSnow = () => false;
    const wait = ms => new Promise(q => setTimeout(q, ms)), med = (l, p = 0.5) => { const v = l.slice().sort((a, b) => a - b); return +(v[Math.floor(v.length * p)] || 0).toFixed(2); };
    if (!wsGroup) buildWorkshop3D();
    for (let i = 0; i < 60 && !keloIsFree(); i++) await wait(100);
    if (!keloIsFree()) { state.isBusy = state.isPracticing = state.isBuilding = state.isSleeping = false; await wait(300); }
    if (!theForklift()) { state.belongings.push({ name: 'An electric forklift', category: 'vehicle' }); registerVehicle('An electric forklift'); }
    const v = theForklift(); v.charge = 95; (state.knowHow = state.knowHow || {}).forklift = { at: Date.now(), from: 'probe', how: '' }; renderVehicles3D(); await wait(1500);
    const b = boardingSpot(v); state.botPos = { x: b.x, z: b.z }; state.targetPos = { x: b.x, z: b.z }; keloGroup.position.x = b.x; keloGroup.position.z = b.z;
    const bay = workshopHangarBays('parking')[0], y = WORKSHOP_PAD_Y, cu = window.exploreCameraUpdate;
    window.exploreCameraUpdate = function (...a) { state.cameraMode = 'explore'; exploreCam.fly = null; exploreCam.lastInput = Date.now(); const q = cu.apply(this, a); camera.position.set(bay.x + 9, y + 4, bay.z - 7); camera.lookAt(bay.x, y + 1, bay.z); camera.updateMatrixWorld(true); return q; };
    let own = 0, depth = 0, slow = [], kids = {}, draws = 0, row = null; window.__draw = () => { draws++; };
    for (const k of Object.getOwnPropertyNames(window)) if (/^(fl[A-Z]|forklift[A-Z]|lift[A-Z])/.test(k) && typeof window[k] === 'function' && !/^class/.test(String(window[k])) && !window[k].disk && !window[k].deck) { const f = window[k]; window[k] = function (...a) { const s = performance.now(); if (depth++) try { return f.apply(this, a); } finally { depth--; const c = kids[k] || (kids[k] = [0, 0]); c[0]++; c[1] += performance.now() - s; } kids = {}; try { return f.apply(this, a); } finally { depth--; const d = performance.now() - s; own += d; if (d > 25) slow.push([k, Math.round(d), state.moodTitle, ...Object.entries(kids).filter(e => e[1][1] > d / 5).map(([n, [c, t]]) => `${n} x${c} ${Math.round(t)} ms`)]); } }; }
    const an = animateDiorama; animateDiorama = function (...a) { const d = draws, s = performance.now(); try { return an.apply(this, a); } finally { if (row) row.push([performance.now() - s, own, draws - d]); own = 0; } };
    await wait(+q0 ? 20000 : 500);
    const loose = scene.children.filter(o => o.userData && o.userData.isPallet), T = [[], []], D = [[], []];
    for (let i = 0; i < (+q0 ? 24 : 0); i++) for (const k of i % 2 ? [1, 0] : [0, 1]) { loose.forEach(o => { o.visible = !k; }); await wait(60); row = []; while (row.length < 16) await wait(5); const q = row; row = null; T[k].push(med(q.map(e => e[0]))); D[k].push(med(q.map(e => e[2]))); }
    loose.forEach(o => { o.visible = true; });
    row = []; const ok = await Promise.race([(q0 === '0' ? forkliftSupplyDelivery('E3', 'machine parts', null) : forkliftMovePallet()), wait(55000).then(() => 'still going')]), q = row; row = null;
    return { loose: loose.length, still: { drawn: med(T[0]), hidden: med(T[1]), pct: +((med(T[0].map((a, i) => a / T[1][i] * 100)) - 100)).toFixed(1), draws: [med(D[0]), med(D[1])] }, trip: { ok, frames: q.length, frame: med(q.map(e => e[0])), own: med(q.map(e => e[1])), own95: med(q.map(e => e[1]), 0.95), ownMax: Math.max(...q.map(e => e[1])).toFixed(1), over50: q.filter(e => e[1] > 50).length, slow } };
  }, process.env.STILL || '1');
  console.log(LEVEL, JSON.stringify(r), 'page errors', errors.length);
  await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
