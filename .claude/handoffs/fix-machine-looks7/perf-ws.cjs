// Two built sites against each other, both running, one standing still while the other is measured, in turns of 1.5 s: the
// computer's own ups and downs hit both alike. JS ms of a frame and draws (picture + shadow), GL draws only counted.
// WALK=1: he walks to and fro across the town meanwhile; then also what js/solid.js takes of a frame.
// PIXELS=1: also ms to draw one picture to its last pixel, in turns (software GL here: compare only). WINTER=1: snow and ice.
//   node scripts/perf-two.cjs <siteA> <siteB> <high|balanced|fast> <area,area,...|floors> [turns]     SETTLE=ms (the joined
// pictures of a view take about 40 s to be ready in software GL)
// areas as in scripts/perf-lib.cjs holdArea; floors: up and down the north building, floors 1 to 4, 1.5 s on each (every other
// turn he has only just come onto the floor)
const path = require('path'), { serve, boot, holdArea } = require('../../../scripts/perf-lib.cjs');
const [A, B, LEVEL = 'high', AREAS = 'town', TURNS = '12'] = process.argv.slice(2), SETTLE = Number(process.env.SETTLE || 45000);
const init = () => { window.med2 = v => { v = v.slice().sort((a, b) => a - b); return v[v.length >> 1]; };  const raf = window.requestAnimationFrame.bind(window), held = []; window.requestAnimationFrame = f => { if (window.__still) { held.push(f); return 0; } return raf(f); }; window.__go = on => { window.__still = !on; if (on) held.splice(0).forEach(f => raf(f)); }; };
const med = v => { v = v.slice().sort((a, b) => a - b); return v[v.length >> 1]; };
(async () => {
  const S = await Promise.all([A, B].map(async d => { const srv = await serve(path.resolve(d)); return { srv, ...(await boot(srv, { level: LEVEL, nodraw: true, seed: 7, ...(process.env.PIXELS ? { width: 480, height: 270 } : null), settle: 2000, init })) }; }));
  const both = f => Promise.all(S.map(f));
  await both(s => s.page.evaluate(winter => {
    decideNextAction = async () => {}; agendaTick = goalsTick = runAutonomousLifeTick = runFamiliarRoutineTick = agendaLifeTick = () => false; noticeNewPlaces = async () => false; tryActivity = async () => false;
    const cal = ensureCalendar(); cal.epoch -= ((12 - worldNow().hour + 24) % 24) / 24 * WORLD_DAY_MS; applyTimeOfDay();
    if (winter) { const wn = worldNow; worldNow = function () { return { ...wn.apply(this, arguments), season: 'Winter', dayOfYear: 20 }; }; SEASON_SNOW.value = 1; applySeasonLook('Winter'); applyIceLook(); if (!iceSheet.visible) throw new Error('no ice'); }
    // (he stands at the same place in both, behind the town: in view in one of them only he was 78 draws more)
    state.isBusy = true; state.botPos = { x: -20, z: -14 }; state.targetPos = { ...state.botPos };
    window.__walk = () => { const E = [{ x: -14, z: 4 }, { x: 17, z: 5 }]; let i = 0; state.isBusy = true; state.currentLocKey = 'custom'; setInterval(() => { if (Math.hypot(state.targetPos.x - state.botPos.x, state.targetPos.z - state.botPos.z) < 1.5 || !E.some(e => e.x === state.targetPos.x)) { i = 1 - i; state.targetPos = { ...E[i] }; } }, 200); };
    window.__solidMs = []; { let sum = 0; for (const n of ['solidFrame', 'solidYardFrame']) if (typeof window[n] === 'function') { const f = window[n]; window[n] = function (...q) { const t = performance.now(); try { return f.apply(this, q); } finally { sum += performance.now() - t; } }; if (typeof keloFrameHooks !== 'undefined') keloFrameHooks.forEach(h => { if (h.fn === f) h.fn = window[n]; }); } window.__solidTake = () => { const s = sum; sum = 0; return s; }; }
    let draws = 0, shadow = 0; window.__draw = () => { draws++; if (chunkShadowPhase) shadow++; }; window.__row = [];
    const an = animateDiorama; animateDiorama = function (...a) { if (window.__sit) window.__sit(); const d = draws, h = shadow, t = performance.now(); try { return an.apply(this, a); } finally { window.__row.push([performance.now() - t, draws - d, shadow - h, window.__solidTake()]); } };
  }, Boolean(process.env.WINTER)));
  for (const area of AREAS.split(',')) {
    let floor = 11;
    const up = area === 'floors';
    if (up) await both(async s => { await s.page.evaluate(async () => { window.__hold = null; shopVisitStart('f1'); await new Promise(q => setTimeout(q, 1200)); svTravel({ floor: 11, x: NORTH_BUILDING.x + 4, z: NORTH_BUILDING.z + 18, yaw: Math.PI }, 1500); }); });
    else if (/^ws\d/.test(area)) await both(s => s.page.evaluate(async f => {
      buildWorkshop3D(); await new Promise(r => setTimeout(r, 1500)); wsBuildQueued(Infinity); if (typeof ML_FILES !== 'undefined') await Promise.all(Object.values(ML_FILES).map(q => q.promise));
      state.isPracticing = true; state.isBusy = true; const S = workshopSite(), y = f === 3 ? WS_F3 : f === 2 ? WS_F2 : WS_F1, p = siteToWorld(S, f === 3 ? -2.5 : .3, f === 3 ? 0 : 2.5, y);
      state.botPos = { x: p.x, z: p.z }; state.targetPos = { ...state.botPos };
      window.__sit = () => { _busyStuckSince = 0; Object.assign(indoorTrip, { active: true, site: S, pos: { ...p }, rotY: Math.PI, path: null, pose: null, cutLevel: f - 1 }); workshopTrip.active = true; workshopTrip.floor = f; };
      window.__sit();
      const a = wsGroup.localToWorld(new THREE.Vector3(f === 3 ? 0 : .3, y + 2.6, f === 3 ? 4.5 : 7)), b = wsGroup.localToWorld(new THREE.Vector3(f === 3 ? -4 : .3, y + 1.1, f === 3 ? -4.5 : 0));
      exploreCameraUpdate = () => { camera.position.copy(a); controls.target.copy(b); camera.lookAt(b); return true; };
    }, +area[2]));
    if (/^ws/.test(area)) { await S[0].page.waitForTimeout(6000); console.log(area, JSON.stringify(await both(s => s.page.evaluate(() => ({ him: keloGroup.position.toArray().map(v => +v.toFixed(1)), cam: camera.position.toArray().map(v => +v.toFixed(1)), looks: Object.values(wsModels).filter(m => m.userData.look && m.parent.visible).length, machines: Object.keys(wsModels).length }))))); }
    if (process.env.WALK) await both(s => s.page.evaluate(() => { if (!window.__walking) { window.__walking = true; window.__walk(); } }));
    { const t0 = Date.now(); let was = '', same = 0; while (Date.now() - t0 < SETTLE * 3 && (same < 4 || Date.now() - t0 < SETTLE)) { await S[0].page.waitForTimeout(2500); const now = JSON.stringify(await both(s => s.page.evaluate(() => [med2(window.__row.splice(0).map(r => r[1])), +keloGroup.position.y.toFixed(1)]))); same = now === was ? same + 1 : 0; was = now; } console.log('settled', Math.round((Date.now() - t0) / 1000), 's, [draws, his height]', was); }
    await both(s => s.page.evaluate(() => window.__go(false)));
    if (process.env.PIXELS) {
      const px = [[], []], one = s => s.page.evaluate(() => { const gl = renderer.getContext(), b = new Uint8Array(4); window.__nodraw = false; const t = performance.now(); renderer.render(scene, camera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, b); const ms = performance.now() - t; window.__nodraw = true; return [ms, renderer.info.render.calls]; });
      for (let t = -2; t < 14; t++) for (const k of t % 2 ? [1, 0] : [0, 1]) { const r = await one(S[k]); if (t >= 0) px[k].push(r); }
      console.log(LEVEL, area, 'picture to its last pixel:', px.map((l, k) => `${'AB'[k]} ${med(l.map(r => r[0])).toFixed(0)} ms (${l.at(-1)[1]} calls)`).join(', '), `B/A ${((med(px[1].map((b, i) => b[0] / px[0][i][0])) - 1) * 100).toFixed(1)}%`);
    }
    const got = [[], []];
    for (let t = 0; t < +TURNS; t++) {
      if (up) floor = 11 + (t * 2 + (t >> 1)) % 4;
      for (const k of t % 2 ? [1, 0] : [0, 1]) got[k].push(await S[k].page.evaluate(async ([floor, up]) => {
        window.__go(true);
        if (up) svTravel({ floor, x: NORTH_BUILDING.x + 4, z: NORTH_BUILDING.z + 18, yaw: Math.PI }, 300);
        await new Promise(q => setTimeout(q, 200)); window.__row = [];
        await new Promise(q => setTimeout(q, 900)); const r = window.__row; window.__go(false); return r;
      }, [floor, up]));
    }
    await both(s => s.page.evaluate(() => window.__go(true)));
    const ms = got.map(g => g.map(r => med(r.map(q => q[0])))), n = got.map(g => [1, 2].map(i => med(g.map(r => med(r.map(q => q[i]))))));
    const all = got.map(g => g.flat().map(q => q[0]).sort((a, b) => a - b)), low = all.map(v => v[v.length >> 2]); console.log('  quarter mark A', low[0].toFixed(1), 'B', low[1].toFixed(1), 'B/A', ((low[1] / low[0] - 1) * 100).toFixed(1) + '%', 'frames', all.map(v => v.length).join(' ')); console.log(LEVEL, area, `A ${med(ms[0]).toFixed(1)} ms, B ${med(ms[1]).toFixed(1)} ms, B/A ${((med(ms[1].map((b, i) => b / ms[0][i])) - 1) * 100).toFixed(1)}% (${ms[1].filter((b, i) => b < ms[0][i]).length} of ${ms[0].length} turns B quicker); draws (shadow) A ${n[0][0]} (${n[0][1]}), B ${n[1][0]} (${n[1][1]}); worst A ${Math.max(...got[0].flat().map(q => q[0])).toFixed(0)}, B ${Math.max(...got[1].flat().map(q => q[0])).toFixed(0)}` + (process.env.WALK ? '; solid.js mean ' + got.map(g => { const f = g.flat(); return (f.reduce((a, q) => a + q[3], 0) / f.length).toFixed(3); }).join(' / ') + ' ms, worst ' + got.map(g => Math.max(...g.flat().map(q => q[3])).toFixed(1)).join(' / ') : ''));
  }
  console.log('errors', S.map(s => s.errors.length).join(' '));
  await both(async s => { await s.browser.close(); s.srv.close(); });
})().catch(e => { console.error(e); process.exit(1); });
