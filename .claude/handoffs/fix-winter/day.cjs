// legs of a winter day: node day.cjs site leg [capMs]
const { serve, boot } = require('../../../scripts/perf-lib.cjs');
const LEG = process.argv[3], CAP = +(process.argv[4] || 75000);
(async () => {
  const srv = await serve(process.argv[2]); const { browser, page, errors } = await boot(srv, { nodraw: true, width: 320, height: 200, level: 'low', settle: 500, init: () => document.addEventListener('DOMContentLoaded', () => { window.keloDiscoverNearTick = () => {}; window.pickUpMail = window.choreBringHome = async () => false; }, true) });
  page.on('console', m => { if (m.text().startsWith('@@')) console.log(m.text().slice(2, 300)); });
  await page.evaluate(async ([leg, cap, summer, gear]) => {
    currentSeason = () => (summer ? 'Summer' : 'Winter'); const T0 = performance.now(), log = s => console.log('@@' + ((performance.now() - T0) / 1000).toFixed(0).padStart(4) + 's ' + s);
    state.vehicles = leg === 'free' ? state.vehicles : []; if (leg !== 'free') { decideNextAction = async () => {}; }
    if (leg !== 'free') { buildProject = async () => false; buildMegaStage = async () => false; let ok = 0; for (let i = 0; i < 900 && ok < 20; i++) { ok = keloIsFree() ? ok + 1 : 0; await new Promise(r => setTimeout(r, 100)); } state.botPos = { x: -9.5, z: -6 }; state.targetPos = { x: -9.5, z: -6 }; state.vehicles = []; }
    const S = { jumps: [], sink: 0, deepS: 0, walkS: 0, stop: 0, stops: [] }; let prev = null, lt = 0, title = '', still = 0;
    keloEveryFrame(() => { const now = performance.now(), dt = Math.min(0.5, (now - lt) / 1000); lt = now; const P = keloGroup.position, b = state.botPos;
      if (prev && !state.riding && !prev.r) { const d = Math.hypot(P.x - prev.x, P.z - prev.z), dy = P.y - prev.y; if (d > 0.6 + 10 * dt || (Math.abs(dy) > 0.3 && dt < 0.1 && !indoorTrip.ride)) S.jumps.push(`${((now - T0) / 1000).toFixed(0)}s ${d.toFixed(2)}/${dy.toFixed(2)} dt${dt.toFixed(2)} at ${b.x.toFixed(0)},${b.z.toFixed(0)} J${keloJump.on ? 1 : 0} sink${snowStep.v.toFixed(2)} floor${keloFloorAt(b.x, b.z).toFixed(2)} root${P.y.toFixed(2)}`); }
      prev = { x: P.x, y: P.y, z: P.z, r: state.riding };
      if (state.isWalking && !state.riding) { S.walkS += dt; const s = snowSink(b); if (s) { S.deepS += dt; if (roadSurfaceTopAt(b.x, b.z) !== null || snowUnderRoof(b)) S.sink++; } }
      const far = Math.hypot(state.targetPos.x - b.x, state.targetPos.z - b.z); if (!state.isWalking && !state.riding && !indoorTrip.active && !state.isSleeping && far > 2) { still += dt; if (still > 5 && still - dt <= 5) S.stops.push(`${((now - T0) / 1000).toFixed(0)}s standing, ${far.toFixed(0)} u to go, at ${b.x.toFixed(0)},${b.z.toFixed(0)} "${state.moodTitle}"`); } else still = 0;
      if (state.moodTitle !== title) { title = state.moodTitle; log(`[${clockLabel(worldNow().hour)}] ${title} @${b.x.toFixed(0)},${b.z.toFixed(0)}`); } });
    const NB = NORTH_BUILDING, visit = (stops) => goIntoWorkshop({ title: 'A bench job', stops: stops.map(s => ({ act: async () => { await new Promise(r => setTimeout(r, 1500)); return true; }, ...s })) });
    const L = { eat: () => cookAMeal('Hungry'), sleep: async () => { state.energy = 5; const r = goToSleep('Sleepy'); return r; },
      work: () => visit([{ floor: 1, stand: { x: 0, z: 3.4 } }]), north: () => { state.botPos = { x: 60, z: 4 }; state.targetPos = { ...state.botPos }; return visit([{ building: 'north', floor: 1, stand: { x: NB.aisles[0].x, z: 6 } }]); },
      snow: () => { state.toolInventory.push('A snow shovel'); return clearTheSnow(); }, mail: () => collectMail && collectMail(),
      free: async () => { const step = 60000; const iv = setInterval(() => { state.calendar.epoch -= step; }, 1000); for (;;) await new Promise(r => setTimeout(r, 1000)); } };
    if (leg !== 'free') state.knowsSnow = true; if (gear && typeof gearPlaces === 'function') { state.toolInventory.push('A pair of snowshoes'); gearPlaces(); } setInterval(() => { const g = state.snowGear && state.snowGear.snowshoes; if (g && g.at !== S.g) { S.g = g.at; log('   snowshoes ' + g.at); } }, 200);
    const own = async () => { for (let i = 0; i < 40; i++) { while (!keloIsFree()) await new Promise(q => setTimeout(q, 50)); const q = await L[leg](); if (q && q !== false && !(q.reason === 'busy') && !(q.reason === 'not ready')) return q; log('retry after ' + JSON.stringify(q)); await new Promise(q => setTimeout(q, 1000)); } return 'never'; };
    let r; try { r = await Promise.race([own(), new Promise(q => setTimeout(() => q('CAP'), cap))]); } catch (e) { r = 'ERR ' + e.message; }
    log(`RESULT ${leg}: ${JSON.stringify(r)} | walked ${S.walkS.toFixed(0)}s, deep snow ${S.deepS.toFixed(0)}s, sunk on hard ground ${S.sink} frames | jumps ${S.jumps.length} ${S.jumps.slice(0, 8).join(' ; ')} | stops ${S.stops.length} ${S.stops.slice(0, 5).join(' ; ')}`);
  }, [LEG, CAP, process.env.SUMMER, process.env.GEAR]);
  console.log('page errors', errors.length, errors.slice(0, 2)); await browser.close(); srv.close();
})().catch(e => { console.error(String(e).slice(0, 300)); process.exit(1); });
