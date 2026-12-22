// What the woodshop's machines cost a frame on north floor 3, and what leaving out the machines under the deck saves: one page,
// blocks of frames taken turn about (A: the floor as it is; B: as before the woodshop: its machines and pipes out, nothing left
// out under the deck), so the computer's own ups and downs hit both alike.
// SEAT=0-3: that one seat only, so it is measured as it stands once the pictures there are joined (the four in turn give each half a
// second: like walking through, before js/picturebatch.js has rebuilt what came into view).
//   node scripts/perf-floor-ab.cjs <siteDir> [high|fast]      (GL draws counted, not drawn: JS ms)
const path = require('path'), { serve, boot } = require('./perf-lib.cjs');
const [SITE, LEVEL = 'high'] = process.argv.slice(2), ROUNDS = Number(process.env.ROUNDS || 5), BLOCK = Number(process.env.BLOCK || 40), SETTLE = Number(process.env.SETTLE || 14000);
const SEATS = [[4, 18, Math.PI], [4, -17, 0], [4, 5, -Math.PI / 2], [4, 1, Math.PI / 2]].filter((s, i) => !process.env.SEAT || i === +process.env.SEAT);
(async () => {
  const srv = await serve(path.resolve(SITE)), { browser, page, errors } = await boot(srv, { level: LEVEL, nodraw: true, seed: 7, settle: 2000 });
  const r = await page.evaluate(async ([SEATS, ROUNDS, BLOCK, SETTLE]) => {
    decideNextAction = async () => {}; agendaTick = goalsTick = runAutonomousLifeTick = runFamiliarRoutineTick = agendaLifeTick = () => false; noticeNewPlaces = async () => false; tryActivity = async () => false;
    const cal = ensureCalendar(); cal.epoch -= ((12 - worldNow().hour + 24) % 24) / 24 * WORLD_DAY_MS; applyTimeOfDay();
    let draws = 0, row = null; window.__draw = () => { draws++; };
    const an = animateDiorama; animateDiorama = function (...a) { const d = draws, s = performance.now(); try { return an.apply(this, a); } finally { if (row) row.push([performance.now() - s, draws - d]); } };
    const wait = ms => new Promise(q => setTimeout(q, ms));
    shopVisitStart('f1'); await wait(1200); svTravel({ floor: 13, x: NORTH_BUILDING.x + 4, z: NORTH_BUILDING.z + 18, yaw: Math.PI }, 1500); await wait(5000);
    const view = wnWoodshopView, cull = wnDeckCull, wood = northMachinesOn(3).filter(d => d.kind === 'wood').map(d => wnModels[d.key]).filter(Boolean).concat(wnWood.ducts || []);
    const set = A => {
      // (hidden and skipped, not taken out of the scene: taken out and put back, js/chunks.js no longer knows their parts and
      // js/picturebatch.js never joins them again, which cost the A blocks about 200-300 draws the game itself does not have)
      if (A) { wood.forEach((m, i) => { m.visible = true; delete m.updateMatrixWorld; }); wnDeckCull = cull; wnWoodshopView = view; wnDeckView.at = 0; }
      else { wnDeckCull = () => {}; wnWoodshopView = () => {}; wnDeckView.hidden.forEach(m => wsSetModelLayer(m, false)); wnDeckView.hidden.clear(); wood.forEach(m => { m.visible = false; m.updateMatrixWorld = () => {}; }); }
    };
    const med = v => { v = v.slice().sort((a, b) => a - b); return v[v.length >> 1]; }, T = SEATS.map(() => ({ A: [], B: [], dA: [], dB: [] }));
    for (let i = 0; i < ROUNDS; i++) for (const k of i % 2 ? ['A', 'B'] : ['B', 'A']) {
      set(k === 'A'); await wait(SETTLE);   // (js/shadowbatch.js joins what has stood still a while, a chunk at most every 12 s)
      for (const [n, [x, z, yaw]] of SEATS.entries()) {
        Object.assign(shopVisit, { x: NORTH_BUILDING.x + x, z: NORTH_BUILDING.z + z, yaw, pitch: 0.12, trans: null }); await wait(500);
        row = []; while (row.length < BLOCK) await wait(8);
        const v = row; row = null; T[n][k].push(med(v.map(q => q[0]))); T[n]['d' + k].push(med(v.map(q => q[1])));
      }
    }
    const out = T.map(t => ({ A: +med(t.A).toFixed(2), B: +med(t.B).toFixed(2), pct: +((med(t.A.map((a, i) => a / t.B[i])) - 1) * 100).toFixed(1), draws: [med(t.dA), med(t.dB)] }));
    return { out, hidden: wnDeckView.hidden.size, wood: wood.length };
  }, [SEATS, ROUNDS, BLOCK, SETTLE]);
  console.log(LEVEL, r.out.map(o => `${o.A} vs ${o.B} ms (${o.pct > 0 ? '+' : ''}${o.pct}%) draws ${o.draws.join(' vs ')}`).join(' | '), 'mean', (r.out.reduce((s, o) => s + o.pct, 0) / r.out.length).toFixed(1) + '%', 'errors', errors.length, 'wood', r.wood);
  await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
