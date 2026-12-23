// Two built sites against each other, both running, one standing still while the other is measured, in turns of 1.5 s: the
// computer's own ups and downs hit both alike. JS ms of a frame and draws (picture + shadow), GL draws only counted.
//   node scripts/perf-two.cjs <siteA> <siteB> <high|balanced|fast> <area,area,...|floors> [turns]     SETTLE=ms
// areas as in scripts/perf-lib.cjs holdArea; floors: up and down the north building, floors 1 to 4, 1.5 s on each (every other
// turn he has only just come onto the floor)
const path = require('path'), { serve, boot, holdArea } = require('./perf-lib.cjs');
const [A, B, LEVEL = 'high', AREAS = 'town', TURNS = '12'] = process.argv.slice(2), SETTLE = Number(process.env.SETTLE || 15000);
const init = () => { const raf = window.requestAnimationFrame.bind(window), held = []; window.requestAnimationFrame = f => { if (window.__still) { held.push(f); return 0; } return raf(f); }; window.__go = on => { window.__still = !on; if (on) held.splice(0).forEach(f => raf(f)); }; };
const med = v => { v = v.slice().sort((a, b) => a - b); return v[v.length >> 1]; };
(async () => {
  const S = await Promise.all([A, B].map(async d => { const srv = await serve(path.resolve(d)); return { srv, ...(await boot(srv, { level: LEVEL, nodraw: true, seed: 7, settle: 2000, init })) }; }));
  const both = f => Promise.all(S.map(f));
  await both(s => s.page.evaluate(() => {
    decideNextAction = async () => {}; agendaTick = goalsTick = runAutonomousLifeTick = runFamiliarRoutineTick = agendaLifeTick = () => false; noticeNewPlaces = async () => false; tryActivity = async () => false;
    const cal = ensureCalendar(); cal.epoch -= ((12 - worldNow().hour + 24) % 24) / 24 * WORLD_DAY_MS; applyTimeOfDay();
    let draws = 0, shadow = 0; window.__draw = () => { draws++; if (chunkShadowPhase) shadow++; }; window.__row = [];
    const an = animateDiorama; animateDiorama = function (...a) { const d = draws, h = shadow, t = performance.now(); try { return an.apply(this, a); } finally { window.__row.push([performance.now() - t, draws - d, shadow - h]); } };
  }));
  for (const area of AREAS.split(',')) {
    let floor = 11;
    const up = area === 'floors';
    if (up) await both(async s => { await s.page.evaluate(async () => { window.__hold = null; shopVisitStart('f1'); await new Promise(q => setTimeout(q, 1200)); svTravel({ floor: 11, x: NORTH_BUILDING.x + 4, z: NORTH_BUILDING.z + 18, yaw: Math.PI }, 1500); }); });
    else await both(s => holdArea(s.page, area));
    await S[0].page.waitForTimeout(SETTLE);
    await both(s => s.page.evaluate(() => window.__go(false)));
    const got = [[], []];
    for (let t = 0; t < +TURNS; t++) {
      if (up) floor = 11 + (t * 2 + (t >> 1)) % 4;
      for (const k of t % 2 ? [1, 0] : [0, 1]) got[k].push(await S[k].page.evaluate(async ([floor, up]) => {
        window.__go(true);
        if (up) svTravel({ floor, x: NORTH_BUILDING.x + 4, z: NORTH_BUILDING.z + 18, yaw: Math.PI }, 300);
        await new Promise(q => setTimeout(q, 300)); window.__row = [];
        await new Promise(q => setTimeout(q, 1500)); const r = window.__row; window.__go(false); return r;
      }, [floor, up]));
    }
    await both(s => s.page.evaluate(() => window.__go(true)));
    const ms = got.map(g => g.map(r => med(r.map(q => q[0])))), n = got.map(g => [1, 2].map(i => med(g.map(r => med(r.map(q => q[i]))))));
    console.log(LEVEL, area, `A ${med(ms[0]).toFixed(1)} ms, B ${med(ms[1]).toFixed(1)} ms, B/A ${((med(ms[1].map((b, i) => b / ms[0][i])) - 1) * 100).toFixed(1)}% (${ms[1].filter((b, i) => b < ms[0][i]).length} of ${ms[0].length} turns B quicker); draws (shadow) A ${n[0][0]} (${n[0][1]}), B ${n[1][0]} (${n[1][1]}); worst A ${Math.max(...got[0].flat().map(q => q[0])).toFixed(0)}, B ${Math.max(...got[1].flat().map(q => q[0])).toFixed(0)}`);
  }
  console.log('errors', S.map(s => s.errors.length).join(' '));
  await both(async s => { await s.browser.close(); s.srv.close(); });
})().catch(e => { console.error(e); process.exit(1); });
