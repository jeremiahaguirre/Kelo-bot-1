// Frame cost on the Workshops' floors from fixed seats (visitor's camera, eye height): draws, triangles, JS ms a frame, the
// software-drawn frame, and the worst single frame of the first visit. Same seats on any build, so two builds compare.
//   node scripts/perf-floors.cjs <siteDir> <out.json> [high|fast|balanced] [floors: n3,f3]
// DRAWN=1: frames are really drawn (on the CPU, 640x360) and ms_frame includes it; without it GL draws are only counted.
// Free will paused, noon in July, Kelo stands outside. Run one at a time: anything else busy moves the ms (draws don't care).
const path = require('path'), fs = require('fs');
const { serve, boot } = require('./perf-lib.cjs');
const [SITE, OUT, LEVEL = 'high', FLOORS = 'n3,f3'] = process.argv.slice(2);
const DRAWN = process.env.DRAWN === '1', FRAMES = Number(process.env.FRAMES || (DRAWN ? 8 : 90));
// [local x, local z, yaw]: yaw 0 looks along +z, PI/2 along +x
const SEATS = { n: [[4, 18, Math.PI], [4, -17, 0], [4, 5, -Math.PI / 2], [4, 1, Math.PI / 2]], f: [[0, 8, Math.PI], [0, -8, 0], [0, 0, -Math.PI / 2], [0, 0, Math.PI / 2]] };
(async () => {
  const srv = await serve(path.resolve(SITE));
  const { browser, page, errors } = await boot(srv, { level: LEVEL, nodraw: !DRAWN, seed: 7, settle: 3000, width: DRAWN ? 640 : 1280, height: DRAWN ? 360 : 720 });
  await page.evaluate(() => {
    decideNextAction = async () => {}; agendaTick = goalsTick = runAutonomousLifeTick = runFamiliarRoutineTick = agendaLifeTick = () => false; noticeNewPlaces = async () => false; tryActivity = async () => false;
    const cal = ensureCalendar(); cal.epoch -= ((12 - worldNow().hour + 24) % 24) / 24 * WORLD_DAY_MS; cal.epoch -= ((190 - worldNow().dayOfYear + 365) % 365) * WORLD_DAY_MS; applyTimeOfDay();
    const P = window.__pf = { rows: [], cur: null, on: false }, now = () => performance.now();
    let phase = 'other';
    window.__draw = t => { if (P.cur) { P.cur['draws_' + phase] = (P.cur['draws_' + phase] || 0) + 1; P.cur.tris = (P.cur.tris || 0) + t; } };
    const rr = renderer.render; renderer.render = function (sc, cam) { const w = phase; phase = sc === scene ? 'main' : 'post'; try { return rr.apply(this, arguments); } finally { phase = w; } };
    const sm = renderer.shadowMap, sr = sm.render; sm.render = function (...a) { const w = phase; phase = 'shadow'; try { return sr.apply(this, a); } finally { phase = w; } };
    const gl = renderer.getContext(), px = new Uint8Array(4), an = animateDiorama;
    animateDiorama = function (...a) { P.cur = P.on ? {} : null; const s = now(); try { return an.apply(this, a); } finally { if (P.cur) { if (!window.__nodraw) gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); P.cur.ms_frame = now() - s; P.rows.push(P.cur); P.cur = null; } } };
    window.__seat = s => { const n = s.key[0] === 'n', o = n ? NORTH_BUILDING : WORKSHOP_SITE; shopVisit.x = o.x + s.x; shopVisit.z = o.z + s.z; shopVisit.yaw = s.yaw; shopVisit.pitch = 0.12; shopVisit.trans = null; };
  });
  // (floor 2's board line: all of it standing, as in an old save; NEW=1: as a new game has it, not in yet)
  if (!process.env.NEW) await page.evaluate(() => { if (state.workshop) delete state.workshop.line; });
  const out = { site: SITE, level: LEVEL, drawn: DRAWN, floors: {} };
  await page.evaluate(() => shopVisitStart('f1')); await page.waitForTimeout(DRAWN ? 12000 : 5000);
  const sum = async (frames, minMs) => page.evaluate(async ([n, minMs]) => {
    const P = window.__pf, t0 = performance.now(); P.rows = []; P.on = true;
    while (P.rows.length < n || performance.now() - t0 < minMs) await new Promise(r => setTimeout(r, 30));
    P.on = false; const q = (k, f) => { const v = P.rows.map(x => x[k] || 0).sort((a, b) => a - b); return +v[Math.min(v.length - 1, Math.floor(v.length * f))].toFixed(2); };
    return { n: P.rows.length, ms: q('ms_frame', 0.5), p25: q('ms_frame', 0.25), p95: q('ms_frame', 0.95), worst: q('ms_frame', 1), main: q('draws_main', 0.5), shadow: q('draws_shadow', 0.5), tris: q('tris', 0.5) };
  }, [frames, minMs]);
  for (const key of FLOORS.split(',')) {
    const seats = SEATS[key[0]].map(([x, z, yaw]) => ({ key, x, z, yaw })), F = out.floors[key] = { seats: [] };
    await page.evaluate(([s, f]) => { window.__pf.rows = []; window.__pf.on = true; setTimeout(() => { const o = f > 10 ? NORTH_BUILDING : WORKSHOP_SITE; svTravel({ floor: f, x: o.x + s.x, z: o.z + s.z, yaw: s.yaw }, 2200); }, 0); }, [seats[0], key[0] === 'n' ? 10 + +key[1] : +key[1]]);
    F.first = await sum(1, DRAWN ? 15000 : 9000);
    for (const s of seats) { await page.evaluate(s => __seat(s), s); await page.waitForTimeout(DRAWN ? 4000 : 1200); F.seats.push(await sum(FRAMES, 0)); }
    F.models = await page.evaluate(() => ({ programs: renderer.info.programs.length, wn: Object.keys(wnModels).length, ws: Object.keys(wsModels).length }));
    console.log(LEVEL, key, 'first visit worst', F.first.worst, '|', F.seats.map(s => `${s.p25}/${s.ms}ms ${s.main}+${s.shadow}d ${Math.round(s.tris / 1000)}kt`).join(' | '), JSON.stringify(F.models));
  }
  if (process.env.SHOT) { await page.evaluate(() => { window.__nodraw = false; }); await page.waitForTimeout(4000); await page.screenshot({ path: process.env.SHOT }); }
  out.errors = errors; console.log('page errors', errors.length, errors.slice(0, 2).join(' | '));
  fs.writeFileSync(OUT, JSON.stringify(out)); await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
